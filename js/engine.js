// 《言出法随》 Core Rule Engine — Pure deterministic logic, zero DOM dependencies.
// Compatible with both Browser (window.YCFS) and JXA/Node testing.

(function (root) {
  'use strict';

  const NOUNS = [
    'person', 'wall', 'rock', 'flag', 'water', 'fire',
    'ice', 'door', 'key', 'thorn', 'bamboo', 'text'
  ];

  const VERBS = ['is'];

  const PROPS = [
    'you', 'win', 'stop', 'push', 'sink', 'defeat',
    'hot', 'melt', 'open', 'shut', 'float', 'move'
  ];

  const NOUN_SET = new Set(NOUNS);
  const PROP_SET = new Set(PROPS);

  // Display glyphs (single Chinese character per tile)
  const GLYPHS = {
    // Nouns
    person: '人',
    wall: '墙',
    rock: '石',
    flag: '旗',
    water: '水',
    fire: '火',
    ice: '冰',
    door: '门',
    key: '钥',
    thorn: '刺',
    bamboo: '竹',
    text: '字',
    // Verbs
    is: '是',
    // Properties
    you: '你',
    win: '胜',
    stop: '阻',
    push: '推',
    sink: '沉',
    defeat: '败',
    hot: '灼',
    melt: '融',
    open: '开',
    shut: '闭',
    float: '浮',
    move: '行'
  };

  // Human-readable glossary for rule inspector / help
  const PROP_DESC = {
    you: '你：由你操控移动',
    win: '胜：触碰即通关',
    stop: '阻：阻挡通行',
    push: '推：可被推动',
    sink: '沉：落入即同归于尽',
    defeat: '败：触碰则化身消散',
    hot: '灼：融化同格的「融」',
    melt: '融：遇「灼」即融化',
    open: '开：可开启「闭」并同消',
    shut: '闭：阻挡通行，遇「开」开启',
    float: '浮：浮于空中，不与地面交互',
    move: '行：每步自动前行，遇阻折返'
  };

  const DIRS = {
    up: { dx: 0, dy: -1 },
    down: { dx: 0, dy: 1 },
    left: { dx: -1, dy: 0 },
    right: { dx: 1, dy: 0 },
    wait: { dx: 0, dy: 0 }
  };

  const OPPOSITE_DIR = {
    up: 'down',
    down: 'up',
    left: 'right',
    right: 'left'
  };

  // Helper: create a fresh state from a level definition
  function createState(levelDef) {
    let nextId = 1;
    const entities = [];
    for (const item of levelDef.entities) {
      entities.push({
        id: nextId++,
        x: item.x,
        y: item.y,
        isText: !!item.isText,
        kind: item.kind, // for obj: noun name; for text: word key
        dir: item.dir || 'right',
        prevX: item.x,
        prevY: item.y
      });
    }
    const state = {
      width: levelDef.width,
      height: levelDef.height,
      entities,
      nextId,
      moves: 0,
      won: false,
      lost: false,
      rules: null,
      history: [],
      lastEvents: [] // for sound / particle feedback: 'move','push','rule','transform','destroy','win','lose'
    };
    state.rules = parseRules(state);
    // Apply initial Noun-is-Noun if any (rare, usually none)
    if (applyTransformations(state)) {
      state.rules = parseRules(state);
    }
    checkEndState(state);
    return state;
  }

  function cloneEntities(entities) {
    return entities.map(e => ({
      id: e.id,
      x: e.x,
      y: e.y,
      isText: e.isText,
      kind: e.kind,
      dir: e.dir,
      prevX: e.x,
      prevY: e.y
    }));
  }

  function getEntityNoun(e) {
    return e.isText ? 'text' : e.kind;
  }

  function hasProp(rules, entity, prop) {
    if (prop === 'push' && entity.isText) return true;
    const noun = getEntityNoun(entity);
    const set = rules.props[noun];
    return !!(set && set.has(prop));
  }

  function isFloating(rules, entity) {
    return hasProp(rules, entity, 'float');
  }

  function parseRules(state) {
    const { width, height, entities } = state;
    // Map (x,y) -> array of text entities
    const textGrid = new Map();
    for (const e of entities) {
      if (!e.isText) continue;
      const k = e.y * width + e.x;
      let arr = textGrid.get(k);
      if (!arr) {
        arr = [];
        textGrid.set(k, arr);
      }
      arr.push(e);
    }

    const props = {}; // noun -> Set(prop)
    const transforms = []; // { from, to }
    const locked = new Set(); // nouns with X IS X
    const activeTextIds = new Set();
    const activePairs = []; // { subject, target, isProp, dir: 'h'|'v', ids: [id1, id2, id3] }
    const ruleStrings = new Set();

    const getTextsAt = (x, y) => {
      if (x < 0 || x >= width || y < 0 || y >= height) return null;
      return textGrid.get(y * width + x) || null;
    };

    const axes = [
      { dx: 1, dy: 0, dir: 'h' },
      { dx: 0, dy: 1, dir: 'v' }
    ];

    for (const e of entities) {
      if (!e.isText || e.kind !== 'is') continue;
      for (const axis of axes) {
        const prevs = getTextsAt(e.x - axis.dx, e.y - axis.dy);
        const nexts = getTextsAt(e.x + axis.dx, e.y + axis.dy);
        if (!prevs || !nexts) continue;

        for (const p of prevs) {
          if (!NOUN_SET.has(p.kind)) continue;
          for (const n of nexts) {
            if (PROP_SET.has(n.kind)) {
              if (!props[p.kind]) props[p.kind] = new Set();
              props[p.kind].add(n.kind);
              activeTextIds.add(p.id);
              activeTextIds.add(e.id);
              activeTextIds.add(n.id);
              activePairs.push({
                subject: p.kind,
                target: n.kind,
                isProp: true,
                dir: axis.dir,
                ids: [p.id, e.id, n.id]
              });
              ruleStrings.add(`${GLYPHS[p.kind]}是${GLYPHS[n.kind]}`);
            } else if (NOUN_SET.has(n.kind)) {
              if (p.kind === n.kind) {
                locked.add(p.kind);
              } else {
                transforms.push({ from: p.kind, to: n.kind });
              }
              activeTextIds.add(p.id);
              activeTextIds.add(e.id);
              activeTextIds.add(n.id);
              activePairs.push({
                subject: p.kind,
                target: n.kind,
                isProp: false,
                dir: axis.dir,
                ids: [p.id, e.id, n.id]
              });
              ruleStrings.add(`${GLYPHS[p.kind]}是${GLYPHS[n.kind]}`);
            }
          }
        }
      }
    }

    return {
      props,
      transforms,
      locked,
      activeTextIds,
      activePairs,
      ruleStrings: Array.from(ruleStrings).sort()
    };
  }

  function applyTransformations(state) {
    const { rules, entities } = state;
    if (!rules.transforms.length) return false;

    let changed = false;
    // Build map from -> target (first non-locked rule wins per noun)
    const transMap = new Map();
    for (const t of rules.transforms) {
      if (rules.locked.has(t.from)) continue;
      if (!transMap.has(t.from)) {
        transMap.set(t.from, t.to);
      }
    }
    if (!transMap.size) return false;

    for (const e of entities) {
      const noun = getEntityNoun(e);
      if (transMap.has(noun)) {
        const target = transMap.get(noun);
        if (target === 'text') {
          // Transforming an object into text makes it a text tile of its own kind
          if (!e.isText) {
            e.isText = true;
            changed = true;
          }
        } else {
          if (e.isText) {
            e.isText = false;
            e.kind = target;
            changed = true;
          } else if (e.kind !== target) {
            e.kind = target;
            changed = true;
          }
        }
      }
    }
    return changed;
  }

  function entitiesAt(state, x, y) {
    const out = [];
    for (const e of state.entities) {
      if (e.x === x && e.y === y) out.push(e);
    }
    return out;
  }

  // Attempt to move a single entity by (dx, dy), pushing pushable entities in a chain.
  // Returns { moved: boolean, pushed: boolean, opened: boolean }
  function tryMoveEntity(state, mover, dx, dy) {
    const { width, height, rules } = state;
    if (dx === 0 && dy === 0) return { moved: false, pushed: false, opened: false };

    const chain = []; // entities to shift by (dx, dy)
    let cx = mover.x + dx;
    let cy = mover.y + dy;
    let pusherIsOpen = hasProp(rules, mover, 'open');
    let pusherFloat = isFloating(rules, mover);

    while (true) {
      if (cx < 0 || cx >= width || cy < 0 || cy >= height) {
        return { moved: false, pushed: false, opened: false };
      }

      const occupants = entitiesAt(state, cx, cy);
      if (occupants.length === 0) {
        break;
      }

      // Check if an open mover/pushed-head is hitting a shut entity on the same float layer
      const shutMatch = occupants.find(
        o => hasProp(rules, o, 'shut') && isFloating(rules, o) === pusherFloat
      );
      if (pusherIsOpen && shutMatch) {
        // Allow stepping onto the shut tile; interaction phase will destroy both!
        break;
      }

      // Check if any occupant is PUSH (push takes precedence over stop if same entity has both)
      const pushables = occupants.filter(o => hasProp(rules, o, 'push'));
      const blockers = occupants.filter(
        o => !hasProp(rules, o, 'push') && (hasProp(rules, o, 'stop') || hasProp(rules, o, 'shut'))
      );

      if (blockers.length > 0) {
        return { moved: false, pushed: false, opened: false };
      }

      if (pushables.length === 0) {
        // Tile has only passable entities (like flag, water, fire, etc.)
        break;
      }

      // Add pushables to chain and keep checking the next tile
      for (const p of pushables) {
        chain.push(p);
      }
      // If any of the pushed entities is OPEN, it can unlock a SHUT tile ahead
      pusherIsOpen = pushables.some(p => hasProp(rules, p, 'open'));
      // Use the float layer of the open pushable if present
      const openPush = pushables.find(p => hasProp(rules, p, 'open'));
      if (openPush) pusherFloat = isFloating(rules, openPush);

      cx += dx;
      cy += dy;
    }

    // Commit movement
    for (const p of chain) {
      p.x += dx;
      p.y += dy;
    }
    mover.x += dx;
    mover.y += dy;

    return { moved: true, pushed: chain.length > 0, opened: false };
  }

  function applyInteractions(state) {
    const { rules, entities } = state;
    const toRemove = new Set();

    // Group entities by cell
    const cells = new Map();
    for (const e of entities) {
      const k = e.y * state.width + e.x;
      let arr = cells.get(k);
      if (!arr) {
        arr = [];
        cells.set(k, arr);
      }
      arr.push(e);
    }

    for (const group of cells.values()) {
      if (group.length < 2) continue;

      // Split by float layer
      const layers = [
        group.filter(e => !isFloating(rules, e)),
        group.filter(e => isFloating(rules, e))
      ];

      for (const layer of layers) {
        if (layer.length < 2) continue;

        // 1. OPEN + SHUT
        const opens = layer.filter(e => hasProp(rules, e, 'open') && !toRemove.has(e.id));
        const shuts = layer.filter(e => hasProp(rules, e, 'shut') && !toRemove.has(e.id));
        const pairs = Math.min(opens.length, shuts.length);
        for (let i = 0; i < pairs; i++) {
          toRemove.add(opens[i].id);
          toRemove.add(shuts[i].id);
        }

        // 2. SINK + anything else in same layer
        const alive = layer.filter(e => !toRemove.has(e.id));
        const sinks = alive.filter(e => hasProp(rules, e, 'sink'));
        if (sinks.length > 0 && alive.length > 1) {
          // If there's a sink and at least one other entity, destroy all in this layer (standard: 1-to-1 or all)
          const others = alive.filter(e => !hasProp(rules, e, 'sink'));
          if (others.length > 0) {
            toRemove.add(sinks[0].id);
            for (const o of others) toRemove.add(o.id);
          } else if (sinks.length > 1) {
            for (const s of sinks) toRemove.add(s.id);
          }
        }

        // 3. HOT + MELT
        const alive2 = layer.filter(e => !toRemove.has(e.id));
        const hasHot = alive2.some(e => hasProp(rules, e, 'hot'));
        if (hasHot) {
          for (const e of alive2) {
            if (hasProp(rules, e, 'melt')) toRemove.add(e.id);
          }
        }

        // 4. DEFEAT + YOU
        const alive3 = layer.filter(e => !toRemove.has(e.id));
        const hasDefeat = alive3.some(e => hasProp(rules, e, 'defeat'));
        if (hasDefeat) {
          for (const e of alive3) {
            if (hasProp(rules, e, 'you')) toRemove.add(e.id);
          }
        }
      }
    }

    if (toRemove.size > 0) {
      state.entities = state.entities.filter(e => !toRemove.has(e.id));
      return true;
    }
    return false;
  }

  function checkEndState(state) {
    const { rules, entities } = state;
    const yous = entities.filter(e => hasProp(rules, e, 'you'));
    if (yous.length === 0) {
      state.lost = true;
      state.won = false;
      return;
    }
    state.lost = false;

    for (const y of yous) {
      const yf = isFloating(rules, y);
      for (const other of entities) {
        if (other.x === y.x && other.y === y.y && hasProp(rules, other, 'win')) {
          if (isFloating(rules, other) === yf) {
            state.won = true;
            return;
          }
        }
      }
    }
    state.won = false;
  }

  // Execute one turn in direction: 'up' | 'down' | 'left' | 'right' | 'wait'
  function step(state, dirName, saveHistory = true) {
    if (state.won) return false;
    const d = DIRS[dirName];
    if (!d) return false;

    const prevRuleKey = state.rules.ruleStrings.join('|');
    const snapshot = saveHistory ? {
      entities: cloneEntities(state.entities),
      moves: state.moves
    } : null;

    // Record prevX/prevY for smooth slide interpolation
    for (const e of state.entities) {
      e.prevX = e.x;
      e.prevY = e.y;
    }

    const events = new Set();
    let anyMoved = false;

    // 1. Move YOU entities
    if (dirName !== 'wait') {
      const yous = state.entities.filter(e => hasProp(state.rules, e, 'you'));
      // Sort farthest along (dx, dy) first so aligned YOU entities don't block each other
      yous.sort((a, b) => (b.x * d.dx + b.y * d.dy) - (a.x * d.dx + a.y * d.dy));
      for (const y of yous) {
        y.dir = dirName;
        const res = tryMoveEntity(state, y, d.dx, d.dy);
        if (res.moved) {
          anyMoved = true;
          events.add('move');
          if (res.pushed) events.add('push');
        }
      }
    }

    // 2. Move AUTO-MOVE ('move') entities
    const movers = state.entities.filter(e => hasProp(state.rules, e, 'move'));
    if (movers.length > 0) {
      for (const m of movers) {
        const md = DIRS[m.dir] || DIRS.right;
        let res = tryMoveEntity(state, m, md.dx, md.dy);
        if (!res.moved) {
          // Bounce!
          m.dir = OPPOSITE_DIR[m.dir] || 'left';
          const md2 = DIRS[m.dir];
          res = tryMoveEntity(state, m, md2.dx, md2.dy);
        }
        if (res.moved) {
          anyMoved = true;
          events.add('move');
          if (res.pushed) events.add('push');
        }
      }
    }

    // If nothing moved and not wait, don't waste a turn/history entry
    if (!anyMoved && dirName !== 'wait') {
      state.lastEvents = ['bump'];
      return false;
    }

    if (saveHistory && snapshot) {
      state.history.push(snapshot);
      if (state.history.length > 300) state.history.shift();
    }
    state.moves += 1;

    // 3. Re-parse rules
    state.rules = parseRules(state);

    // 4. Noun-is-Noun transformations
    if (applyTransformations(state)) {
      events.add('transform');
      state.rules = parseRules(state);
    }

    // 5. Interactions (open/shut, sink, hot/melt, defeat)
    if (applyInteractions(state)) {
      events.add('destroy');
      // If any text was destroyed, re-parse rules
      state.rules = parseRules(state);
    }

    // 6. Check if rules changed
    const newRuleKey = state.rules.ruleStrings.join('|');
    if (newRuleKey !== prevRuleKey) {
      events.add('rule');
    }

    // 7. Check win / lose
    checkEndState(state);
    if (state.won) events.add('win');
    else if (state.lost) events.add('lose');

    state.lastEvents = Array.from(events);
    return true;
  }

  function undo(state) {
    if (!state.history.length) return false;
    const snap = state.history.pop();
    state.entities = snap.entities;
    state.moves = snap.moves;
    state.rules = parseRules(state);
    checkEndState(state);
    state.lastEvents = ['undo'];
    return true;
  }

  // Compact state hash for BFS solver
  function stateKey(state) {
    const parts = state.entities
      .map(e => `${e.isText ? 'T' : 'O'}:${e.kind}:${e.x},${e.y}${hasProp(state.rules, e, 'move') ? ':' + e.dir : ''}`)
      .sort();
    return parts.join(';');
  }

  const API = {
    NOUNS,
    VERBS,
    PROPS,
    GLYPHS,
    PROP_DESC,
    DIRS,
    createState,
    parseRules,
    hasProp,
    isFloating,
    step,
    undo,
    stateKey
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  } else {
    root.YCFS = API;
  }
})(typeof window !== 'undefined' ? window : this);
