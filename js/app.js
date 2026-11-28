// 《言出法随》 Game Controller & UI Binding

(function () {
  'use strict';

  const E = window.YCFS;
  const LEVELS = window.YCFS_LEVELS;
  const SFX = window.YCFS_AUDIO;
  const Renderer = window.YCFS_Renderer;

  const STORAGE_KEY = 'ycfs_progress_v1';

  let progress = { solved: {}, lastLevel: 0 };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        progress.solved = parsed.solved || {};
        progress.lastLevel = Number(parsed.lastLevel) || 0;
      }
    }
  } catch (e) {}

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (e) {}
  }

  // DOM elements
  const canvas = document.getElementById('gameCanvas');
  const levelNumEl = document.getElementById('levelNum');
  const levelTitleEl = document.getElementById('levelTitle');
  const chapterTagEl = document.getElementById('chapterTag');
  const movesEl = document.getElementById('movesCount');
  const activeRulesEl = document.getElementById('activeRules');
  const hintBoxEl = document.getElementById('hintBox');
  const lostBannerEl = document.getElementById('lostBanner');
  const winModalEl = document.getElementById('winModal');
  const winMovesEl = document.getElementById('winMoves');
  const winTitleEl = document.getElementById('winTitle');
  const nextLevelBtn = document.getElementById('nextLevelBtn');
  const replayBtn = document.getElementById('replayBtn');
  const levelModalEl = document.getElementById('levelModal');
  const levelGridEl = document.getElementById('levelGrid');
  const helpModalEl = document.getElementById('helpModal');
  const glossaryListEl = document.getElementById('glossaryList');
  const muteBtn = document.getElementById('muteBtn');
  const undoBtn = document.getElementById('undoBtn');
  const restartBtn = document.getElementById('restartBtn');
  const waitBtn = document.getElementById('waitBtn');
  const hintBtn = document.getElementById('hintBtn');
  const levelsBtn = document.getElementById('levelsBtn');
  const helpBtn = document.getElementById('helpBtn');
  const prevBtn = document.getElementById('prevLevelBtn');
  const nextBtn = document.getElementById('nextLevelNavBtn');

  const renderer = new Renderer(canvas);
  let currentIdx = Math.max(0, Math.min(LEVELS.length - 1, progress.lastLevel));
  let state = null;
  let hintVisible = false;

  function loadLevel(idx) {
    currentIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    progress.lastLevel = currentIdx;
    saveProgress();

    const lvl = LEVELS[currentIdx];
    state = E.createState(lvl);
    hintVisible = false;
    hintBoxEl.hidden = true;
    hintBoxEl.textContent = `锦囊：${lvl.hint}`;
    winModalEl.hidden = true;

    levelNumEl.textContent = `${lvl.id} / ${LEVELS.length}`;
    levelTitleEl.textContent = lvl.title;
    chapterTagEl.textContent = `${lvl.tier} · ${lvl.chapter}`;

    prevBtn.disabled = currentIdx === 0;
    nextBtn.disabled = currentIdx === LEVELS.length - 1;

    renderer.setState(state, false);
    updateHUD();
  }

  function updateHUD() {
    movesEl.textContent = state.moves;
    undoBtn.disabled = state.history.length === 0;

    // Render active rules pills
    activeRulesEl.innerHTML = '';
    if (state.rules.ruleStrings.length === 0) {
      const span = document.createElement('span');
      span.className = 'rule-pill muted';
      span.textContent = '暂无生效字律';
      activeRulesEl.appendChild(span);
    } else {
      for (const r of state.rules.ruleStrings) {
        const span = document.createElement('span');
        span.className = 'rule-pill';
        span.textContent = r;
        activeRulesEl.appendChild(span);
      }
    }

    // Show/hide soft-loss banner
    lostBannerEl.hidden = !state.lost;

    // Show/hide wait button highlight if any 'move' rule exists
    const hasMoveRule = Object.values(state.rules.props).some(s => s.has('move'));
    waitBtn.classList.toggle('highlight', hasMoveRule);
  }

  function handleAction(dir) {
    if (!state) return;
    if (!levelModalEl.hidden || !helpModalEl.hidden) return;
    if (state.won) return;

    const ok = E.step(state, dir, true);
    SFX.playEvents(state.lastEvents);
    if (ok) {
      renderer.setState(state, true);
      updateHUD();
      if (state.won) {
        onWin();
      }
    }
  }

  function handleUndo() {
    if (!state || !state.history.length) return;
    winModalEl.hidden = true;
    if (E.undo(state)) {
      SFX.undo();
      renderer.setState(state, false);
      updateHUD();
    }
  }

  function handleRestart() {
    if (!state) return;
    SFX.undo();
    loadLevel(currentIdx);
  }

  function onWin() {
    const lvl = LEVELS[currentIdx];
    const prevBest = progress.solved[lvl.id];
    if (!prevBest || state.moves < prevBest) {
      progress.solved[lvl.id] = state.moves;
    }
    saveProgress();

    winTitleEl.textContent = `第 ${lvl.id} 关 · ${lvl.title}`;
    winMovesEl.textContent = `步数 ${state.moves} · 最佳 ${progress.solved[lvl.id]}`;
    nextLevelBtn.textContent = currentIdx < LEVELS.length - 1 ? '下一关 →' : '通关全卷！回选关';

    setTimeout(() => {
      winModalEl.hidden = false;
    }, 340);
  }

  // Keyboard controls
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key === 'Escape') {
      levelModalEl.hidden = true;
      helpModalEl.hidden = true;
      return;
    }

    if (!winModalEl.hidden) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        goNextAfterWin();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowUp': case 'w': case 'W':
        e.preventDefault(); handleAction('up'); break;
      case 'ArrowDown': case 's': case 'S':
        e.preventDefault(); handleAction('down'); break;
      case 'ArrowLeft': case 'a': case 'A':
        e.preventDefault(); handleAction('left'); break;
      case 'ArrowRight': case 'd': case 'D':
        e.preventDefault(); handleAction('right'); break;
      case ' ':
        e.preventDefault(); handleAction('wait'); break;
      case 'z': case 'Z': case 'Backspace':
        e.preventDefault(); handleUndo(); break;
      case 'r': case 'R':
        e.preventDefault(); handleRestart(); break;
    }
  });

  // Touch swipe controls on board
  let touchStartX = 0;
  let touchStartY = 0;
  let touchMoved = false;
  const SWIPE_THRESHOLD = 26;

  canvas.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    touchMoved = false;
  }, { passive: true });

  canvas.addEventListener('touchmove', (e) => {
    if (e.touches.length !== 1 || touchMoved) return;
    const dx = e.touches[0].clientX - touchStartX;
    const dy = e.touches[0].clientY - touchStartY;
    if (Math.abs(dx) < SWIPE_THRESHOLD && Math.abs(dy) < SWIPE_THRESHOLD) return;
    touchMoved = true;
    if (Math.abs(dx) > Math.abs(dy)) {
      handleAction(dx > 0 ? 'right' : 'left');
    } else {
      handleAction(dy > 0 ? 'down' : 'up');
    }
  }, { passive: true });

  // D-Pad buttons (with touchstart for snappy mobile feel)
  document.querySelectorAll('[data-dir]').forEach(btn => {
    const dir = btn.getAttribute('data-dir');
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      handleAction(dir);
    });
  });

  // Toolbar buttons
  undoBtn.addEventListener('click', handleUndo);
  restartBtn.addEventListener('click', handleRestart);
  waitBtn.addEventListener('click', () => handleAction('wait'));
  hintBtn.addEventListener('click', () => {
    hintVisible = !hintVisible;
    hintBoxEl.hidden = !hintVisible;
  });
  prevBtn.addEventListener('click', () => { if (currentIdx > 0) loadLevel(currentIdx - 1); });
  nextBtn.addEventListener('click', () => { if (currentIdx < LEVELS.length - 1) loadLevel(currentIdx + 1); });

  function updateMuteBtn() {
    muteBtn.textContent = SFX.isMuted() ? '静音' : '音效';
    muteBtn.classList.toggle('muted', SFX.isMuted());
  }
  muteBtn.addEventListener('click', () => {
    SFX.toggleMute();
    updateMuteBtn();
  });
  updateMuteBtn();

  function goNextAfterWin() {
    winModalEl.hidden = true;
    if (currentIdx < LEVELS.length - 1) {
      loadLevel(currentIdx + 1);
    } else {
      openLevelModal();
    }
  }
  nextLevelBtn.addEventListener('click', goNextAfterWin);
  replayBtn.addEventListener('click', () => {
    winModalEl.hidden = true;
    loadLevel(currentIdx);
  });

  // Level Select Modal with 3-tier tabs (初级 / 中级 / 高级)
  let selectedTier = null;

  function openLevelModal(tierOverride) {
    selectedTier = tierOverride || LEVELS[currentIdx].tier || '初级';
    renderLevelModal();
    levelModalEl.hidden = false;
  }

  function renderLevelModal() {
    const tiers = ['初级', '中级', '高级'];
    const tabsEl = document.getElementById('tierTabs');
    tabsEl.innerHTML = '';

    for (const tier of tiers) {
      const tierLevels = LEVELS.filter(l => l.tier === tier);
      const solvedCount = tierLevels.filter(l => progress.solved[l.id]).length;
      const tab = document.createElement('button');
      tab.className = 'tier-tab' + (tier === selectedTier ? ' active' : '');
      tab.innerHTML = `${tier} <span class="tier-count">${solvedCount}/${tierLevels.length}</span>`;
      tab.addEventListener('click', () => {
        selectedTier = tier;
        renderLevelModal();
      });
      tabsEl.appendChild(tab);
    }

    levelGridEl.innerHTML = '';
    let lastChapter = '';
    LEVELS.forEach((lvl, idx) => {
      if (lvl.tier !== selectedTier) return;
      if (lvl.chapter !== lastChapter) {
        lastChapter = lvl.chapter;
        const h = document.createElement('div');
        h.className = 'chapter-heading';
        h.textContent = lvl.chapter;
        levelGridEl.appendChild(h);
      }
      const btn = document.createElement('button');
      btn.className = 'level-card';
      if (idx === currentIdx) btn.classList.add('current');
      const best = progress.solved[lvl.id];
      if (best) btn.classList.add('solved');
      btn.innerHTML = `
        <span class="lc-num">第 ${lvl.id} 关</span>
        <span class="lc-title">${lvl.title}</span>
        <span class="lc-meta">${best ? `✓ ${best}步` : '未破'}</span>
      `;
      btn.addEventListener('click', () => {
        levelModalEl.hidden = true;
        loadLevel(idx);
      });
      levelGridEl.appendChild(btn);
    });
  }

  levelsBtn.addEventListener('click', () => openLevelModal());
  document.getElementById('closeLevelModal').addEventListener('click', () => {
    levelModalEl.hidden = true;
  });

  // Help / Glossary Modal
  function populateGlossary() {
    glossaryListEl.innerHTML = '';
    for (const prop of E.PROPS) {
      const li = document.createElement('div');
      li.className = 'glossary-item';
      const [char, desc] = E.PROP_DESC[prop].split('：');
      li.innerHTML = `<span class="seal-mini">${char}</span><span class="gloss-desc">${desc}</span>`;
      glossaryListEl.appendChild(li);
    }
  }
  populateGlossary();

  helpBtn.addEventListener('click', () => { helpModalEl.hidden = false; });
  document.getElementById('closeHelpModal').addEventListener('click', () => {
    helpModalEl.hidden = true;
  });

  // Close modals on backdrop click
  [levelModalEl, helpModalEl].forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.hidden = true;
    });
  });

  // Responsive resize
  window.addEventListener('resize', () => renderer.resize());

  // Boot!
  loadLevel(currentIdx);
  renderer.start();

  // Register Service Worker for PWA
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();
