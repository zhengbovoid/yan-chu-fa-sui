// 《言出法随》 — 16 Handcrafted, Solver-Verified Levels across 4 Chapters
// Map legend:
//   '.' = empty
//   Objects:
//     'p' = person (人), 'w' = wall (墙), 'r' = rock (石), 'f' = flag (旗),
//     '~' = water (水), '^' = fire (火), 'c' = ice (冰), 'd' = door (门),
//     'k' = key (钥), 'x' = thorn (刺), 'b' = bamboo (竹)
//   Text tiles (uppercase / symbols):
//     'P' = 人, 'W' = 墙, 'R' = 石, 'F' = 旗, 'A' = 水, 'H' = 火,
//     'C' = 冰, 'D' = 门, 'K' = 钥, 'X' = 刺, 'B' = 竹, 'T' = 字,
//     '=' = 是,
//     'Y' = 你, 'V' = 胜, 'S' = 阻, 'U' = 推, 'N' = 沉, 'E' = 败,
//     'O' = 灼, 'M' = 融, 'G' = 开, 'L' = 闭, 'I' = 浮, 'Z' = 行

(function (root) {
  'use strict';

  const CHAR_MAP = {
    // Objects
    'p': { isText: false, kind: 'person' },
    'w': { isText: false, kind: 'wall' },
    'r': { isText: false, kind: 'rock' },
    'f': { isText: false, kind: 'flag' },
    '~': { isText: false, kind: 'water' },
    '^': { isText: false, kind: 'fire' },
    'c': { isText: false, kind: 'ice' },
    'd': { isText: false, kind: 'door' },
    'k': { isText: false, kind: 'key' },
    'x': { isText: false, kind: 'thorn' },
    'b': { isText: false, kind: 'bamboo' },
    // Noun texts
    'P': { isText: true, kind: 'person' },
    'W': { isText: true, kind: 'wall' },
    'R': { isText: true, kind: 'rock' },
    'F': { isText: true, kind: 'flag' },
    'A': { isText: true, kind: 'water' },
    'H': { isText: true, kind: 'fire' },
    'C': { isText: true, kind: 'ice' },
    'D': { isText: true, kind: 'door' },
    'K': { isText: true, kind: 'key' },
    'X': { isText: true, kind: 'thorn' },
    'B': { isText: true, kind: 'bamboo' },
    'T': { isText: true, kind: 'text' },
    // Verb text
    '=': { isText: true, kind: 'is' },
    // Property texts
    'Y': { isText: true, kind: 'you' },
    'V': { isText: true, kind: 'win' },
    'S': { isText: true, kind: 'stop' },
    'U': { isText: true, kind: 'push' },
    'N': { isText: true, kind: 'sink' },
    'E': { isText: true, kind: 'defeat' },
    'O': { isText: true, kind: 'hot' },
    'M': { isText: true, kind: 'melt' },
    'G': { isText: true, kind: 'open' },
    'L': { isText: true, kind: 'shut' },
    'I': { isText: true, kind: 'float' },
    'Z': { isText: true, kind: 'move' }
  };

  function parseGrid(rows, extras) {
    const height = rows.length;
    const width = rows[0].length;
    const entities = [];
    for (let y = 0; y < height; y++) {
      const row = rows[y];
      if (row.length !== width) {
        throw new Error(`Row ${y} length ${row.length} !== expected width ${width}`);
      }
      for (let x = 0; x < width; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const spec = CHAR_MAP[ch];
        if (!spec) throw new Error(`Unknown map char '${ch}' at (${x},${y})`);
        entities.push({ x, y, isText: spec.isText, kind: spec.kind });
      }
    }
    if (extras) {
      for (const ex of extras) entities.push(ex);
    }
    return { width, height, entities };
  }

  const RAW_LEVELS = [
    // ==================== 第一章 · 初识字律 ====================
    {
      id: 1,
      chapter: '第一章 · 初识字律',
      title: '初窥门径',
      hint: '方向键或滑动移动，推开拦路的石头，走向旌旗。',
      grid: [
        'P=Y.w.F=V',
        '....w....',
        '.p..r..f.',
        '....w....',
        '....w....',
        'W=S.w.R=U'
      ]
    },
    {
      id: 2,
      chapter: '第一章 · 初识字律',
      title: '破壁而出',
      hint: '文字方块本身也可以推动。既然「墙是阻」挡住了路，不妨拆了它。',
      grid: [
        'P=Y..wwwww',
        '.....w...w',
        '.p...w.f.w',
        '..W..w...w',
        '..=..wwwww',
        '..S....F=V'
      ]
    },
    {
      id: 3,
      chapter: '第一章 · 初识字律',
      title: '指石为胜',
      hint: '墙拆不掉，旗也碰不到——但谁规定必须是「旗」才是胜？',
      grid: [
        'W=S..wwwww',
        '.....w...w',
        '.p.R.w.f.w',
        '..r..w...w',
        '.F=V.wwwww',
        '.......P=Y'
      ]
    },
    {
      id: 4,
      chapter: '第一章 · 初识字律',
      title: '借尸还魂',
      hint: '身陷囹圄无路可走？不如把「你」的身份交给墙外的石头。',
      grid: [
        'W=S..w.F=V',
        '.....w....',
        '.P=Y.w..r.',
        '.p...w....',
        '..R..w..f.',
        '.....w....'
      ]
    },

    // ==================== 第二章 · 水火无情 ====================
    {
      id: 5,
      chapter: '第二章 · 水火无情',
      title: '填海造桥',
      hint: '「水是沉」会让落入之物与水同归于尽——用石头把河道填平。',
      grid: [
        'P=Y.w~~w.F=V',
        '....w~~w....',
        '.p.r.~~...f.',
        '...r.~~.....',
        '....w~~w....',
        'R=U.w~~w.A=N'
      ]
    },
    {
      id: 6,
      chapter: '第二章 · 水火无情',
      title: '以字填海',
      hint: '手边没有石头可推，但任何「字」块落入水中，同样能填平河道。',
      grid: [
        'P=Y.w~w.F=V',
        '....w~w....',
        '.p..w~w..f.',
        '..B..~.....',
        '....w~w....',
        'W=S.w~w.A=N'
      ]
    },
    {
      id: 7,
      chapter: '第二章 · 水火无情',
      title: '赴汤蹈火',
      hint: '火虽炽热，但只要你不再「融」，烈火便伤不了你。',
      grid: [
        'H=O.w^w.F=V',
        '....w^w....',
        '.p..w^w..f.',
        '.P=M.^.....',
        '....w^w....',
        'P=Y.w^w.W=S'
      ]
    },
    {
      id: 8,
      chapter: '第二章 · 水火无情',
      title: '以火攻冰',
      hint: '寒冰触之即「败」却遇火即「融」；令「火是推」，借烈火融冰开道。',
      grid: [
        'H=O.wcw.F=V',
        'C=E.wcw.P=Y',
        '.p..wcw..f.',
        '.H.^.c.....',
        '.R=U.cw.C=M',
        '....wcw.W=S'
      ]
    },

    // ==================== 第三章 · 机关妙算 ====================
    {
      id: 9,
      chapter: '第三章 · 机关妙算',
      title: '金锁银钥',
      hint: '「钥是开」遇上「门是闭」，相撞便能开启生路。',
      grid: [
        'D=L.wdw.F=V',
        '....wdw....',
        '.p.k.d...f.',
        '....wdw....',
        'K=G.wdw.K=U',
        'P=Y.wdw.W=S'
      ]
    },
    {
      id: 10,
      chapter: '第三章 · 机关妙算',
      title: '以石代钥',
      hint: '满场并无钥匙，但谁说只有钥匙才能「开」门？',
      grid: [
        'D=L.wdw.F=V',
        '.p..wdw....',
        '.R.r.d...f.',
        '.K=G.dw.P=Y',
        '.....dw.R=U',
        '.....dw.W=S'
      ]
    },
    {
      id: 11,
      chapter: '第三章 · 机关妙算',
      title: '凌波微步',
      hint: '浮于空中便不会触及地面的荆棘；恰好远处的旗帜也正悬于半空。',
      grid: [
        'X=E.wxw.F=V',
        '....wxw.F=I',
        '.p..wxw..f.',
        '.P...x.....',
        '..=I.xw....',
        'P=Y..xw.W=S'
      ]
    },
    {
      id: 12,
      chapter: '第三章 · 机关妙算',
      title: '悬刺而行',
      hint: '这回旗帜落在地面，你若浮空便摸不到旗。换个思路——让荆棘浮起来！',
      grid: [
        'X=E.wxw.F=V',
        '....wxw....',
        '.p..wxw..f.',
        '.X...x.....',
        '..=I.xw....',
        'P=Y..xw.W=S'
      ]
    },

    // ==================== 第四章 · 字即是法 ====================
    {
      id: 13,
      chapter: '第四章 · 字即是法',
      title: '机关傀儡',
      hint: '让石块「行」起来，借它的脚步把墙内孤零零的「旗」推成胜局（可按空格/等待）。',
      grid: [
        'W=S.wwwwwwww',
        '....w......w',
        '.p..wrF..=Vw',
        '.R..wwwwwwww',
        '..=Z......f.',
        'P=Y.........'
      ]
    },
    {
      id: 14,
      chapter: '第四章 · 字即是法',
      title: '点竹成旗',
      hint: '世间本无旗，但若令「竹是旗」，青竹便会化作胜利之旗。',
      grid: [
        'W=S.....F=V',
        '....w.w....',
        '.p.Bw.wb...',
        '....w.w....',
        '..=.F......',
        'P=Y........'
      ]
    },
    {
      id: 15,
      chapter: '第四章 · 字即是法',
      title: '十字心法',
      hint: '全场只有一个「是」字！既要保住「人是你」，又要借同一个「是」拼出「旗是胜」。',
      grid: [
        'W=S...w..',
        '...F..w..',
        '.p.......',
        '..P=Y..f.',
        '....V....',
        '......w..'
      ]
    },
    {
      id: 16,
      chapter: '第四章 · 字即是法',
      title: '言出法随',
      hint: '终章：化身为「字」，令满盘文字皆随你而动，直取墙外之旗！',
      grid: [
        'W=S...w..F=V',
        '......w.....',
        '.P=Y..w...B.',
        '.p....w.....',
        '..T...w...f.',
        '......w.....'
      ]
    },

    // ==================== 中级 · 第五章 · 奇谋巧思 ====================
    {
      id: 17,
      tier: '中级',
      chapter: '第五章 · 奇谋巧思',
      title: '推则难登',
      hint: '石头既「推」又「胜」时，你只会推走它而踏不上去。先借「石是推」推石进屋改出「石是胜」，再回身拆掉「石是推」！',
      grid: [
        'W=S..wwwww',
        '.R=U.w...w',
        '.p...r...w',
        '.....wR..w',
        '.....wF=Vw',
        'P=Y..w...w',
        '.....wwwww'
      ]
    },
    {
      id: 18,
      tier: '中级',
      chapter: '第五章 · 奇谋巧思',
      title: '双影错位',
      hint: '「人」与「石」同为你所控！左侧推「旗」成律的同时，要利用墙面错位避免右侧的石头撞上荆棘。',
      grid: [
        'W=S..w.X=E',
        'P=Y..w.xxx',
        '.p.F.w.r.x',
        '...=.w...x',
        'R=YVw..xf.',
        '.....w....'
      ]
    },
    {
      id: 19,
      tier: '中级',
      chapter: '第五章 · 奇谋巧思',
      title: '一字两用',
      hint: '场中只有一个自由的「是」字：先拼「水是竹」化天堑为青竹，再把「是」挪下去拼「旗是胜」。',
      grid: [
        'P=Y..w~~w..f',
        '.....w~~w...',
        '.p.A..~~....',
        '..=.B.~~....',
        '.F.V.w~~w...',
        'W=S..w~~wA=N'
      ]
    },
    {
      id: 20,
      tier: '中级',
      chapter: '第五章 · 奇谋巧思',
      title: '水火交替',
      hint: '先用「石是推」以石填水，再把「推」字让给「火」，借烈火融冰破关。',
      grid: [
        'H=O.w~cw.F=V',
        'C=E.w~cw.C=M',
        '.p.r.~c...f.',
        '.^..w~cw....',
        '.H.R=Ucw.A=N',
        'P=Y.w~cw.W=S'
      ]
    },

    // ==================== 中级 · 第六章 · 移花接木 ====================
    {
      id: 21,
      tier: '中级',
      chapter: '第六章 · 移花接木',
      title: '分身破门',
      hint: '独自「人是开」撞门会同归于尽。先拼「竹是人」化出分身，再把「是」挪下去拼「人是开」，献祭一具分身破门！',
      grid: [
        'D=L.wdw.F=V',
        'P=Y.wdw....',
        '.p.b.d...f.',
        '.B.=Pdw....',
        '..P.Gdw....',
        '....wdw.W=S'
      ]
    },
    {
      id: 22,
      tier: '中级',
      chapter: '第六章 · 移花接木',
      title: '凌空渡字',
      hint: '直接把「旗」推入水会沉没。先拼「字是浮」让文字浮于水面，再用石头把「旗」顶过河并顺势填平河道！',
      grid: [
        'P=Y..w~w....',
        'R=U..w~w..f.',
        '.p.r.F~.=V..',
        '.T...w~w....',
        '...=Iw~w.A=N',
        'W=S..w~w....'
      ]
    },
    {
      id: 23,
      tier: '中级',
      chapter: '第六章 · 移花接木',
      title: '反弹机关',
      hint: '石块初始面朝右方，令「石是行」后它会撞墙折返，反手将钥匙推向大门（可按等待）。',
      grid: [
        'W=S..wwwwwww',
        'D=L..w.....w',
        '.p...df.k.rw',
        '.R...wwwwwww',
        '...=Z.K=GK=U',
        'P=Y...F=V...'
      ]
    },
    {
      id: 24,
      tier: '中级',
      chapter: '第六章 · 移花接木',
      title: '守本归真',
      hint: '「石是石」锁住了石头的本相。先借石头填海过河，登岸后再打破「石是石」，让余石瞬间化旗！',
      grid: [
        'R=F.w~w.F=V',
        'R=U.w~w..r.',
        '.p.r.~..R=R',
        '....w~w....',
        'P=Y.w~w.A=N',
        'W=S.w~w....'
      ]
    },

    // ==================== 高级 · 第七章 · 乾坤颠倒 ====================
    {
      id: 25,
      tier: '高级',
      chapter: '第七章 · 乾坤颠倒',
      title: '化水为墙',
      hint: '大河太宽且无石可填？先拼「水是墙」将整片水域凝为石墙，再回头拆掉「墙是阻」，穿墙而过！',
      grid: [
        'P=Y..w~~w.F=V',
        '.....w~~w....',
        '.p.AW.~~...f.',
        '...=.w~~w....',
        '.W=S.w~~w....',
        '.....w~~w.A=N'
      ]
    },
    {
      id: 26,
      tier: '高级',
      chapter: '第七章 · 乾坤颠倒',
      title: '借一还二',
      hint: '石头既「阻」且全场只有一个「是」字！先借「人是你」的「是」字竖拼「石是推」推开拦路石，再回来换上「旗是胜」！',
      grid: [
        '....w...w..',
        '.FR.w...w..',
        'p...r...w.f',
        '.P=Y....r..',
        '.VU.w...w..',
        'W=S.wR=Sw..'
      ]
    },
    {
      id: 27,
      tier: '高级',
      chapter: '第七章 · 乾坤颠倒',
      title: '吾即胜局',
      hint: '墙外旌旗永不可及——先令「火是推」融冰开道，再把「胜」字推到「人是你」的「是」字下方拼出「人是胜」，你自身便是胜利！',
      grid: [
        'H=O.wcw.wwww',
        'C=E.wcw.wf.w',
        '.p..wcw.wwww',
        '.H.^.c...C=M',
        '.R=U.c.V.P.w',
        '....wc..P=Yw',
        'W=S.wc.....w'
      ]
    },
    {
      id: 28,
      tier: '高级',
      chapter: '第七章 · 乾坤颠倒',
      title: '阴阳两隔',
      hint: '先令「刺是浮」从荆棘下方穿到中岛；中岛前方烈火接地、旌旗悬空，再拼「人是浮」御风越火摘旗！',
      grid: [
        'X=E.wxw...w^w...',
        'H=O.wxw...w^wF=V',
        '.p...x....^..f..',
        '.X..wxw.P.w^wF=I',
        '..=Iwxw.=Iw^wP=M',
        'P=Y.wxw...w^wW=S'
      ]
    },

    // ==================== 高级 · 第八章 · 大道至简 ====================
    {
      id: 29,
      tier: '高级',
      chapter: '第八章 · 大道至简',
      title: '化石为字',
      hint: '密室里一块石头紧挨着「=胜」！先拼「石是字」隔空将密室之石变为「石」字激活「石是胜」，再拆律拼「竹是石」，化竹为石登顶！',
      grid: [
        'W=S.wwwwww',
        '....wr=V.w',
        '.p.Rwwwwww',
        '..=.T..B..',
        '....b..R..',
        'P=Y.......'
      ]
    },
    {
      id: 30,
      tier: '高级',
      chapter: '第八章 · 大道至简',
      title: '众字成阵',
      hint: '化身为「字」后满盘文字齐步同行，小心别让「字是你」或「旗是胜」撞墙散架，绕过重重障壁直取旌旗！',
      grid: [
        'W=S..w...F=V',
        '.....w.w....',
        '.P=Y.w...w..',
        '.p...w.B..w.',
        '..T..w..w..f',
        '.....w......'
      ]
    },
    {
      id: 31,
      tier: '高级',
      chapter: '第八章 · 大道至简',
      title: '破锁渡川',
      hint: '既要填河又要开锁，但只有一块石头！先拼「竹是石」化竹为石造出第二块石头，再借「石是开」过河破门。',
      grid: [
        'D=L..w~wdw.F=V',
        'A=N..w~wdw.R=U',
        '.prb..~.d...f.',
        '.B..=R~.dw.P=Y',
        '.R=G.w~wdw.W=S',
        '.....w~wdw....'
      ]
    },
    {
      id: 32,
      tier: '高级',
      chapter: '第八章 · 大道至简',
      title: '大道至简',
      hint: '终极试炼：令「字是浮」，用石头把「胜」字顶过天堑并顺手填河；再登岸借「人是你」的「是」字，成就「人是胜」！',
      grid: [
        'W=S..w~w.....',
        'A=N..w~w..P..',
        '.p.r.V~..P=Y.',
        '.T...w~w.....',
        '...=Iw~w..R=U',
        '.....w~w.....'
      ]
    }
  ];

  const LEVELS = RAW_LEVELS.map(lvl => {
    const parsed = parseGrid(lvl.grid, lvl.extras);
    return {
      id: lvl.id,
      tier: lvl.tier || '初级',
      chapter: lvl.chapter,
      title: lvl.title,
      hint: lvl.hint,
      width: parsed.width,
      height: parsed.height,
      entities: parsed.entities
    };
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { LEVELS };
  } else {
    root.YCFS_LEVELS = LEVELS;
  }
})(typeof window !== 'undefined' ? window : this);
