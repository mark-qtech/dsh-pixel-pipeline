'use strict';
// 主题：🚂 蒸汽魔法列车（夜行双层蒸汽列车：8 节车厢、窗外视差滚动风景、隧道、乘务员、信鸽无人机、站长猫）
(() => {
  const Art = window.PixelArt, A = Art.api;
  const { W, H, RW, RH, MX, TOP_Y, BOT_Y, WALK_TOP, WALK_BOT, X_LADDER, X_TUBE, P, STAGES } = A;
  const { R, hash, spawn, burst, addMeteor, boostSpecial } = A;

  // ---------- 调色板 ----------
  const BR = '#c99a4a', BR_L = '#f0cc78', BR_D = '#7a5a2a';
  const WD = '#5c3420', WD_D = '#3b2116', WD_L = '#7a4a2c';
  const TK = '#f3e2b0', NAVY = '#1f2a5a';
  const SKY = ['#13153a', '#1d1b48', '#2a2356', '#46305f', '#7a4066'];
  const CASES = ['#8a5a34', '#6b2f2a', '#3a5a6e', '#7a2a36', '#4a6a3a', '#a8763c', '#5a4a7a'];

  // ---------- 共享状态 ----------
  const WINS = [];                     // 本帧所有车窗矩形（天气层用来画车窗雨痕/闪电）
  let WX = { level: 'calm', k: { busy: 0, storm: 0 }, rainbow: 0 };
  let ntAt = -99, whAt = -99;          // 夜车经过 / 汽笛 彩蛋触发时间（与渲染 t 同为 performance.now 秒）
  const now = () => performance.now() / 1000;
  const MOONS = [[390, 58], [STAGES[7].x + 122, STAGES[7].y + 34]];
  const nz = (u, sd) => { const i = Math.floor(u), f = u - i, a = hash(i * 1.37 + sd), b = hash((i + 1) * 1.37 + sd); return a + (b - a) * f * f * (3 - 2 * f); };
  const alpha = (a, fn) => { const g = A.ctx(); g.globalAlpha = a; fn(); g.globalAlpha = 1; };
  const sway = (t, k = 1) => Math.round(Math.sin(t * 1.7 + k) * (0.6 + WX.k.busy * 0.6 + WX.k.storm * 2.4));

  // ---------- 窗外风景（视差：远山慢、丘陵中、树木/电线杆/围栏快；上下层不同视角；周期性隧道） ----------
  function moon(mx, my, x, y, w, h) {
    if (mx + 12 < x || mx - 12 > x + w || my + 12 < y || my - 12 > y + h) return;
    alpha(0.1, () => { R(mx - 12, my - 12, 24, 24, '#fff3c4'); R(mx - 8, my - 8, 16, 16, '#fff3c4'); });
    for (let i = -5; i < 5; i++) { const hw = Math.round(Math.sqrt(30 - (i + 0.5) * (i + 0.5))); R(mx - hw, my + i, hw * 2, 1, '#f7efc8'); }
    R(mx - 2, my - 2, 2, 2, '#ddd09a'); R(mx + 1, my + 2, 3, 2, '#ddd09a');
  }
  function scenery(x, y, w, h, t, deck) {
    const g = A.ctx(); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const bump = WX.k.storm > 0.4 && Math.floor(t * 9) % 3 === 0 ? 1 : 0;
    const top = y, b = y + h, hz = (deck ? y + Math.round(h * 0.45) : y + h - 10) + bump, sh = hz - top;
    R(x, top, w, h, SKY[0]); R(x, top + (sh * 0.4 | 0), w, sh, SKY[1]); R(x, top + (sh * 0.68 | 0), w, sh, SKY[2]);
    R(x, hz - 6, w, 6, SKY[3]); R(x, hz - 2, w, 2, SKY[4]);
    for (let i = 0; i < 5; i++) R(x + (hash(i * 7.3 + x * 0.11) * w | 0), top + 2 + (hash(i * 3.1 + x * 0.07) * Math.max(3, sh - 16) | 0), 1, 1, Math.sin(t * 2.2 + i * 1.7 + x) > 0.1 ? P.wh : '#7f8fc4');
    MOONS.forEach(m => moon(m[0], m[1], x, y, w, h));
    const strip = (spd, step, base, col, ridge, hf) => {
      const off = t * spd;
      for (let u = Math.floor((x + off) / step) * step; u - off < x + w; u += step) {
        const hh = hf(u) | 0, sx = u - off; R(sx, base - hh, step, hh + 1, col); if (ridge) R(sx, base - hh, step, 1, ridge);
      }
    };
    strip(5, 4, hz, '#2b2654', '#4d4686', u => 3 + nz(u / 46, 3) * (deck ? 6 : 12) + nz(u / 11, 7) * 3);   // 远山（月光山脊）
    strip(22, 4, hz + 1, '#1a1636', null, u => 2 + nz(u / 24, 11) * (deck ? 3 : 7));                     // 中景丘陵
    { const off = t * 22; for (let u = Math.floor((x + off) / 12) * 12; u - off < x + w; u += 12) if (hash(u * 0.173) > 0.8) R(u - off + 4, hz - 1, 1, 1, Math.sin(t * 3 + u) > -0.6 ? '#ffd36a' : '#a87a3a'); }
    // 彩蛋：对面驶来的灯火夜车
    const nt = t - ntAt;
    if (nt >= 0 && nt < 3.6) {
      const nx = W + 40 - (nt / 3.6) * (W + 360), base = hz + (deck ? 1 : 0);
      R(nx, base - 7, 12, 7, '#2a1c24'); R(nx + 7, base - 10, 3, 3, '#2a1c24'); R(nx - 1, base - 5, 2, 2, P.wh);
      alpha(0.25, () => R(nx - 22, base - 6, 21, 3, '#fff3c4'));
      for (let k = 0; k < 8; k++) { const cx0 = nx + 14 + k * 28; if (cx0 > x + w || cx0 + 26 < x) continue;
        R(cx0, base - 6, 26, 6, '#3a2430'); for (let j = 0; j < 4; j++) R(cx0 + 3 + j * 6, base - 5, 3, 2, '#ffd36a'); }
    }
    if (!deck) {
      R(x, hz + 1, w, b - hz, '#100d20');
      const off = t * 96;
      for (let k = Math.floor((x + off) / 26) - 1; k * 26 - off < x + w + 12; k++) {
        if (hash(k * 0.71) < 0.4) continue;
        const tx = k * 26 + (hash(k * 2.3) * 10 | 0) - off, th = 10 + (hash(k * 5.1) * 12 | 0);
        R(tx - 1, b - th, 3, th, '#0a0816'); R(tx - 3, b - (th * 0.72 | 0), 7, (th * 0.36 | 0), '#0a0816'); R(tx - 5, b - (th * 0.4 | 0), 11, (th * 0.4 | 0), '#0a0816');
      }
    } else {
      R(x, hz + 1, w, b - hz, '#16234a'); R(x, hz + 1, w, 2, '#22356a');
      const lakeH = Math.max(4, b - hz - 18);
      for (let i = 0; i < 6; i++) { const lx = x + ((((hash(i * 4.1 + x) * w * 2 - t * (14 + i * 4)) % w) + w) % w); R(lx, hz + 4 + (i * 5) % lakeH, 3 + (i % 3) * 2, 1, '#3d5c9e'); }
      MOONS.forEach(([mx]) => { if (mx < x - 4 || mx > x + w + 4) return;
        for (let k = 0; k < 6; k++) { const jx = ((hash(k * 3 + Math.floor(t * 6)) - 0.5) * 3) | 0; R(mx - 3 + jx, hz + 3 + k * 3, 6 - (k % 2) * 2, 1, '#f3e6a8'); } });
      const off = t * 120;
      R(x, b - 6, w, 6, '#0b1410'); R(x, b - 11, w, 1, '#1e1a14');
      for (let u = Math.floor((x + off) / 18) * 18; u - off < x + w; u += 18) { R(u - off, b - 14, 2, 10, '#1e1a14'); if (hash(u * 0.05) > 0.5) R(u - off + 6, b - 9, 8, 4, '#0b1410'); }
    }
    // 铁路电报杆 + 下垂电线（最快）
    { const off = t * 96, SP = 150;
      for (let k = Math.floor((x + off) / SP) - 1; k * SP - off < x + w + 6; k++) { const px = k * SP - off;
        R(px, top, 2, h, '#0d0a18'); R(px - 5, top + 4, 12, 2, '#0d0a18'); R(px - 5, top + 3, 1, 1, '#7fe8ff'); R(px + 6, top + 3, 1, 1, '#7fe8ff'); }
      for (let sx = x; sx < x + w; sx += 4) { const f = ((((sx + off) % SP) + SP) % SP) / SP; R(sx, top + 5 + Math.round(Math.sin(f * Math.PI) * 5), 4, 1, '#2e2850'); } }
    // 隧道：从车头（右）向车尾（左）依次吞没车窗
    { const off = t * 96, PER = 6400, TL = 560, TS = 3000;
      for (let k = Math.floor((x + off - TS - TL) / PER); k * PER + TS - off < x + w; k++) {
        const a = k * PER + TS - off, e = a + TL, ia = Math.max(a, x), ib = Math.min(e, x + w);
        if (ib <= ia) continue;
        R(ia, top, ib - ia, h, '#120b0a');
        for (let m = 0; m < TL; m += 70) { const lx = a + m; if (lx >= ia && lx < ib) { R(lx, top + 4, 4, 2, '#ffb347'); alpha(0.22, () => R(lx - 8, top + 2, 20, 6, '#ffb347')); } }
        if (a >= x && a < x + w) R(a, top, 3, h, '#5a4640');
        if (e > x && e <= x + w) R(e - 3, top, 3, h, '#5a4640');
      } }
    g.restore();
  }

  // ---------- 车厢构件 ----------
  function carriage(s, o) {
    const x = s.x, y = s.y, w = s.w;
    R(x, y, w, 132, o.wall);
    R(x, y, w, 6, '#120a08'); R(x, y + 6, w, 5, o.ceil || '#2e1a12'); R(x, y + 11, w, 1, '#00000066'); R(x, y + 12, w, 2, BR);
    for (let i = 6; i < w; i += 20) R(x + i, y + 7, 2, 2, BR_D);
    R(x, y + 14, w, 3, '#00000033');
    if (o.iron) {
      for (let ry = y + 30; ry < y + 92; ry += 22) { R(x, ry, w, 1, '#00000055'); for (let rx = x + 5; rx < x + w; rx += 10) R(rx, ry + 3, 1, 1, '#ffffff22'); }
    } else {
      for (let px = 4; px < w - 4; px += 38) { R(x + px, y + 20, 34, 70, o.pin); R(x + px + 1, y + 21, 32, 68, o.wall); R(x + px + 1, y + 21, 32, 1, '#ffffff10'); }
    }
    R(x, y + 92, w, 40, o.wain); R(x, y + 92, w, 3, BR); R(x, y + 95, w, 1, '#00000066');
    for (let px = 4; px < w - 4; px += 26) { R(x + px, y + 100, 22, 26, '#00000024'); R(x + px + 1, y + 101, 20, 1, '#ffffff12'); }
    const fy = y + 132;
    R(x, fy, w, 28, o.floor); R(x, fy, w, 2, BR_D); R(x, fy + 2, w, 1, '#00000066');
    R(x, fy + 6, w, 12, o.rug); R(x, fy + 6, w, 1, o.rugE); R(x, fy + 17, w, 1, o.rugE);
    for (let px = 6; px < w; px += 14) R(x + px, fy + 11, 3, 2, o.rugE);
    R(x, fy + 21, w, 7, '#0d0807'); R(x, fy + 21, w, 1, '#3a2418');
  }
  function win(x, y, w, h, t, deck, curtain) {
    R(x - 3, y - 3, w + 6, h + 7, WD_D); R(x - 2, y - 2, w + 4, h + 4, BR);
    scenery(x, y, w, h, t, deck);
    R(x, y + 7, w, 1, BR_D);
    alpha(0.12, () => { R(x + 2, y + 9, 2, h - 11, '#ffffff'); R(x + 5, y + 9, 1, h - 15, '#ffffff'); });
    R(x - 4, y + h + 2, w + 8, 2, BR_L);
    if (curtain) {
      const ch = (h * 0.62) | 0;
      R(x - 6, y - 5, w + 12, 3, curtain); R(x - 6, y - 2, 5, ch, curtain); R(x + w + 1, y - 2, 5, ch, curtain);
      R(x - 6, y - 2 + ch, 5, 2, BR); R(x + w + 1, y - 2 + ch, 5, 2, BR); R(x - 5, y - 1, 1, ch - 2, '#ffffff22');
    }
    WINS.push({ x, y, w, h });
  }
  function lamp(x, y, t, on, col = '#ffcf6a') {
    const sw = sway(t, x * 0.1);
    R(x, y, 1, 5, BR_D); R(x - 3 + sw, y + 5, 7, 2, BR); R(x - 2 + sw, y + 7, 5, 5, on ? '#fff0b8' : '#e8c070'); R(x - 3 + sw, y + 12, 7, 2, BR); R(x + sw, y + 14, 1, 1, BR_D);
    alpha(on ? 0.11 + 0.03 * Math.sin(t * 5) : 0.06, () => { R(x - 22 + sw, y + 4, 45, 46, col); R(x - 12 + sw, y + 6, 25, 24, col); });
  }
  function suitcase(x, y, w, h, col) {
    R(x, y, w, h, col); R(x, y, w, 1, '#ffffff26'); R(x + 2, y, 1, h, '#00000044'); R(x + w - 3, y, 1, h, '#00000044');
    R(x + (w >> 1) - 2, y - 2, 4, 2, P.dk2); R(x + (w >> 1) - 1, y + 2, 2, 1, BR_L);
  }
  function glassRain(r, n, t, col, seed) {
    for (let i = 0; i < n; i++) {
      const p = (t * (1.3 + hash(i + seed) * 0.9) + hash(i * 3.7 + seed)) % 1;
      const px = Math.round(r.x + r.w - 2 - p * (r.w + 4)), py = Math.round(r.y + 1 + hash(i * 1.9 + seed * 0.3) * (r.h - 6) + p * 5);
      if (px < r.x || px > r.x + r.w - 6 || py > r.y + r.h - 2) continue;
      R(px, py, 2, 1, col); R(px + 2, py - 1, 4, 1, col);
    }
    for (let i = 0; i < 3; i++) R(r.x + 2 + (hash(seed + i * 9.1) * (r.w - 4) | 0), r.y + 2 + (hash(seed * 2 + i) * (r.h - 4) | 0), 1, 1, col);
  }

  const C = {
    input:   { wall: '#5a1f2b', pin: '#6e2a37', wain: WD, floor: '#2a1a12', rug: '#7a2230', rugE: BR },
    prep:    { wall: '#1d3f44', pin: '#28545a', wain: '#3a2a20', floor: '#22201e', rug: '#2e4a3e', rugE: '#8ab89a' },
    context: { wall: '#3d2a1c', pin: '#4e3624', wain: WD_D, floor: '#24170f', rug: '#5a3a1e', rugE: '#b88a4a' },
    infer:   { wall: '#2b2326', wain: '#3a2e2e', floor: '#222228', rug: '#34343e', rugE: '#55556a', ceil: '#221a1c', iron: true },
    tools:   { wall: '#26303a', pin: '#313d4a', wain: '#3a2a20', floor: '#1e1c1c', rug: '#3a3226', rugE: '#9a8a5a' },
    output:  { wall: '#22324f', pin: '#2c3f63', wain: WD, floor: '#1e1812', rug: '#7a2a2a', rugE: P.ye },
    persist: { wall: '#2a2a36', pin: '#363648', wain: '#2e2a2a', floor: '#1a1818', rug: '#4a3a1a', rugE: BR_L },
  };

  Art.registerTheme({
    id: 'train', label: '🚂 蒸汽魔法列车',
    places: ['检票车厢', '安检车厢', '行李车厢', '锅炉机车头', '工程车厢', '邮政车厢', '金库车厢', '观景末节台'],
    descs: [
      '月台检票口：车票哗啦啦飞进检票机；点墙上时刻表看今日战报',
      '行李过 X 光安检、列车员咔嚓剪票，核对车票格式并发车',
      '行李架堆满上下文行李箱；超载时蒸汽压箱机把行李压成迷你小皮箱',
      '机车锅炉猛添煤、压力表狂转；429 时锅炉呛黑烟、红色泄压阀尖啸。点汽笛拉绳鸣笛、点煤堆添煤',
      '工程车厢分工位：电报机(bash) / 无人机舱门(子代理) / 路线图桌(读) / 铁砧(改) / 信号灯电台(查)',
      '邮政车厢：信件分拣入格、盖上红色邮戳，包裹沿滑槽滑出',
      '金库车厢：转动保险箱大转盘，鹅毛笔写下行车日志',
      '露天观景台：看星空与飞驰的山野；点灯笼向对面夜车挥手、点夜空许愿流星',
    ],
    mascot: { name: '🐈 站长猫', kbMsg: '🎫 站长猫跳上检票台!', petMsgs: ['♥ 喵~ 请出示车票', '♥ 呼噜噜 本站长在此', '🐾 巡查完毕，列车正点!'], sound: 'meow' },
    quips: {
      loop: ['🛤 这段路怎么又绕回来了', '🔁 再跑一圈环线…', '🚦 道岔又扳错了!', '🌀 我们是不是在原地画圈'],
      retry: ['💨 锅炉呛烟! 429 限速慢行', '🔧 敲敲泄压阀重新点火!'],
      compact: ['🧳 蒸汽压箱机启动!', '🗜 把行李压成迷你小皮箱'],
      abort: ['🛑 紧急拉闸! 全车制动!', '🛑 收到，临时停车!'],
      poke: ['🎩 别催，列车正点运行!', '🎫 请先出示车票再戳我', '☕ 红茶要洒啦!'],
      done: ['🎉 列车准点到站!', '🚉 终点站到了，收工!'],
      wait: ['🚦 等信号灯变绿…', '⏳ 请乘客确认车票'],
      idleA: '☕ 观景台喝红茶', idleB: '🌌 摇椅上数星星',
      subDeliver: '✉ 无人机送件回来!', subRecv: '👍 邮包签收!',
      meet: [['🎫 咔嚓! 查票', '🎫 票在这呢'], ['🎩 晚上好列车长', '🎩 一路顺风!'], ['🤝 换班啦!', '🚂 前面交给我'], ['🔧 借把扳手', '🔧 用完记得还']],
      meet429: [['💨 你也被限速了？', '🫠 锅炉都呛烟了'], ['🚦 前方红灯 429', '🍵 那先喝杯茶']],
      chat: [['🌙 今晚月亮真圆', '🌄 下一站看日出'], ['🚂 刚才那趟夜车好快', '👋 我还挥手了'], ['🐈 站长猫又偷吃鱼干', '😹 它可是站长']],
      salute: ['🫡 列车长，我出发了!', '🫡 保证准点送达!'],
    },
    weatherNames: { calm: '🌙 月夜行车', busy: '🌧 夜雨穿行', storm: '⛈ 雷暴疾驰', rainbow: '🌈 雨后彩虹' },
    bgm: { bpm: 112, lead: 'triangle', bass: 'square', root: 55, scale: [0, 2, 4, 7, 9],
      melody: [0, null, 2, null, 4, null, 4, null, 3, 4, 3, 2, 1, null, null, null, 1, null, 2, null, 3, null, 3, null, 4, 3, 2, 1, 0, null, null, null],
      bassLine: [0, -2, -1, -3] },
    hotspots: [
      { id: 'board', x: STAGES[0].x + 50, y: STAGES[0].y + 28, w: 44, h: 34, report: true },
      { id: 'whistle', x: STAGES[3].x + 103, y: STAGES[3].y + 14, w: 18, h: 62, sound: 'done',
        hit() { whAt = now(); const s = STAGES[3];
          for (let i = 0; i < 26; i++) spawn(s.x + 112 + (Math.random() - 0.5) * 6, s.y + 18, (Math.random() - 0.5) * 60, -14 - Math.random() * 40, i % 4 ? P.wh : '#d8e0ff', 1.1, 3, -8);
          return '<b>🚂 呜——呜！</b>拉响蒸汽汽笛！白汽冲天，全车乘客精神一振！'; } },
      { id: 'coal', x: STAGES[3].x + 2, y: STAGES[3].y + 102, w: 26, h: 30, sound: 'tool',
        hit() { boostSpecial(3.2); burst(STAGES[3].x + 64, STAGES[3].y + 100, P.or, 16, 40); return '<b>⛏ 添一铲煤</b>锅炉火苗呼地窜起，压力表指针飙升，全速前进！'; } },
      { id: 'lantern', x: STAGES[7].x + 112, y: STAGES[7].y + 12, w: 20, h: 24, sound: 'poke',
        hit() { ntAt = now(); burst(STAGES[7].x + 122, STAGES[7].y + 26, P.ye, 8, 20); return '<b>🏮 挥动灯笼</b>对面一列灯火通明的夜行列车呼啸而过，车窗里的乘客也在冲你挥手！'; } },
      { id: 'sky', x: STAGES[7].x + 40, y: STAGES[7].y + 16, w: 112, h: 60,
        hit(p) { addMeteor(p.x, p.y); return '<b>🌠 许愿流星</b>流星掠过飞驰的列车——保佑下一站全绿通过！'; } },
    ],
    scenes: {
      // 0 检票车厢：时刻表 + 检票机 + 车票飞入
      input(s, t, a) {
        WINS.length = 0;
        const x = s.x, y = s.y;
        carriage(s, C.input);
        win(x + 104, y + 26, 40, 36, t, 0, '#8a2a3a');
        // 时刻表（可点看战报）
        R(x + 50, y + 28, 44, 34, BR_D); R(x + 52, y + 30, 40, 30, '#0e1218'); R(x + 52, y + 30, 40, 5, '#6a1e2a');
        for (let i = 0; i < 5; i++) R(x + 56 + i * 7, y + 31, 4, 3, BR_L);
        const flip = a ? Math.floor(t * 2) % 4 : -1;
        for (let i = 0; i < 4; i++) { const ry = y + 38 + i * 5;
          if (i === flip && Math.floor(t * 10) % 2) for (let k = 0; k < 4; k++) R(x + 55 + k * 4, ry, 3, 3, '#e8e0c8');
          else R(x + 55, ry, 10 + (hash(i * 3) * 6 | 0), 2, '#e8e0c8');
          R(x + 72, ry, 9, 2, P.ye); R(x + 84, ry, 5, 2, i === 2 ? P.rd : P.gr); }
        // 车站挂钟
        R(x + 37, y + 38, 11, 11, BR); R(x + 38, y + 39, 9, 9, P.wh); R(x + 42, y + 40, 1, 4, P.k);
        const ca = t * 0.8; R(x + 42 + Math.round(Math.cos(ca) * 3), y + 43 + Math.round(Math.sin(ca) * 3), 1, 1, P.rd);
        lamp(x + 78, y + 12, t, a);
        // 售票柜台
        R(x + 56, y + 98, 96, 34, WD); R(x + 54, y + 95, 100, 4, BR); R(x + 54, y + 95, 100, 1, BR_L);
        for (let i = 0; i < 3; i++) R(x + 60 + i * 30, y + 104, 24, 22, '#00000028');
        R(x + 92, y + 108, 22, 9, '#1a3a2a'); R(x + 94, y + 110, 4, 5, BR_L); R(x + 100, y + 110, 4, 5, BR_L); R(x + 106, y + 110, 6, 5, BR_L);
        // 检票机 + 曲柄
        R(x + 64, y + 79, 22, 16, BR); R(x + 64, y + 79, 22, 1, BR_L); R(x + 66, y + 81, 18, 5, '#3a2216'); R(x + 68, y + 89, 4, 4, P.wh); R(x + 75, y + 89, 8, 2, a ? P.gr : P.dg);
        const cr = a ? t * 8 : 0; R(x + 86, y + 85, 3, 2, BR_D); R(x + 88 + Math.round(Math.cos(cr) * 2), y + 85 + Math.round(Math.sin(cr) * 2), 2, 2, P.rd2);
        if (a) { const k = Math.floor(t * 12) % 8; R(x + 70, y + 79 - k, 9, k, TK); R(x + 70, y + 79 - k, 9, 1, P.rd); }
        // 铃铛 + 票夹
        R(x + 94, y + 91, 6, 4, P.ye); R(x + 96, y + 89, 2, 2, P.ye);
        R(x + 134, y + 90, 12, 5, TK); R(x + 134, y + 91, 12, 1, P.rd); R(x + 135, y + 88, 10, 2, TK);
        // 车票从窗外飞入检票机
        if (a) for (let k = 0; k < 2; k++) { const p = (t * 0.9 + k * 0.5) % 1, ex = x + 118 - p * 44, ey = y + 46 - Math.sin(p * Math.PI) * 22 + p * 30;
          R(ex, ey, 9, 5, TK); R(ex, ey + 1, 9, 1, P.rd); R(ex + 6, ey, 1, 5, '#c9b27a'); }
      },
      // 1 安检车厢：X 光行李机 + 剪票台 + 吊环
      prep(s, t, a) {
        const x = s.x, y = s.y;
        carriage(s, C.prep);
        win(x + 12, y + 26, 30, 32, t, 0, '#2e4a3e'); win(x + 114, y + 26, 32, 32, t, 0, '#2e4a3e');
        for (let i = 0; i < 4; i++) { const hx = x + 52 + i * 18 + sway(t, i); R(x + 52 + i * 18, y + 14, 1, 5, '#5a3a24'); R(hx - 2, y + 19, 5, 5, '#e8d9b8'); R(hx - 1, y + 20, 3, 3, C.prep.wall); }
        // 传送带
        R(x + 28, y + 112, 122, 3, '#1a1a1e'); R(x + 28, y + 115, 122, 3, '#3a3a44');
        const ro = a ? (t * 30) % 8 : 0; for (let px = ro; px < 120; px += 8) R(x + 29 + px, y + 113, 2, 1, '#55556a');
        R(x + 34, y + 118, 3, 14, '#3a3a44'); R(x + 104, y + 118, 3, 14, '#3a3a44'); R(x + 144, y + 118, 3, 14, '#3a3a44');
        for (let k = 0; k < 3; k++) { const p = ((a ? t * 0.22 : 0) + k / 3) % 1, px = x + 30 + p * 112; suitcase(px | 0, y + 104, 13, 8, CASES[k + 1]); }
        // X 光机
        R(x + 56, y + 78, 46, 36, '#c9c3b8'); R(x + 56, y + 78, 46, 2, '#e8e2d6');
        for (let i = 0; i < 6; i++) R(x + 56 + i * 8, y + 80, 4, 4, i % 2 ? P.ye : P.k);
        R(x + 60, y + 88, 38, 24, '#141418');
        for (let i = 0; i < 9; i++) R(x + 61 + i * 4, y + 88, 3, 20 + (a ? Math.round(Math.sin(t * 6 + i) * 2) : 0), '#3a3a44');
        R(x + 74, y + 74, 8, 4, '#55556a');
        R(x + 60, y + 50, 36, 25, '#2a2a30'); R(x + 63, y + 53, 30, 18, '#0c2a18');
        R(x + 68, y + 57, 20, 10, '#1f6a3e'); R(x + 70, y + 59, 4, 6, '#7fe8a8'); R(x + 76, y + 60, 6, 2, '#7fe8a8'); R(x + 84, y + 58, 2, 7, '#7fe8a8');
        if (a) { R(x + 63, y + 53 + ((t * 20) % 18 | 0), 30, 1, P.gr); R(x + 90, y + 54, 2, 2, Math.floor(t * 4) % 2 ? P.gr : P.dg); }
        R(x + 66, y + 42, 24, 6, P.rd2); R(x + 69, y + 44, 18, 2, P.wh);
        // 剪票台
        R(x + 8, y + 96, 18, 36, WD); R(x + 6, y + 93, 22, 4, WD_L); R(x + 10, y + 102, 14, 1, BR_D);
        R(x + 10, y + 85, 11, 8, BR); R(x + 12, y + 87, 5, 2, '#3a2216');
        const clk = a && Math.floor(t * 6) % 2; R(x + 20, y + (clk ? 86 : 83), 5, 2, BR_L);
        R(x + 6, y + 90, 4, 3, TK);
        if (clk && Math.random() < 0.3) spawn(x + 14, y + 88, (Math.random() - 0.5) * 30, -22, [P.ye, P.pk, P.cy][Math.floor(Math.random() * 3)], 0.5, 1, 60);
      },
      // 2 行李车厢：行李架 + 水位计 + 蒸汽压箱机
      context(s, t, a) {
        const x = s.x, y = s.y, gauge = A.ctxGauge(), compacting = s.flag.compact > 0;
        carriage(s, C.context);
        win(x + 10, y + 42, 34, 26, t, 0, null); win(x + 52, y + 42, 34, 26, t, 0, null);
        R(x + 47, y + 50, 2, 6, BR_D); R(x + 46, y + 48, 4, 2, BR); R(x + 47, y + 45 - (Math.floor(t * 8) % 2), 2, 3, P.or);
        // 黄铜行李架
        const nRack = Math.max(2, Math.min(7, Math.round(gauge / 14))), hop = WX.k.storm > 0.4 && Math.floor(t * 6) % 2 ? 1 : 0;
        for (let i = 0; i < nRack; i++) suitcase(x + 8 + i * 11, y + 25 - (i % 2 ? hop : 0), 10, 8, CASES[i % CASES.length]);
        R(x + 6, y + 33, 84, 2, BR); R(x + 6, y + 35, 84, 1, BR_D); for (let i = 0; i < 6; i++) R(x + 8 + i * 16, y + 35, 1, 4, BR_D);
        // 地上的行李堆（随上下文水位增减）
        const SL = [[8, 116, 24, 16], [34, 118, 22, 14], [58, 114, 26, 18], [10, 102, 20, 14], [32, 104, 24, 14], [58, 100, 22, 14], [14, 90, 18, 12], [38, 92, 20, 12], [24, 80, 16, 10]];
        const nFloor = compacting ? 2 : Math.max(2, Math.min(9, Math.round(gauge / 11)));
        for (let i = 0; i < nFloor; i++) { const q = SL[i]; suitcase(x + q[0], y + q[1], q[2], q[3], CASES[(i * 3) % CASES.length]); }
        // 上下文水位计（玻璃管 + 刻度）
        const fillH = Math.round((gauge / 100) * 62);
        R(x + 89, y + 38, 8, 70, BR_D); R(x + 91, y + 40, 4, 66, '#0e1218');
        R(x + 91, y + 106 - fillH, 4, fillH, gauge > 80 ? P.rd : gauge > 60 ? P.or : P.cy); R(x + 91, y + 106 - fillH, 1, fillH, '#ffffff44');
        for (let i = 0; i < 5; i++) R(x + 97, y + 42 + i * 15, 2, 1, BR_L);
        R(x + 88, y + 34, 10, 4, BR);
        // 蒸汽压箱机
        R(x + 100, y + 20, 4, 92, BR_D); R(x + 142, y + 20, 4, 92, BR_D);
        R(x + 100, y + 18, 46, 15, BR_D); R(x + 102, y + 20, 42, 11, BR); R(x + 102, y + 20, 42, 1, BR_L);
        for (let i = 0; i < 5; i++) R(x + 105 + i * 9, y + 25, 2, 2, BR_D);
        const plateY = compacting ? y + 62 + Math.round(((Math.sin(t * 8) + 1) / 2) * 30) : y + 40;
        R(x + 121, y + 33, 4, plateY - y - 33, P.lg); R(x + 122, y + 33, 1, plateY - y - 33, P.wh);
        R(x + 103, plateY, 40, 7, compacting ? P.or : '#5a4a44'); R(x + 103, plateY + 6, 40, 1, '#00000066');
        R(x + 98, y + 104, 50, 6, '#4a3a30'); R(x + 98, y + 110, 50, 22, '#2a1e18');
        R(x + 116, y + 114, 14, 12, BR); R(x + 118, y + 116, 10, 8, P.wh);
        const na = compacting ? 0.6 + Math.sin(t * 20) * 0.2 : -2.2 + gauge / 60; R(x + 123 + Math.round(Math.cos(na) * 3), y + 120 + Math.round(Math.sin(na) * 3), 1, 1, P.rd); R(x + 123, y + 120, 1, 1, P.k);
        if (compacting) {
          const top = plateY + 7, hh = y + 104 - top, cols = [P.ye, CASES[0], CASES[2]];
          for (let i = 0; i < 3; i++) R(x + 106 + i, top + (hh * i / 3 | 0), 34 - i * 2, Math.max(1, (hh / 3 | 0)), cols[i]);
          if (Math.random() < 0.6) { spawn(x + 102, plateY + 4, -28 - Math.random() * 20, -10, P.wh, 0.6, 3); spawn(x + 144, plateY + 4, 28 + Math.random() * 20, -10, P.wh, 0.6, 3); }
        } else {
          const n = Math.max(2, Math.min(7, Math.round(gauge / 14)));
          for (let i = 0; i < n; i++) suitcase(x + 106 + (i % 2) * 2, y + 96 - i * 8, 32, 7, CASES[(i + 2) % CASES.length]);
          if (a) { const p = (t * 1.3) % 1; suitcase((x + 70 + p * 40) | 0, (y + 70 + p * 20 - Math.sin(p * Math.PI) * 24) | 0, 10, 7, P.or); }
        }
      },
      // 3 机车锅炉头：锅炉背板 + 炉门火焰 + 压力表 + 汽笛 + 煤堆
      infer(s, t, a) {
        const x = s.x, y = s.y, retry = !!s.flag.retry, boost = A.special() > 0, hot = a || boost;
        carriage(s, C.infer);
        win(x + 6, y + 30, 16, 22, t, 0, null);
        const cx = x + 64;
        alpha(hot ? 0.16 + 0.05 * Math.sin(t * 9) : 0.06, () => R(cx - 46, y + 84, 92, 60, retry ? '#ff4d00' : P.or));
        // 锅炉背板（圆顶铁壳）
        const HW = [20, 30, 35, 38, 40, 41, 42, 42];
        for (let i = 0; i < 8; i++) R(cx - HW[i], y + 26 + i * 3, HW[i] * 2, 3, '#34303a');
        R(cx - 42, y + 50, 84, 82, '#34303a'); R(cx - 42, y + 50, 2, 82, '#4c4652'); R(cx - 20, y + 26, 40, 1, '#4c4652');
        for (let i = 0; i < 8; i++) { R(cx - 39, y + 54 + i * 10, 2, 2, '#58525e'); R(cx + 37, y + 54 + i * 10, 2, 2, '#58525e'); }
        R(cx - 42, y + 76, 84, 3, BR_D); R(cx - 42, y + 76, 84, 1, BR);
        // 铜管
        R(x + 26, y + 18, 4, 114, BR_D); R(x + 26, y + 18, 1, 114, BR); R(x + 26, y + 18, 20, 3, BR_D);
        R(cx + 30, y + 14, 4, 18, BR_D); R(cx + 30, y + 14, 1, 18, BR);
        // 压力表 ×2
        [[cx - 22, y + 44], [cx + 22, y + 44]].forEach(([dx, dy], i) => {
          R(dx - 5, dy - 7, 10, 14, BR); R(dx - 7, dy - 5, 14, 10, BR); R(dx - 4, dy - 5, 8, 10, P.wh); R(dx - 5, dy - 4, 10, 8, P.wh);
          R(dx + 2, dy - 5, 3, 2, P.rd);
          const ang = retry ? -0.9 + Math.sin(t * 30 + i) * 0.18 : (hot ? -1.6 + Math.sin(t * 3 + i) * 0.4 + (boost ? 0.6 : 0) : -2.6);
          for (let k = 1; k <= 4; k++) R(dx + Math.round(Math.cos(ang) * k), dy + Math.round(Math.sin(ang) * k), 1, 1, P.k);
          R(dx, dy, 1, 1, P.rd2);
        });
        // 水位玻璃管
        R(cx - 3, y + 32, 6, 30, BR_D); R(cx - 2, y + 33, 4, 28, '#14222e');
        const wl = 12 + Math.round(Math.sin(t * (hot ? 4 : 1.2)) * 3); R(cx - 2, y + 33 + wl, 4, 28 - wl, '#3aa8d8'); R(cx - 2, y + 33 + wl, 4, 1, P.cy);
        // 炉门
        R(cx - 18, y + 88, 36, 34, BR_D); R(cx - 16, y + 90, 32, 30, '#1a1416');
        if (hot && !retry) {
          const f = Math.floor(t * 12) % 3;
          R(cx - 14, y + 92, 28, 26, '#c23a00'); R(cx - 12, y + 98 - f, 24, 20 + f, P.or); R(cx - 8, y + 104 - f * 2, 16, 14 + f * 2, P.ye); R(cx - 3, y + 110 - f, 6, 8, P.wh);
          R(cx - 14, y + 116, 28, 2, '#2a1a1a'); for (let i = 0; i < 4; i++) R(cx - 12 + i * 7, y + 114, 4, 2, '#5a2a1a');
          if (Math.random() < (boost ? 0.6 : 0.3)) spawn(cx + (Math.random() - 0.5) * 20, y + 96, (Math.random() - 0.5) * 30, -30 - Math.random() * 20, Math.random() < 0.5 ? P.ye : P.or, 0.6, 2, 30);
        } else {
          R(cx - 14, y + 92, 28, 26, '#3a2a2a'); for (let i = 0; i < 4; i++) R(cx - 10, y + 96 + i * 5, 20, 1, retry ? (Math.floor(t * 8) % 2 ? P.rd : '#5a1a1a') : '#a8320a');
          R(cx + 9, y + 104, 4, 3, BR);
        }
        // 调节杆
        const lv = hot ? Math.round(Math.sin(t * 2) * 2) : 0; R(cx + 24, y + 66, 3, 3, BR_D); R(cx + 26, y + 60 + lv, 2, 8, BR); R(cx + 25, y + 58 + lv, 4, 3, P.rd2);
        // 红色泄压警示阀（429）
        const blink = Math.floor(t * 10) % 2;
        R(x + 96, y + 48, 8, 8, retry && blink ? P.rd : '#5a1a1a'); R(x + 98, y + 44, 4, 4, BR_D); R(x + 99, y + 50, 2, 2, '#ffffff55');
        if (retry) {
          if (Math.random() < 0.55) spawn(cx + (Math.random() - 0.5) * 24, y + 92, (Math.random() - 0.5) * 30, -26, Math.random() < 0.7 ? P.k2 : P.dk, 0.95, 4, -6);
          if (Math.random() < 0.4) spawn(x + 104, y + 46, 30 + Math.random() * 10, -8, P.wh, 0.4, 2);
        }
        // 汽笛（拉绳彩蛋）
        const wt = t - whAt, pull = wt >= 0 && wt < 1.6 ? 6 : 0;
        R(x + 106, y + 14, 12, 3, BR_D); R(x + 109, y + 17, 6, 11, BR); R(x + 110, y + 17, 1, 11, BR_L); R(x + 108, y + 27, 8, 2, BR_D);
        R(x + 112, y + 29, 1, 38 + pull, '#d8c8a0'); R(x + 110, y + 67 + pull, 5, 4, '#8a2a20'); R(x + 110, y + 67 + pull, 5, 1, '#c84a3a');
        if (pull) { alpha(0.5 * (1 - wt / 1.6), () => { R(x + 100, y + 6, 26, 14, P.wh); R(x + 94, y + 2, 20, 10, P.wh); }); if (Math.random() < 0.7) spawn(x + 112, y + 16, (Math.random() - 0.5) * 40, -30, P.wh, 0.8, 3, -6); }
        // 煤堆（添煤彩蛋）+ 铁锹
        R(x + 2, y + 120, 26, 12, '#141016'); R(x + 5, y + 114, 20, 6, '#141016'); R(x + 9, y + 109, 12, 5, '#141016');
        R(x + 8, y + 116, 2, 1, '#6a6a7a'); R(x + 15, y + 111, 2, 1, '#6a6a7a'); R(x + 20, y + 122, 2, 1, '#6a6a7a'); R(x + 5, y + 125, 2, 1, '#6a6a7a');
        R(x + 22, y + 96, 2, 18, WD_L); R(x + 20, y + 112, 6, 5, P.lg);
        if (boost) for (let k = 0; k < 2; k++) { const p = (t * 1.6 + k * 0.5) % 1; R(x + 14 + p * 46, y + 106 - Math.sin(p * Math.PI) * 26, 3, 3, P.k2); }
      },
      // 4 工程车厢：电报机 / 无人机舱门 / 路线图桌 / 铁砧 / 信号灯电台
      tools(s, t, a) {
        const x = s.x, y = s.y, portal = s.flag.portal > 0, radar = s.flag.radar > 0;
        carriage(s, C.tools);
        win(x + 8, y + 28, 32, 30, t, 1, '#3a3226');
        lamp(x + 80, y + 12, t, a);
        // bash：电报台 + 纸带屏
        R(x + 8, y + 104, 32, 3, WD_L); R(x + 10, y + 107, 28, 25, WD_D); R(x + 14, y + 112, 20, 6, WD); R(x + 23, y + 114, 2, 2, BR);
        R(x + 12, y + 82, 24, 20, BR_D); R(x + 14, y + 84, 20, 14, '#0a1f14');
        for (let i = 0; i < 3; i++) R(x + 16, y + 86 + i * 4, a ? 4 + ((Math.floor(t * 5 + i * 3)) % 12) : 10 - i * 2, 2, i ? P.dg : P.gr);
        const tap = a && Math.floor(t * 9) % 2; R(x + 28, y + 101, 8, 2, BR_D); R(x + 30, y + (tap ? 99 : 98), 6, 2, BR); R(x + 34, y + 97, 2, 2, P.k2);
        if (a) { const tl = (t * 10) % 12 | 0; R(x + 8, y + 100, 4, 2, P.wh); R(x + 7, y + 102, 2, tl, P.wh); }
        // subagent：无人机发射舱门（圆形黄铜舱口）
        R(x + 41, y + 74, 16, 14, BR); R(x + 43, y + 72, 12, 18, BR); R(x + 43, y + 75, 12, 12, portal ? '#4a3410' : '#161216'); R(x + 45, y + 74, 8, 14, portal ? '#4a3410' : '#161216');
        if (portal) { const sp = t * 6; for (let k = 0; k < 3; k++) R(x + 48 + Math.round(Math.cos(sp + k * 2.1) * 4), y + 80 + Math.round(Math.sin(sp + k * 2.1) * 4), 2, 2, P.ye);
          alpha(0.2, () => R(x + 36, y + 66, 26, 30, P.ye));
          const p = (t * 0.8) % 1; R(x + 50 + p * 30, y + 76 - p * 40, 6, 2, P.wh); R(x + 52 + p * 30, y + 75 - p * 40, 2, 1, BR); }
        R(x + 48, y + 66, 3, 3, portal ? P.gr : '#5a1a1a'); R(x + 43, y + 92, 12, 2, BR_D); R(x + 44, y + 94, 2, 38, BR_D); R(x + 52, y + 94, 2, 38, BR_D);
        // 墙上路线图（小火车图标沿线行进）
        R(x + 58, y + 28, 40, 28, BR_D); R(x + 60, y + 30, 36, 24, '#e8d6a8');
        const PTS = [[63, 50], [70, 40], [79, 46], [88, 35], [93, 42]];
        for (let i = 0; i < 4; i++) { const [ax, ay] = PTS[i], [bx, by] = PTS[i + 1]; for (let k = 0; k < 4; k++) R(x + ax + (bx - ax) * k / 4, y + ay + (by - ay) * k / 4, 2, 1, '#7a2a20'); }
        PTS.forEach(([px, py]) => R(x + px - 1, y + py - 1, 3, 3, '#2a4a6a'));
        { const q = (t * 0.06) % 1 * 4, i = Math.floor(q), f = q - i, [ax, ay] = PTS[i], [bx, by] = PTS[i + 1]; R(x + ax + (bx - ax) * f - 1, y + ay + (by - ay) * f - 2, 4, 3, P.rd); }
        // 路线图桌（read/glob/todo）
        R(x + 60, y + 110, 22, 3, WD_L); R(x + 62, y + 113, 2, 19, WD_D); R(x + 78, y + 113, 2, 19, WD_D);
        R(x + 61, y + 106, 20, 4, '#e8d6a8'); R(x + 64, y + 107, 12, 1, '#7a2a20'); R(x + 74, y + 103, 4, 4, BR_L); R(x + 75, y + 104, 2, 2, P.rd);
        // 铁砧（fs.edit）
        R(x + 84, y + 112, 16, 4, '#55555f'); R(x + 80, y + 113, 4, 2, '#55555f'); R(x + 84, y + 112, 16, 1, '#8a8a96');
        R(x + 88, y + 116, 8, 8, '#3a3a44'); R(x + 85, y + 124, 14, 8, '#3a3a44');
        R(x + 92, y + 108, 6, 2, P.lg); R(x + 96, y + 104, 2, 6, WD_L);
        // web：信号灯 + 电台天线
        R(x + 107, y + 76, 3, 56, '#2a2a30'); R(x + 103, y + 128, 11, 4, '#2a2a30');
        R(x + 101, y + 56, 15, 22, P.k2); R(x + 101, y + 56, 15, 1, BR);
        const bl = Math.floor(t * 3) % 2;
        R(x + 104, y + 59, 9, 7, radar ? (bl ? P.gr : '#0f3a1c') : '#0f3a1c'); R(x + 104, y + 68, 9, 7, radar ? '#5a1020' : P.rd);
        R(x + 105, y + 60, 2, 2, '#ffffff55'); R(x + 105, y + 69, 2, 2, '#ffffff55');
        R(x + 108, y + 38, 1, 18, P.lg); R(x + 107, y + 36, 3, 3, P.rd);
        if (radar) { const g = A.ctx(); g.strokeStyle = P.cy; g.lineWidth = 1;
          for (let k = 0; k < 2; k++) { const r = 4 + ((t * 26 + k * 9) % 18); g.globalAlpha = 1 - r / 22; g.beginPath(); g.arc(x + 108.5, y + 37.5, r, -2.6, -0.5); g.stroke(); }
          g.globalAlpha = 1; }
      },
      // 5 邮政车厢：分拣格 + 邮戳机 + 包裹滑槽
      output(s, t, a) {
        const x = s.x, y = s.y;
        carriage(s, C.output);
        win(x + 58, y + 26, 40, 32, t, 1, '#7a2a2a');
        lamp(x + 128, y + 12, t, a);
        // 分拣格
        R(x + 6, y + 24, 46, 68, WD_D); R(x + 6, y + 24, 46, 2, BR);
        const LC = [TK, P.wh, '#ffd0d8', '#cfe0ff'], hot = a ? Math.floor(t * 2) % 20 : -1;
        for (let c = 0; c < 4; c++) for (let r = 0; r < 5; r++) { const i = c * 5 + r; R(x + 8 + c * 11, y + 27 + r * 13, 9, 11, '#1e120c');
          if (hash(i * 1.7) > 0.3 || i === hot) R(x + 9 + c * 11, y + 32 + r * 13, 7, 5, i === hot ? P.ye : LC[i % 4]); }
        // 邮袋
        R(x + 110, y + 24, 2, 5, BR_D); R(x + 106, y + 28, 10, 3, '#5a3a24'); R(x + 103, y + 31, 16, 22, '#8a6a44'); R(x + 104, y + 52, 14, 2, '#6a4a2c');
        R(x + 107, y + 38, 8, 7, P.rd2); R(x + 109, y + 40, 4, 3, P.wh);
        // 分拣桌 + 邮戳机
        R(x + 10, y + 98, 94, 4, WD_L); R(x + 12, y + 102, 90, 30, WD_D); R(x + 16, y + 106, 38, 20, '#00000024'); R(x + 60, y + 106, 38, 20, '#00000024');
        R(x + 18, y + 94, 10, 4, P.wh); R(x + 30, y + 95, 9, 3, '#cfe0ff'); R(x + 42, y + 93, 9, 5, TK); R(x + 44, y + 94, 3, 2, P.rd);
        R(x + 64, y + 92, 22, 6, BR_D); R(x + 82, y + 66, 3, 28, BR_D); R(x + 70, y + 66, 15, 3, BR_D);
        const sy = y + 70 + (a && Math.sin(t * 9) > 0 ? 10 : 0);
        R(x + 68, sy, 12, 6, BR); R(x + 70, sy + 6, 8, 3, P.rd2); R(x + 73, y + 69, 2, sy - y - 69, P.lg);
        R(x + 67, y + 88, 14, 4, P.wh); if (a) R(x + 71, y + 89, 5, 2, P.rd);
        if (a && sy > y + 75 && Math.random() < 0.3) spawn(x + 74, y + 86, (Math.random() - 0.5) * 30, -16, P.rd, 0.4, 1, 60);
        // 包裹滑槽
        for (let i = 0; i < 8; i++) R(x + 108 + i * 5, y + 66 + i * 8, 8, 3, BR_D);
        R(x + 140, y + 112, 14, 20, '#0e0a08'); R(x + 139, y + 110, 16, 2, BR);
        for (let k = 0; k < 2; k++) { const p = ((a ? t * 0.6 : 0.1) + k * 0.5) % 1, px = x + 106 + p * 36, py = y + 56 + p * 64;
          R(px, py, 10, 8, '#c08850'); R(px + 4, py, 2, 8, '#6a4a2c'); R(px, py + 3, 10, 1, '#6a4a2c'); }
      },
      // 6 金库车厢：圆形保险门 + 航行日志 + 金条
      persist(s, t, a) {
        const x = s.x, y = s.y;
        carriage(s, C.persist);
        win(x + 10, y + 28, 34, 30, t, 1, null);
        for (let i = 0; i < 4; i++) R(x + 15 + i * 8, y + 28, 2, 30, '#3a3a44');
        lamp(x + 60, y + 12, t, a);
        // 圆形保险门
        const cx = x + 104, cy = y + 64;
        for (let i = -5; i < 5; i++) { const hw = Math.round(Math.sqrt(900 - (i * 6 + 3) * (i * 6 + 3))); R(cx - hw, cy + i * 6, hw * 2, 6, BR_D); }
        for (let i = -4; i < 4; i++) { const hw = Math.round(Math.sqrt(625 - (i * 6 + 3) * (i * 6 + 3))); R(cx - hw, cy + i * 6, hw * 2, 6, '#4a4a58'); }
        R(cx - 18, cy - 20, 3, 40, '#5e5e70');
        R(cx - 35, cy - 16, 5, 7, BR); R(cx - 35, cy + 9, 5, 7, BR);
        for (let k = 0; k < 8; k++) { const an = k * Math.PI / 4; R(cx + Math.round(Math.cos(an) * 22) - 1, cy + Math.round(Math.sin(an) * 22) - 1, 3, 3, BR_L); }
        const rot = a ? t * 2.5 : 0.3;
        for (let k = 0; k < 4; k++) { const an = rot + k * Math.PI / 2; for (let j = 4; j <= 12; j += 4) R(cx + Math.round(Math.cos(an) * j) - 1, cy + Math.round(Math.sin(an) * j) - 1, 2, 2, BR); R(cx + Math.round(Math.cos(an) * 14) - 2, cy + Math.round(Math.sin(an) * 14) - 2, 4, 4, P.rd2); }
        R(cx - 4, cy - 4, 8, 8, BR_L); R(cx - 2, cy - 2, 4, 4, BR_D);
        R(cx - 9, cy + 32, 18, 5, BR_L); R(cx - 7, cy + 33, 14, 3, BR_D);
        if (a && Math.random() < 0.2) spawn(cx + (Math.random() - 0.5) * 30, cy - 10, 0, -20, P.ye, 0.6, 1);
        // 航行日志讲台 + 鹅毛笔
        R(x + 28, y + 104, 6, 28, WD); R(x + 22, y + 128, 18, 4, WD_D); R(x + 16, y + 96, 30, 5, WD_L);
        R(x + 16, y + 89, 30, 7, P.wh); R(x + 31, y + 89, 1, 7, '#c9b27a');
        const lines = a ? 1 + (Math.floor(t * 2) % 3) : 3;
        for (let i = 0; i < 3; i++) { R(x + 18, y + 91 + i * 2, 10, 1, '#5a5a7a'); if (i < lines) R(x + 33, y + 91 + i * 2, 10 - (i === lines - 1 && a ? (Math.floor(t * 8) % 8) : 0), 1, '#5a5a7a'); }
        const qx = x + 40 + (a ? Math.round(Math.sin(t * 9) * 2) : 0); R(qx, y + 79, 2, 10, P.wh); R(qx + 2, y + 80, 2, 6, '#d8d8e8'); R(qx, y + 88, 1, 2, P.k);
        R(x + 18, y + 92, 2, 3, '#1a1a2a');
        // 保险小箱 + 金条
        R(x + 54, y + 112, 18, 20, '#3a3a48'); R(x + 54, y + 112, 18, 2, '#55556a'); R(x + 54, y + 112, 3, 3, BR); R(x + 69, y + 112, 3, 3, BR); R(x + 61, y + 119, 4, 4, BR_L);
        R(x + 126, y + 126, 11, 6, P.ye); R(x + 138, y + 126, 11, 6, P.ye); R(x + 132, y + 120, 11, 6, P.or); R(x + 127, y + 126, 9, 1, P.wh); R(x + 133, y + 120, 9, 1, '#fff1a8');
        if (Math.floor(t * 2 + 1) % 5 === 0) R(x + 141, y + 127, 2, 2, P.wh);
      },
      // 7 观景末节台：露天全景 + 雨篷 + 灯笼 + 摇椅
      next(s, t) {
        const x = s.x, y = s.y;
        scenery(x, y + 14, s.w, 118, t, 1);
        WINS.push({ x, y: y + 14, w: s.w, h: 88, open: true });
        A.meteors().forEach(m => { R(m.x, m.y, 3, 2, P.wh); R(m.x + 3, m.y - 1, 7, 1, '#ffe9a8'); });
        // 条纹雨篷
        R(x, y, s.w, 3, '#2a1a12'); R(x, y + 3, s.w, 8, '#e8d9b8');
        for (let i = 0; i < s.w; i += 12) { R(x + i, y + 3, 6, 8, '#b8323c'); R(x + i + 1, y + 11, 4, 2, '#b8323c'); R(x + i + 7, y + 11, 4, 2, '#e8d9b8'); }
        R(x, y + 3, s.w, 1, '#ffffff33');
        R(x + 3, y + 13, 3, 119, BR_D); R(x + s.w - 6, y + 13, 3, 119, BR_D);
        // 车尾红灯
        const tb = Math.floor(t * 2) % 2; R(x + 6, y + 88, 6, 7, P.dk2); R(x + 7, y + 89, 4, 5, tb ? P.rd : '#7a1020');
        if (tb) alpha(0.18, () => R(x + 2, y + 84, 14, 14, P.rd));
        // 灯笼（挥手彩蛋）
        const sw = sway(t, 3), nt = t - ntAt, waving = nt >= 0 && nt < 3.6, wv = waving ? Math.round(Math.sin(t * 12) * 3) : 0;
        R(x + 122, y + 13, 1, 6, BR_D);
        R(x + 117 + sw + wv, y + 18, 11, 2, BR); R(x + 118 + sw + wv, y + 20, 9, 11, BR_D); R(x + 119 + sw + wv, y + 21, 7, 9, '#ffcf6a'); R(x + 121 + sw + wv, y + 24, 3, 4, P.wh); R(x + 117 + sw + wv, y + 31, 11, 2, BR);
        alpha(waving ? 0.24 : 0.12, () => { R(x + 106 + sw, y + 12, 33, 30, '#ffcf6a'); R(x + 112 + sw, y + 16, 21, 20, '#ffcf6a'); });
        // 望远镜
        R(x + 132, y + 82, 12, 3, BR); R(x + 130, y + 84, 4, 2, BR_D); R(x + 142, y + 80, 3, 3, BR_L);
        R(x + 136, y + 85, 1, 17, '#3a2a20'); R(x + 133, y + 92, 1, 10, '#3a2a20'); R(x + 140, y + 92, 1, 10, '#3a2a20');
        // 观景栏杆
        R(x, y + 102, s.w, 3, BR); R(x, y + 102, s.w, 1, BR_L); R(x, y + 117, s.w, 2, BR_D);
        for (let px = 6; px < s.w; px += 12) { R(x + px, y + 105, 2, 27, BR_D); R(x + px + 5, y + 109, 3, 3, BR_D); }
        // 甲板地板
        const fy = y + 132; R(x, fy, s.w, 28, '#4a2e1c'); R(x, fy, s.w, 2, BR); R(x, fy + 2, s.w, 1, '#00000066');
        for (let i = 0; i < 4; i++) R(x, fy + 6 + i * 4, s.w, 1, '#3a2214');
        for (let i = 0; i < 6; i++) R(x + 10 + i * 26 + (i % 2) * 8, fy + 6 + (i % 4) * 4, 1, 4, '#2a180c');
        R(x, fy + 21, s.w, 7, '#0d0807'); R(x, fy + 21, s.w, 1, '#3a2418');
        // 摇椅 ×2 + 茶几
        [[44, 0], [96, 1.6]].forEach(([dx, ph]) => {
          const rk = Math.round(Math.sin(t * 2 + ph) * 1.5), cx = x + dx;
          R(cx + (rk > 0 ? 1 : 0), y + 108 + Math.abs(rk), 2, 17, WD_L); R(cx, y + 124 + rk, 15, 2, WD_L); R(cx + 2, y + 122 + rk, 11, 2, '#b8323c');
          R(cx + 2, y + 126 + rk, 1, 5, WD); R(cx + 12, y + 126 - rk, 1, 5, WD); R(cx - 2, y + 131, 19, 1, WD_D);
          R(cx + 12, y + 116 + rk, 3, 2, WD_L);
        });
        R(x + 72, y + 116, 14, 2, WD_L); R(x + 78, y + 118, 2, 13, WD_D); R(x + 75, y + 131, 8, 1, WD_D);
        R(x + 74, y + 111, 6, 5, P.wh); R(x + 80, y + 112, 2, 2, P.wh); R(x + 75, y + 110, 4, 1, BR); R(x + 82, y + 113, 3, 3, P.wh);
        if (Math.random() < 0.12) spawn(x + 77, y + 108, (Math.random() - 0.5) * 4, -12, '#ffffff88', 0.9, 2);
      },
    },
    connectors(t, loopActive, loopWarn) {
      const cy = TOP_Y + RH, bw = W - MX * 2, busy = WX.k.busy;
      // 车顶 + 烟囱蒸汽（车头在右，烟往车尾飘）
      R(0, 0, W, TOP_Y, '#0c0809'); R(MX, 3, bw, 5, '#2a1c16'); R(MX, 3, bw, 1, '#3e2a20'); R(MX, 7, bw, 1, BR_D);
      for (let i = MX + 6; i < W - MX; i += 16) R(i, 5, 2, 1, BR_D);
      R(586, 0, 12, 4, '#1a1214'); R(584, 3, 16, 1, BR_D);
      for (let i = 0; i < 8; i++) { const p = (t * 0.45 + i / 8) % 1, px = 588 - p * 560, r = 2 + p * 4;
        alpha((1 - p) * 0.45 * (1 + busy * 0.5), () => R(px - r, Math.max(0, 2 - r * 0.4), r * 2, Math.min(7, r * 1.4), '#d8d4e0')); }
      // 车头 / 车尾端板
      R(0, TOP_Y, MX, H - TOP_Y, '#0c0809'); R(W - MX, TOP_Y, MX, H - TOP_Y, '#0c0809');
      R(W - MX, TOP_Y, 2, BOT_Y + RH - TOP_Y, BR_D); R(MX - 2, TOP_Y, 2, BOT_Y + RH - TOP_Y, BR_D);
      R(W - 5, BOT_Y + 60, 4, 6, Math.floor(t * 3) % 2 ? P.ye : '#a88a2a'); alpha(0.2, () => R(W - 7, BOT_Y + 54, 7, 18, P.ye));
      // 车厢间风挡（折叠皮腔）
      for (let c = 1; c <= 3; c++) { const wx = MX + c * RW;
        [TOP_Y, BOT_Y].forEach(ry => { R(wx - 3, ry + 12, 6, 120, '#140d0b'); for (let py = ry + 14; py < ry + 130; py += 5) R(wx - 3, py, 6, 1, '#3a2a22'); R(wx - 4, ry + 12, 1, 120, BR_D); R(wx + 3, ry + 12, 1, 120, BR_D); }); }
      // 上下层之间：钢梁 + 主蒸汽管 + 阀门喷汽
      R(MX, cy, bw, 24, '#1a1210'); R(MX, cy, bw, 2, BR); R(MX, cy + 2, bw, 1, '#00000088');
      R(MX + 40, cy + 7, bw - 90, 5, '#5b4024'); R(MX + 40, cy + 7, bw - 90, 1, BR_L); R(MX + 40, cy + 11, bw - 90, 1, '#2a1c10');
      for (let fx = MX + 52; fx < W - MX - 50; fx += 60) R(fx, cy + 6, 3, 7, BR);
      for (let i = 0; i < 7; i++) { const px = MX + 44 + ((t * 48 * (loopActive ? 2 : 1) + i * 84) % (bw - 100)); R(px, cy + 9, 8, 2, loopWarn ? P.or : '#fff1e8aa'); }
      for (let i = MX + 4; i < W - MX; i += 12) R(i, cy + 17, 2, 2, '#3a2a20');
      [130, 290, 450].forEach((vx, i) => { R(vx, cy + 3, 4, 4, BR_D); R(vx - 2, cy + 1, 8, 2, P.rd2);
        if (Math.random() < 0.025 * (1 + busy * 3)) spawn(vx + 2, cy + 1, (Math.random() - 0.5) * 10, -14, '#ffffffaa', 0.7, 2); });
      for (let c = 1; c <= 3; c++) { const wx = MX + c * RW; R(wx - 5, cy + 4, 10, 17, '#0f0a09'); R(wx - 2, cy + 10, 4, 4, BR_D); }
      R(MX, BOT_Y - 3, bw, 3, '#0a0606');
      // 铁轨 + 车轮（连杆转动）
      const ry = BOT_Y + RH;
      R(0, ry, W, H - ry, '#07060a');
      const so = (t * 120) % 14; for (let sx = -so; sx < W; sx += 14) R(sx, ry + 4, 8, 3, '#3a2a20');
      R(0, ry + 2, W, 2, '#8a8f9c'); R(0, ry + 2, W, 1, '#c2c6d0');
      [4, 5, 6, 7].forEach(i => { const st = STAGES[i]; [st.x + 24, st.x + 112].forEach(bx => {
        const an = -t * 12; R(bx - 2, ry - 8, 24, 3, '#1a1416');
        for (let k = 0; k < 2; k++) { const wx = bx + k * 16;
          R(wx - 4, ry - 6, 8, 12, '#2a2226'); R(wx - 6, ry - 4, 12, 8, '#2a2226'); R(wx - 5, ry - 5, 10, 1, '#4a4248');
          R(wx + Math.round(Math.cos(an) * 4) - 1, ry + Math.round(Math.sin(an) * 4) - 1, 2, 2, BR); R(wx - 1, ry - 1, 2, 2, BR_L); }
        R(bx + Math.round(Math.cos(an) * 3), ry + Math.round(Math.sin(an) * 3) - 1, 18, 2, P.lg); }); });
      // 左：黄铜螺旋楼梯（7 ↔ 0）
      const lx = X_LADDER, y0 = TOP_Y + 124, y1 = WALK_BOT + 2;
      R(lx - 10, y0, 1, y1 - y0, BR_D); R(lx + 10, y0, 1, y1 - y0, BR_D);
      for (let sy = y0 + 6, i = 0; sy < y1; sy += 7, i++) { const ph = i % 4, L = [9, 4, 1, 4][ph], Rt = [1, 4, 9, 4][ph];
        R(lx - L, sy, L + Rt + 2, 2, ph % 2 ? WD_L : '#9a6238'); R(lx - L, sy + 2, L + Rt + 2, 1, '#00000077'); }
      R(lx - 1, y0, 3, y1 - y0, BR); R(lx, y0, 1, y1 - y0, BR_L); R(lx - 2, y0 - 3, 5, 3, BR_L);
      // 右：蒸汽升降梯（3 ⇄ 4 推理-工具循环）
      const tx = X_TUBE - 12, ty0 = TOP_Y + 106, ty1 = WALK_BOT + 4, th = ty1 - ty0;
      R(tx - 2, ty0, 28, th, '#0d0b0e');
      alpha(loopWarn ? 0.26 : loopActive ? 0.18 : 0.08, () => R(tx, ty0, 24, th, loopWarn ? P.or : '#ffcf6a'));
      for (let yy = ty0 + 10; yy < ty1; yy += 18) R(tx, yy, 24, 1, BR_D);
      const rail = loopWarn && Math.floor(t * 6) % 2 ? P.or : BR; R(tx - 2, ty0, 2, th, rail); R(tx + 24, ty0, 2, th, rail);
      const pa = t * (loopActive ? 6 : 1.5); R(tx + 6, ty0, 12, 3, BR_D); R(tx + 8, ty0 + 3, 8, 6, BR); R(tx + 11 + Math.round(Math.cos(pa) * 3), ty0 + 5 + Math.round(Math.sin(pa) * 2), 2, 2, BR_D);
      const cageY = ty0 + 14 + ((Math.sin(t * (loopActive ? 2.4 : 0.5)) + 1) / 2) * (th - 46);
      R(tx + 11, ty0 + 9, 2, cageY - ty0 - 9, '#8a8f9c');
      R(tx + 1, cageY, 22, 28, BR_D); R(tx + 3, cageY + 2, 18, 24, '#2a1c14'); R(tx + 4, cageY + 3, 16, 5, loopActive ? '#ffcf6a88' : '#ffcf6a44');
      R(tx + 8, cageY + 2, 1, 24, BR_D); R(tx + 15, cageY + 2, 1, 24, BR_D); R(tx + 1, cageY + 26, 22, 2, BR); R(tx + 1, cageY, 22, 1, BR_L);
      R(tx + 6, ty1 - 10, 12, 10, '#3a2a22'); R(tx + 10, ty1 - 14, 4, 4, BR_D);
      if (loopActive && Math.random() < 0.25) spawn(tx + 12, ty1 - 14, (Math.random() - 0.5) * 20, -18, '#ffffffaa', 0.6, 2);
      R(tx - 16, cy + 6, 3, 12, loopWarn ? (Math.floor(t * 6) % 2 ? P.or : P.rd) : P.ye); R(tx - 9, cy + 6, 3, 12, loopActive ? P.gr : P.dg);
    },
    drawHat(style, x, y, col) {
      const st = style % 6;
      if (st === 0) { R(x - 1, y - 4, 10, 4, col); R(x - 1, y - 1, 10, 1, P.k2); R(x - 2, y, 12, 1, P.k); R(x + 3, y - 3, 2, 2, P.ye); }            // 列车长大檐帽
      else if (st === 1) { R(x - 1, y - 3, 10, 3, '#d8dbe6'); for (let i = 0; i < 3; i++) R(x + i * 3, y - 3, 1, 3, '#3a5ea8'); R(x - 2, y, 12, 1, col); } // 司机条纹帽
      else if (st === 2) { R(x - 1, y - 3, 10, 3, P.dk2); R(x - 1, y, 10, 1, col); R(x, y - 1, 3, 2, P.cy); R(x + 5, y - 1, 3, 2, P.cy); }          // 司炉护目镜帽
      else if (st === 3) { R(x + 1, y - 5, 7, 5, col); R(x + 1, y - 5, 7, 1, P.ye); R(x + 1, y - 1, 7, 1, P.ye); R(x + 6, y - 6, 2, 1, P.ye); }    // 行李员圆筒帽
      else if (st === 4) { R(x - 2, y - 5, 12, 4, col); R(x - 1, y - 1, 10, 1, P.ye); R(x + 3, y - 4, 2, 2, P.wh); R(x - 1, y, 10, 1, P.k); }      // 站长高帽
      else { R(x - 1, y - 2, 10, 3, col); R(x + 8, y - 1, 3, 2, col); R(x + 1, y - 3, 6, 1, P.cy); }                                             // 机修头巾
    },
    drawBody(s, x, y, t, leg, climb) {
      const c = s.color, st = s.style % 6;
      R(x, y + 16, 3, 3 - (leg ? 1 : 0), '#1d2140'); R(x + 5, y + 16, 3, 3 - (leg ? 0 : 1), '#1d2140');
      R(x, y + 18 - (leg ? 1 : 0), 3, 1, P.k); R(x + 5, y + 18 - (leg ? 0 : 1), 3, 1, P.k);
      R(x - 1, y + 9, 10, 7, c); R(x - 1, y + 15, 10, 1, '#00000055'); R(x + 3, y + 10, 2, 6, '#00000030');
      R(x + 2, y + 9, 4, 1, P.wh); R(x + 3, y + 10, 2, 1, st === 3 ? P.rd : P.k2);
      R(x + 1, y + 11, 1, 1, P.ye); R(x + 6, y + 11, 1, 1, P.ye); R(x + 1, y + 13, 1, 1, P.ye); R(x + 6, y + 13, 1, 1, P.ye);
      if (st === 0) R(x + 6, y + 14, 2, 1, BR_L);
      const arm = climb ? (Math.floor(t * 10) % 2 ? -2 : 1) : 0;
      R(x - 3, y + 10 + arm, 2, 5, c); R(x - 3, y + 13 + arm, 2, 1, P.ye); R(x - 3, y + 14 + arm, 2, 2, P.pe);
      R(x + 9, y + 10 - arm, 2, 5, c); R(x + 9, y + 13 - arm, 2, 1, P.ye); R(x + 9, y + 14 - arm, 2, 2, P.pe);
      R(x, y + 2, 8, 7, P.pe); R(x, y + 7, 8, 2, P.pe2);
      const ex = s.dir < 0 ? 1 : 2;
      if (!climb) {
        R(x + ex, y + 4, 2, 2, P.k); R(x + ex + 4, y + 4, 2, 2, P.k);
        if (s.stage === 7 && s.status === 'idle') { R(x + ex, y + 4, 2, 1, P.pe); R(x + ex + 4, y + 4, 2, 1, P.pe); }
        if (st === 4) R(x + 1, y + 7, 6, 1, '#6a4428');
        if (st === 2) R(x + (s.dir < 0 ? 5 : 1), y + 6, 2, 1, '#00000055');
      }
      this.drawHat(st, x, y + 2, c);
    },
    drawSubagent(s, t, px, py) {
      // 黄铜信鸽无人机：螺旋桨 + 纸翼 + 镜头眼；返程挂邮袋
      const fy = py - 17 + Math.round(Math.sin(t * 8 + s.born) * 2), sp = Math.floor(t * 20) % 2;
      R(px - (sp ? 6 : 2), fy - 4, sp ? 13 : 5, 1, P.lg); R(px, fy - 3, 1, 2, BR_D);
      R(px - 4, fy - 1, 9, 8, BR); R(px - 5, fy + 1, 11, 4, BR); R(px - 3, fy - 1, 7, 1, BR_L);
      R(px - 5, fy + 4, 11, 1, s.color);
      R(px - 3, fy + 1, 2, 2, P.k); R(px + 2, fy + 1, 2, 2, P.k); R(px - 3, fy + 1, 1, 1, P.cy); R(px + 2, fy + 1, 1, 1, P.cy);
      const wf = Math.floor(t * 12) % 2; R(px - 9, fy + (wf ? 1 : 3), 4, 2, P.wh); R(px + 6, fy + (wf ? 1 : 3), 4, 2, P.wh);
      if (s.returning) { R(px, fy + 7, 1, 2, BR_D); R(px - 4, fy + 9, 9, 7, '#8a5a34'); R(px - 4, fy + 9, 9, 1, '#5a3a24'); R(px - 2, fy + 11, 5, 3, P.wh); R(px, fy + 12, 2, 1, P.rd); }
      else { R(px - 2, fy + 7, 1, 2, BR_D); R(px + 2, fy + 7, 1, 2, BR_D); }
      if (Math.random() < 0.04) spawn(px, fy + 8, 0, 10, '#ffffff66', 0.4, 1);
      if (s.alert > 0) A.drawAlert(px, fy - 14);
    },
    drawProp(s, x, y, t) {
      const st = s.stage, tool = s.tool;
      if (st === 0) { R(x + 9, y + 7, 8, 5, TK); R(x + 9, y + 8, 8, 1, P.rd); R(x + 14, y + 7, 1, 5, '#c9b27a'); }
      else if (st === 1) { const cl = Math.floor(t * 8) % 2; R(x + 9, y + 9, 6, 2, BR); R(x + 13, y + (cl ? 7 : 5), 5, 2, BR_L); R(x + 15, y + 9, 3, 3, TK);
        if (cl && Math.random() < 0.15) spawn(s.x + 14, s.y - 8, (Math.random() - 0.5) * 30, -20, [P.ye, P.pk, P.cy][Math.floor(Math.random() * 3)], 0.45, 1, 60); }
      else if (st === 2) { const pc = s.ctxPct || 0, wob = pc > 72 ? Math.round(Math.sin(t * 14)) : 0;
        R(x + 8 + wob, y + 8, 9, 6, '#8a5a34'); R(x + 8 + wob, y + 10, 9, 1, BR); R(x + 11 + wob, y + 6, 3, 2, P.dk2); R(x + 15 + wob, y + 9, 2, 3, P.wh);
        if (pc > 72 && Math.floor(t * 6) % 2) R(x - 3, y + 2, 2, 3, P.cy); }
      else if (st === 3) {
        if (STAGES[3].flag.retry) { const w = Math.sin(t * 16) > 0; R(x + 9, y + (w ? 6 : 0), w ? 8 : 2, w ? 2 : 8, P.lg); R(x + (w ? 16 : 8), y + (w ? 5 : -1), 3, 3, P.lg); }
        else { const up = Math.sin(t * 7) > 0; R(x + 9, y + (up ? 3 : 7), 2, 8, WD_L); R(x + 10, y + (up ? 1 : 13), 6, 3, P.lg); if (up) R(x + 11, y, 3, 1, P.k2); }
      } else if (st === 4) {
        if (tool === 'fs.edit') { const dn = Math.sin(t * 14) > 0; R(x + 9, y + (dn ? 8 : 1), dn ? 8 : 2, dn ? 2 : 8, WD_L); R(x + (dn ? 15 : 7), y + (dn ? 5 : -1), dn ? 4 : 6, dn ? 6 : 4, '#6a6a76');
          if (dn && Math.random() < 0.3) spawn(s.x + 14, s.y - 6, (Math.random() - 0.5) * 45, -30, P.ye, 0.4, 2, 80); }
        else if (tool === 'fs.read' || tool === 'fs.glob') { R(x + 8, y + 6, 9, 6, '#e8d6a8'); R(x + 10, y + 8, 5, 1, '#7a2a20'); R(x + 13, y + 3, 4, 4, BR); R(x + 14, y + 4, 2, 2, P.cy); }
        else if (tool === 'todo.write') { R(x + 9, y + 4, 6, 8, WD_L); R(x + 10, y + 5, 4, 6, P.wh); R(x + 10, y + 6, 3, 1, P.k2); R(x + 10, y + 8, 3, 1, P.k2); }
        else if (tool === 'bash') { R(x + 8, y + 8 + (Math.floor(t * 12) % 2), 4, 2, P.pe); }
        else if (tool === 'web.search' || tool === 'web.fetch') { R(x + 9, y + 6, 6, 5, P.k2); R(x + 10, y + 7, 2, 2, P.gr); R(x + 13, y - 2, 1, 8, P.lg); R(x + 12, y - 3, 3, 2, P.rd); }
        else { R(x + 9, y + 7, 5, 5, BR); R(x + 10, y + 8, 3, 3, '#ffcf6a'); }
      } else if (st === 5) { R(x + 8, y + 7, 9, 6, P.wh); R(x + 8, y + 7, 9, 1, '#c8c0b0'); R(x + 9, y + 8, 3, 2, '#c8c0b0'); R(x + 12, y + 9, 3, 3, P.rd); }
      else if (st === 6) { R(x + 9, y + 9, 6, 1, P.ye); R(x + 14, y + 7, 4, 4, P.ye); R(x + 15, y + 8, 2, 2, P.k2); R(x + 9, y + 10, 1, 2, P.ye); R(x + 11, y + 10, 1, 1, P.ye); }
      else if (st === 7 && s.status === 'idle') {
        if (s.style % 2) { R(x + 8, y + 11, 8, 1, P.wh); R(x + 9, y + 7, 5, 4, P.wh); R(x + 14, y + 8, 2, 2, P.wh); R(x + 10, y + 7, 3, 1, '#b5651d');
          if (Math.random() < 0.08) spawn(s.x + 11, s.y - 12, 0, -10, '#ffffff66', 0.7, 1); }
        else { R(x + 8, y + 5, 10, 8, '#e8e0c8'); R(x + 9, y + 6, 4, 3, '#8a8a8a'); R(x + 14, y + 6, 3, 1, '#8a8a8a'); R(x + 14, y + 8, 3, 1, '#8a8a8a'); R(x + 9, y + 10, 8, 1, '#8a8a8a'); }
      }
    },
    drawMascot(cat, t) {
      // 戴列车长帽的蓬松站长猫
      const x = Math.round(cat.x), y = Math.round(cat.y), d = cat.dir, F = '#ece6dc', G = '#8f8a96';
      R(x - 7, y - 1, 14, 2, '#00000044');
      R(x - 5, y - 7, 10, 6, F); R(x - 6, y - 6, 12, 4, F); R(x - 2, y - 7, 4, 2, G); R(x + 1, y - 5, 3, 2, G);
      const tw = Math.sin(t * 4) > 0 ? -1 : 0, tx = d > 0 ? x - 9 : x + 6;
      R(tx, y - 9 + tw, 3, 6, G); R(tx + (d > 0 ? -1 : 1), y - 11 + tw, 3, 3, F);
      const hx = d > 0 ? x + 2 : x - 8;
      R(hx, y - 12, 7, 6, F); R(hx - 1, y - 10, 9, 3, F); R(hx + 1, y - 12, 3, 2, G);
      R(hx - 1, y - 15, 2, 3, G); R(hx + 6, y - 15, 2, 3, G);
      R(hx, y - 16, 7, 3, NAVY); R(hx - 1, y - 13, 9, 1, NAVY); R(d > 0 ? hx + 5 : hx - 2, y - 13, 4, 1, P.k); R(hx + 3, y - 15, 1, 1, P.ye);
      if (cat.state === 'nap') { R(hx + 1, y - 10, 2, 1, P.k); R(hx + 4, y - 10, 2, 1, P.k); }
      else { R(hx + 1, y - 10, 2, 2, '#3a9a4a'); R(hx + 4, y - 10, 2, 2, '#3a9a4a'); R(hx + (d > 0 ? 2 : 1), y - 10, 1, 2, P.k); R(hx + (d > 0 ? 5 : 4), y - 10, 1, 2, P.k); }
      R(hx + 3, y - 8, 1, 1, P.pk);
      const stp = cat.state === 'walk' && Math.floor(t * 10) % 2; R(x - 4 + (stp ? 1 : 0), y - 1, 2, 1, F); R(x + 2 - (stp ? 1 : 0), y - 1, 2, 1, F);
      if (cat.hearts > 0) { const hy = y - 22 - (1.4 - cat.hearts) * 8; R(x - 2, hy, 2, 2, P.pk); R(x + 1, hy, 2, 2, P.pk); R(x - 1, hy + 1, 3, 2, P.rd); }
    },
    drawWaitSign(x, y, kind, t) {
      const blink = Math.floor(t * 4) % 2;
      if (kind === 'question') {
        // 「?」车票
        R(x + 10, y - 3, 1, 12, BR_D);
        R(x + 3, y - 13, 16, 10, blink ? TK : '#fff6d8'); R(x + 3, y - 13, 16, 1, P.rd); R(x + 3, y - 4, 16, 1, P.rd); R(x + 15, y - 12, 1, 8, '#c9b27a');
        R(x + 7, y - 11, 4, 1, P.k); R(x + 10, y - 10, 1, 2, P.k); R(x + 8, y - 8, 2, 1, P.k); R(x + 8, y - 6, 2, 1, P.k);
      } else {
        // 铁路信号灯：红绿交替，等人类放行
        R(x + 10, y - 3, 2, 12, P.dk);
        R(x + 6, y - 15, 10, 13, P.k2); R(x + 6, y - 15, 10, 1, BR);
        R(x + 8, y - 13, 6, 4, blink ? P.rd : '#4a1020'); R(x + 8, y - 8, 6, 4, blink ? '#0f3a1c' : P.gr);
        R(x + 16, y - 11, 4, 1, BR_D);
      }
    },
    drawMeet(m, t) {
      const p = m.age / m.dur, x = Math.round(m.x), y = Math.round(m.y - 32 - p * 6);
      if (m.kind === 'salute') { const lift = Math.floor(t * 6) % 2 ? 2 : 0; R(x - 4, y - lift, 8, 3, NAVY); R(x - 5, y + 3 - lift, 10, 1, P.k); R(x - 1, y + 1 - lift, 2, 1, P.ye); return; }
      if (m.kind === '429') {
        alpha(0.9, () => { R(x - 8, y - 1, 16, 6, P.dk2); R(x - 5, y - 4, 10, 4, P.dk); R(x - 10, y + 1, 4, 3, P.dk); R(x + 6, y - 2, 4, 4, P.dk); });
        R(x - 1, y - 12, 2, 5, P.rd); R(x - 1, y - 6, 2, 1, P.rd); R(x + 9, y - 7 + (Math.floor(t * 4) % 2), 1, 2, P.cy); return;
      }
      if (m.kind === 'chat') {
        const k = Math.max(0, Math.round(Math.cos(p * Math.PI * 4) * 3));
        [[x - 9 + (3 - k), 1], [x + 3 - (3 - k), -1]].forEach(([cx]) => { R(cx, y, 6, 4, P.wh); R(cx + 1, y, 4, 1, '#b5651d'); R(cx - 1, y + 4, 8, 1, P.wh); });
        R(x - 7, y - 3 - (Math.floor(t * 6) % 3), 1, 2, '#ffffff99'); R(x + 6, y - 3 - (Math.floor(t * 6 + 1) % 3), 1, 2, '#ffffff99');
        if (k === 3) { R(x, y - 3, 1, 2, P.ye); R(x - 2, y - 2, 1, 1, P.ye); R(x + 2, y - 2, 1, 1, P.ye); }
        return;
      }
      // meet：两张车票相碰，咔嚓打孔火花
      const c = Math.floor(t * 12) % 2 ? P.ye : P.wh;
      R(x - 10, y, 8, 5, TK); R(x - 10, y + 1, 8, 1, P.rd); R(x + 2, y, 8, 5, TK); R(x + 2, y + 1, 8, 1, P.rd);
      R(x - 5, y + 3, 1, 1, P.k); R(x + 6, y + 3, 1, 1, P.k);
      R(x - 1, y - 6, 2, 4, c); R(x - 4, y - 5, 2, 2, P.or); R(x + 3, y - 5, 2, 2, P.or); R(x - 1, y - 9, 2, 2, c);
    },
    drawWeather(w, t) {
      WX = w;
      const kb = w.k.busy, ks = w.k.storm, g = A.ctx(), camp = STAGES[7];
      const sky = { x: camp.x, y: camp.y + 14, w: camp.w, h: 88 };
      if (kb > 0.02) {
        // 雨云压过观景台夜空
        alpha(Math.min(0.8, 0.4 * kb + 0.4 * ks), () => { for (let i = 0; i < 6; i++) R(camp.x + 2 + i * 26 + Math.sin(t * 0.5 + i) * 4, camp.y + 16 + (i % 2) * 7, 32, 10, ks > 0.4 ? '#22243a' : '#363e60'); });
        // 车窗上被风吹斜的雨痕（列车高速前进，雨滴向后拖）
        const col = ks > 0.4 ? '#d8e6ffcc' : '#a8c8ff99', n = Math.round(2 + 5 * kb + 8 * ks);
        WINS.forEach((r, i) => { if (!r.open) glassRain(r, n, t, col, i * 7.7 + r.x); });
        // 露天观景台与车顶：斜飘大雨
        A.rain({ x: camp.x, y: camp.y + 14, w: camp.w, h: 118 }, Math.round(10 * kb + 34 * ks), t, col, 220 + ks * 120, -0.7, 5);
        A.rain({ x: MX, y: 0, w: W - MX * 2, h: TOP_Y }, Math.round(6 * kb + 14 * ks), t, col, 120, -0.8, 3);
      }
      if (ks > 0.02) {
        alpha(0.3 * ks, () => WINS.forEach(r => R(r.x, r.y, r.w, r.h, '#05060f')));
        A.tint('#05081a', 0.14 * ks);
      }
      const L = A.lightning();
      if (L.flash > 0) {
        g.save(); g.beginPath(); g.rect(sky.x, sky.y, sky.w, sky.h); g.clip(); A.bolt(L.x, sky.y, sky.y + 70, L.seed); g.restore();
        alpha(Math.min(0.85, L.flash * 1.6), () => WINS.forEach(r => R(r.x, r.y, r.w, r.h, '#e8f0ff')));
        A.tint('#ffffff', L.flash * 0.3);
      }
      if (w.rainbow > 0) {
        g.save(); g.beginPath(); g.rect(sky.x, sky.y, sky.w, sky.h); g.clip(); A.rainbow(camp.x + 70, camp.y + 82, 56, w.rainbow * 0.8); g.restore();
        alpha(w.rainbow * 0.35, () => WINS.forEach(r => { if (!r.open && r.y < TOP_Y + RH) { R(r.x, r.y + 3, r.w, 1, P.rd); R(r.x, r.y + 4, r.w, 1, P.ye); R(r.x, r.y + 5, r.w, 1, P.bl); } }));
      }
    },
  });
})();
