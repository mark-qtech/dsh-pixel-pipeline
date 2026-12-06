'use strict';
// 主题：🏯 修仙宗门（仙侠 · 黄昏云海 · 青松浮岛 · 朱漆玉阶）
// 每一轮对话都是一次修炼：练气 → 筑基 → 金丹 → 元婴 → … → 渡劫飞升
(() => {
  const Art = window.PixelArt, A = Art.api;
  const { W, H, RW, RH, MX, TOP_Y, BOT_Y, WALK_TOP, WALK_BOT, X_LADDER, X_TUBE, P, STAGES } = A;
  const { R, hash, spawn, burst, addMeteor, boostSpecial } = A;

  // ---------------- 调色板 ----------------
  const C = {
    ver: '#b8322a', ver2: '#7e1f1c', ver3: '#e0563f',
    gold: '#e8b33a', gold2: '#a8761e', gold3: '#ffe08a',
    jade: '#3fae8c', jade2: '#1f6e5a', jade3: '#8ff0cf',
    ink: '#231a2a', paper: '#f1e4c3', paper2: '#d8c49a', fu: '#f2d25a',
    wood: '#5a3524', wood2: '#3e2318', wood3: '#7d4a30',
    stone: '#6a6f80', stone2: '#4b4f5e', stone3: '#8f95a6',
    cl: '#f1e6f2', cl2: '#cdb8d8', cl3: '#a48cb8',
    bronze: '#8a6a3a', bronze2: '#5e4524', bronze3: '#c79a4e',
    hair: '#1b1424', crane: '#f7f2e6',
  };
  const EL = ['#ffd85a', '#4fd36b', '#3fa8ff', '#ff5a3c', '#c08a4a']; // 金木水火土五行灵根
  const DUSK = ['#2a1d4a', '#3d2358', '#562a63', '#743466', '#954063', '#b8505e', '#d8685a', '#ee8a5c', '#f8b46c'];
  const NIGHT = ['#0f0f2a', '#16163a', '#1e1b48', '#2a2056', '#3a2662', '#4d2d6a', '#64346e', '#7e3e70'];

  // 彩蛋状态
  let bellSw = 0, flyer = null, flyCount = 0;
  const pills = [];

  // ---------------- 共用绘制小件 ----------------
  const withAlpha = (a, fn) => { const g = A.ctx(), ga = g.globalAlpha; g.globalAlpha = ga * a; fn(); g.globalAlpha = ga; };
  const mod = (v, m) => ((v % m) + m) % m;
  function sky(x, y, w, h, bands) {
    const n = bands.length, bh = h / n;
    for (let i = 0; i < n; i++) {
      const y0 = Math.round(y + i * bh), y1 = Math.round(y + (i + 1) * bh);
      R(x, y0, w, y1 - y0, bands[i]);
      if (i < n - 1) for (let dx = (i % 2) * 2; dx < w; dx += 4) R(x + dx, y1 - 1, 2, 1, bands[i + 1]);
    }
  }
  function disc(cx, cy, r, col) {
    for (let dy = -r; dy < r; dy += 2) { const hw = Math.round(Math.sqrt(Math.max(0, r * r - (dy + 1) * (dy + 1)))); R(cx - hw, cy + dy, hw * 2, 2, col); }
  }
  function peaks(x0, w, gy, amp, col, seed) {
    for (let i = 0; i < w; i += 2) {
      const v = 0.7 * Math.pow(1 - Math.abs(Math.cos((i + seed * 13) * 0.038)), 1.6) + 0.3 * (1 - Math.abs(Math.cos((i + seed * 5) * 0.11)));
      const h = Math.max(2, Math.round(amp * v)); R(x0 + i, gy - h, 2, h, col);
    }
  }
  function cloud(x, y, w, c1, c2) {
    R(x, y + 4, w, 5, c1); R(x + 3, y + 1, Math.round(w * 0.42), 4, c1); R(x + Math.round(w * 0.38), y - 1, Math.round(w * 0.4), 5, c1);
    R(x + 2, y + 9, w - 4, 2, c2);
  }
  function beam(x, y, w) { // 青绿彩画梁枋
    R(x, y, w, 12, '#1e3a46'); R(x, y + 12, w, 2, C.gold2); R(x, y + 14, w, 1, '#00000055');
    for (let i = 4; i < w - 10; i += 20) { R(x + i, y + 3, 12, 6, '#2f7d6b'); R(x + i + 3, y + 5, 6, 2, C.jade3); R(x + i + 14, y + 4, 3, 4, C.ver); }
  }
  function hallWall(s, base, dark, wains) {
    R(s.x, s.y, s.w, 132, base); beam(s.x, s.y, s.w);
    R(s.x, s.y + 60, s.w, 1, dark);
    R(s.x, s.y + 104, s.w, 28, wains); R(s.x, s.y + 104, s.w, 2, C.gold2);
    for (let i = 6; i < s.w; i += 12) R(s.x + i, s.y + 108, 1, 22, dark);
  }
  function woodFloor(s, a, b, trim) {
    const fy = s.y + 132; R(s.x, fy, s.w, 28, a); R(s.x, fy, s.w, 3, trim);
    for (let r = 0; r < 3; r++) { R(s.x, fy + 11 + r * 8, s.w, 1, b); for (let px = (r % 2) * 18 + 6; px < s.w; px += 36) R(s.x + px, fy + 3 + r * 8, 1, 8, b); }
  }
  function stoneFloor(s, a, b, trim) {
    const fy = s.y + 132; R(s.x, fy, s.w, 28, a); R(s.x, fy, s.w, 3, trim);
    for (let r = 0; r < 2; r++) { R(s.x, fy + 14 + r * 12, s.w, 1, b); for (let px = (r % 2) * 13; px < s.w; px += 26) R(s.x + px, fy + 3 + r * 12, 1, 12, b); }
    R(s.x, fy + 4, s.w, 4, '#ffffff0c');
  }
  function lattice(x, y, w, h, t) { // 棂花窗（窗外是黄昏远山）
    R(x - 3, y - 3, w + 6, h + 6, C.wood2); sky(x, y, w, h, [DUSK[2], DUSK[4], DUSK[6], DUSK[7]]);
    peaks(x, w, y + h, h * 0.45, '#4f2a5c', x * 0.1);
    for (let i = 5; i < w; i += 7) R(x + i, y, 1, h, C.wood3);
    for (let j = 6; j < h; j += 8) R(x, y + j, w, 1, C.wood3);
    R(x - 4, y + h + 2, w + 8, 3, C.wood3);
  }
  function lantern(x, y, t, glow) { // 宫灯
    const sw = Math.round(Math.sin(t * 2 + x) * 1);
    R(x + sw, y, 1, 8, C.gold2); R(x - 4 + sw, y + 8, 10, 2, C.gold); R(x - 5 + sw, y + 10, 12, 10, C.ver); R(x - 3 + sw, y + 11, 8, 8, C.ver3);
    R(x - 4 + sw, y + 20, 10, 2, C.gold); R(x + sw, y + 22, 2, 5, C.ver); R(x - 1 + sw, y + 13, 4, 3, C.gold3);
    if (glow) withAlpha(0.13, () => R(x - 16, y + 4, 34, 28, C.gold));
  }
  function pinePad(x, y, w) { R(x, y, w, 5, '#1f4a3a'); R(x + 2, y - 2, w - 4, 2, '#2f6b4f'); R(x + 4, y - 3, w - 8, 1, '#3f8a62'); R(x + 1, y + 5, w - 2, 1, '#173528'); }
  function pill(x, y, t) { // 金丹（带光晕）
    withAlpha(0.28 + 0.12 * Math.sin(t * 8), () => disc(x, y, 7, C.gold3));
    R(x - 3, y - 3, 6, 6, C.gold); R(x - 2, y - 4, 4, 1, C.gold); R(x - 2, y + 3, 4, 1, C.gold2); R(x - 2, y - 2, 2, 2, P.wh);
  }
  function rolledScroll(x, y, w, col, end) { R(x, y, w, 4, col); R(x - 2, y, 2, 4, end); R(x + w, y, 2, 4, end); R(x, y + 3, w, 1, '#00000030'); }
  function crane(x, y, t, d, col) { // 纸鹤
    const up = Math.floor(t * 10 + x) % 2;
    R(x - 4, y + 3, 8, 2, C.crane); R(d > 0 ? x + 3 : x - 5, y + 1, 2, 3, C.crane); R(d > 0 ? x + 5 : x - 6, y + 1, 1, 1, C.ver);
    R(d > 0 ? x - 6 : x + 4, y + 2, 2, 2, C.crane);
    if (up) R(x - 2, y - 2, 4, 5, '#ffffff'); else R(x - 2, y + 5, 4, 3, '#e8e0cc');
    if (col) R(x - 1, y + 4, 3, 1, col);
  }
  function sword(x, y, dir) { // 飞剑（朝 dir 方向飞）
    if (dir > 0) { R(x - 3, y - 1, 3, 4, C.gold); R(x, y, 10, 2, '#e6eeff'); R(x + 10, y, 2, 1, P.wh); R(x - 5, y + 1, 2, 3, C.ver); }
    else { R(x + 9, y - 1, 3, 4, C.gold); R(x - 1, y, 10, 2, '#e6eeff'); R(x - 3, y, 2, 1, P.wh); R(x + 12, y + 1, 2, 3, C.ver); }
  }

  function drawHat(style, x, y, col) {
    const hy = y - 1; // 发顶
    if (style === 0) { R(x + 2, hy - 4, 4, 4, C.hair); R(x - 1, hy - 3, 10, 1, C.jade3); R(x + 8, hy - 4, 2, 2, C.jade); }          // 发髻 + 玉簪
    else if (style === 1) { R(x + 2, hy - 3, 4, 3, C.hair); R(x + 1, hy - 4, 6, 3, C.gold); R(x + 3, hy - 6, 2, 2, C.gold3); R(x + 3, hy - 3, 2, 1, C.jade3); } // 金玉冠
    else if (style === 2) { R(x - 4, hy, 16, 2, '#c9a35a'); R(x - 1, hy - 2, 10, 2, '#d8b46a'); R(x + 2, hy - 4, 4, 2, '#e3c27a'); R(x - 4, hy + 1, 16, 1, '#8a6a3a'); R(x + 3, hy - 5, 2, 1, col); } // 斗笠游侠
    else if (style === 3) { R(x, hy - 4, 8, 4, P.k2); R(x + 1, hy - 3, 6, 1, col); R(x + 3, hy - 5, 2, 1, C.jade3); }            // 道冠
    else if (style === 4) { R(x - 1, hy + 1, 10, 1, col); R(x + 8, hy + 1, 3, 1, col); R(x + 10, hy + 2, 1, 3, col); R(x - 2, hy + 2, 2, 9, C.hair); } // 抹额长发
    else { R(x + 1, hy - 3, 6, 3, C.gold); R(x, hy - 2, 1, 2, C.gold); R(x + 7, hy - 2, 1, 2, C.gold); R(x + 3, hy - 5, 2, 2, C.gold3); R(x + 3, hy - 2, 2, 1, C.ver); } // 莲花冠
  }

  const sitOff = (s, t) => 3 - Math.round((Math.sin(t * 2 + s.born / 300) + 1) * 1.5);
  const isSitting = s => s.stage === 7 && s.status === 'idle' && !s.walking && s.mode !== 'climb' && s.mode !== 'tube';

  Art.registerTheme({
    id: 'xianxia', label: '🏯 修仙宗门',
    places: ['山门接引殿', '问心测灵台', '藏经阁', '九转丹房', '炼器坊', '飞书传音阁', '宗门宝库', '云海打坐崖'],
    descs: [
      '外门弟子递交任务玉简！点宗门告示榜看今日战报，点山门古钟敲钟祈福',
      '测灵石检测灵根、核验法旨格式，问心无愧方可入门修炼',
      '翻阅藏经阁万卷经书；灵气（上下文）过满时乾坤袋把千卷经书浓缩成一颗丹',
      '九转丹炉闭关悟道生成 Token；429 天道限流则炸炉冒黑烟；点丹炉蹦仙丹',
      '炼器坊分台作业：符箓阵盘(bash) / 召唤分身门(子代理) / 玉简(读) / 锻器砧(改) / 观天镜(查)',
      '提笔书写传音符，纸鹤衔着答复飞出月洞窗',
      '收功入库：功德簿记账、灵石归仓、元宝铭刻今日修为',
      '云海打坐崖：闭关品茶赏月；点茶盏顿悟、点夜空看师兄御剑飞行',
    ],
    mascot: { name: '🐼 灵宠滚滚', kbMsg: '🎋 滚滚爬上接引台啃竹简!', petMsgs: ['♥ 嘤嘤嘤~', '🎋 再赏根灵竹', '🐼 本座乃上古食铁兽'], sound: 'poke' },
    quips: {
      loop: ['🌀 走火入魔了!', '🌀 心魔又来了…', '🌀 再闭关一次就好', '🌀 道心不稳，重修!'],
      retry: ['⚡ 炸炉了! 重新起火', '⏳ 天道限流，排队渡劫中…'],
      compact: ['💊 千卷经书炼成一颗丹', '🗜 斩去三尸，只留精华'],
      abort: ['🛑 掌门喝止! 收功!', '🛑 好好好不炼了!'],
      poke: ['🧘 闭关中勿扰', '😤 打断施法会走火入魔的!', '🍵 道友莫急，丹快成了'],
      done: ['☁ 渡劫成功，飞升!', '🎉 金丹大成! 全绿通过'],
      wait: ['📜 请掌门批示', '⏳ 掌门还在闭关吗?'],
      idleA: '🍵 打坐品灵茶', idleB: '🌙 崖边赏月悟道',
      subDeliver: '💊 分身带丹药归来!', subRecv: '👍 本尊收到，炼化!',
      meet: [['🙏 道友请留步', '🙏 道友好'], ['🤝 久仰久仰', '🙇 不敢不敢'], ['⚔ 切磋一下?', '🏃 改日改日'], ['💊 借颗丹药', '💊 记得还我']],
      meet429: [['😵 道友也被天道限流了？', '⚡ 天劫排队中…'], ['⛈ 雷劫又延迟了', '🤝 同是天涯渡劫人']],
      chat: [['🌙 今晚月色真美', '🍵 来，喝茶悟道'], ['🐼 滚滚又偷吃灵竹', '😂 那可是镇宗神兽'], ['🗡 师兄御剑超速了', '📸 被天道拍到了']],
      salute: ['🙇 师尊，弟子去去就回!', '🙇 谨遵法旨!'],
    },
    weatherNames: { calm: '🌙 云海静月', busy: '🌫 烟雨蒙蒙', storm: '⚡ 天劫降临', rainbow: '🌈 霞光祥瑞' },
    bgm: { bpm: 72, lead: 'triangle', bass: 'sine', root: 62, scale: [0, 2, 4, 7, 9],
      melody: [4, null, 3, 4, 2, null, null, null, 1, null, 2, 3, 2, null, 0, null, 2, null, 3, null, 4, 5, 4, null, 3, null, 2, 1, 0, null, null, null],
      bassLine: [0, -3, -2, 0] },
    hotspots: [
      { id: 'board', x: STAGES[0].x + 42, y: STAGES[0].y + 22, w: 56, h: 42, report: true },
      { id: 'bell', x: STAGES[0].x + 115, y: STAGES[0].y + 42, w: 22, h: 22, sound: 'done',
        hit() { bellSw = 1; burst(STAGES[0].x + 126, STAGES[0].y + 56, C.gold3, 14, 20);
          return '<b>🔔 山门古钟</b>当——！钟声响彻九霄，全宗弟子道心稳固，Bug 退散！'; } },
      { id: 'furnace', x: STAGES[3].x + 32, y: STAGES[3].y + 58, w: 60, h: 70, sound: 'portal',
        hit() { const s = STAGES[3]; pills.push({ x: s.x + 62, y: s.y + 62, vx: (Math.random() - 0.5) * 1.8, vy: -3.3, life: 62 });
          burst(s.x + 62, s.y + 64, C.gold, 12, 50); return '<b>⚱ 九转丹炉</b>啵！蹦出一颗金灿灿的「无 Bug 丹」，服下可保三日全绿。'; } },
      { id: 'tea', x: STAGES[7].x + 98, y: STAGES[7].y + 104, w: 48, h: 28, sound: 'tool',
        hit() { boostSpecial(3.2); const s = STAGES[7]; for (let i = 0; i < 10; i++) spawn(s.x + 106 + Math.random() * 30, s.y + 112, (Math.random() - 0.5) * 14, -20 - Math.random() * 16, i % 2 ? C.jade3 : P.wh, 1, 2);
          return '<b>🍵 悟道灵茶</b>一盏下肚灵台清明，顿悟三千行代码！'; } },
      { id: 'sky', x: STAGES[7].x + 40, y: STAGES[7].y + 14, w: 112, h: 72, sound: 'portal',
        hit(p) { const s = STAGES[7]; flyCount++;
          if (flyCount % 3 === 0) { boostSpecial(3.2); burst(p.x, p.y, C.gold3, 18, 10); addMeteor(p.x, p.y);
            return '<b>🌈 天降祥瑞</b>紫气东来、金光漫天——今日宜合并、忌回滚！'; }
          flyer = { x: s.x + 160, y: s.y + 30 + Math.random() * 30, col: [C.jade, C.ver, '#6a7fd8', '#e8e2ea'][flyCount % 4] };
          return '<b>🗡 御剑飞行</b>一位师兄御剑掠过云海——“道友借过！PR 已合并！”'; } },
    ],
    scenes: {
      // ======== 0 山门接引殿（室外山门广场，背后黄昏云海） ========
      input(s, t, a) {
        const X = s.x, Y = s.y;
        sky(X, Y, s.w, 104, DUSK);
        withAlpha(0.16, () => disc(X + 30, Y + 70, 18, '#ffcf7a')); disc(X + 30, Y + 70, 9, '#ffd98a'); R(X + 25, Y + 65, 4, 2, '#fff1c8');
        peaks(X, s.w, Y + 100, 40, '#7a3d6e', 3); peaks(X, s.w, Y + 102, 24, '#4f2a5c', 11);
        R(X, Y + 96, s.w, 36, C.cl3);
        for (let i = 0; i < 7; i++) cloud(X + mod(i * 27 + t * 5, s.w + 30) - 20, Y + 92 + (i % 2) * 6, 26, i % 2 ? C.cl2 : C.cl, C.cl3);
        // 汉白玉栏杆
        R(X, Y + 112, s.w, 3, '#ece6ef'); R(X, Y + 115, s.w, 1, '#a99cb5'); R(X, Y + 126, s.w, 6, '#d9d1df'); R(X, Y + 126, s.w, 1, '#fff');
        for (let px = 2; px < s.w; px += 16) { R(X + px, Y + 108, 4, 24, '#e6dfe9'); R(X + px - 1, Y + 106, 6, 3, '#fff'); R(X + px + 3, Y + 108, 1, 24, '#b9aec4'); R(X + px + 9, Y + 116, 3, 10, '#cfc5d6'); }
        stoneFloor(s, '#7d7486', '#665e70', '#a59bb0');
        // 宗门告示榜（可点看战报）
        R(X + 50, Y + 60, 3, 72, C.wood2); R(X + 89, Y + 60, 3, 72, C.wood2);
        R(X + 42, Y + 26, 56, 4, '#2c2f45'); R(X + 44, Y + 24, 52, 2, '#3e4463'); R(X + 40, Y + 22, 3, 4, '#2c2f45'); R(X + 97, Y + 22, 3, 4, '#2c2f45'); R(X + 46, Y + 30, 48, 1, C.gold2);
        R(X + 46, Y + 31, 48, 32, C.wood2); R(X + 48, Y + 33, 44, 28, '#8a4a30');
        R(X + 51, Y + 36, 11, 14, C.paper); for (let k = 0; k < 3; k++) R(X + 53, Y + 39 + k * 3, 7, 1, C.ink); R(X + 58, Y + 46, 3, 3, C.ver);
        R(X + 65, Y + 35, 12, 10, C.paper); R(X + 67, Y + 38, 8, 1, C.ink); R(X + 67, Y + 41, 6, 1, C.ink);
        R(X + 64, Y + 48, 13, 10, C.paper2); R(X + 66, Y + 51, 9, 1, C.ink); R(X + 66, Y + 54, 7, 1, C.ink);
        R(X + 80, Y + 35, 10, 22, C.fu); R(X + 84, Y + 37, 2, 16, C.ver); R(X + 82, Y + 40, 6, 1, C.ver); R(X + 82, Y + 47, 6, 1, C.ver);
        if (a && Math.floor(t * 3) % 2) R(X + 75, Y + 34, 4, 4, C.ver3);
        // 朱红山门牌坊
        R(X + 98, Y + 16, 56, 2, '#1a1c2c'); R(X + 96, Y + 18, 60, 6, '#25283d');
        for (let i = 98; i < 154; i += 4) R(X + i, Y + 18, 2, 6, '#353a57');
        R(X + 94, Y + 14, 4, 5, '#25283d'); R(X + 152, Y + 14, 4, 5, '#25283d'); R(X + 124, Y + 12, 4, 4, C.gold);
        R(X + 100, Y + 24, 52, 3, C.jade2); for (let i = 102; i < 150; i += 6) R(X + i, Y + 25, 2, 1, C.gold);
        R(X + 113, Y + 26, 26, 11, C.gold); R(X + 115, Y + 28, 22, 7, '#1d2b53');
        R(X + 117, Y + 29, 4, 1, C.gold3); R(X + 118, Y + 29, 1, 5, C.gold3); R(X + 117, Y + 33, 4, 1, C.gold3);
        R(X + 124, Y + 29, 4, 1, C.gold3); R(X + 124, Y + 31, 4, 1, C.gold3); R(X + 125, Y + 29, 2, 5, C.gold3);
        R(X + 131, Y + 29, 3, 1, C.gold3); R(X + 130, Y + 30, 1, 4, C.gold3); R(X + 133, Y + 31, 2, 3, C.gold3);
        R(X + 100, Y + 37, 52, 5, C.ver); R(X + 100, Y + 37, 52, 1, C.ver3);
        R(X + 103, Y + 42, 6, 90, C.ver); R(X + 104, Y + 42, 1, 90, C.ver3); R(X + 143, Y + 42, 6, 90, C.ver); R(X + 144, Y + 42, 1, 90, C.ver3);
        R(X + 104, Y + 48, 4, 36, '#1d2b53'); R(X + 144, Y + 48, 4, 36, '#1d2b53');
        for (let k = 0; k < 6; k++) { R(X + 105, Y + 51 + k * 5, 2, 2, C.gold); R(X + 145, Y + 51 + k * 5, 2, 2, C.gold); }
        // 山门古钟（可敲）
        if (bellSw > 0) bellSw = Math.max(0, bellSw - 0.01);
        const bx = X + 126 + Math.round(Math.sin(t * 11) * bellSw * 4);
        R(X + 125, Y + 42, 2, 5, C.wood2);
        R(bx - 4, Y + 47, 8, 2, C.bronze3); R(bx - 5, Y + 49, 10, 8, C.bronze); R(bx - 7, Y + 57, 14, 3, C.bronze);
        R(bx - 4, Y + 50, 2, 6, C.bronze3); R(bx - 5, Y + 52, 10, 1, C.bronze2); R(bx - 1, Y + 60, 2, 2, C.bronze2);
        if (bellSw > 0.05) { const r = Math.floor(t * 8) % 2; R(bx - 11 - r, Y + 50, 1, 6, C.gold3); R(bx + 10 + r, Y + 50, 1, 6, C.gold3); }
        // 接引台（滚滚会跳上来）
        R(X + 96, Y + 102, 52, 30, C.wood); R(X + 94, Y + 98, 56, 5, C.wood3); R(X + 94, Y + 98, 56, 1, '#a8693f');
        R(X + 100, Y + 106, 44, 22, C.wood2); R(X + 106, Y + 114, 8, 2, C.gold2); R(X + 130, Y + 114, 8, 2, C.gold2); R(X + 118, Y + 112, 8, 6, C.gold2); R(X + 120, Y + 114, 4, 2, C.jade3);
        R(X + 98, Y + 92, 14, 6, C.wood3); for (let k = 0; k < 4; k++) R(X + 100 + k * 3, Y + 87 + (k % 2), 2, 6, C.jade3);
        R(X + 136, Y + 92, 9, 6, C.bronze); R(X + 135, Y + 91, 11, 2, C.bronze3); R(X + 139, Y + 85, 1, 6, '#c9302c'); R(X + 141, Y + 86, 1, 5, '#c9302c');
        R(X + 139, Y + 84, 1, 1, P.or); if (Math.random() < 0.08) spawn(X + 140, Y + 82, (Math.random() - 0.5) * 4, -10, '#ffffff66', 1, 1);
        // 飞来的任务玉简
        if (a) { const p = (t * 1.1) % 1, ex = X + 150 - p * 46, ey = Y + 62 - Math.sin(p * Math.PI) * 20 + p * 24;
          withAlpha(0.3, () => R(ex - 2, ey - 2, 7, 12, C.jade3)); R(ex, ey, 3, 8, C.jade3); R(ex, ey, 3, 1, P.wh); R(ex + 1, ey + 2, 1, 4, C.jade2); }
      },
      // ======== 1 问心测灵台 ========
      prep(s, t, a) {
        const X = s.x, Y = s.y;
        hallWall(s, '#3a2840', '#2e2034', '#4a3350'); stoneFloor(s, '#5a5568', '#48445a', '#7c7690');
        lattice(X + 13, Y + 28, 28, 40, t);
        // 三足香炉 + 袅袅青烟
        R(X + 18, Y + 116, 18, 10, C.bronze); R(X + 16, Y + 114, 22, 3, C.bronze3); R(X + 19, Y + 126, 2, 6, C.bronze2); R(X + 33, Y + 126, 2, 6, C.bronze2);
        R(X + 22, Y + 119, 10, 1, C.bronze2); R(X + 24, Y + 106, 1, 8, '#c9302c'); R(X + 27, Y + 104, 1, 10, '#c9302c'); R(X + 30, Y + 107, 1, 7, '#c9302c');
        for (let k = 0; k < 6; k++) R(X + 27 + Math.round(Math.sin(t * 2 + k * 0.9) * 2), Y + 100 - k * 5, 1, 3, '#ffffff44');
        // 石阶 + 莲台 + 测灵石
        const cx = X + 78;
        R(X + 44, Y + 126, 68, 6, C.stone2); R(X + 44, Y + 126, 68, 1, C.stone3);
        R(cx - 18, Y + 116, 36, 10, C.stone); R(cx - 18, Y + 116, 36, 1, C.stone3);
        R(cx - 22, Y + 110, 44, 6, '#c79ab8');
        for (let k = 0; k < 6; k++) { R(cx - 22 + k * 8, Y + 106, 6, 5, '#e3b6d0'); R(cx - 20 + k * 8, Y + 104, 2, 2, '#f6d6e8'); }
        const ec = a ? EL[Math.floor(t * 2) % 5] : '#7f9cb8';
        if (a) withAlpha(0.18 + 0.06 * Math.sin(t * 6), () => disc(cx, Y + 72, 30, ec));
        for (let i = 0; i < 34; i++) {
          const hw = i < 8 ? 2 + Math.round(i * 1.5) : i > 28 ? 14 - (i - 28) * 2 : 14, yy = Y + 38 + i * 2;
          R(cx - hw, yy, hw * 2, 2, ec); R(cx - hw, yy, Math.max(1, hw >> 1), 2, '#ffffff55'); R(cx + hw - 3, yy, 3, 2, '#00000033');
        }
        R(cx - 6, Y + 50, 2, 30, '#ffffffaa');
        if (a) { const ly = Y + 38 + ((t * 40) % 68); withAlpha(0.7, () => R(cx - 16, ly, 32, 2, P.wh));
          if (Math.random() < 0.3) spawn(cx + (Math.random() - 0.5) * 24, Y + 50, (Math.random() - 0.5) * 20, -20, EL[Math.floor(Math.random() * 5)], 0.8, 2); }
        // 灵根鉴定卷轴
        R(X + 122, Y + 15, 1, 11, C.wood2);
        R(X + 106, Y + 26, 34, 3, C.wood3); R(X + 104, Y + 26, 2, 3, C.gold); R(X + 140, Y + 26, 2, 3, C.gold);
        R(X + 108, Y + 29, 30, 60, C.paper); R(X + 108, Y + 29, 2, 60, C.paper2); R(X + 112, Y + 33, 22, 2, C.ink); R(X + 128, Y + 33, 4, 4, C.ver);
        for (let k = 0; k < 5; k++) {
          R(X + 112, Y + 41 + k * 9, 3, 3, EL[k]); R(X + 117, Y + 42 + k * 9, 18, 2, C.paper2);
          const len = a ? 2 + Math.round(((Math.sin(t * 3 + k * 1.7) + 1) / 2) * 16) : 3 + k * 2; R(X + 117, Y + 42 + k * 9, len, 2, EL[k]);
        }
        R(X + 106, Y + 89, 34, 3, C.wood3);
      },
      // ======== 2 藏经阁 ========
      context(s, t, a) {
        const X = s.x, Y = s.y;
        hallWall(s, '#2f2436', '#241b2a', '#3d2c40'); woodFloor(s, '#5e3c2a', '#4a2e20', '#80553a');
        lantern(X + 124, Y + 14, t, a);
        // 经书架：卷轴 + 竹简
        R(X + 8, Y + 22, 80, 110, C.wood2); R(X + 11, Y + 25, 74, 104, '#1f1520');
        const cols = [C.paper, C.fu, C.jade3, '#e9a0a0', C.paper2, '#a8c8ff'];
        for (let sh = 0; sh < 4; sh++) {
          const sy = Y + 48 + sh * 24; R(X + 11, sy, 74, 3, C.wood3);
          for (let b = 0; b < 8; b++) {
            const bx = X + 13 + b * 9, kind = hash(sh * 17 + b * 3);
            if (kind < 0.28) { R(bx, sy - 19, 7, 19, '#c8a860'); R(bx + 2, sy - 19, 1, 19, '#a8884a'); R(bx + 4, sy - 19, 1, 19, '#a8884a'); R(bx, sy - 12, 7, 1, C.ver2); }
            else { const c = cols[Math.floor(hash(sh * 7 + b) * cols.length)];
              R(bx, sy - 7, 7, 7, c); R(bx + 2, sy - 5, 3, 3, C.wood3);
              if (kind > 0.5) { R(bx + 1, sy - 14, 6, 7, cols[(b + sh) % cols.length]); R(bx + 3, sy - 12, 2, 2, C.wood3); } }
          }
        }
        // 灵气计（上下文水位）
        const gv = A.ctxGauge(), fill = Math.round((gv / 100) * 68);
        R(X + 92, Y + 34, 6, 74, C.jade2); R(X + 93, Y + 36, 4, 70, '#0e1f1a');
        R(X + 93, Y + 106 - fill, 4, fill, gv > 80 ? '#ff5a5a' : gv > 60 ? C.gold : C.jade3);
        if (fill > 6) R(X + 94, Y + 104 - ((t * 20) % (fill - 2)), 2, 2, '#ffffffaa');
        R(X + 91, Y + 31, 8, 3, C.gold2); R(X + 90, Y + 106, 10, 4, C.gold2);
        // 经案
        R(X + 100, Y + 112, 46, 20, C.wood); R(X + 98, Y + 108, 50, 4, C.wood3); R(X + 102, Y + 116, 42, 1, C.wood2);
        const compacting = s.flag.compact > 0;
        if (compacting) {
          const sh = Math.floor(t * 20) % 2 ? 1 : -1;
          R(X + 112 + sh, Y + 90, 22, 18, '#7a2f8a'); R(X + 110 + sh, Y + 96, 26, 10, '#7a2f8a'); R(X + 116 + sh, Y + 86, 14, 4, '#5a1f6a');
          R(X + 114 + sh, Y + 89, 18, 1, C.gold); R(X + 118 + sh, Y + 82, 10, 4, '#9a46aa'); R(X + 120 + sh, Y + 96, 6, 6, C.gold); R(X + 121 + sh, Y + 97, 2, 2, P.wh);
          for (let i = 0; i < 4; i++) {
            const p = (t * 1.6 + i / 4) % 1, sx = X + 20 + i * 16, sy = Y + 40 + i * 20;
            const fx = sx + (X + 119 - sx) * p, fy = sy + (Y + 84 - sy) * p - Math.sin(p * Math.PI) * 30;
            rolledScroll(fx, fy, 8 - Math.round(p * 4), C.paper, C.wood3);
          }
          pill(X + 123, Y + 68 + Math.round(Math.sin(t * 4) * 2), t);
          if (Math.random() < 0.45) spawn(X + 123 + (Math.random() - 0.5) * 16, Y + 70, (Math.random() - 0.5) * 30, -20, C.gold3, 0.7, 2);
        } else {
          const n = Math.max(2, Math.min(8, Math.round(gv / 13))), wob = gv > 80 ? Math.round(Math.sin(t * 12)) : 0;
          for (let i = 0; i < n; i++) rolledScroll(X + 108 + (i > 3 ? wob : 0), Y + 103 - i * 5, 30, cols[i % cols.length], C.wood3);
          if (a) { const p = (t * 1.3) % 1; rolledScroll(X + 50 + p * 62, Y + 56 + p * 30 - Math.sin(p * Math.PI) * 28, 8, C.fu, C.wood3); }
        }
      },
      // ======== 3 九转丹房 ========
      infer(s, t, a) {
        const X = s.x, Y = s.y, retry = !!s.flag.retry, g = A.ctx();
        hallWall(s, '#2a1d26', '#20151d', '#35242e'); stoneFloor(s, '#3e3540', '#2e2730', '#5a4e5c');
        // 墙上太极八卦（推理时旋转）
        const tx0 = X + 62, ty0 = Y + 36, ang = t * (a ? 2.2 : 0.3);
        for (let k = 0; k < 8; k++) { const an = k * Math.PI / 4 + ang * 0.3; R(tx0 + Math.cos(an) * 17 - 2, ty0 + Math.sin(an) * 17 - 1, 4, 2, C.gold2); }
        g.save(); g.translate(tx0, ty0); g.rotate(ang);
        g.fillStyle = '#f4ecdc'; g.beginPath(); g.arc(0, 0, 11, -Math.PI / 2, Math.PI / 2); g.fill();
        g.fillStyle = '#1a1420'; g.beginPath(); g.arc(0, 0, 11, Math.PI / 2, Math.PI * 1.5); g.fill();
        g.beginPath(); g.arc(0, -5.5, 5.5, 0, Math.PI * 2); g.fillStyle = '#f4ecdc'; g.fill();
        g.beginPath(); g.arc(0, 5.5, 5.5, 0, Math.PI * 2); g.fillStyle = '#1a1420'; g.fill();
        g.fillRect(-1, -6.5, 2, 2); g.fillStyle = '#f4ecdc'; g.fillRect(-1, 4.5, 2, 2);
        g.restore();
        // 百子药柜 + 葫芦
        R(X + 96, Y + 56, 22, 76, C.wood2);
        for (let c = 0; c < 3; c++) for (let r = 0; r < 7; r++) { R(X + 98 + c * 7, Y + 58 + r * 10, 6, 9, C.wood); R(X + 100 + c * 7, Y + 62 + r * 10, 2, 1, C.gold2); }
        R(X + 101, Y + 48, 6, 8, '#d9a33a'); R(X + 102, Y + 44, 4, 4, '#d9a33a'); R(X + 109, Y + 50, 7, 6, '#3a6a8a'); R(X + 110, Y + 48, 5, 2, C.paper);
        R(X + 130, Y + 15, 1, 9, C.wood2); R(X + 127, Y + 24, 7, 6, '#d9a33a'); R(X + 129, Y + 30, 3, 2, C.ver); R(X + 125, Y + 32, 11, 10, '#d9a33a'); R(X + 126, Y + 33, 2, 6, '#f2c860'); R(X + 129, Y + 42, 3, 6, C.ver);
        // 丹炉
        const sh = retry ? (Math.floor(t * 20) % 2 ? 1 : -1) : 0, cx = X + 62 + sh;
        if (a || retry) withAlpha(0.16, () => R(cx - 36, Y + 54, 72, 78, retry ? P.rd : P.or));
        const f = Math.floor(t * 12) % 3, fh = a ? 9 + f * 2 : 3 + f;
        R(cx - 13, Y + 130 - fh, 26, fh, retry ? (f ? '#5a2030' : P.rd) : '#ff7a1a'); R(cx - 8, Y + 130 - Math.round(fh * 0.6), 16, Math.round(fh * 0.6), retry ? P.or : P.ye);
        R(cx - 20, Y + 116, 5, 16, C.bronze2); R(cx + 15, Y + 116, 5, 16, C.bronze2); R(cx - 21, Y + 130, 7, 2, C.bronze); R(cx + 14, Y + 130, 7, 2, C.bronze);
        for (let i = 0; i < 21; i++) {
          const hw = 18 + Math.round(7 * Math.sin(Math.PI * (i / 21))), yy = Y + 77 + i * 2;
          R(cx - hw, yy, hw * 2, 2, C.bronze); R(cx - hw + 2, yy, 3, 2, C.bronze3); R(cx + hw - 4, yy, 4, 2, C.bronze2);
        }
        R(cx - 24, Y + 84, 48, 3, C.bronze2); for (let k = -3; k <= 3; k++) R(cx + k * 6 - 1, Y + 85, 2, 1, C.gold);
        R(cx - 22, Y + 112, 44, 2, C.bronze2);
        R(cx - 7, Y + 95, 14, 11, C.bronze2); R(cx - 5, Y + 97, 10, 8, retry ? '#2a1a1a' : (a ? (f ? P.ye : P.or) : '#7a3a1a')); if (a && !retry) R(cx - 2, Y + 99, 4, 4, P.wh);
        R(cx - 28, Y + 68, 8, 3, C.bronze3); R(cx - 27, Y + 71, 4, 10, C.bronze); R(cx + 20, Y + 68, 8, 3, C.bronze3); R(cx + 23, Y + 71, 4, 10, C.bronze);
        R(cx - 16, Y + 75, 32, 2, C.bronze2);
        const lift = retry ? Math.round(Math.abs(Math.sin(t * 14)) * 8) : 0;
        R(cx - 18, Y + 71 - lift, 36, 4, C.bronze3); R(cx - 12, Y + 65 - lift, 24, 6, C.bronze); R(cx - 10, Y + 66 - lift, 4, 4, C.bronze3); R(cx - 3, Y + 60 - lift, 6, 5, C.gold); R(cx - 1, Y + 58 - lift, 2, 2, C.gold3);
        if (retry) {
          const cc = Math.floor(t * 10) % 2 ? P.rd : P.ye;
          R(cx - 12, Y + 88, 2, 4, cc); R(cx - 10, Y + 92, 2, 4, cc); R(cx - 12, Y + 96, 2, 4, cc); R(cx + 9, Y + 100, 2, 4, cc); R(cx + 11, Y + 104, 2, 4, cc); R(cx + 8, Y + 108, 2, 3, cc);
          if (Math.random() < 0.6) spawn(cx + (Math.random() - 0.5) * 30, Y + 66 - lift, (Math.random() - 0.5) * 36, -26, Math.random() < 0.7 ? '#2b2633' : '#5a5060', 1, 4);
        } else if (a) {
          for (let i = 0; i < 5; i++) { const an = t * 3 + i * 1.256; R(cx + Math.cos(an) * 34 - 1, Y + 92 + Math.sin(an) * 10 - 1, 3, 3, i % 2 ? C.jade3 : P.cy); }
          if (Math.random() < 0.4) spawn(cx + (Math.random() - 0.5) * 20, Y + 60, (Math.random() - 0.5) * 12, -26, Math.random() < 0.5 ? C.jade3 : C.gold3, 1, 2);
        }
        // 蒲团
        R(X + 56, Y + 137, 20, 5, '#b8862e'); R(X + 58, Y + 136, 16, 1, '#d8a656'); R(X + 58, Y + 141, 16, 1, '#7e5a1e');
        // 点炉蹦出的仙丹
        for (let i = pills.length - 1; i >= 0; i--) {
          const p = pills[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life--;
          pill(Math.round(p.x), Math.round(p.y), t);
          if (p.life <= 0) { burst(p.x, p.y, C.gold3, 10, 30); pills.splice(i, 1); }
        }
      },
      // ======== 4 炼器坊 ========
      tools(s, t, a) {
        const X = s.x, Y = s.y, g = A.ctx();
        hallWall(s, '#2e2228', '#231a1f', '#3a2b31'); stoneFloor(s, '#4a4048', '#3a3238', '#6a5e66');
        // A 符箓桌 + 阵盘 (bash, dx 24)
        for (let k = 0; k < 3; k++) { const tx = X + 11 + k * 9, sw = a ? Math.round(Math.sin(t * 6 + k) * 1) : 0;
          R(tx + 2, Y + 38, 2, 2, C.ver2); R(tx + sw, Y + 40, 6, 22, C.fu); R(tx + 2 + sw, Y + 43, 2, 14, C.ver); R(tx + 1 + sw, Y + 46, 4, 1, C.ver); R(tx + 1 + sw, Y + 53, 4, 1, C.ver); }
        R(X + 8, Y + 110, 30, 22, C.wood); R(X + 6, Y + 106, 34, 4, C.wood3); R(X + 10, Y + 114, 26, 1, C.wood2);
        R(X + 12, Y + 100, 22, 6, C.bronze); R(X + 14, Y + 98, 18, 2, C.bronze3);
        R(X + 15, Y + 102, 16, 1, a ? C.jade3 : C.jade2); R(X + 22, Y + 100, 2, 5, a ? C.jade3 : C.jade2);
        if (a) R(X + 22 + Math.round(Math.cos(t * 4) * 7), Y + 102, 2, 1, P.wh);
        R(X + 35, Y + 103, 4, 3, C.ver);
        // B 召唤分身门 (subagent, dx 48)
        const portal = s.flag.portal > 0, inner = portal ? '#163a44' : '#151320';
        R(X + 38, Y + 76, 22, 56, C.stone); R(X + 40, Y + 72, 18, 4, C.stone); R(X + 42, Y + 70, 14, 2, C.stone); R(X + 38, Y + 76, 22, 1, C.stone3);
        R(X + 41, Y + 80, 16, 50, inner); R(X + 43, Y + 77, 12, 3, inner);
        R(X + 43, Y + 62, 12, 7, C.ver); R(X + 44, Y + 63, 10, 5, C.ver2); R(X + 48, Y + 64, 2, 3, C.gold);
        if (portal) {
          for (let k = 0; k < 6; k++) R(X + 43, Y + 80 + ((t * 40 + k * 8) % 48), 12, 1, C.jade3);
          for (let k = 0; k < 3; k++) { const an = t * 4 + k * 2.1; R(X + 48 + Math.cos(an) * 5, Y + 104 + Math.sin(an) * 14, 3, 2, C.crane); }
          withAlpha(0.35, () => R(X + 32, Y + 130, 34, 4, C.jade3));
        } else R(X + 36, Y + 131, 26, 2, C.jade2);
        // C 炼器炉 + 玉简架 + 锻器砧 (read dx 74 / edit dx 82)
        R(X + 62, Y + 42, 12, 2, C.wood3); for (let k = 0; k < 4; k++) R(X + 63 + k * 3, Y + 29, 2, 13, k % 2 ? C.jade : C.jade3);
        R(X + 74, Y + 20, 12, 28, C.stone2); R(X + 72, Y + 18, 16, 3, C.stone);
        R(X + 64, Y + 46, 32, 58, C.stone2); R(X + 64, Y + 46, 32, 2, C.stone3); R(X + 66, Y + 60, 28, 1, '#3a3e4a'); R(X + 66, Y + 80, 28, 1, '#3a3e4a');
        const fl = Math.floor(t * 10) % 2;
        R(X + 70, Y + 72, 20, 18, '#2a1010'); R(X + 72, Y + 70, 16, 2, '#2a1010'); R(X + 72, Y + 76, 16, 14, a ? (fl ? P.or : '#ff7a1a') : '#6a2a10'); R(X + 76, Y + 80, 8, 10, a ? P.ye : '#8a3a10');
        if (a) withAlpha(0.14, () => R(X + 58, Y + 62, 44, 44, P.or));
        R(X + 91, Y + 22, 2, 22, P.lg); R(X + 90, Y + 20, 4, 3, C.gold2); R(X + 91, Y + 44, 2, 2, P.wh);
        R(X + 66, Y + 110, 30, 5, '#5a6070'); R(X + 62, Y + 111, 4, 3, '#5a6070'); R(X + 74, Y + 115, 14, 9, '#454a58'); R(X + 70, Y + 124, 22, 8, '#3a3e4a');
        R(X + 70, Y + 108, 20, 2, a ? (fl ? '#ffb05a' : '#ff8a3a') : '#8a8f9c'); R(X + 88, Y + 108, 4, 2, C.gold2);
        // D 观天镜 (web, dx 108)
        R(X + 101, Y + 30, 2, 26, P.lg); R(X + 100, Y + 28, 4, 3, C.gold2); R(X + 111, Y + 32, 2, 22, '#c9d2e6'); R(X + 110, Y + 30, 4, 3, C.gold2);
        R(X + 107, Y + 96, 3, 36, C.bronze2); R(X + 101, Y + 128, 15, 4, C.bronze2);
        disc(X + 108, Y + 86, 9, C.bronze3); R(X + 99, Y + 76, 4, 4, C.gold2); R(X + 114, Y + 76, 4, 4, C.gold2);
        const radar = s.flag.radar > 0;
        disc(X + 108, Y + 86, 7, radar ? (Math.floor(t * 8) % 2 ? '#cfffff' : '#9fe8ff') : '#5a7a8a'); R(X + 104, Y + 82, 3, 2, P.wh);
        if (radar) { g.strokeStyle = C.jade3; g.lineWidth = 1;
          for (let k = 0; k < 2; k++) { g.globalAlpha = 0.8 - k * 0.3; g.beginPath(); g.arc(X + 108, Y + 86, 11 + ((t * 30 + k * 9) % 18), -2.7, -0.5); g.stroke(); }
          g.globalAlpha = 1; }
      },
      // ======== 5 飞书传音阁 ========
      output(s, t, a) {
        const X = s.x, Y = s.y, g = A.ctx();
        hallWall(s, '#2b2a40', '#222134', '#38364f'); woodFloor(s, '#5a3a2c', '#46291e', '#7c5238');
        // 月洞窗（窗外黄昏）
        const mx = X + 118, my = Y + 56;
        disc(mx, my, 29, C.wood2);
        g.save(); g.beginPath(); g.arc(mx, my, 26, 0, Math.PI * 2); g.clip();
        sky(mx - 26, my - 26, 52, 52, [DUSK[1], DUSK[3], DUSK[5], DUSK[6], DUSK[7], DUSK[8]]);
        peaks(mx - 26, 52, my + 26, 24, '#6a3466', 9); peaks(mx - 26, 52, my + 26, 12, '#3f2350', 2);
        cloud(mx - 26 + mod(t * 4, 60) - 10, my + 8, 22, C.cl, C.cl2);
        g.restore();
        R(mx - 30, my + 8, 22, 2, C.wood2); R(mx - 14, my + 4, 2, 6, C.wood2); for (let k = 0; k < 4; k++) R(mx - 28 + k * 5, my + 6 - (k % 2) * 3, 3, 3, '#f6a6c8');
        // 墙上书法挂轴
        R(X + 12, Y + 24, 26, 3, C.wood3); R(X + 15, Y + 27, 20, 54, '#c8b07a'); R(X + 17, Y + 30, 16, 48, C.paper);
        R(X + 20, Y + 33, 10, 2, C.ink); R(X + 24, Y + 33, 2, 10, C.ink); R(X + 20, Y + 39, 10, 1, C.ink);
        R(X + 21, Y + 47, 8, 2, C.ink); R(X + 21, Y + 47, 2, 8, C.ink); R(X + 27, Y + 49, 2, 7, C.ink); R(X + 21, Y + 55, 8, 1, C.ink);
        R(X + 20, Y + 61, 10, 1, C.ink); R(X + 24, Y + 59, 2, 9, C.ink); R(X + 28, Y + 71, 4, 4, C.ver); R(X + 12, Y + 81, 26, 3, C.wood3);
        // 书案 + 笔墨纸砚
        R(X + 22, Y + 112, 70, 20, C.wood); R(X + 20, Y + 108, 74, 4, C.wood3); R(X + 24, Y + 116, 66, 1, C.wood2);
        R(X + 26, Y + 103, 9, 5, P.k2); R(X + 27, Y + 104, 4, 2, '#3a3050');
        R(X + 38, Y + 102, 18, 6, C.fu); if (a) R(X + 41, Y + 104, Math.floor((t * 20) % 14), 1, C.ver); else R(X + 41, Y + 104, 10, 1, C.ver);
        R(X + 60, Y + 100, 12, 8, C.fu); R(X + 62, Y + 102, 8, 1, C.ver); R(X + 62, Y + 105, 6, 1, C.ver);
        R(X + 80, Y + 98, 7, 10, '#3a6a5a'); for (let k = 0; k < 3; k++) { R(X + 81 + k * 2, Y + 90 + k, 1, 8, C.wood3); R(X + 81 + k * 2, Y + 89 + k, 1, 2, P.k); }
        if (a) {
          const bob = Math.round(Math.sin(t * 3) * 2);
          withAlpha(0.25, () => R(X + 42, Y + 66 + bob, 18, 26, C.gold3));
          R(X + 46, Y + 70 + bob, 10, 18, C.fu); R(X + 50, Y + 72 + bob, 2, 13, C.ver); R(X + 48, Y + 75 + bob, 6, 1, C.ver); R(X + 48, Y + 81 + bob, 6, 1, C.ver);
          for (let i = 0; i < 3; i++) { const p = (t * 0.6 + i / 3) % 1; crane(X + 58 + p * 96, Y + 96 - p * 62 + Math.sin(p * Math.PI * 2) * 4, t, 1, i === 1 ? C.ver : null); }
        } else crane(X + 70, Y + 96, 0, 1, null);
      },
      // ======== 6 宗门宝库 ========
      persist(s, t, a) {
        const X = s.x, Y = s.y;
        hallWall(s, '#2a2434', '#211c29', '#362e40'); stoneFloor(s, '#4a4656', '#3a3746', '#6a6678');
        // 功德幡
        R(X + 64, Y + 20, 16, 38, C.ver); R(X + 64, Y + 20, 16, 2, C.gold); R(X + 64, Y + 20, 1, 38, C.gold); R(X + 79, Y + 20, 1, 38, C.gold);
        R(X + 68, Y + 26, 8, 2, C.gold3); R(X + 71, Y + 26, 2, 8, C.gold3); R(X + 68, Y + 38, 8, 2, C.gold3); R(X + 69, Y + 42, 6, 6, C.gold3); R(X + 71, Y + 44, 2, 2, C.ver);
        R(X + 64, Y + 58, 5, 4, C.ver); R(X + 70, Y + 58, 4, 5, C.ver); R(X + 75, Y + 58, 5, 4, C.ver);
        // 宝阁：元宝 / 灵石 / 葫芦玉如意
        R(X + 90, Y + 24, 58, 108, C.wood2); R(X + 93, Y + 27, 52, 102, '#1a1420');
        const shelves = [Y + 58, Y + 90, Y + 122];
        shelves.forEach(sy => R(X + 93, sy, 52, 3, C.wood3));
        for (let k = 0; k < 3; k++) { const x = X + 97 + k * 16, y = Y + 49;
          R(x, y + 3, 12, 5, C.gold); R(x + 3, y, 6, 4, C.gold3); R(x - 1, y + 2, 2, 3, C.gold); R(x + 11, y + 2, 2, 3, C.gold); R(x + 4, y + 1, 2, 1, P.wh); }
        const sc = [C.jade3, '#7fc8ff', '#c49bff', C.jade3];
        for (let k = 0; k < 4; k++) { const x = X + 97 + k * 12, y = Y + 78, pulse = a && Math.floor(t * 3 + k) % 4 === 0;
          if (pulse) withAlpha(0.35, () => R(x - 2, y - 3, 11, 14, sc[k]));
          R(x + 2, y, 3, 2, sc[k]); R(x + 1, y + 2, 5, 4, sc[k]); R(x, y + 6, 7, 3, sc[k]); R(x + 2, y + 2, 1, 4, '#ffffffaa'); }
        R(X + 98, Y + 108, 7, 6, '#d9a33a'); R(X + 99, Y + 104, 5, 4, '#d9a33a'); R(X + 100, Y + 102, 3, 2, C.ver);
        R(X + 110, Y + 114, 16, 3, C.jade); R(X + 108, Y + 111, 5, 5, C.jade3); R(X + 124, Y + 112, 4, 4, C.jade3);
        R(X + 130, Y + 106, 12, 16, C.ver2); R(X + 130, Y + 106, 12, 3, C.ver); R(X + 135, Y + 111, 3, 3, C.gold);
        // 功德簿讲台
        R(X + 34, Y + 104, 10, 28, C.wood2); R(X + 26, Y + 128, 26, 4, C.wood2); R(X + 18, Y + 96, 44, 8, C.wood3); R(X + 18, Y + 103, 44, 1, C.wood2);
        R(X + 19, Y + 97, 42, 2, C.ver); R(X + 20, Y + 85, 19, 12, C.paper); R(X + 41, Y + 85, 19, 12, C.paper); R(X + 39, Y + 85, 2, 12, C.ver2);
        const n = a ? (Math.floor(t * 3) % 5) + 1 : 3;
        for (let k = 0; k < n; k++) R(X + 22, Y + 87 + k * 2, 14 - (k === n - 1 && a ? 6 : 0), 1, C.ink);
        for (let k = 0; k < 4; k++) R(X + 43, Y + 87 + k * 2, 14, 1, C.ink); R(X + 54, Y + 93, 3, 3, C.ver);
        if (a && Math.random() < 0.22) spawn(X + 30 + Math.random() * 20, Y + 84, (Math.random() - 0.5) * 10, -22, C.gold3, 0.9, 2);
        // 角落宝箱 + 撒落灵石
        R(X + 2, Y + 118, 18, 14, C.ver2); R(X + 2, Y + 114, 18, 5, C.ver); R(X + 2, Y + 120, 18, 1, C.gold); R(X + 10, Y + 118, 3, 4, C.gold);
        R(X + 21, Y + 128, 4, 4, C.jade3); R(X + 26, Y + 129, 3, 3, '#7fc8ff'); R(X + 4, Y + 110, 3, 4, C.gold3);
      },
      // ======== 7 云海打坐崖（室外） ========
      next(s, t) {
        const X = s.x, Y = s.y, boost = A.special() > 0;
        sky(X, Y, s.w, 120, NIGHT);
        for (let i = 0; i < 20; i++) R(X + 4 + hash(i * 5 + 3) * (s.w - 8), Y + 8 + hash(i * 9 + 1) * 70, 1, 1, Math.sin(t * 2 + i) > 0.2 ? P.wh : '#8a7db3');
        withAlpha(0.1, () => disc(X + 118, Y + 34, 22, '#fff3d6')); disc(X + 118, Y + 34, 12, '#fff3d6'); R(X + 112, Y + 29, 3, 3, '#efe0bf'); R(X + 120, Y + 37, 4, 3, '#efe0bf'); R(X + 122, Y + 28, 2, 2, '#efe0bf');
        A.meteors().forEach(m => { R(m.x, m.y, 3, 2, P.wh); R(m.x + 3, m.y - 1, 9, 1, C.jade3); });
        peaks(X, s.w, Y + 104, 44, '#3a2a5c', 5); peaks(X, s.w, Y + 106, 26, '#2a2048', 19);
        // 浮空仙岛
        const iy = Y + 54 + Math.round(Math.sin(t * 0.8) * 2);
        R(X + 60, iy, 32, 4, '#5a4a6a'); R(X + 64, iy + 4, 24, 4, '#4a3a5a'); R(X + 70, iy + 8, 12, 4, '#3a2e4a'); R(X + 74, iy + 12, 4, 3, '#3a2e4a'); R(X + 60, iy - 1, 32, 2, '#3f8a62');
        R(X + 69, iy - 10, 16, 2, '#25283d'); R(X + 67, iy - 11, 2, 2, '#25283d'); R(X + 85, iy - 11, 2, 2, '#25283d'); R(X + 76, iy - 12, 2, 2, C.gold);
        R(X + 71, iy - 8, 1, 7, C.ver); R(X + 82, iy - 8, 1, 7, C.ver); R(X + 74, iy - 6, 6, 4, '#ffd98a55');
        R(X + 89, iy + 3, 1, 16, '#bfe8ff88');
        // 云海翻涌
        R(X, Y + 102, s.w, 30, '#7c6492');
        for (let i = 0; i < 7; i++) cloud(X + mod(i * 26 + t * 6, s.w + 30) - 20, Y + 96 + (i % 3) * 6, 24, '#c2acd2', '#9a82b0');
        for (let i = 0; i < 6; i++) cloud(X + mod(i * 31 - t * 9, s.w + 34) - 22, Y + 112 + (i % 2) * 6, 28, '#ebdff0', '#bfa9cf');
        // 断崖
        R(X + 36, Y + 122, 120, 10, '#4a3e52'); R(X + 40, Y + 119, 116, 3, '#5f5068'); for (let k = 0; k < 8; k++) R(X + 44 + k * 14, Y + 117, 3, 2, '#3f8a62');
        R(X, Y + 132, s.w, 28, '#3b3346'); R(X, Y + 132, s.w, 3, '#3f7a55'); for (let k = 0; k < 6; k++) R(X + 8 + k * 26, Y + 142 + (k % 2) * 6, 10, 3, '#4a4055');
        // 迎客松
        R(X + 48, Y + 100, 5, 32, '#4a2e22'); R(X + 50, Y + 86, 4, 16, '#4a2e22'); R(X + 52, Y + 74, 3, 13, '#4a2e22');
        R(X + 53, Y + 92, 18, 3, '#4a2e22'); R(X + 40, Y + 82, 11, 3, '#4a2e22'); R(X + 49, Y + 100, 2, 30, '#5e3c2c');
        pinePad(X + 62, Y + 87, 26); pinePad(X + 36, Y + 78, 20); pinePad(X + 44, Y + 68, 24); pinePad(X + 50, Y + 60, 14);
        // 打坐蒲团
        R(X + 68, Y + 137, 20, 5, '#b04a3a'); R(X + 70, Y + 136, 16, 1, '#d06a50');
        // 茶案 + 茶具
        R(X + 100, Y + 120, 44, 4, C.wood3); R(X + 102, Y + 124, 3, 8, C.wood2); R(X + 139, Y + 124, 3, 8, C.wood2);
        R(X + 112, Y + 112, 10, 8, '#7a3a2a'); R(X + 122, Y + 114, 3, 2, '#7a3a2a'); R(X + 109, Y + 113, 3, 4, '#7a3a2a'); R(X + 115, Y + 110, 4, 2, '#9a5a3a');
        R(X + 104, Y + 116, 4, 4, P.wh); R(X + 130, Y + 116, 4, 4, P.wh); R(X + 136, Y + 116, 4, 4, P.wh); R(X + 104, Y + 117, 4, 1, C.jade);
        if (Math.random() < (boost ? 0.5 : 0.1)) spawn(X + 106 + (Math.random() < 0.5 ? 0 : 26), Y + 113, (Math.random() - 0.5) * 6, -14, boost ? C.jade3 : '#ffffff88', 0.9, boost ? 2 : 1);
        if (boost) withAlpha(0.14, () => disc(X + 120, Y + 108, 24, C.gold3));
        // 石灯笼
        R(X + 140, Y + 96, 16, 3, C.stone2); R(X + 144, Y + 93, 8, 3, C.stone2); R(X + 143, Y + 99, 10, 9, C.stone); R(X + 145, Y + 101, 6, 5, C.gold3);
        R(X + 141, Y + 108, 14, 3, C.stone2); R(X + 146, Y + 111, 4, 10, C.stone2);
        withAlpha(0.12 + 0.04 * Math.sin(t * 3), () => R(X + 134, Y + 90, 26, 26, C.gold));
        // 御剑飞行的师兄（点夜空）
        if (flyer) {
          flyer.x -= 1.9; flyer.y += Math.sin(flyer.x * 0.08) * 0.4;
          const fx = Math.round(flyer.x), fy = Math.round(flyer.y), flap = Math.floor(t * 12) % 2;
          withAlpha(0.5, () => R(fx + 12, fy + 6, 22, 1, C.jade3));
          sword(fx - 9, fy + 6, -1);
          R(fx - 3, fy - 4, 7, 10, flyer.col); R(fx + 4, fy - 2 + flap, 4, 2, flyer.col); R(fx - 3, fy - 1, 7, 1, C.gold);
          R(fx - 2, fy - 9, 6, 5, P.pe); R(fx - 2, fy - 10, 6, 2, C.hair); R(fx + 2, fy - 12, 2, 2, C.hair); R(fx - 1, fy - 7, 1, 1, P.k);
          if (Math.random() < 0.4) spawn(fx + 12, fy + 6, 10, (Math.random() - 0.5) * 6, C.jade3, 0.5, 1);
          if (fx < X + 8) flyer = null;
        }
      },
    },
    connectors(t, loopActive, loopWarn) {
      const cy = TOP_Y + RH, ch = BOT_Y - cy, cw = W - MX * 2;
      // 云海长廊 + 飞剑航道
      R(MX, cy, cw, ch, '#3a2b55'); R(MX, cy + ch - 9, cw, 9, '#5d4a80');
      for (let i = 0; i < 14; i++) cloud(MX + mod(i * 53 + t * 7, cw + 40) - 30, cy + 2 + (i % 3) * 3, 26 + (i % 3) * 6, i % 2 ? '#b9a3cf' : '#9c86bb', '#7f6aa0');
      for (let i = 0; i < 6; i++) { const sx = MX + 30 + ((t * 60 + i * 107) % (cw - 60)), sy = cy + 10 + (i % 2) * 2;
        withAlpha(0.45, () => R(sx - 18, sy, 14, 1, P.cy)); sword(sx, sy, 1); }
      for (let i = 0; i < 10; i++) cloud(MX + mod(i * 71 - t * 12, cw + 40) - 30, cy + 13 + (i % 2) * 2, 30, '#e3d6ee', '#c0aed4');
      R(MX, cy, cw, 2, C.gold2); R(MX, BOT_Y - 2, cw, 2, '#1a1226');
      // 房间之间的朱漆立柱
      for (let c = 1; c <= 3; c++) { const wx = MX + c * RW - 2;
        [TOP_Y, BOT_Y].forEach(y => { R(wx, y, 4, 132, C.ver); R(wx + 1, y, 1, 132, C.ver3); R(wx - 1, y + 12, 6, 3, C.gold); R(wx - 1, y + 128, 6, 4, C.stone); }); }
      // 左侧：翡翠天梯（缠藤）
      const lx = X_LADDER - 8, ly0 = TOP_Y + 124, llen = WALK_BOT - TOP_Y - 122;
      R(lx, ly0, 3, llen, C.jade2); R(lx + 1, ly0, 1, llen, C.jade); R(lx + 13, ly0, 3, llen, C.jade2); R(lx + 14, ly0, 1, llen, C.jade);
      for (let ry = TOP_Y + 132; ry < WALK_BOT; ry += 10) { R(lx + 3, ry, 10, 3, C.jade); R(lx + 3, ry, 10, 1, C.jade3); if (ry % 20 < 10) R(lx - 2, ry + 4, 3, 2, '#3f8a62'); else R(lx + 16, ry + 2, 3, 2, '#3f8a62'); }
      const pulse = WALK_BOT - ((t * 50) % llen); withAlpha(0.7, () => R(lx + 3, pulse, 10, 2, '#d8fff0'));
      // 右侧：传送阵光柱（走火入魔时转红）
      const tx = X_TUBE - 12, ty0 = TOP_Y + 106, tlen = WALK_BOT - TOP_Y - 102;
      const warnBlink = loopWarn && Math.floor(t * 6) % 2, rail = warnBlink ? '#ff5a3c' : C.gold;
      R(tx - 2, ty0, 28, tlen, '#1a1230'); R(tx, ty0, 2, tlen, rail); R(tx + 22, ty0, 2, tlen, rail);
      withAlpha(loopWarn ? 0.32 : (loopActive ? 0.3 : 0.12), () => R(tx + 2, ty0 + 2, 20, tlen - 4, loopWarn ? '#ff3c6e' : C.jade3));
      for (let k = 0; k < 6; k++) { const ry = ty0 + tlen - ((t * (loopActive ? 70 : 24) + k * 37) % tlen); R(tx + 6 + (k % 3) * 5, ry, 3, 3, loopWarn ? '#ffb070' : C.gold3); }
      R(tx - 4, ty0 - 2, 32, 4, C.gold2); R(tx - 2, ty0 - 1, 28, 1, C.gold3); R(tx - 4, ty0 + tlen - 3, 32, 4, C.gold2);
      R(tx - 17, cy + 6, 4, 9, warnBlink ? '#ff5a3c' : C.ver); R(tx - 16, cy + 5, 2, 1, C.gold); R(tx - 16, cy + 15, 2, 2, C.gold);
      R(tx - 9, cy + 6, 4, 9, loopActive ? C.jade3 : C.jade2); R(tx - 8, cy + 5, 2, 1, C.gold); R(tx - 8, cy + 15, 2, 2, C.gold);
    },
    drawBody(s, x, y, t, leg, climb) {
      const robe = s.color, sitting = !climb && isSitting(s);
      if (sitting) { y += sitOff(s, t); withAlpha(0.12 + 0.06 * Math.sin(t * 3 + s.born), () => R(x - 6, y - 2, 20, 22, C.jade3)); }
      const back = s.dir > 0 ? x - 2 : x + 8;
      if (!climb) { R(back, y + 2, 2, 8, C.wood2); R(back - 1, y + 8, 4, 1, C.gold); R(s.dir > 0 ? back - 1 : back + 2, y + 3, 1, 4, C.ver); } // 背剑剑柄 + 剑穗
      R(x - 1, y + 9, 10, 7, robe); R(x, y + 9, 8, 1, '#ffffff30');
      if (sitting) { R(x - 4, y + 15, 16, 4, robe); R(x - 4, y + 18, 16, 1, '#00000044'); R(x + 3, y + 16, 2, 2, '#00000030'); }
      else {
        R(x - 2, y + 15, 12, 3, robe); R(x - 2, y + 17, 12, 1, '#00000040');
        if (leg) { R(x - 2, y + 18, 3, 1, P.k2); R(x + 7, y + 18, 3, 1, P.k2); } else { R(x, y + 18, 3, 1, P.k2); R(x + 5, y + 18, 3, 1, P.k2); }
      }
      R(x + 3, y + 9, 2, 4, P.wh); R(x + 2, y + 9, 1, 2, P.wh); R(x + 5, y + 9, 1, 2, P.wh); // 交领
      R(x - 1, y + 12, 10, 2, C.gold); R(s.dir > 0 ? x + 1 : x + 5, y + 14, 2, 3, C.gold2);   // 腰带 + 绦
      if (climb) { const a = Math.floor(t * 10) % 2 ? -3 : 0;
        R(x - 3, y + 5 + a, 3, 7, robe); R(x - 3, y + 4 + a, 2, 2, P.pe); R(x + 8, y + 2 - a, 3, 7, robe); R(x + 9, y + 1 - a, 2, 2, P.pe); }
      else if (sitting) { R(x - 3, y + 11, 3, 5, robe); R(x + 8, y + 11, 3, 5, robe); R(x + 2, y + 14, 4, 2, P.pe); }
      else { R(x - 3, y + 10, 3, 5, robe); R(x - 4, y + 13, 4, 3, robe); R(x - 3, y + 16, 2, 1, P.pe); R(x + 8, y + 10, 3, 5, robe); R(x + 8, y + 13, 4, 3, robe); R(x + 9, y + 16, 2, 1, P.pe); }
      R(x, y + 2, 8, 7, P.pe); R(x, y + 7, 8, 2, P.pe2);
      if (climb) { R(x - 1, y + 1, 10, 8, C.hair); R(x + 3, y + 6, 2, 12, '#c9d2e6'); R(x + 2, y + 8, 4, 1, C.gold); R(x + 3, y + 3, 2, 3, C.wood2); }
      else {
        R(x - 1, y + 1, 10, 3, C.hair); R(s.dir > 0 ? x - 1 : x + 7, y + 3, 2, 5, C.hair);
        const ex = s.dir < 0 ? 1 : 3;
        if (sitting) { R(x + ex, y + 5, 2, 1, P.k); R(x + ex + 3, y + 5, 2, 1, P.k); }
        else { R(x + ex, y + 4, 1, 2, P.k); R(x + ex + 3, y + 4, 1, 2, P.k); R(x + ex - 1, y + 7, 1, 1, '#ff9aa8'); R(x + ex + 4, y + 7, 1, 1, '#ff9aa8'); }
        R(x + 3, y + 1, 2, 1, C.ver3); // 眉心朱砂
      }
      drawHat(s.style || 0, x, y + 2, robe);
    },
    drawHat,
    drawSubagent(s, t, px, py) {
      const born = s.born || 0, isCrane = Math.floor(born / 8) % 2 === 0;
      const fy = py - 18 + Math.round(Math.sin(t * 6 + born) * 2), d = s.dir < 0 ? -1 : 1;
      if (isCrane) { // 纸鹤传书
        const up = Math.floor(t * 10) % 2, hx = d > 0 ? px + 4 : px - 6;
        R(px - 5, fy + 4, 10, 3, C.crane); R(px - 4, fy + 7, 8, 1, '#cfc6b4');
        R(hx, fy, 2, 5, C.crane); R(d > 0 ? hx + 1 : hx - 2, fy - 1, 3, 2, C.crane); R(d > 0 ? hx + 4 : hx - 3, fy, 1, 1, C.ver);
        R(d > 0 ? px - 8 : px + 5, fy + 2, 3, 3, C.crane);
        if (up) { R(px - 3, fy - 3, 3, 7, '#ffffff'); R(px, fy - 1, 3, 5, '#e8e0cc'); } else { R(px - 4, fy + 6, 4, 4, '#ffffff'); R(px, fy + 6, 3, 3, '#e8e0cc'); }
        R(px - 2, fy + 5, 5, 1, s.color);
        if (s.returning) { R(px, fy + 8, 1, 3, C.gold2); pill(px, fy + 13, t); }
      } else { // 元神分身：半透明 Q 版小修士
        withAlpha(0.22, () => R(px - 7, fy - 6, 14, 22, C.jade3));
        withAlpha(0.78, () => {
          R(px - 3, fy - 3, 6, 5, P.pe); R(px - 3, fy - 4, 6, 2, C.hair); R(px - 1, fy - 6, 2, 2, C.hair);
          R(px - 2, fy - 1, 1, 1, P.k); R(px + 1, fy - 1, 1, 1, P.k);
          R(px - 4, fy + 2, 8, 6, s.color); R(px - 1, fy + 2, 2, 3, P.wh); R(px - 4, fy + 5, 8, 1, C.gold);
          R(px - 3, fy + 8, 6, 2, s.color); R(px - 2, fy + 10, 4, 2, C.jade3); R(px - 1 + Math.round(Math.sin(t * 8)), fy + 12, 2, 2, C.jade3);
        });
        if (s.returning) pill(px, fy - 11, t);
      }
      if (s.alert > 0) A.drawAlert(px, fy - 16);
    },
    drawProp(s, x, y, t) {
      const st = s.stage, tool = s.tool;
      if (st === 0) { R(x + 9, y + 5, 3, 8, C.jade3); R(x + 9, y + 5, 3, 1, P.wh); R(x + 10, y + 7, 1, 4, C.jade2); }
      else if (st === 1) { const c = EL[Math.floor(t * 4) % 5]; withAlpha(0.35, () => R(x + 7, y + 5, 9, 9, c)); R(x + 9, y + 7, 5, 5, c); R(x + 10, y + 8, 2, 2, P.wh); }
      else if (st === 2) {
        const n = Math.max(2, Math.min(6, Math.round((s.ctxPct || 30) / 15))), wob = (s.ctxPct || 0) > 72 ? Math.round(Math.sin(t * 14)) : 0;
        for (let i = 0; i < n; i++) { R(x + 8 + (i > 2 ? wob : 0), y + 9 - i * 2, 8, 2, [C.paper, C.fu, C.jade3, '#e9a0a0', '#a8c8ff', C.paper2][i % 6]); R(x + 7 + (i > 2 ? wob : 0), y + 9 - i * 2, 1, 2, C.wood3); }
        if ((s.ctxPct || 0) > 72 && Math.floor(t * 6) % 2) R(x - 3, y + 2, 2, 3, P.cy);
      } else if (st === 3) {
        if (STAGES[3].flag.retry) { const f = Math.sin(t * 18) > 0; R(x + 9, y + (f ? 3 : 7), 7, 6, '#d8b46a'); R(x + 10, y + (f ? 4 : 8), 5, 1, '#b8944a'); R(x + 11, y + (f ? 9 : 13), 1, 3, C.wood2); }
        else { withAlpha(0.3 + 0.15 * Math.sin(t * 6), () => R(x + 7, y + 4, 9, 9, C.jade3)); R(x + 9, y + 6, 5, 5, C.jade3); R(x + 10, y + 7, 2, 2, P.wh); }
      } else if (st === 4) {
        if (tool === 'fs.edit') { const dn = Math.sin(t * 14) > 0; R(x + 9, y + (dn ? 8 : 1), dn ? 8 : 2, dn ? 2 : 8, C.wood3); R(x + (dn ? 15 : 7), y + (dn ? 5 : -1), dn ? 4 : 6, dn ? 6 : 4, P.lg);
          if (dn && Math.random() < 0.35) spawn(s.x + 14, s.y - 6, (Math.random() - 0.5) * 45, -30, P.or, 0.4, 2, 80); }
        else if (tool === 'fs.read' || tool === 'fs.glob') { withAlpha(0.35, () => R(x + 5, y - 1, 7, 11, C.jade3)); R(x + 7, y + 1, 3, 7, C.jade3); R(x + 7, y + 1, 3, 1, P.wh); }
        else if (tool === 'bash') { const fl = Math.floor(t * 8) % 2; R(x + 9, y + 3 + fl, 4, 9, C.fu); R(x + 10, y + 5 + fl, 2, 5, C.ver); }
        else if (tool === 'web.search' || tool === 'web.fetch') { R(x + 9, y + 5, 6, 6, C.bronze3); R(x + 10, y + 6, 4, 4, '#9fe8ff'); R(x + 10, y + 6, 1, 1, P.wh); }
        else if (tool === 'todo.write') { R(x + 10, y + 3, 1, 8, C.wood3); R(x + 10, y + 11, 1, 2, P.k); R(x + 12, y + 8, 4, 5, C.paper); }
        else if (tool === 'subagent') { R(x + 9, y + 7, 6, 2, C.crane); R(x + 13, y + 5, 2, 2, C.crane); R(x + 10, y + 5, 2, 2, '#ffffff'); }
        else { R(x + 9, y + 6, 5, 5, C.jade3); }
      } else if (st === 5) { R(x + 9, y + 7, 5, 7, C.fu); R(x + 10, y + 9, 3, 1, C.ver); R(x + 11, y + 11, 1, 2, C.ver); R(x + 15, y + 3, 1, 8, C.wood3); R(x + 15, y + 10, 1, 2, P.k); }
      else if (st === 6) { R(x + 8, y + 9, 8, 3, C.gold); R(x + 10, y + 7, 4, 3, C.gold3); R(x + 7, y + 8, 2, 2, C.gold); R(x + 15, y + 8, 2, 2, C.gold); }
      else if (st === 7 && s.status === 'idle') {
        const o = isSitting(s) ? sitOff(s, t) : 0;
        if (s.style % 2) { R(x + 9, y + o + 7, 1, 8, C.wood3); R(x + 10, y + o + 4, 3, 7, P.wh); R(x + 11, y + o + 11, 2, 2, '#e8e0ee'); } // 拂尘
        else { R(x + 2, y + o + 12, 4, 3, P.wh); R(x + 2, y + o + 13, 4, 1, C.jade); if (Math.random() < 0.08) spawn(x + 4, y + o + 10, 0, -10, '#ffffff66', 0.7, 1); } // 灵茶
      }
    },
    drawMascot(cat, t) {
      // 🐼 灵宠滚滚（胖！系红领巾，坐下就啃灵竹）
      const x = Math.round(cat.x), y = Math.round(cat.y), d = cat.dir, nap = cat.state === 'nap', walk = cat.state === 'walk';
      R(x - 7, y - 1, 14, 2, '#00000044');
      if (nap) {
        R(x - 7, y - 6, 14, 5, P.wh); R(x - 6, y - 2, 4, 2, P.k); R(x + 2, y - 2, 4, 2, P.k); R(x - 2, y - 6, 4, 3, P.k);
        const hx = d > 0 ? x + 3 : x - 9; R(hx, y - 7, 6, 5, P.wh); R(hx, y - 8, 2, 2, P.k); R(hx + 4, y - 8, 2, 2, P.k); R(hx + 1, y - 5, 4, 1, P.k);
      } else {
        const st = walk && Math.floor(t * 8) % 2;
        R(x - 6, y - 8, 12, 7, P.wh); R(x - 5, y - 3 - (st ? 1 : 0), 4, 3, P.k); R(x + 1, y - 3 - (st ? 0 : 1), 4, 3, P.k);
        R(x - 6, y - 8, 12, 2, P.k); R(x - 7, y - 7, 2, 4, P.k); R(x + 5, y - 7, 2, 4, P.k);
        const hx = d > 0 ? x : x - 7; R(hx, y - 14, 7, 6, P.wh); R(hx, y - 15, 2, 2, P.k); R(hx + 5, y - 15, 2, 2, P.k);
        R(hx + 1, y - 12, 2, 2, P.k); R(hx + 4, y - 12, 2, 2, P.k); R(hx + 1, y - 12, 1, 1, P.wh); R(hx + 4, y - 12, 1, 1, P.wh); R(hx + 3, y - 10, 1, 1, P.k);
        R(hx, y - 8, 7, 1, C.ver); R(hx + (d > 0 ? 1 : 4), y - 7, 2, 2, C.ver);
        if (!walk) { const chew = Math.floor(t * 4) % 2; R(hx + (d > 0 ? 7 : -1), y - 16 + chew, 1, 9, '#5cbf4a'); R(hx + (d > 0 ? 8 : -3), y - 16 + chew, 2, 1, '#8ee070'); }
      }
      if (cat.hearts > 0) { const hy = y - 20 - (1.4 - cat.hearts) * 8; R(x - 2, hy, 2, 2, P.pk); R(x + 1, hy, 2, 2, P.pk); R(x - 1, hy + 1, 3, 2, P.rd); }
    },
    drawWaitSign(x, y, kind, t) {
      const blink = Math.floor(t * 5) % 2;
      if (kind === 'question') { // 玉简问号
        withAlpha(0.3, () => R(x + 4, y - 15, 14, 15, C.jade3));
        R(x + 6, y - 13, 10, 11, blink ? C.jade3 : C.jade); R(x + 6, y - 13, 10, 1, P.wh);
        R(x + 9, y - 11, 4, 1, C.ink); R(x + 12, y - 10, 1, 2, C.ink); R(x + 10, y - 8, 2, 1, C.ink); R(x + 10, y - 7, 1, 1, C.ink); R(x + 10, y - 5, 1, 1, C.ink);
      } else { // 金色掌门令
        withAlpha(0.3 + 0.2 * blink, () => R(x + 3, y - 15, 16, 15, C.gold3));
        R(x + 5, y - 13, 12, 11, blink ? C.gold3 : C.gold); R(x + 7, y - 11, 8, 7, C.ver);
        R(x + 10, y - 11, 2, 1, C.gold3); R(x + 8, y - 10, 6, 1, C.gold3); R(x + 9, y - 8, 4, 1, C.gold3); R(x + 10, y - 7, 2, 3, C.gold3);
        R(x + 10, y - 2, 2, 4, C.ver);
      }
    },
    drawMeet(m, t) {
      const p = m.age / m.dur, x = Math.round(m.x), y = Math.round(m.y - 30 - p * 6), g = A.ctx();
      if (m.kind === '429') { // 天劫小乌云
        R(x - 8, y - 2, 16, 5, '#3a3150'); R(x - 5, y - 5, 8, 4, '#4a4064'); R(x + 1, y - 4, 5, 3, '#4a4064');
        if (Math.floor(t * 10) % 2) { R(x - 1, y + 3, 2, 3, P.ye); R(x, y + 5, 2, 3, P.ye); R(x - 1, y + 7, 2, 2, P.ye); }
        return;
      }
      if (m.kind === 'chat') { // 两盏清茶
        R(x - 9, y + 1, 6, 4, P.wh); R(x - 9, y + 2, 6, 1, C.jade); R(x + 3, y + 1, 6, 4, P.wh); R(x + 3, y + 2, 6, 1, C.jade);
        for (let k = 0; k < 3; k++) { const o = Math.round(Math.sin(t * 5 + k) * 1); R(x - 7 + o, y - 2 - k * 2, 1, 2, '#ffffffaa'); R(x + 5 - o, y - 2 - k * 2, 1, 2, '#ffffffaa'); }
        return;
      }
      // 抱拳行礼（左拳右掌） + 金色灵气环
      R(x - 6, y, 3, 4, C.ver); R(x + 3, y, 3, 4, C.ver); R(x - 3, y, 4, 4, P.pe); R(x + 1, y - 1, 2, 6, P.pe);
      if (m.kind === 'salute') { R(x - 1, y - 6, 2, 2, C.gold3); R(x - 5, y - 4, 2, 1, C.gold3); R(x + 3, y - 4, 2, 1, C.gold3); return; }
      g.save(); g.globalAlpha = Math.max(0, 1 - p); g.strokeStyle = C.gold3; g.lineWidth = 1;
      g.beginPath(); g.arc(x, y + 2, 5 + p * 16, 0, Math.PI * 2); g.stroke(); g.restore();
      const c = Math.floor(t * 12) % 2 ? C.gold3 : P.wh; R(x - 9, y - 5, 2, 2, c); R(x + 8, y - 5, 2, 2, c);
    },
    drawWeather(w, t) {
      const kb = w.k.busy, ks = w.k.storm, camp = STAGES[7], gate = STAGES[0], g = A.ctx();
      const OUT = [{ x: camp.x, y: camp.y, w: camp.w, h: 132 }, { x: gate.x, y: gate.y, w: gate.w, h: 104 }, { x: MX, y: TOP_Y + RH, w: W - MX * 2, h: BOT_Y - TOP_Y - RH }];
      if (kb > 0.02 || ks > 0.02) {
        // 烟雨：低空雾带缓缓飘过
        g.globalAlpha = Math.min(0.5, 0.3 * kb + 0.2 * ks);
        for (let i = 0; i < 5; i++) R(MX + mod(i * 140 + t * 10, W) - 60, TOP_Y + RH - 6 + (i % 2) * 22, 120, 6, ks > 0.4 ? '#4a3a66' : '#d8cce6');
        for (let i = 0; i < 3; i++) R(camp.x + mod(i * 60 + t * 8, 200) - 40, camp.y + 70 + i * 12, 70, 5, ks > 0.4 ? '#3a2e55' : '#e2d8ec');
        g.globalAlpha = 1;
        OUT.forEach(r => A.rain(r, Math.round(6 * kb + 40 * ks), t, ks > 0.4 ? '#d8c8ffaa' : '#c8d8ff66', 150 + ks * 120, -0.2 - ks * 0.3));
      }
      if (ks > 0.02) {
        // 天劫：紫黑劫云 + 旋转劫眼
        A.tint('#1a0a2e', 0.24 * ks);
        g.globalAlpha = Math.min(0.92, ks * 1.15);
        for (let i = 0; i < 6; i++) cloud(camp.x - 6 + i * 28 + Math.round(Math.sin(t * 0.6 + i) * 4), camp.y + 4 + (i % 2) * 7, 34, '#2a1e40', '#1a1228');
        for (let i = 0; i < 4; i++) cloud(gate.x - 6 + i * 42 + Math.round(Math.sin(t * 0.5 + i) * 4), gate.y + 2 + (i % 2) * 5, 40, '#2e2244', '#1c142c');
        if (ks > 0.5) for (let k = 0; k < 10; k++) { const an = t * 2.4 + k * 0.628; R(camp.x + 78 + Math.cos(an) * 26, camp.y + 16 + Math.sin(an) * 6, 3, 2, k % 2 ? '#b57bff' : C.gold3); }
        g.globalAlpha = 1;
      }
      const L = A.lightning();
      if (L.flash > 0) {
        A.bolt(L.x + 2, camp.y + 14, camp.y + 128, L.seed, '#b57bff'); A.bolt(L.x, camp.y + 14, camp.y + 128, L.seed, '#ffe27a');
        if (hash(L.seed) > 0.5) A.bolt(gate.x + 16 + hash(L.seed + 3) * 70, gate.y + 8, gate.y + 100, L.seed + 7, '#ffe27a');
        A.tint('#f0e0ff', L.flash * 0.5);
      }
      if (w.rainbow > 0.01) {
        // 霞光祥瑞：金色祥云 + 彩虹
        const a = w.rainbow;
        A.tint('#ffb070', a * 0.07);
        A.rainbow(camp.x + 92, camp.y + 110, 60, a * 0.8);
        g.globalAlpha = Math.min(1, a);
        for (let i = 0; i < 3; i++) { const cx = camp.x + 30 + i * 46 + Math.round(Math.sin(t + i) * 3), cy = camp.y + 60 + (i % 2) * 10;
          cloud(cx, cy, 22, C.gold3, C.gold); R(cx + 4, cy + 5, 3, 1, C.gold2); R(cx + 14, cy + 5, 3, 1, C.gold2); }
        g.globalAlpha = 1;
        if (Math.random() < 0.08 * a) spawn(camp.x + 20 + Math.random() * 120, camp.y + 30 + Math.random() * 40, 0, -6, C.gold3, 1, 1);
      }
    },
  });
})();
