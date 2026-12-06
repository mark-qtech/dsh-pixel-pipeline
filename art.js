'use strict';
// 640×360 16-bit 像素美术与动画引擎（零外部依赖，file:// 与 HTTPS 均可用）
window.PixelArt = (() => {
  const W = 640, H = 360, RW = 156, RH = 160, MX = 8, TOP_Y = 8, BOT_Y = 192;
  const WALK_TOP = 148, WALK_BOT = 332, X_LADDER = 34, X_TUBE = 610;

  const BASE_P = {
    k:'#090b12', k2:'#151a28', nv:'#1d2b53', nv2:'#283a6e', pl:'#7e2553', dg:'#008751',
    br:'#ab5236', br2:'#753523', br3:'#d4794a', dk:'#5f574f', dk2:'#3d3836',
    lg:'#c2c3c7', wh:'#fff1e8', rd:'#ff004d', rd2:'#a8103c', or:'#ffa300',
    ye:'#ffec27', gr:'#00e436', gr2:'#18a858', bl:'#29adff', bl2:'#1565a8',
    cy:'#7fe8ff', gy:'#83769c', pk:'#ff77a8', pe:'#ffccaa', pe2:'#e0a37e',
  };
  const GB_P = { // 任天堂 Game Boy 经典 4 色绿
    k:'#0f380f', k2:'#0f380f', nv:'#306230', nv2:'#306230', pl:'#306230', dg:'#306230',
    br:'#306230', br2:'#0f380f', br3:'#8bac0f', dk:'#306230', dk2:'#0f380f',
    lg:'#8bac0f', wh:'#9bbc0f', rd:'#0f380f', rd2:'#0f380f', or:'#8bac0f',
    ye:'#9bbc0f', gr:'#9bbc0f', gr2:'#8bac0f', bl:'#8bac0f', bl2:'#306230',
    cy:'#9bbc0f', gy:'#306230', pk:'#8bac0f', pe:'#9bbc0f', pe2:'#8bac0f',
  };
  const P = { ...BASE_P };

  const THEMES = {
    workshop: {
      id: 'workshop', label: '🌙 深夜工坊',
      places: ['收件驿站', '安检闸门', '资料馆', '思考反应堆', '蒸汽工坊', '活字印刷台', '金库档案室', '星空营地'],
      mode: 'brick',
    },
    cyber: {
      id: 'cyber', label: '⚡ 赛博霓虹',
      places: ['数据接入港', '防火墙闸', '向量冷库', '神经算力核', '执行沙盒', '全息终端', '链上归档', '霓虹天台'],
      mode: 'cyber',
      wall: ['#121024', '#10162b', '#1b1029', '#0b182e', '#1e0f24', '#0e1d2b', '#131526'],
      floor: ['#1b1e36', '#161b30', '#241b38', '#142038', '#261730', '#142436', '#1a1c30'],
      neon: ['#ff2a85', '#00f0ff', '#b84dff', '#00f0ff', '#ff2a85', '#00f0ff', '#ffae00'],
    },
    sunny: {
      id: 'sunny', label: '☀️ 阳光办公',
      places: ['前台接待', '门禁打卡', '图书室', '脑暴会议室', '研发工位', '发布台', '文件档案柜', '阳光草坪'],
      mode: 'sunny',
      wall: ['#f0e3c8', '#dce8f2', '#efe1cf', '#d8eaf5', '#f2e0d4', '#ddf0e6', '#e4e6ee'],
      seam: ['#e2d2b4', '#cadbeb', '#e0cfb8', '#c3dceb', '#e4cec0', '#cae2d5', '#d3d6e2'],
      shade: ['#d8c4a0', '#b8cde0', '#d6c1a6', '#b0cee0', '#dbbda9', '#b8d6c6', '#c4c8d6'],
      floor: ['#c99662', '#8e9eb0', '#b88454', '#7e93ad', '#bd8858', '#86a68c', '#8e92a4'],
      floorB: ['#b3814f', '#78889a', '#a17144', '#6b7f98', '#a67448', '#729278', '#797d8e'],
      trim: ['#dfb07d', '#aab8c8', '#cf9c6d', '#9bb0c9', '#d4a172', '#a0bfa6', '#a8acc0'],
    },
    gb: {
      id: 'gb', label: '🟩 复古掌机',
      places: ['驿站', '关卡', '藏经阁', '炼丹炉', '铁匠铺', '刻板坊', '账房', '客栈'],
      mode: 'gb',
    },
  };
  let curTheme = THEMES.workshop;

  const STAGES = [
    { key:'input',   name:'输入',       place:'收件驿站', desc:'编辑消息、粘贴链接或 @ 引用；点墙上公告牌可看「今日战报」' },
    { key:'prep',    name:'提交预处理', place:'安检闸门', desc:'领取收件箱消息、校验格式、展开引用并启动新轮次' },
    { key:'context', name:'上下文组装', place:'资料馆',   desc:'拼装系统提示、历史、记忆与工具定义；水位过高触发液压机压缩' },
    { key:'infer',   name:'模型推理',   place:'思考反应堆', desc:'向模型发请求并流式生成 Token；限流时小人会抄扳手抢修' },
    { key:'tools',   name:'工具调用',   place:'蒸汽工坊', desc:'按工具分台作业（终端/蓝图/铁砧/雷达/子代理门）；遇敏感操作会举牌等审批' },
    { key:'output',  name:'输出渲染',   place:'活字印刷台', desc:'生成最终答复并排版渲染为对话气泡、代码与链接' },
    { key:'persist', name:'收尾持久化', place:'金库档案室', desc:'结束轮次、刷新会话日志、落盘记忆与用量统计' },
    { key:'next',    name:'等待下一轮', place:'星空营地', desc:'空闲营地：喝咖啡、烤棉花糖、看星空；点篝火可加柴，点夜空可许愿流星' },
  ];
  const GRID = [[0,0],[1,0],[2,0],[3,0],[3,1],[2,1],[1,1],[0,1]];
  STAGES.forEach((s, i) => {
    const [c, r] = GRID[i];
    s.idx = i; s.col = c; s.row = r;
    s.x = MX + c * RW; s.y = r === 0 ? TOP_Y : BOT_Y;
    s.w = RW; s.h = RH;
    s.ax = s.x + (i === 0 ? 92 : i === 3 ? 66 : i === 4 ? 72 : 78);
    s.ay = r === 0 ? WALK_TOP : WALK_BOT;
    s.act = 0; s.flag = {};
  });

  function setTheme(id) {
    if (!THEMES[id]) return curTheme;
    curTheme = THEMES[id];
    Object.assign(P, curTheme.mode === 'gb' ? GB_P : BASE_P);
    STAGES.forEach((s, i) => { s.place = curTheme.places[i]; });
    return curTheme;
  }

  // 工坊内 4 个工位（右侧留给能量电梯）
  const TOOL_SPOTS = {
    'bash':       { dx: 24, icon: '💻', verb: '跑命令' },
    'subagent':   { dx: 48, icon: '🤖', verb: '派子代理' },
    'fs.read':    { dx: 74, icon: '🔍', verb: '读文件' },
    'fs.glob':    { dx: 74, icon: '🔍', verb: '搜文件' },
    'todo.write': { dx: 74, icon: '📋', verb: '记清单' },
    'fs.edit':    { dx: 82, icon: '🔧', verb: '改代码' },
    'web.search': { dx: 108, icon: '📡', verb: '查网页' },
    'web.fetch':  { dx: 108, icon: '📡', verb: '抓页面' },
  };

  // 可点击交互热点区域（方便 app.js 命中检测）
  const HOTSPOTS = {
    board: { x: STAGES[0].x + 54, y: STAGES[0].y + 30, w: 38, h: 30 },
    fire:  { x: STAGES[7].x + 106, y: STAGES[7].y + 102, w: 34, h: 34 },
    duck:  { x: STAGES[7].x + 92, y: STAGES[7].y + 122, w: 14, h: 14 },
    sky:   { x: STAGES[7].x + 6, y: STAGES[7].y + 18, w: 144, h: 72 },
  };

  const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };

  // 粒子、烟花、流星
  const particles = [], meteors = [];
  let fireBoost = 0, ctxGauge = 25, curRoomIdx = 0;

  function spawn(x, y, vx, vy, col, life = 0.8, size = 2, grav = 0) {
    if (particles.length > 320) particles.shift();
    particles.push({ x, y, vx, vy, col: curTheme.mode === 'gb' ? P.wh : col, life, max: life, size, grav });
  }
  function firework(x, y) {
    const cols = [P.ye, P.pk, P.cy, P.gr, P.or, P.wh];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + Math.random() * 0.2;
      const sp = 24 + Math.random() * 34;
      spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 12, cols[i % cols.length], 0.9 + Math.random() * 0.4, 2, 42);
    }
  }
  function addMeteor(sx, sy) {
    const camp = STAGES[7];
    meteors.push({
      x: sx ?? (camp.x + 80 + Math.random() * 64),
      y: sy ?? (camp.y + 20 + Math.random() * 24),
      vx: -90 - Math.random() * 40, vy: 34 + Math.random() * 18, life: 0.75,
    });
  }
  function stokeFire() {
    fireBoost = 3.2;
    const f = HOTSPOTS.fire;
    for (let i = 0; i < 14; i++) {
      spawn(f.x + 16 + (Math.random() - 0.5) * 14, f.y + 18, (Math.random() - 0.5) * 30, -35 - Math.random() * 30,
        i % 2 ? P.ye : P.or, 0.9, 2, 20);
    }
  }
  function setCtxGauge(pct) { ctxGauge = Math.max(5, Math.min(100, pct)); }

  function updateFX(dt) {
    if (fireBoost > 0) fireBoost = Math.max(0, fireBoost - dt);
    if (Math.random() < 0.004) addMeteor();
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt; if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
    }
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.life -= dt; m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.life <= 0) meteors.splice(i, 1);
    }
  }

  let g = null;
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); };

  function drawBrickWall(x, y, w, h, base, seam, shade) {
    const i = curRoomIdx;
    if (curTheme.mode === 'gb') {
      R(x, y, w, h, '#8bac0f'); R(x, y, w, 10, '#306230');
      for (let ry = y + 14; ry < y + h - 22; ry += 12) R(x, ry, w, 1, '#30623055');
      return;
    }
    if (curTheme.mode === 'cyber') {
      const bg = curTheme.wall[i] || base, neo = curTheme.neon[i] || '#00f0ff';
      R(x, y, w, h, bg); R(x, y, w, 10, '#090814');
      for (let rx = x + 16; rx < x + w; rx += 26) R(rx, y + 12, 1, h - 20, '#ffffff12');
      R(x + 6, y + 21, w - 12, 2, neo); // 赛博霓虹灯条
      g.globalAlpha = 0.14; R(x + 6, y + 23, w - 12, 8, neo); g.globalAlpha = 1;
      return;
    }
    if (curTheme.mode === 'sunny') {
      R(x, y, w, h, curTheme.wall[i] || base); R(x, y, w, 10, curTheme.shade[i] || shade);
      R(x, y + h - 26, w, 26, curTheme.seam[i] || seam); // 阳光木护墙板
      R(x, y + h - 27, w, 2, '#ffffff66');
      return;
    }
    R(x, y, w, h, base); R(x, y, w, 10, shade);
    for (let ry = y + 14; ry < y + h - 22; ry += 10) {
      R(x, ry, w, 1, seam);
      const off = ((ry / 10) | 0) % 2 ? 9 : 0;
      for (let rx = x + off; rx < x + w; rx += 18) R(rx, ry, 1, 10, seam);
    }
  }
  function drawWindow(x, y, w, h, t, seed) {
    R(x - 2, y - 2, w + 4, h + 4, P.br2);
    if (curTheme.mode === 'sunny') {
      R(x, y, w, h, '#69b8ff'); R(x, y + h - 10, w, 10, '#9bd4ff');
      const cx = x + ((t * 6) % (w - 10));
      R(cx, y + 7, 10, 4, '#ffffff'); R(cx + 2, y + 5, 6, 3, '#ffffff');
      R(x + w - 9, y + 4, 5, 5, '#ffec27');
    } else if (curTheme.mode === 'gb') {
      R(x, y, w, h, '#9bbc0f'); R(x + 4, y + h - 10, 8, 10, '#306230'); R(x + 16, y + h - 14, 10, 14, '#306230');
    } else {
      R(x, y, w, h, curTheme.mode === 'cyber' ? '#0d0624' : '#0d1530');
      for (let i = 0; i < 6; i++) {
        const sx = x + 3 + hash(seed + i * 3) * (w - 6), sy = y + 3 + hash(seed + i * 7) * (h - 10);
        R(sx, sy, 1, curTheme.mode === 'cyber' ? 3 : 1, curTheme.mode === 'cyber' ? '#00f0ffaa' : (Math.sin(t * 2.5 + i * 2) > 0.3 ? P.wh : '#7a8ec2'));
      }
      R(x + 2, y + h - 8, 6, 8, '#162042'); R(x + 10, y + h - 12, 8, 12, '#162042'); R(x + 20, y + h - 6, 7, 6, '#162042');
      R(x + 12, y + h - 9, 2, 2, curTheme.mode === 'cyber' ? '#ff2a85' : '#ffec2788');
      R(x + 4, y + h - 5, 2, 2, curTheme.mode === 'cyber' ? '#00f0ff' : '#ffec2766');
    }
    R(x + (w >> 1), y, 2, h, P.br2); R(x, y + (h >> 1), w, 2, P.br2);
  }
  function drawFloor(s, plankA, plankB, trim) {
    const fy = s.y + 132, i = curRoomIdx;
    if (curTheme.mode === 'gb') { plankA = '#306230'; plankB = '#0f380f'; trim = '#9bbc0f'; }
    else if (curTheme.mode === 'cyber') { plankA = curTheme.floor[i] || plankA; plankB = '#00f0ff22'; trim = curTheme.neon[i] || '#00f0ff'; }
    else if (curTheme.mode === 'sunny') { plankA = curTheme.floor[i] || plankA; plankB = curTheme.floorB[i] || plankB; trim = curTheme.trim[i] || trim; }
    R(s.x, fy, s.w, 28, plankA); R(s.x, fy, s.w, 3, trim);
    for (let px = s.x + 8; px < s.x + s.w; px += 20) R(px, fy + 4, 1, 24, plankB);
    R(s.x, fy + 14, s.w, 1, plankB); R(s.x, fy + 9, s.w, 11, '#ffffff0e');
  }
  function drawLamp(x, y, t, active, col) {
    R(x, y, 2, 10, P.dk); R(x - 5, y + 10, 12, 4, P.dk2);
    R(x - 3, y + 14, 8, 2, active ? col : '#4a5066');
    if (active) { g.globalAlpha = 0.08 + 0.04 * Math.sin(t * 4); R(x - 24, y + 16, 50, 70, col); g.globalAlpha = 1; }
  }

  // ==================== 8 个场景 ====================
  const SCENES = {
    input(s, t, a) {
      drawBrickWall(s.x, s.y, s.w, 132, '#222e4f', '#1a2440', '#161e36');
      drawFloor(s, '#4c382a', '#3d2c20', '#694e3a');
      drawWindow(s.x + 104, s.y + 30, 34, 34, t, 11);
      drawLamp(s.x + 76, s.y, t, a, P.ye);
      // 公告牌（可点击查看今日战报，带微闪烁图钉提示）
      R(s.x + 56, s.y + 32, 34, 26, P.br2); R(s.x + 58, s.y + 34, 30, 22, '#996644');
      R(s.x + 61, s.y + 37, 10, 8, P.wh); R(s.x + 74, s.y + 38, 11, 7, P.ye);
      R(s.x + 63, s.y + 47, 16, 6, P.cy);
      R(s.x + 65, s.y + 38, 2, 2, Math.floor(t * 2) % 2 ? P.rd : P.or);
      // 邮筒
      R(s.x + 56, s.y + 92, 6, 40, P.br2);
      R(s.x + 44, s.y + 74, 30, 20, P.rd); R(s.x + 44, s.y + 74, 30, 4, curTheme.mode === 'gb' ? P.lg : '#ff4c7e');
      R(s.x + 48, s.y + 82, 16, 4, P.k); R(s.x + 74, s.y + 78, 8, 3, P.ye);
      // 打字台 + 显示器 + 热咖啡 + 盆栽
      R(s.x + 88, s.y + 102, 56, 30, P.br); R(s.x + 86, s.y + 98, 60, 5, P.br3);
      R(s.x + 92, s.y + 108, 48, 24, P.br2);
      R(s.x + 100, s.y + 74, 32, 22, P.dk); R(s.x + 103, s.y + 77, 26, 15, '#12263a');
      R(s.x + 105, s.y + 80, 12, 3, P.cy); R(s.x + 105, s.y + 85, 18, 2, P.lg);
      if (Math.floor(t * 4) % 2) R(s.x + 124, s.y + 85, 2, 3, P.gr);
      R(s.x + 108, s.y + 96, 16, 2, P.lg);
      R(s.x + 134, s.y + 92, 6, 6, P.wh); R(s.x + 140, s.y + 93, 2, 3, P.wh);
      if (Math.random() < 0.06) spawn(s.x + 137, s.y + 90, 0, -10, '#ffffff66', 0.6, 1);
      R(s.x + 136, s.y + 120, 12, 12, P.br); R(s.x + 134, s.y + 118, 16, 3, P.br3);
      R(s.x + 137, s.y + 108, 10, 10, P.dg); R(s.x + 139, s.y + 104, 6, 6, P.gr2);
      if (a) {
        const p = (t * 1.1) % 1;
        const ex = s.x + 122 - p * 68, ey = s.y + 62 - Math.sin(p * Math.PI) * 24 + p * 16;
        R(ex, ey, 12, 8, P.wh); R(ex, ey, 12, 2, P.lg); R(ex + 4, ey + 3, 4, 2, P.rd);
        if (Math.random() < 0.15) spawn(ex + 6, ey + 4, (Math.random() - 0.5) * 12, -14, P.ye, 0.5, 2);
      }
    },

    prep(s, t, a) {
      drawBrickWall(s.x, s.y, s.w, 132, '#202b44', '#182138', '#141b2e');
      drawFloor(s, '#384252', '#2b3342', '#526075');
      for (let i = 0; i < 6; i++) R(s.x + 42 + i * 12, s.y + 135, 6, 4, i % 2 ? P.ye : P.k2);
      R(s.x + 36, s.y + 38, 12, 96, P.lg); R(s.x + 40, s.y + 38, 4, 96, P.wh);
      R(s.x + 108, s.y + 38, 12, 96, P.lg); R(s.x + 112, s.y + 38, 4, 96, P.wh);
      R(s.x + 30, s.y + 26, 96, 16, P.dk); R(s.x + 34, s.y + 30, 88, 8, P.k2);
      for (let i = 0; i < 5; i++) {
        const on = a && ((Math.floor(t * 7) % 5) === i);
        R(s.x + 50 + i * 12, s.y + 32, 8, 4, a ? (on ? P.gr : P.dg) : '#2a3345');
      }
      R(s.x + 124, s.y + 68, 26, 36, P.dk); R(s.x + 127, s.y + 72, 20, 18, '#0c1e26');
      R(s.x + 129, s.y + 75, 10, 2, P.gr); R(s.x + 129, s.y + 79, 14, 2, P.cy);
      R(s.x + 129, s.y + 83, 8, 2, a ? P.ye : P.dk);
      if (a) {
        const ly = s.y + 46 + ((Math.sin(t * 5.5) + 1) / 2) * 80;
        R(s.x + 48, ly, 60, 2, P.gr);
        g.globalAlpha = 0.16; R(s.x + 48, ly - 5, 60, 12, P.gr); g.globalAlpha = 1;
        if (Math.random() < 0.25) spawn(s.x + 50 + Math.random() * 56, ly, 0, -10, P.cy, 0.4, 1);
      }
    },

    context(s, t, a) {
      drawBrickWall(s.x, s.y, s.w, 132, '#2d233c', '#221a30', '#1b1426');
      drawFloor(s, '#584030', '#453123', '#7a5a42');
      drawLamp(s.x + 46, s.y, t, a, P.or);
      R(s.x + 10, s.y + 24, 78, 108, P.br2); R(s.x + 13, s.y + 27, 72, 102, '#1d1526');
      const cols = [P.rd, P.bl, P.ye, P.gr, P.pk, P.or, P.cy, P.lg];
      for (let sh = 0; sh < 4; sh++) {
        const sy = s.y + 48 + sh * 24;
        R(s.x + 13, sy, 72, 3, P.br);
        for (let b = 0; b < 11; b++) {
          const bh = 12 + Math.floor(hash(sh * 13 + b) * 7);
          const col = cols[Math.floor(hash(sh * 7 + b * 3) * cols.length)];
          R(s.x + 15 + b * 6, sy - bh, 5, bh, col);
          R(s.x + 16 + b * 6, sy - bh + 2, 1, bh - 4, '#ffffff44');
        }
      }
      // 真实反映最高上下文水位表的竖条
      const compacting = s.flag.compact > 0;
      R(s.x + 92, s.y + 40, 5, 64, P.k2);
      const fillH = Math.round((ctxGauge / 100) * 60);
      const fillC = ctxGauge > 80 ? P.rd : ctxGauge > 60 ? P.or : P.cy;
      R(s.x + 93, s.y + 102 - fillH, 3, fillH, fillC);

      R(s.x + 100, s.y + 114, 46, 18, P.dk); R(s.x + 102, s.y + 110, 42, 4, P.lg);
      const count = compacting ? 2 : Math.max(2, Math.min(8, Math.round(ctxGauge / 13)));
      for (let i = 0; i < count; i++) {
        const bw = compacting ? 34 : 30 + (i % 2) * 4;
        R(s.x + 106, s.y + 104 - i * 6, bw, 5, compacting ? P.ye : cols[i % cols.length]);
        R(s.x + 108, s.y + 105 - i * 6, bw - 4, 1, '#ffffff66');
      }
      // 液压机
      R(s.x + 118, s.y + 12, 10, 14, P.dk);
      const pressY = compacting ? s.y + 62 + ((Math.sin(t * 9) + 1) / 2) * 26 : s.y + 34;
      R(s.x + 121, s.y + 26, 4, pressY - s.y - 26, P.lg);
      R(s.x + 100, pressY, 46, 10, compacting ? P.or : P.dk);
      for (let i = 0; i < 4; i++) R(s.x + 102 + i * 11, pressY + 6, 6, 3, compacting ? P.k2 : P.dk2);
      if (compacting) {
        if (Math.random() < 0.55) spawn(s.x + 102 + Math.random() * 42, pressY + 10, (Math.random() - 0.5) * 44, -18, P.wh, 0.65, 3);
      } else if (a) {
        const p = (t * 1.4) % 1;
        const bx = s.x + 62 + p * 54, by = s.y + 58 + p * 34 - Math.sin(p * Math.PI) * 26;
        R(bx, by, 8, 6, P.ye); R(bx + 1, by + 1, 6, 2, P.wh);
      }
    },

    infer(s, t, a) {
      drawBrickWall(s.x, s.y, s.w, 132, '#13203d', '#0f1a33', '#0b1326');
      drawFloor(s, '#293044', '#1f2536', '#414d6e');
      const retry = !!s.flag.retry;
      R(s.x + 14, s.y + 24, 4, 108, P.dk2); R(s.x + 14, s.y + 24, 40, 4, P.dk2);
      R(s.x + 108, s.y + 24, 4, 108, P.dk2); R(s.x + 74, s.y + 24, 38, 4, P.dk2);
      if (a || retry) {
        const pulse = (t * 60) % 100;
        R(s.x + 15, s.y + 128 - pulse, 2, 10, retry ? P.or : P.cy);
        R(s.x + 109, s.y + 26 + pulse, 2, 10, retry ? P.or : P.cy);
      }
      R(s.x + 28, s.y + 114, 68, 18, P.dk2); R(s.x + 34, s.y + 108, 56, 6, P.dk);
      R(s.x + 42, s.y + 104, 40, 4, a ? P.cy : P.lg);
      const bob = Math.round(Math.sin(t * (a ? 5 : 2)) * 4);
      const cx = s.x + 62, cy = s.y + 62 + bob;
      const core = retry ? (Math.floor(t * 10) % 2 ? P.rd : P.ye) : (a ? P.cy : P.bl2);
      const mid = retry ? P.or : (a ? P.bl : '#1c4478');
      if (a || retry) {
        g.globalAlpha = 0.16 + 0.1 * Math.sin(t * 6);
        R(cx - 32, cy - 30, 64, 60, retry ? P.or : P.bl);
        g.globalAlpha = 1;
      }
      for (let i = 0; i < 20; i++) {
        const hw = i < 10 ? (i + 1) * 2 : (20 - i) * 2;
        R(cx - hw, cy - 20 + i * 2, hw * 2, 2, i > 4 && i < 15 ? mid : core);
      }
      for (let i = 0; i < 12; i++) {
        const hw = i < 6 ? i + 1 : 12 - i;
        R(cx - hw, cy - 12 + i * 2, hw * 2, 2, core);
      }
      R(cx - 5, cy - 12, 3, 10, P.wh);
      for (let i = 0; i < 3; i++) {
        const ang = t * (a ? 3.2 : 0.8) + i * 2.1;
        R(cx + Math.cos(ang) * 26 - 1, cy + Math.sin(ang) * 9 - 1, 3, 3, retry ? P.ye : P.wh);
      }
      if (a && Math.random() < 0.4) {
        spawn(cx + (Math.random() - 0.5) * 34, cy - 16, (Math.random() - 0.5) * 14, -28 - Math.random() * 18,
          Math.random() < 0.5 ? P.cy : P.wh, 0.9, 2);
      }
      if (retry && Math.random() < 0.5) {
        spawn(cx + (Math.random() - 0.5) * 22, cy - 10, (Math.random() - 0.5) * 34, -28, P.dk, 0.85, 3);
      }
      R(s.x + 114, s.y + 42, 10, 8, retry ? (Math.floor(t * 10) % 2 ? P.rd : P.ye) : P.dk2);
      R(s.x + 112, s.y + 50, 14, 3, P.dk);
    },

    tools(s, t, a) {
      drawBrickWall(s.x, s.y, s.w, 132, '#2b202b', '#211822', '#19111a');
      drawFloor(s, '#4d3528', '#3c281d', '#6e4d3a');
      const gx = s.x + 24, gy = s.y + 42, ang = a ? t * 2.5 : t * 0.3;
      R(gx - 10, gy - 10, 20, 20, P.gy); R(gx - 4, gy - 4, 8, 8, '#2b202b');
      for (let i = 0; i < 8; i++) {
        const an = ang + i * Math.PI / 4;
        R(gx + Math.cos(an) * 12 - 2, gy + Math.sin(an) * 12 - 2, 4, 4, P.gy);
      }
      // 工位 A：bash 终端
      R(s.x + 8, s.y + 100, 28, 32, P.dk2); R(s.x + 11, s.y + 78, 22, 22, P.dk);
      R(s.x + 14, s.y + 81, 16, 14, '#081f14');
      for (let i = 0; i < 3; i++) {
        const lw = 5 + ((Math.floor(t * 5 + i * 3) + i * 4) % 9);
        R(s.x + 16, s.y + 83 + i * 4, a ? lw : 7, 2, i === 0 ? P.gr : P.dg);
      }
      // 工位 B：子代理传送门
      const portal = s.flag.portal > 0;
      R(s.x + 40, s.y + 74, 20, 58, P.dk2); R(s.x + 43, s.y + 78, 14, 50, portal ? '#1a385c' : '#131624');
      if (portal) {
        for (let y = 0; y < 46; y += 6) {
          const off = (t * 40 + y) % 46;
          R(s.x + 45, s.y + 80 + off, 10, 2, P.cy);
        }
        g.globalAlpha = 0.2; R(s.x + 36, s.y + 72, 28, 60, P.cy); g.globalAlpha = 1;
      }
      // 工位 C：铁砧 + 蓝图墙
      R(s.x + 68, s.y + 114, 26, 8, P.dk); R(s.x + 74, s.y + 122, 14, 10, P.dk2);
      R(s.x + 65, s.y + 110, 32, 4, P.lg);
      R(s.x + 56, s.y + 38, 34, 24, P.bl2); R(s.x + 59, s.y + 41, 28, 18, curTheme.mode === 'gb' ? P.k2 : '#1c4d8c');
      R(s.x + 62, s.y + 45, 12, 2, P.wh); R(s.x + 62, s.y + 50, 20, 2, P.cy); R(s.x + 62, s.y + 54, 9, 2, P.wh);
      // 工位 D：网页雷达锅
      R(s.x + 106, s.y + 104, 5, 28, P.dk); R(s.x + 100, s.y + 128, 17, 4, P.dk2);
      R(s.x + 98, s.y + 84, 20, 20, P.lg); R(s.x + 101, s.y + 87, 14, 14, P.dk);
      R(s.x + 107, s.y + 89, 3, 6, P.or);
      if (s.flag.radar) {
        const r = ((t * 28) % 18) | 0;
        g.strokeStyle = P.cy; g.lineWidth = 1;
        g.beginPath(); g.arc(s.x + 108, s.y + 86, 5 + r, -2.5, -0.5); g.stroke();
      }
    },

    output(s, t, a) {
      drawBrickWall(s.x, s.y, s.w, 132, '#1c3144', '#152536', '#101d2b');
      drawFloor(s, '#3a4a3c', '#2c3a2e', '#526855');
      drawLamp(s.x + 78, s.y, t, a, P.cy);
      R(s.x + 26, s.y + 76, 68, 56, P.lg); R(s.x + 26, s.y + 76, 68, 5, P.wh);
      R(s.x + 32, s.y + 86, 56, 10, P.dk2);
      R(s.x + 36, s.y + 88, 48, 6, P.dk);
      if (a) R(s.x + 38 + ((t * 48) % 40), s.y + 88, 6, 6, P.cy);
      R(s.x + 36, s.y + 106, 8, 6, a ? P.gr : P.dg); R(s.x + 48, s.y + 106, 8, 6, a ? P.ye : P.dk);
      R(s.x + 62, s.y + 104, 24, 18, P.dk);
      const len = a ? 14 + ((t * 28) % 34) : 16;
      R(s.x + 94, s.y + 92, len, 24, P.wh); R(s.x + 94, s.y + 92, len, 2, P.lg);
      for (let i = 4; i < len - 4; i += 6) {
        R(s.x + 94 + i, s.y + 98, 4, 2, P.dk); R(s.x + 94 + i, s.y + 104, 3, 2, P.bl); R(s.x + 94 + i, s.y + 110, 4, 2, P.dk);
      }
      if (a) {
        const fy = Math.round(Math.sin(t * 4) * 3);
        R(s.x + 96, s.y + 34 + fy, 46, 26, P.wh); R(s.x + 102, s.y + 60 + fy, 6, 6, P.wh);
        R(s.x + 102, s.y + 40 + fy, 20, 3, P.bl); R(s.x + 102, s.y + 46 + fy, 34, 2, P.dk);
        R(s.x + 102, s.y + 51 + fy, 26, 2, P.dk);
      }
    },

    persist(s, t, a) {
      drawBrickWall(s.x, s.y, s.w, 132, '#222b3b', '#1a2130', '#141a26');
      drawFloor(s, '#3a3b48', '#2d2e3a', '#55576b');
      R(s.x + 16, s.y + 36, 44, 34, P.dk2); R(s.x + 18, s.y + 38, 40, 30, P.k2);
      for (let i = 0; i < 2; i++) {
        const rx = s.x + 29 + i * 18, ry = s.y + 52;
        R(rx - 6, ry - 6, 12, 12, P.lg); R(rx - 3, ry - 3, 6, 6, P.dk2);
        const an = a ? t * 6 * (i ? -1 : 1) : 0;
        R(rx + Math.cos(an) * 4 - 1, ry + Math.sin(an) * 4 - 1, 2, 2, P.k);
      }
      R(s.x + 76, s.y + 34, 62, 98, P.dk); R(s.x + 76, s.y + 34, 62, 3, P.lg);
      for (let i = 0; i < 4; i++) {
        const open = (a && i === Math.floor(t * 2) % 4) ? 10 : 0;
        R(s.x + 80 - open, s.y + 40 + i * 22, 54, 18, P.gy);
        R(s.x + 80 - open, s.y + 40 + i * 22, 54, 2, P.lg);
        R(s.x + 100 - open, s.y + 47 + i * 22, 14, 4, P.wh);
      }
      R(s.x + 16, s.y + 104, 46, 28, P.dk);
      R(s.x + 26, s.y + 78, 22, 26, '#1a384a'); R(s.x + 24, s.y + 74, 26, 4, P.lg);
      R(s.x + 30, s.y + 84, 14, 14, a ? P.ye : P.bl2);
      if (a && Math.random() < 0.25) spawn(s.x + 37, s.y + 86, 0, -18, P.ye, 0.7, 2);
    },

    next(s, t) {
      const m = curTheme.mode;
      if (m === 'sunny') {
        R(s.x, s.y, s.w, 132, '#62b6ff'); R(s.x, s.y + 72, s.w, 60, '#9bd6ff');
        // 远景绿丘
        for (let i = 0; i < 16; i++) R(s.x + i * 10, s.y + 106 + Math.floor(hash(i + 5) * 14), 16, 26, '#58a85e');
        // 太阳与飘动白云
        R(s.x + 116, s.y + 22, 16, 16, '#ffec27'); R(s.x + 118, s.y + 24, 12, 12, '#fff7a8');
        for (let c = 0; c < 2; c++) {
          const cx = s.x + ((t * 7 + c * 74) % (s.w - 28));
          const cy = s.y + 26 + c * 18;
          R(cx, cy + 4, 24, 6, '#ffffff'); R(cx + 4, cy, 14, 6, '#ffffff');
        }
        R(s.x, s.y + 132, s.w, 28, '#4ea84f'); R(s.x, s.y + 132, s.w, 3, '#72c96c');
        R(s.x, s.y + 141, s.w, 11, '#c8a679');
      } else if (m === 'gb') {
        R(s.x, s.y, s.w, 132, '#9bbc0f');
        for (let i = 0; i < 16; i++) R(s.x + i * 10, s.y + 104 + Math.floor(hash(i + 5) * 16), 16, 28, '#8bac0f');
        R(s.x + 118, s.y + 24, 14, 14, '#306230'); R(s.x + 123, s.y + 21, 14, 14, '#9bbc0f');
        R(s.x, s.y + 132, s.w, 28, '#306230'); R(s.x, s.y + 132, s.w, 3, '#0f380f');
        R(s.x, s.y + 141, s.w, 11, '#8bac0f');
      } else {
        const cyber = m === 'cyber';
        R(s.x, s.y, s.w, 132, cyber ? '#0c061e' : '#0f1734');
        R(s.x, s.y + 80, s.w, 52, cyber ? '#190b33' : '#172245');
        for (let i = 0; i < 16; i++) {
          const bh = 16 + Math.floor(hash(i + 5) * (cyber ? 38 : 18));
          R(s.x + i * 10, s.y + 132 - bh, cyber ? 9 : 16, bh, cyber ? '#14122e' : '#122436');
          if (cyber && i % 2 === 0) R(s.x + i * 10 + 2, s.y + 136 - bh, 3, 2, i % 4 ? '#ff2a85' : '#00f0ff');
        }
        for (let i = 0; i < 18; i++) {
          const sx = s.x + 6 + hash(i * 5 + 3) * (s.w - 12), sy = s.y + 14 + hash(i * 9 + 1) * 70;
          R(sx, sy, 1, 1, Math.sin(t * 2 + i) > 0 ? P.wh : '#6b7db3');
        }
        meteors.forEach(me => {
          R(me.x, me.y, 3, 2, P.wh); R(me.x + 3, me.y - 1, 6, 1, P.cy); R(me.x + 9, me.y - 2, 5, 1, '#7fe8ff55');
        });
        R(s.x + 118, s.y + 24, 14, 14, cyber ? '#ff2a85' : P.ye);
        R(s.x + 123, s.y + 21, 14, 14, cyber ? '#0c061e' : '#0f1734');
        R(s.x, s.y + 132, s.w, 28, cyber ? '#1a1b30' : '#234a31');
        R(s.x, s.y + 132, s.w, 3, cyber ? '#00f0ff' : '#316b43');
        R(s.x, s.y + 141, s.w, 11, cyber ? '#272a45' : '#5d4e3e');
      }
      // 帐篷 / 遮阳篷
      for (let i = 0; i < 26; i++) {
        const tc = m === 'sunny' ? (i % 4 < 2 ? '#ff6b6b' : '#fff1e8') : m === 'cyber' ? (i % 5 === 0 ? '#00f0ff' : '#2a2250') : ((i % 5 === 0) ? P.br3 : P.br);
        R(s.x + 68 - i, s.y + 80 + i * 2, i * 2, 2, tc);
      }
      R(s.x + 62, s.y + 106, 12, 26, P.k);
      // 橡皮鸭
      const dx = s.x + 95, dy = s.y + 125;
      R(dx, dy + 3, 8, 5, P.ye); R(dx + 4, dy, 5, 4, P.ye); R(dx + 9, dy + 2, 2, 2, P.or); R(dx + 6, dy + 1, 1, 1, P.k);
      // 篝火（赛博主题为全息蓝紫火！）
      const boost = fireBoost > 0 ? 6 : 0;
      const f = Math.floor(t * (boost ? 14 : 9)) % 3;
      const fOut = m === 'cyber' ? '#ff2a85' : P.or, fIn = m === 'cyber' ? '#00f0ff' : P.ye;
      R(s.x + 112, s.y + 128, 22, 5, P.br2);
      g.globalAlpha = 0.16 + f * 0.04 + (boost ? 0.1 : 0);
      R(s.x + 94, s.y + 92 - boost, 58, 44 + boost, fOut); g.globalAlpha = 1;
      R(s.x + 115, s.y + 116 - f * 2 - boost, 16, 12 + f * 2 + boost, fOut);
      R(s.x + 118, s.y + 112 - f * 2 - boost, 10, 12 + boost, fIn);
      R(s.x + 121, s.y + 116 - f - (boost >> 1), 4, 6 + (boost >> 1), P.wh);
      if (Math.random() < (boost ? 0.55 : 0.18)) {
        spawn(s.x + 123 + (Math.random() - 0.5) * 10, s.y + 110 - boost, (Math.random() - 0.5) * 12, -24 - boost * 2, fOut, 0.9, 2);
      }
      if (m !== 'sunny') {
        const fx = s.x + 48 + Math.sin(t * 1.3) * 18, fy = s.y + 104 + Math.cos(t * 2.1) * 8;
        R(fx, fy, 2, 2, Math.sin(t * 6) > 0 ? P.ye : '#ffec2755');
      }
    },
  };

  function drawConnectors(t, loopActive, loopWarn) {
    const m = curTheme.mode;
    const slab = m === 'gb' ? '#0f380f' : m === 'sunny' ? '#8c7d6b' : m === 'cyber' ? '#0b0a18' : '#141928';
    const slabTop = m === 'gb' ? '#8bac0f' : m === 'sunny' ? '#b8a690' : m === 'cyber' ? '#ff2a85' : '#2d3756';
    R(MX, TOP_Y + RH, W - MX * 2, BOT_Y - TOP_Y - RH, slab);
    R(MX, TOP_Y + RH, W - MX * 2, 2, slabTop);
    R(MX, BOT_Y - 2, W - MX * 2, 2, P.k);
    R(MX + 44, TOP_Y + RH + 10, W - MX * 2 - 92, 4, m === 'gb' ? '#306230' : '#1d2742');
    for (let i = 0; i < 6; i++) {
      const px = MX + 48 + ((t * 40 + i * 92) % (W - MX * 2 - 104));
      R(px, TOP_Y + RH + 11, 10, 2, m === 'gb' ? '#9bbc0f' : m === 'cyber' ? '#00f0ff' : '#29adff88');
    }
    for (let c = 1; c <= 3; c++) {
      const wx = MX + c * RW - 2;
      R(wx, TOP_Y, 4, 100, slab); R(wx - 2, TOP_Y + 98, 8, 4, P.dk);
      R(wx, BOT_Y, 4, 100, slab); R(wx - 2, BOT_Y + 98, 8, 4, P.dk);
    }
    // 左侧木梯
    const lx = X_LADDER - 8;
    R(lx, TOP_Y + 124, 3, WALK_BOT - TOP_Y - 122, P.br3);
    R(lx + 13, TOP_Y + 124, 3, WALK_BOT - TOP_Y - 122, P.br3);
    for (let ry = TOP_Y + 132; ry < WALK_BOT; ry += 10) R(lx + 3, ry, 10, 3, P.br);
    // 右侧能量电梯（连续打转时闪橙灯提示）
    const tx = X_TUBE - 12;
    const rail = loopWarn && Math.floor(t * 6) % 2 ? P.or : P.cy;
    R(tx - 2, TOP_Y + 106, 28, WALK_BOT - TOP_Y - 102, '#0c1828');
    R(tx, TOP_Y + 106, 2, WALK_BOT - TOP_Y - 102, rail);
    R(tx + 22, TOP_Y + 106, 2, WALK_BOT - TOP_Y - 102, rail);
    g.globalAlpha = loopWarn ? 0.28 : (loopActive ? 0.24 : 0.1);
    R(tx + 2, TOP_Y + 108, 20, WALK_BOT - TOP_Y - 106, loopWarn ? P.or : P.bl);
    g.globalAlpha = 1;
    const p1 = (t * 60) % 140, p2 = (140 - (t * 60) % 140);
    R(tx + 3, TOP_Y + 120 + p1, 18, 2, loopActive ? P.ye : '#29adff55');
    R(tx + 3, TOP_Y + 120 + p2, 18, 2, loopActive ? P.cy : '#29adff44');
    const ay = TOP_Y + RH + 6;
    R(tx - 16, ay, 2, 12, loopWarn ? P.or : P.ye); R(tx - 18, ay + 2, 6, 2, loopWarn ? P.or : P.ye);
    R(tx - 8, ay, 2, 12, P.cy); R(tx - 10, ay + 8, 6, 2, P.cy);
  }

  // ==================== 常驻像素橘猫（纯吉祥物，不占会话数） ====================
  function drawCat(cat, t) {
    if (!cat) return;
    const x = Math.round(cat.x), y = Math.round(cat.y), d = cat.dir;
    R(x - 6, y - 1, 12, 2, '#00000044');
    const sitting = cat.state !== 'walk';
    // 身体与花纹
    R(x - 5, y - 6, 10, 5, P.or); R(x - 3, y - 6, 2, 2, P.br); R(x + 1, y - 6, 2, 2, P.br);
    // 尾巴摇摆
    const tw = Math.round(Math.sin(t * 5) * 2);
    const tailX = d > 0 ? x - 7 : x + 5;
    R(tailX, y - 8 + (tw > 0 ? -1 : 0), 2, 4, P.or); R(tailX + (d > 0 ? -1 : 1), y - 10, 2, 2, P.wh);
    // 头部与尖耳朵
    const hx = d > 0 ? x + 2 : x - 7;
    R(hx, y - 10, 6, 5, P.or); R(hx, y - 12, 2, 2, P.or); R(hx + 4, y - 12, 2, 2, P.or);
    R(hx + 1, y - 7, 4, 2, P.wh);
    if (cat.state === 'nap') { R(hx + 1, y - 9, 4, 1, P.k); }
    else { R(hx + 1, y - 9, 1, 1, P.k); R(hx + 4, y - 9, 1, 1, P.k); }
    // 小爪子
    const step = !sitting && Math.floor(t * 10) % 2;
    R(x - 4 + (step ? 1 : 0), y - 1, 2, 1, P.wh); R(x + 2 - (step ? 1 : 0), y - 1, 2, 1, P.wh);
    // 被撸后飘小爱心
    if (cat.hearts > 0) {
      const hy = y - 17 - (1.4 - cat.hearts) * 8;
      R(x - 2, hy, 2, 2, P.pk); R(x + 1, hy, 2, 2, P.pk); R(x - 1, hy + 1, 3, 2, P.rd); R(x, hy + 3, 1, 1, P.rd);
    }
  }

  // ==================== 像素小人 + 趣味道具与彩蛋动作 ====================
  function drawHat(style, x, y, col) {
    if (style === 0) { R(x - 1, y - 1, 10, 2, col); R(x, y - 3, 8, 2, col); R(x + 6, y - 1, 4, 2, col); }
    else if (style === 1) { R(x - 2, y, 12, 2, col); R(x, y - 2, 8, 2, col); R(x + 2, y - 5, 4, 3, col); R(x + 3, y - 6, 2, 1, P.ye); }
    else if (style === 2) { R(x, y - 2, 8, 2, P.dk); R(x - 2, y + 1, 2, 5, col); R(x + 8, y + 1, 2, 5, col); }
    else if (style === 3) { R(x, y - 2, 8, 3, col); R(x + 1, y - 1, 2, 2, P.cy); R(x + 5, y - 1, 2, 2, P.cy); }
    else if (style === 4) { R(x - 3, y, 14, 2, col); R(x, y - 3, 8, 3, col); R(x, y - 1, 8, 1, P.ye); }
    else { R(x - 1, y, 10, 2, P.ye); R(x, y - 3, 8, 3, P.ye); R(x + 3, y - 4, 2, 1, P.wh); }
  }

  function drawProp(s, x, y, t) {
    // 优先 1：等人工审批 / 等回答 → 高举闪烁牌子（! 审批 / ? 提问）
    if (s.waitingFor) {
      const blink = Math.floor(t * 5) % 2;
      R(x + 10, y - 2, 2, 12, P.br3);
      if (s.waitingFor === 'question') {
        R(x + 5, y - 12, 12, 10, blink ? P.cy : P.bl);
        R(x + 8, y - 10, 5, 2, P.k); R(x + 11, y - 8, 2, 2, P.k); R(x + 9, y - 7, 2, 2, P.k); R(x + 9, y - 4, 2, 1, P.k);
      } else {
        R(x + 5, y - 11, 12, 9, blink ? P.ye : P.or);
        R(x + 10, y - 9, 2, 4, P.k); R(x + 10, y - 4, 2, 1, P.k);
      }
      return;
    }
    // 优先 2：超时卡死 → 身旁浮现像素沙漏 + 汗滴
    if (s.stalled) {
      const hx = x + 10, hy = y + 1;
      R(hx, hy, 8, 2, P.br3); R(hx, hy + 10, 8, 2, P.br3);
      R(hx + 1, hy + 2, 6, 3, P.lg); R(hx + 2, hy + 5, 4, 2, P.lg); R(hx + 1, hy + 7, 6, 3, P.lg);
      const drop = Math.floor(t * 6) % 3;
      R(hx + 2, hy + 3, 4, 2, P.ye); R(hx + 3, hy + 5 + drop, 2, 2, P.or); R(hx + 2, hy + 8, 4, 2, P.ye);
      if (Math.floor(t * 5) % 2) R(x - 3, y + 2, 2, 3, P.cy);
      return;
    }
    const st = s.stage, tool = s.tool;
    if (st === 0) {
      R(x + 9, y + 7, 6, 4, P.wh); R(x + 11, y + 8, 2, 1, P.rd);
    } else if (st === 2) {
      // 怀里书本高度随真实上下文水位增高，>75% 摇晃冒汗！
      const n = Math.max(2, Math.min(6, Math.round((s.ctxPct || 30) / 15)));
      const wob = (s.ctxPct || 0) > 72 ? Math.round(Math.sin(t * 14)) : 0;
      const cs = [P.rd, P.ye, P.bl, P.gr, P.pk, P.or];
      for (let i = 0; i < n; i++) R(x + 8 + (i > 2 ? wob : 0), y + 8 - i * 2, 7, 2, cs[i % cs.length]);
      if ((s.ctxPct || 0) > 72 && Math.floor(t * 6) % 2) R(x - 3, y + 2, 2, 3, P.cy); // 汗滴
    } else if (st === 3) {
      if (STAGES[3].flag.retry) { // 限流物理修复：举扳手敲反应堆！
        const whack = Math.sin(t * 16) > 0;
        R(x + 9, y + (whack ? 6 : 0), whack ? 8 : 2, whack ? 2 : 8, P.lg);
        R(x + (whack ? 15 : 8), y + (whack ? 5 : -2), 4, 4, P.wh);
      } else {
        R(x + 9, y + 5, 5, 6, P.dk); R(x + 10, y + 6, 3, 4, P.cy);
      }
    } else if (st === 4) {
      if (tool === 'fs.edit') {
        const down = Math.sin(t * 14) > 0;
        if (down) {
          R(x + 9, y + 8, 8, 2, P.br3); R(x + 15, y + 5, 4, 6, P.lg);
          if (Math.random() < 0.35) spawn(s.x + 14, s.y - 6, (Math.random() - 0.5) * 45, -30, P.ye, 0.4, 2, 80);
        } else {
          R(x + 9, y + 1, 2, 8, P.br3); R(x + 7, y - 1, 6, 4, P.lg);
        }
      } else if (tool === 'fs.read' || tool === 'fs.glob') {
        R(x + 9, y + 6, 3, 4, P.br); R(x + 10, y + 2, 5, 5, P.cy); R(x + 11, y + 3, 3, 3, P.wh);
      } else if (tool === 'bash') {
        R(x + 8, y + 7 + (Math.floor(t * 12) % 2), 4, 2, P.pe);
      } else if (tool === 'web.search' || tool === 'web.fetch') {
        R(x + 10, y + 2, 2, 8, P.lg); R(x + 9, y, 4, 2, P.cy);
      } else if (tool === 'todo.write') {
        R(x + 9, y + 4, 5, 7, P.br3); R(x + 10, y + 5, 3, 5, P.wh);
      }
    } else if (st === 5) {
      R(x + 9, y + 6, 5, 4, P.gr); R(x + 10, y + 4, 3, 2, P.br);
    } else if (st === 6) {
      R(x + 8, y + 6, 6, 6, P.or); R(x + 9, y + 7, 4, 2, P.ye);
    } else if (st === 7 && s.status === 'idle') {
      // 营地里交替：一半人烤棉花糖，一半人喝热咖啡！
      if (s.style % 2 === 1) {
        R(x + 9, y + 7, 9, 1, P.br3); R(x + 17, y + 5, 3, 4, P.wh); R(x + 18, y + 6, 1, 2, P.pe);
      } else {
        R(x + 9, y + 8, 4, 4, P.wh); R(x + 13, y + 9, 1, 2, P.wh);
        if (Math.random() < 0.08) spawn(s.x + 11, s.y - 12, 0, -10, '#ffffff66', 0.7, 1);
      }
    }
  }

  function drawSprite(s, t, isSel, isHov) {
    const child = !!s.parent, walking = s.walking, working = !walking && s.status === 'running';
    const px = Math.round(s.x), py = Math.round(s.y);
    const jump = s.hop > 0 ? Math.round(Math.sin(s.hop * Math.PI * 3) * 6) : 0;
    const bob = (s.mode === 'tube' ? Math.round(Math.sin(t * 10) * 2) : (working ? (Math.floor(t * 6 + s.born) % 2) : 0)) + Math.abs(jump);

    R(px - (child ? 6 : 8), py - 1, child ? 12 : 16, 3, '#00000055');
    if (isSel || isHov) {
      const col = isSel ? P.ye : P.wh;
      R(px - 10, py - 2, 20, 4, col); R(px - 8, py - 1, 16, 2, '#00000055');
    }

    if (child) {
      const fy = py - 16 + Math.round(Math.sin(t * 7 + s.born) * 2);
      R(px - 1, fy - 5, 2, 4, P.lg); R(px - 2, fy - 7, 4, 2, Math.floor(t * 8) % 2 ? P.cy : s.color);
      R(px - 6, fy, 12, 9, s.color); R(px - 5, fy + 1, 10, 7, P.k2);
      R(px - 4, fy + 3, 3, 2, P.cy); R(px + 1, fy + 3, 3, 2, P.cy);
      R(px - 4, fy + 9, 8, 2, P.lg);
      R(px - 2, fy + 11, 4, 2 + (Math.floor(t * 14) % 2), P.cy);
      // 返程送快递：怀抱发光金包裹！
      if (s.returning) {
        R(px - 4, fy + 9, 8, 6, P.or); R(px - 4, fy + 11, 8, 2, P.ye); R(px - 1, fy + 9, 2, 6, P.ye);
      }
      if (s.alert > 0) drawAlert(px, fy - 14);
      return;
    }

    const x = px - 4, y = py - 19 - bob;
    const leg = walking && (Math.floor(t * 10) % 2);
    const climb = s.mode === 'climb';
    R(x - 1, y + 9, 10, 7, s.color); R(x, y + 9, 8, 2, '#ffffff35');
    const armOff = climb ? (Math.floor(t * 10) % 2 ? -2 : 1) : 0;
    R(x - 3, y + 10 + armOff, 2, 5, s.color); R(x - 3, y + 14 + armOff, 2, 2, P.pe);
    R(x + 9, y + 10 - armOff, 2, 5, s.color); R(x + 9, y + 14 - armOff, 2, 2, P.pe);
    R(x, y + 16, 3, 3 - (leg ? 1 : 0), P.dk2); R(x + 5, y + 16, 3, 3 - (leg ? 0 : 1), P.dk2);
    R(x, y + 2, 8, 7, P.pe); R(x, y + 7, 8, 2, P.pe2);
    const ex = s.dir < 0 ? 1 : 2;
    if (!climb) {
      R(x + ex, y + 4, 2, 2, P.k); R(x + ex + 4, y + 4, 2, 2, P.k);
      if (s.stage === 7 && s.status === 'idle') { R(x + ex, y + 4, 2, 1, P.pe); R(x + ex + 4, y + 4, 2, 1, P.pe); }
    }
    drawHat(s.style, x, y + 2, s.color);
    if (!walking && s.mode !== 'climb' && s.mode !== 'tube') drawProp(s, x, y, t);
    if (s.alert > 0) drawAlert(px, y - 12);
    else if (s.loopSteps >= 3 && s.status === 'running') {
      // 原地打转晕眩星星！
      for (let i = 0; i < 3; i++) {
        const a = t * 5 + i * 2.1;
        R(px + Math.cos(a) * 8 - 1, y - 6 + Math.sin(a) * 2, 2, 2, P.ye);
      }
    } else if (s.stage === 7 && !walking && s.status === 'idle') {
      const z = (t + s.born / 1000) % 2;
      R(px + 8 + z * 4, y - 2 - z * 8, 4, 1, P.wh); R(px + 10 + z * 4, y - 1 - z * 8, 2, 1, P.wh); R(px + 8 + z * 4, y - z * 8, 4, 1, P.wh);
    }
  }

  function drawAlert(px, y) {
    R(px - 4, y, 8, 10, P.rd); R(px - 1, y + 2, 2, 4, P.wh); R(px - 1, y + 7, 2, 2, P.wh);
  }
  function drawTether(parent, child, t) {
    g.save(); g.strokeStyle = parent.color; g.globalAlpha = 0.55; g.lineWidth = 1;
    g.setLineDash([4, 4]); g.lineDashOffset = -(t * 28);
    g.beginPath(); g.moveTo(parent.x, parent.y - 10); g.lineTo(child.x, child.y - 10); g.stroke();
    g.restore();
  }
  function drawTrail(s) {
    if (!s.trail || s.trail.length < 2) return;
    g.save(); g.strokeStyle = s.color; g.globalAlpha = 0.35; g.lineWidth = 2;
    g.beginPath(); s.trail.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke(); g.restore();
  }

  function render(ctx, t, dt, sessions, cat, selectedId, hoveredId, paused) {
    g = ctx;
    if (!paused) updateFX(dt);
    R(0, 0, W, H, P.k);

    STAGES.forEach(st => { st.act = 0; st.flag.portal = 0; st.flag.radar = 0; });
    let loopActive = false, loopWarn = false, maxCtx = 20;
    sessions.forEach(s => {
      if (!s.walking && s.status === 'running') STAGES[s.stage].act++;
      if (s.mode === 'tube') loopActive = true;
      if (s.loopSteps >= 3 && s.status === 'running') loopWarn = true;
      if ((s.ctxPct || 0) > maxCtx) maxCtx = s.ctxPct;
      if (s.stage === 4 && s.tool === 'subagent') STAGES[4].flag.portal = 1;
      if (s.stage === 4 && (s.tool === 'web.search' || s.tool === 'web.fetch')) STAGES[4].flag.radar = 1;
    });
    setCtxGauge(maxCtx);

    STAGES.forEach((st, i) => {
      curRoomIdx = i;
      SCENES[st.key](st, t, st.act > 0 || (i === 2 && st.flag.compact > 0));
    });
    drawConnectors(t, loopActive, loopWarn);

    const gb = curTheme.mode === 'gb';
    const sel = selectedId && sessions.get(selectedId);
    if (sel) drawTrail(gb ? { ...sel, color: '#0f380f' } : sel);
    sessions.forEach(s => { if (s.parent) { const p = sessions.get(s.parent); if (p) drawTether(gb ? { ...p, color: '#0f380f' } : p, s, t); } });

    const list = [...sessions.values()].sort((a, b) => (a.id === selectedId) - (b.id === selectedId) || a.y - b.y);
    list.forEach(s => {
      g.globalAlpha = (s.fade ?? 1) * (selectedId && s.id !== selectedId && s.parent !== selectedId ? 0.72 : 1);
      const sp = gb ? { ...s, color: s.style % 2 ? '#0f380f' : '#306230' } : s;
      drawSprite(sp, t, s.id === selectedId, s.id === hoveredId);
      g.globalAlpha = 1;
    });

    drawCat(cat, t);

    particles.forEach(p => { g.globalAlpha = Math.max(0, p.life / p.max); R(p.x, p.y, p.size, p.size, p.col); });
    g.globalAlpha = 1;
    if (paused) { g.globalAlpha = 0.28; R(0, 0, W, H, '#000'); g.globalAlpha = 1; }
  }

  return {
    W, H, RW, RH, WALK_TOP, WALK_BOT, X_LADDER, X_TUBE, P,
    THEMES, setTheme, getTheme: () => curTheme,
    STAGES, TOOL_SPOTS, HOTSPOTS, render, spawn, firework, addMeteor, stokeFire,
  };
})();
