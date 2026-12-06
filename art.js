'use strict';
// 640×360 像素美术与动画引擎（零外部依赖，file:// 与 HTTPS 均可用）
window.PixelArt = (() => {
  const W = 640, H = 360, RW = 156, RH = 160, MX = 8, TOP_Y = 8, BOT_Y = 192;
  const WALK_TOP = 148, WALK_BOT = 332, X_LADDER = 34, X_TUBE = 610;

  const P = {
    k:'#090b12', k2:'#151a28', nv:'#1d2b53', nv2:'#283a6e', pl:'#7e2553', dg:'#008751',
    br:'#ab5236', br2:'#753523', br3:'#d4794a', dk:'#5f574f', dk2:'#3d3836',
    lg:'#c2c3c7', wh:'#fff1e8', rd:'#ff004d', rd2:'#a8103c', or:'#ffa300',
    ye:'#ffec27', gr:'#00e436', gr2:'#18a858', bl:'#29adff', bl2:'#1565a8',
    cy:'#7fe8ff', gy:'#83769c', pk:'#ff77a8', pe:'#ffccaa', pe2:'#e0a37e',
  };

  // 8 个阶段节点（上排左→右 0..3，下排右→左 4..7）
  const STAGES = [
    { key:'input',   name:'输入',       place:'收件驿站', desc:'编辑消息、粘贴链接或 @ 引用，待发送进入队列' },
    { key:'prep',    name:'提交预处理', place:'安检闸门', desc:'领取收件箱消息、校验格式、展开引用并启动新轮次' },
    { key:'context', name:'上下文组装', place:'资料馆',   desc:'拼装系统提示、历史、记忆与工具定义；超限时触发压缩' },
    { key:'infer',   name:'模型推理',   place:'思考反应堆', desc:'向模型发请求并流式生成 Token；限流或出错时退避重试' },
    { key:'tools',   name:'工具调用',   place:'蒸汽工坊', desc:'按工具类型分台执行（读/改文件、终端、搜索、派子代理）' },
    { key:'output',  name:'输出渲染',   place:'活字印刷台', desc:'生成最终答复并排版渲染为对话气泡、代码与链接' },
    { key:'persist', name:'收尾持久化', place:'金库档案室', desc:'结束轮次、刷新会话日志、落盘记忆与用量统计' },
    { key:'next',    name:'等待下一轮', place:'星空营地', desc:'会话进入空闲，保留上下文等待下一次对话或恢复' },
  ];
  const GRID = [[0,0],[1,0],[2,0],[3,0],[3,1],[2,1],[1,1],[0,1]];
  STAGES.forEach((s, i) => {
    const [c, r] = GRID[i];
    s.col = c; s.row = r;
    s.x = MX + c * RW; s.y = r === 0 ? TOP_Y : BOT_Y;
    s.w = RW; s.h = RH;
    s.ax = s.x + (i === 0 ? 92 : i === 3 ? 66 : i === 4 ? 72 : 78);
    s.ay = r === 0 ? WALK_TOP : WALK_BOT;
    s.act = 0; s.flag = {};
  });

  // 工坊内按工具类型细分工位（避开右侧能量电梯）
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

  const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };

  // 粒子池
  const particles = [];
  function spawn(x, y, vx, vy, col, life = 0.8, size = 2, grav = 0) {
    if (particles.length > 260) particles.shift();
    particles.push({ x, y, vx, vy, col, life, max: life, size, grav });
  }
  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt; if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
    }
  }

  let g = null;
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); };

  function drawBrickWall(x, y, w, h, base, seam, shade) {
    R(x, y, w, h, base);
    // 顶部阴影与底部护墙板
    R(x, y, w, 10, shade);
    for (let ry = y + 14; ry < y + h - 22; ry += 10) {
      R(x, ry, w, 1, seam);
      const off = ((ry / 10) | 0) % 2 ? 9 : 0;
      for (let rx = x + off; rx < x + w; rx += 18) R(rx, ry, 1, 10, seam);
    }
  }

  function drawWindow(x, y, w, h, t, starSeed) {
    R(x - 2, y - 2, w + 4, h + 4, P.br2);
    R(x, y, w, h, '#0d1530');
    for (let i = 0; i < 6; i++) {
      const sx = x + 3 + hash(starSeed + i * 3) * (w - 6);
      const sy = y + 3 + hash(starSeed + i * 7) * (h - 10);
      const tw = Math.sin(t * 2.5 + i * 2) > 0.3 ? '#fff1e8' : '#7a8ec2';
      R(sx, sy, 1, 1, tw);
    }
    // 远景建筑剪影
    R(x + 2, y + h - 8, 6, 8, '#162042'); R(x + 10, y + h - 12, 8, 12, '#162042');
    R(x + 20, y + h - 6, 7, 6, '#162042');
    R(x + 12, y + h - 9, 2, 2, '#ffec2788'); R(x + 4, y + h - 5, 2, 2, '#ffec2766');
    // 窗棂
    R(x + (w >> 1), y, 2, h, P.br2); R(x, y + (h >> 1), w, 2, P.br2);
  }

  function drawFloor(s, plankA, plankB, trim) {
    const fy = s.y + 132;
    R(s.x, fy, s.w, 28, plankA);
    R(s.x, fy, s.w, 3, trim);
    for (let px = s.x + 8; px < s.x + s.w; px += 20) R(px, fy + 4, 1, 24, plankB);
    R(s.x, fy + 14, s.w, 1, plankB);
    // 脚下浅色地毯/步行道
    R(s.x, fy + 9, s.w, 11, '#ffffff0e');
  }

  function drawLamp(x, y, t, active, col) {
    R(x, y, 2, 10, P.dk);
    R(x - 5, y + 10, 12, 4, P.dk2);
    R(x - 3, y + 14, 8, 2, active ? col : '#4a5066');
    if (active) {
      g.globalAlpha = 0.08 + 0.04 * Math.sin(t * 4);
      R(x - 24, y + 16, 50, 70, col);
      g.globalAlpha = 1;
    }
  }

  // ==================== 8 个精致像素场景 ====================
  const SCENES = {
    // 1. 收件驿站：窗外星空、挂钟、红邮筒、输入终端桌、飞入信封与链接芯片
    input(s, t, a) {
      drawBrickWall(s.x, s.y, s.w, 132, '#222e4f', '#1a2440', '#161e36');
      drawFloor(s, '#4c382a', '#3d2c20', '#694e3a');
      drawWindow(s.x + 104, s.y + 30, 34, 34, t, 11);
      drawLamp(s.x + 76, s.y, t, a, P.ye);
      // 公告牌
      R(s.x + 56, s.y + 32, 34, 26, P.br2); R(s.x + 58, s.y + 34, 30, 22, '#996644');
      R(s.x + 61, s.y + 37, 10, 8, P.wh); R(s.x + 74, s.y + 38, 11, 7, P.ye);
      R(s.x + 63, s.y + 47, 14, 6, P.cy); R(s.x + 65, s.y + 38, 2, 2, P.rd);
      // 邮筒（左侧给爬梯留空）
      R(s.x + 56, s.y + 92, 6, 40, P.br2);
      R(s.x + 44, s.y + 74, 30, 20, P.rd); R(s.x + 44, s.y + 74, 30, 4, '#ff4c7e');
      R(s.x + 48, s.y + 82, 16, 4, P.k); R(s.x + 74, s.y + 78, 8, 3, P.ye);
      // 打字工作台 + 显示器
      R(s.x + 88, s.y + 102, 56, 30, P.br); R(s.x + 86, s.y + 98, 60, 5, P.br3);
      R(s.x + 92, s.y + 108, 48, 24, P.br2);
      R(s.x + 100, s.y + 74, 32, 22, P.dk); R(s.x + 103, s.y + 77, 26, 15, '#12263a');
      // 屏幕上模拟光标 + 链接预览小条
      R(s.x + 105, s.y + 80, 12, 3, P.cy); R(s.x + 105, s.y + 85, 18, 2, P.lg);
      if (Math.floor(t * 4) % 2) R(s.x + 124, s.y + 85, 2, 3, P.gr);
      R(s.x + 108, s.y + 96, 16, 2, P.lg); // 键盘
      // 桌边热咖啡 + 窗下盆栽
      R(s.x + 134, s.y + 92, 6, 6, P.wh); R(s.x + 140, s.y + 93, 2, 3, P.wh);
      if (Math.random() < 0.06) spawn(s.x + 137, s.y + 90, 0, -10, '#ffffff66', 0.6, 1);
      R(s.x + 136, s.y + 120, 12, 12, P.br); R(s.x + 134, s.y + 118, 16, 3, P.br3);
      R(s.x + 137, s.y + 108, 10, 10, P.dg); R(s.x + 139, s.y + 104, 6, 6, P.gr2);
      // 活跃动画：信封抛物线飞入邮筒
      if (a) {
        const p = (t * 1.1) % 1;
        const ex = s.x + 122 - p * 68, ey = s.y + 62 - Math.sin(p * Math.PI) * 24 + p * 16;
        R(ex, ey, 12, 8, P.wh); R(ex, ey, 12, 2, P.lg); R(ex + 4, ey + 3, 4, 2, P.rd);
        if (Math.random() < 0.15) spawn(ex + 6, ey + 4, (Math.random() - 0.5) * 12, -14, P.ye, 0.5, 2);
      }
    },

    // 2. 安检闸门：队列提示灯、X光扫描门、侧面分拣终端、激光束
    prep(s, t, a) {
      drawBrickWall(s.x, s.y, s.w, 132, '#202b44', '#182138', '#141b2e');
      drawFloor(s, '#384252', '#2b3342', '#526075');
      // 地面警示斑马线
      for (let i = 0; i < 6; i++) R(s.x + 42 + i * 12, s.y + 135, 6, 4, i % 2 ? P.ye : P.k2);
      // 安检龙门架
      R(s.x + 36, s.y + 38, 12, 96, P.lg); R(s.x + 40, s.y + 38, 4, 96, P.wh);
      R(s.x + 108, s.y + 38, 12, 96, P.lg); R(s.x + 112, s.y + 38, 4, 96, P.wh);
      R(s.x + 30, s.y + 26, 96, 16, P.dk); R(s.x + 34, s.y + 30, 88, 8, P.k2);
      // 顶部状态灯排
      for (let i = 0; i < 5; i++) {
        const on = a && ((Math.floor(t * 7) % 5) === i);
        R(s.x + 50 + i * 12, s.y + 32, 8, 4, a ? (on ? P.gr : P.dg) : '#2a3345');
      }
      // 侧边检查屏（显示 @引用 和 OK 勾）
      R(s.x + 124, s.y + 68, 26, 36, P.dk); R(s.x + 127, s.y + 72, 20, 18, '#0c1e26');
      R(s.x + 129, s.y + 75, 10, 2, P.gr); R(s.x + 129, s.y + 79, 14, 2, P.cy);
      R(s.x + 129, s.y + 83, 8, 2, a ? P.ye : P.dk);
      // 激光扫描束
      if (a) {
        const ly = s.y + 46 + ((Math.sin(t * 5.5) + 1) / 2) * 80;
        R(s.x + 48, ly, 60, 2, P.gr);
        g.globalAlpha = 0.16; R(s.x + 48, ly - 5, 60, 12, P.gr); g.globalAlpha = 1;
        if (Math.random() < 0.25) spawn(s.x + 50 + Math.random() * 56, ly, 0, -10, P.cy, 0.4, 1);
      }
    },

    // 3. 资料馆：满墙精装书架、吊灯、移动书本、上下文液压机（压缩时启动！）
    context(s, t, a) {
      drawBrickWall(s.x, s.y, s.w, 132, '#2d233c', '#221a30', '#1b1426');
      drawFloor(s, '#584030', '#453123', '#7a5a42');
      drawLamp(s.x + 46, s.y, t, a, P.or);
      // 顶天立地大书架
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
      // 右侧：上下文栈台 + 液压机 + 墙面容量指示条
      const compacting = s.flag.compact > 0;
      R(s.x + 92, s.y + 40, 4, 62, P.k2);
      const fillH = compacting ? 18 : (a ? 36 + Math.floor((t * 10) % 22) : 28);
      R(s.x + 93, s.y + 101 - fillH, 2, fillH, fillH > 48 ? P.or : P.cy);
      R(s.x + 100, s.y + 114, 46, 18, P.dk); R(s.x + 102, s.y + 110, 42, 4, P.lg);
      const count = compacting ? 2 : (a ? 3 + Math.floor((t * 2) % 5) : 3);
      for (let i = 0; i < count; i++) {
        const bw = compacting ? 34 : 30 + (i % 2) * 4;
        R(s.x + 106, s.y + 104 - i * 6, bw, 5, compacting ? P.ye : cols[i % cols.length]);
        R(s.x + 108, s.y + 105 - i * 6, bw - 4, 1, '#ffffff66');
      }
      // 液压机活塞
      R(s.x + 118, s.y + 12, 10, 14, P.dk);
      const pressY = compacting ? s.y + 62 + ((Math.sin(t * 9) + 1) / 2) * 26 : s.y + 34;
      R(s.x + 121, s.y + 26, 4, pressY - s.y - 26, P.lg);
      R(s.x + 100, pressY, 46, 10, compacting ? P.or : P.dk);
      for (let i = 0; i < 4; i++) R(s.x + 102 + i * 11, pressY + 6, 6, 3, compacting ? P.k2 : P.dk2);
      if (compacting) {
        if (Math.random() < 0.5) spawn(s.x + 102 + Math.random() * 42, pressY + 10, (Math.random() - 0.5) * 40, -18, P.wh, 0.6, 3);
      } else if (a) {
        // 书本飞向上下文栈
        const p = (t * 1.4) % 1;
        const bx = s.x + 62 + p * 54, by = s.y + 58 + p * 34 - Math.sin(p * Math.PI) * 26;
        R(bx, by, 8, 6, P.ye); R(bx + 1, by + 1, 6, 2, P.wh);
      }
    },

    // 4. 思考反应堆：悬浮多面神经水晶、脉冲管道、电弧、上升 token 光球、重试警报灯
    infer(s, t, a) {
      drawBrickWall(s.x, s.y, s.w, 132, '#13203d', '#0f1a33', '#0b1326');
      drawFloor(s, '#293044', '#1f2536', '#414d6e');
      const retry = !!s.flag.retry;
      // 墙面能量导管
      R(s.x + 14, s.y + 24, 4, 108, P.dk2); R(s.x + 14, s.y + 24, 40, 4, P.dk2);
      R(s.x + 108, s.y + 24, 4, 108, P.dk2); R(s.x + 74, s.y + 24, 38, 4, P.dk2);
      if (a || retry) {
        const pulse = (t * 60) % 100;
        R(s.x + 15, s.y + 128 - pulse, 2, 10, retry ? P.or : P.cy);
        R(s.x + 109, s.y + 26 + pulse, 2, 10, retry ? P.or : P.cy);
      }
      // 底座反应台
      R(s.x + 28, s.y + 114, 68, 18, P.dk2); R(s.x + 34, s.y + 108, 56, 6, P.dk);
      R(s.x + 42, s.y + 104, 40, 4, a ? P.cy : P.lg);
      // 悬浮水晶（随呼吸上下浮动）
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
      // 旋转轨道点
      for (let i = 0; i < 3; i++) {
        const ang = t * (a ? 3.2 : 0.8) + i * 2.1;
        R(cx + Math.cos(ang) * 26 - 1, cy + Math.sin(ang) * 9 - 1, 3, 3, retry ? P.ye : P.wh);
      }
      if (a && Math.random() < 0.4) {
        spawn(cx + (Math.random() - 0.5) * 34, cy - 16, (Math.random() - 0.5) * 14, -28 - Math.random() * 18,
          Math.random() < 0.5 ? P.cy : P.wh, 0.9, 2);
      }
      if (retry && Math.random() < 0.45) {
        spawn(cx + (Math.random() - 0.5) * 22, cy - 10, (Math.random() - 0.5) * 32, -26, P.dk, 0.8, 3);
      }
      // 警报灯（位于反应堆右侧、能量电梯左侧）
      R(s.x + 114, s.y + 42, 10, 8, retry ? (Math.floor(t * 10) % 2 ? P.rd : P.ye) : P.dk2);
      R(s.x + 112, s.y + 50, 14, 3, P.dk);
    },

    // 5. 蒸汽工坊（4 工位错落排开，右侧为能量电梯留出空间）
    tools(s, t, a) {
      drawBrickWall(s.x, s.y, s.w, 132, '#2b202b', '#211822', '#19111a');
      drawFloor(s, '#4d3528', '#3c281d', '#6e4d3a');
      // 墙上旋转大齿轮
      const gx = s.x + 24, gy = s.y + 42, ang = a ? t * 2.5 : t * 0.3;
      R(gx - 10, gy - 10, 20, 20, P.gy); R(gx - 4, gy - 4, 8, 8, '#2b202b');
      for (let i = 0; i < 8; i++) {
        const an = ang + i * Math.PI / 4;
        R(gx + Math.cos(an) * 12 - 2, gy + Math.sin(an) * 12 - 2, 4, 4, P.gy);
      }
      // 工位 A：bash 绿屏终端（dx=8..36）
      R(s.x + 8, s.y + 100, 28, 32, P.dk2); R(s.x + 11, s.y + 78, 22, 22, P.dk);
      R(s.x + 14, s.y + 81, 16, 14, '#081f14');
      for (let i = 0; i < 3; i++) {
        const lw = 5 + ((Math.floor(t * 5 + i * 3) + i * 4) % 9);
        R(s.x + 16, s.y + 83 + i * 4, a ? lw : 7, 2, i === 0 ? P.gr : P.dg);
      }
      // 工位 B：子代理全息传送门（dx=40..60）
      const portal = s.flag.portal > 0;
      R(s.x + 40, s.y + 74, 20, 58, P.dk2); R(s.x + 43, s.y + 78, 14, 50, portal ? '#1a385c' : '#131624');
      if (portal) {
        for (let y = 0; y < 46; y += 6) {
          const off = (t * 40 + y) % 46;
          R(s.x + 45, s.y + 80 + off, 10, 2, P.cy);
        }
        g.globalAlpha = 0.2; R(s.x + 36, s.y + 72, 28, 60, P.cy); g.globalAlpha = 1;
      }
      // 工位 C：铁砧与蓝图墙（dx=66..94）
      R(s.x + 68, s.y + 114, 26, 8, P.dk); R(s.x + 74, s.y + 122, 14, 10, P.dk2);
      R(s.x + 65, s.y + 110, 32, 4, P.lg);
      R(s.x + 56, s.y + 38, 34, 24, P.bl2); R(s.x + 59, s.y + 41, 28, 18, '#1c4d8c');
      R(s.x + 62, s.y + 45, 12, 2, P.wh); R(s.x + 62, s.y + 50, 20, 2, P.cy); R(s.x + 62, s.y + 54, 9, 2, P.wh);
      // 工位 D：网页雷达锅（dx=98..118，完全避开能量电梯）
      R(s.x + 106, s.y + 104, 5, 28, P.dk); R(s.x + 100, s.y + 128, 17, 4, P.dk2);
      R(s.x + 98, s.y + 84, 20, 20, P.lg); R(s.x + 101, s.y + 87, 14, 14, P.dk);
      R(s.x + 107, s.y + 89, 3, 6, P.or);
      if (s.flag.radar) {
        const r = ((t * 28) % 18) | 0;
        g.strokeStyle = P.cy; g.lineWidth = 1;
        g.beginPath(); g.arc(s.x + 108, s.y + 86, 5 + r, -2.5, -0.5); g.stroke();
      }
    },

    // 6. 活字印刷台：滚筒印刷机、出纸传送带、头顶浮出的 Markdown 气泡卡片
    output(s, t, a) {
      drawBrickWall(s.x, s.y, s.w, 132, '#1c3144', '#152536', '#101d2b');
      drawFloor(s, '#3a4a3c', '#2c3a2e', '#526855');
      drawLamp(s.x + 78, s.y, t, a, P.cy);
      // 印刷主机
      R(s.x + 26, s.y + 76, 68, 56, P.lg); R(s.x + 26, s.y + 76, 68, 5, P.wh);
      R(s.x + 32, s.y + 86, 56, 10, P.dk2);
      // 滚筒
      R(s.x + 36, s.y + 88, 48, 6, P.dk);
      if (a) R(s.x + 38 + ((t * 48) % 40), s.y + 88, 6, 6, P.cy);
      // 指示灯
      R(s.x + 36, s.y + 106, 8, 6, a ? P.gr : P.dg); R(s.x + 48, s.y + 106, 8, 6, a ? P.ye : P.dk);
      R(s.x + 62, s.y + 104, 24, 18, P.dk);
      // 出纸口吐出排版好的纸张
      const len = a ? 14 + ((t * 28) % 34) : 16;
      R(s.x + 94, s.y + 92, len, 24, P.wh); R(s.x + 94, s.y + 92, len, 2, P.lg);
      for (let i = 4; i < len - 4; i += 6) {
        R(s.x + 94 + i, s.y + 98, 4, 2, P.dk); R(s.x + 94 + i, s.y + 104, 3, 2, P.bl); R(s.x + 94 + i, s.y + 110, 4, 2, P.dk);
      }
      // 浮升的成品对话气泡
      if (a) {
        const fy = Math.round(Math.sin(t * 4) * 3);
        R(s.x + 96, s.y + 34 + fy, 46, 26, P.wh); R(s.x + 102, s.y + 60 + fy, 6, 6, P.wh);
        R(s.x + 102, s.y + 40 + fy, 20, 3, P.bl); R(s.x + 102, s.y + 46 + fy, 34, 2, P.dk);
        R(s.x + 102, s.y + 51 + fy, 26, 2, P.dk);
      }
    },

    // 7. 金库档案室：铁皮档案柜、发光记忆水晶罐、计费仪表、磁带转盘
    persist(s, t, a) {
      drawBrickWall(s.x, s.y, s.w, 132, '#222b3b', '#1a2130', '#141a26');
      drawFloor(s, '#3a3b48', '#2d2e3a', '#55576b');
      // 墙上磁带/日志卷轴机
      R(s.x + 16, s.y + 36, 44, 34, P.dk2); R(s.x + 18, s.y + 38, 40, 30, P.k2);
      for (let i = 0; i < 2; i++) {
        const rx = s.x + 29 + i * 18, ry = s.y + 52;
        R(rx - 6, ry - 6, 12, 12, P.lg); R(rx - 3, ry - 3, 6, 6, P.dk2);
        const an = a ? t * 6 * (i ? -1 : 1) : 0;
        R(rx + Math.cos(an) * 4 - 1, ry + Math.sin(an) * 4 - 1, 2, 2, P.k);
      }
      // 大档案柜
      R(s.x + 76, s.y + 34, 62, 98, P.dk); R(s.x + 76, s.y + 34, 62, 3, P.lg);
      for (let i = 0; i < 4; i++) {
        const open = (a && i === Math.floor(t * 2) % 4) ? 10 : 0;
        R(s.x + 80 - open, s.y + 40 + i * 22, 54, 18, P.gy);
        R(s.x + 80 - open, s.y + 40 + i * 22, 54, 2, P.lg);
        R(s.x + 100 - open, s.y + 47 + i * 22, 14, 4, P.wh);
      }
      // 记忆水晶罐（左侧桌面）
      R(s.x + 16, s.y + 104, 46, 28, P.dk);
      R(s.x + 26, s.y + 78, 22, 26, '#1a384a'); R(s.x + 24, s.y + 74, 26, 4, P.lg);
      R(s.x + 30, s.y + 84, 14, 14, a ? P.ye : P.bl2);
      if (a && Math.random() < 0.25) spawn(s.x + 37, s.y + 86, 0, -18, P.ye, 0.7, 2);
    },

    // 8. 星空营地：满天繁星、弯月、像素帐篷、跳动篝火、热咖啡壶、休息木凳
    next(s, t, a) {
      // 户外夜空
      R(s.x, s.y, s.w, 132, '#0f1734'); R(s.x, s.y + 80, s.w, 52, '#172245');
      // 远山剪影
      for (let i = 0; i < 16; i++) R(s.x + i * 10, s.y + 102 + Math.floor(hash(i + 5) * 18), 16, 30, '#122436');
      // 星空闪烁
      for (let i = 0; i < 18; i++) {
        const sx = s.x + 6 + hash(i * 5 + 3) * (s.w - 12), sy = s.y + 14 + hash(i * 9 + 1) * 76;
        R(sx, sy, 1, 1, Math.sin(t * 2 + i) > 0 ? P.wh : '#6b7db3');
      }
      // 弯月
      R(s.x + 118, s.y + 24, 14, 14, P.ye); R(s.x + 123, s.y + 21, 14, 14, '#0f1734');
      // 草地 + 石板路
      R(s.x, s.y + 132, s.w, 28, '#234a31'); R(s.x, s.y + 132, s.w, 3, '#316b43');
      R(s.x, s.y + 141, s.w, 11, '#5d4e3e');
      // 像素帐篷
      for (let i = 0; i < 26; i++) {
        const w = i * 2;
        R(s.x + 76 - i, s.y + 80 + i * 2, w, 2, (i % 5 === 0) ? P.br3 : P.br);
      }
      R(s.x + 70, s.y + 106, 12, 26, '#1f120b');
      // 篝火 + 余烬粒子
      const f = Math.floor(t * 9) % 3;
      R(s.x + 112, s.y + 128, 22, 5, P.br2);
      g.globalAlpha = 0.16 + f * 0.04; R(s.x + 98, s.y + 98, 50, 38, P.or); g.globalAlpha = 1;
      R(s.x + 115, s.y + 116 - f * 2, 16, 12 + f * 2, P.or);
      R(s.x + 118, s.y + 112 - f * 2, 10, 12, P.ye);
      R(s.x + 121, s.y + 116 - f, 4, 6, P.wh);
      if (Math.random() < 0.18) spawn(s.x + 123 + (Math.random() - 0.5) * 8, s.y + 112, (Math.random() - 0.5) * 8, -22, P.or, 0.9, 2);
    },
  };

  // 连接通道：二楼与一楼之间的夹层管线 + 左侧木梯（8→1）+ 右侧能量电梯（4⇄5）
  function drawConnectors(t, loopActive) {
    // 夹层混凝土地板与光纤管道
    R(MX, TOP_Y + RH, W - MX * 2, BOT_Y - TOP_Y - RH, '#141928');
    R(MX, TOP_Y + RH, W - MX * 2, 2, '#2d3756');
    R(MX, BOT_Y - 2, W - MX * 2, 2, '#0a0d16');
    // 夹层里缓缓流动的数据光点
    R(MX + 44, TOP_Y + RH + 10, W - MX * 2 - 92, 4, '#1d2742');
    for (let i = 0; i < 6; i++) {
      const px = MX + 48 + ((t * 40 + i * 92) % (W - MX * 2 - 104));
      R(px, TOP_Y + RH + 11, 10, 2, '#29adff88');
    }

    // 房间之间半开放拱门分隔（让走廊看起来是贯通的）
    for (let c = 1; c <= 3; c++) {
      const wx = MX + c * RW - 2;
      R(wx, TOP_Y, 4, 100, '#0f1320'); R(wx - 2, TOP_Y + 98, 8, 4, P.dk);
      R(wx, BOT_Y, 4, 100, '#0f1320'); R(wx - 2, BOT_Y + 98, 8, 4, P.dk);
    }

    // 左侧木梯：连接 8（营地）↔ 1（收件驿站）
    const lx = X_LADDER - 8;
    R(lx, TOP_Y + 124, 3, WALK_BOT - TOP_Y - 122, P.br3);
    R(lx + 13, TOP_Y + 124, 3, WALK_BOT - TOP_Y - 122, P.br3);
    for (let ry = TOP_Y + 132; ry < WALK_BOT; ry += 10) R(lx + 3, ry, 10, 3, P.br);

    // 右侧科幻能量电梯/传输管：连接 4（推理）⇄ 5（工具调用）
    const tx = X_TUBE - 12;
    R(tx - 2, TOP_Y + 106, 28, WALK_BOT - TOP_Y - 102, '#0c1828');
    R(tx, TOP_Y + 106, 2, WALK_BOT - TOP_Y - 102, P.cy);
    R(tx + 22, TOP_Y + 106, 2, WALK_BOT - TOP_Y - 102, P.cy);
    g.globalAlpha = loopActive ? 0.25 : 0.1;
    R(tx + 2, TOP_Y + 108, 20, WALK_BOT - TOP_Y - 106, P.bl);
    g.globalAlpha = 1;
    // 上下穿梭脉冲光环
    const p1 = (t * 60) % 140, p2 = (140 - (t * 60) % 140);
    R(tx + 3, TOP_Y + 120 + p1, 18, 2, loopActive ? P.ye : '#29adff55');
    R(tx + 3, TOP_Y + 120 + p2, 18, 2, loopActive ? P.cy : '#29adff44');
    // 双向循环小箭头（在夹层处）
    const ay = TOP_Y + RH + 6;
    R(tx - 16, ay, 2, 12, P.ye); R(tx - 18, ay + 2, 6, 2, P.ye); // ↑
    R(tx - 8, ay, 2, 12, P.cy); R(tx - 10, ay + 8, 6, 2, P.cy);  // ↓
  }

  // ==================== 富有表现力的像素小人与子代理 ====================
  // 6 种帽饰/造型，让不同会话一眼可区分
  function drawHat(style, x, y, col) {
    if (style === 0) { // 鸭舌帽
      R(x - 1, y - 1, 10, 2, col); R(x, y - 3, 8, 2, col); R(x + 6, y - 1, 4, 2, col);
    } else if (style === 1) { // 法师尖帽
      R(x - 2, y, 12, 2, col); R(x, y - 2, 8, 2, col); R(x + 2, y - 5, 4, 3, col); R(x + 3, y - 6, 2, 1, P.ye);
    } else if (style === 2) { // 耳机
      R(x, y - 2, 8, 2, P.dk); R(x - 2, y + 1, 2, 5, col); R(x + 8, y + 1, 2, 5, col);
    } else if (style === 3) { // 护目镜+头带
      R(x, y - 2, 8, 3, col); R(x + 1, y - 1, 2, 2, P.cy); R(x + 5, y - 1, 2, 2, P.cy);
    } else if (style === 4) { // 探险礼帽
      R(x - 3, y, 14, 2, col); R(x, y - 3, 8, 3, col); R(x, y - 1, 8, 1, P.ye);
    } else { // 安全帽
      R(x - 1, y, 10, 2, P.ye); R(x, y - 3, 8, 3, P.ye); R(x + 3, y - 4, 2, 1, P.wh);
    }
  }

  function drawProp(s, x, y, t) {
    // 根据当前阶段与工具手持专属道具，一眼知道在干嘛！
    const st = s.stage, tool = s.tool;
    if (st === 0) { // 信封
      R(x + 9, y + 7, 6, 4, P.wh); R(x + 11, y + 8, 2, 1, P.rd);
    } else if (st === 2) { // 抱一摞书
      R(x + 8, y + 6, 7, 2, P.rd); R(x + 8, y + 4, 7, 2, P.ye); R(x + 8, y + 2, 7, 2, P.bl);
    } else if (st === 3) { // 思考手杖/数据板
      R(x + 9, y + 5, 5, 6, P.dk); R(x + 10, y + 6, 3, 4, P.cy);
    } else if (st === 4) {
      if (tool === 'fs.edit') { // 挥锤子 + 火花
        const down = Math.sin(t * 14) > 0;
        if (down) {
          R(x + 9, y + 8, 8, 2, P.br3); R(x + 15, y + 5, 4, 6, P.lg);
          if (Math.random() < 0.35) spawn(s.x + 14, s.y - 6, (Math.random() - 0.5) * 45, -30, P.ye, 0.4, 2, 80);
        } else {
          R(x + 9, y + 1, 2, 8, P.br3); R(x + 7, y - 1, 6, 4, P.lg);
        }
      } else if (tool === 'fs.read' || tool === 'fs.glob') { // 放大镜
        R(x + 9, y + 6, 3, 4, P.br); R(x + 10, y + 2, 5, 5, P.cy); R(x + 11, y + 3, 3, 3, P.wh);
      } else if (tool === 'bash') { // 敲键盘手势
        R(x + 8, y + 7 + (Math.floor(t * 12) % 2), 4, 2, P.pe);
      } else if (tool === 'web.search' || tool === 'web.fetch') { // 小天线手柄
        R(x + 10, y + 2, 2, 8, P.lg); R(x + 9, y, 4, 2, P.cy);
      } else if (tool === 'todo.write') { // 写字板
        R(x + 9, y + 4, 5, 7, P.br3); R(x + 10, y + 5, 3, 5, P.wh);
      }
    } else if (st === 5) { // 绿色印章
      R(x + 9, y + 6, 5, 4, P.gr); R(x + 10, y + 4, 3, 2, P.br);
    } else if (st === 6) { // 磁盘/档案箱
      R(x + 8, y + 6, 6, 6, P.or); R(x + 9, y + 7, 4, 2, P.ye);
    } else if (st === 7 && s.status === 'idle') { // 热咖啡杯 + 热气
      R(x + 9, y + 8, 4, 4, P.wh); R(x + 13, y + 9, 1, 2, P.wh);
      if (Math.random() < 0.08) spawn(s.x + 11, s.y - 12, 0, -10, '#ffffff66', 0.7, 1);
    }
  }

  function drawSprite(s, t, isSel, isHov) {
    const child = !!s.parent, walking = s.walking, working = !walking && s.status === 'running';
    const px = Math.round(s.x), py = Math.round(s.y);
    const bob = s.mode === 'tube' ? Math.round(Math.sin(t * 10) * 2) : (working ? (Math.floor(t * 6 + s.born) % 2) : 0);

    // 脚底投影 + 选中/悬停光圈
    R(px - (child ? 6 : 8), py - 1, child ? 12 : 16, 3, '#00000055');
    if (isSel || isHov) {
      const col = isSel ? P.ye : P.wh;
      R(px - 10, py - 2, 20, 4, col); R(px - 8, py - 1, 16, 2, '#00000055');
    }

    if (child) { // 悬浮迷你无人机子代理（同父色，带发光天线、喷气小火焰）
      const fy = py - 16 + Math.round(Math.sin(t * 7 + s.born) * 2);
      R(px - 1, fy - 5, 2, 4, P.lg); R(px - 2, fy - 7, 4, 2, Math.floor(t * 8) % 2 ? P.cy : s.color);
      R(px - 6, fy, 12, 9, s.color); R(px - 5, fy + 1, 10, 7, P.k2);
      R(px - 4, fy + 3, 3, 2, P.cy); R(px + 1, fy + 3, 3, 2, P.cy); // LED 眼睛
      R(px - 4, fy + 9, 8, 2, P.lg);
      R(px - 2, fy + 11, 4, 2 + (Math.floor(t * 14) % 2), P.cy); // 悬浮喷焰
      if (s.alert > 0) drawAlert(px, fy - 14);
      return;
    }

    // 正常会话小人（约 12×20 像素，清晰且生动）
    const x = px - 4, y = py - 19 - bob;
    const leg = walking && (Math.floor(t * 10) % 2);
    const climb = s.mode === 'climb';
    // 身体与衣服
    R(x - 1, y + 9, 10, 7, s.color);
    R(x, y + 9, 8, 2, '#ffffff35');
    // 小手臂
    const armOff = climb ? (Math.floor(t * 10) % 2 ? -2 : 1) : 0;
    R(x - 3, y + 10 + armOff, 2, 5, s.color); R(x - 3, y + 14 + armOff, 2, 2, P.pe);
    R(x + 9, y + 10 - armOff, 2, 5, s.color); R(x + 9, y + 14 - armOff, 2, 2, P.pe);
    // 腿
    R(x, y + 16, 3, 3 - (leg ? 1 : 0), P.dk2);
    R(x + 5, y + 16, 3, 3 - (leg ? 0 : 1), P.dk2);
    // 头部 + 朝向眼睛
    R(x, y + 2, 8, 7, P.pe); R(x, y + 7, 8, 2, P.pe2);
    const ex = s.dir < 0 ? 1 : 2;
    if (!climb) {
      R(x + ex, y + 4, 2, 2, P.k); R(x + ex + 4, y + 4, 2, 2, P.k);
      if (s.stage === 7 && s.status === 'idle') { R(x + ex, y + 4, 2, 1, P.pe); R(x + ex + 4, y + 4, 2, 1, P.pe); } // 闭眼休息
    }
    drawHat(s.style, x, y + 2, s.color);
    if (!walking && s.mode !== 'climb' && s.mode !== 'tube') drawProp(s, x, y, t);
    if (s.alert > 0) drawAlert(px, y - 12);
    else if (s.stage === 7 && !walking && s.status === 'idle') {
      const z = (t + s.born / 1000) % 2;
      R(px + 8 + z * 4, y - 2 - z * 8, 4, 1, P.wh); R(px + 10 + z * 4, y - 1 - z * 8, 2, 1, P.wh); R(px + 8 + z * 4, y - z * 8, 4, 1, P.wh);
    }
  }

  function drawAlert(px, y) {
    R(px - 4, y, 8, 10, P.rd); R(px - 1, y + 2, 2, 4, P.wh); R(px - 1, y + 7, 2, 2, P.wh);
  }

  // 父子代理能量连线
  function drawTether(parent, child, t) {
    g.save();
    g.strokeStyle = parent.color; g.globalAlpha = 0.55; g.lineWidth = 1;
    g.setLineDash([4, 4]); g.lineDashOffset = -(t * 28);
    g.beginPath(); g.moveTo(parent.x, parent.y - 10); g.lineTo(child.x, child.y - 10); g.stroke();
    g.restore();
  }

  // 选中会话的房间轨迹
  function drawTrail(s) {
    if (!s.trail || s.trail.length < 2) return;
    g.save(); g.strokeStyle = s.color; g.globalAlpha = 0.35; g.lineWidth = 2;
    g.beginPath();
    s.trail.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y));
    g.stroke(); g.restore();
  }

  function render(ctx, t, dt, sessions, selectedId, hoveredId, paused) {
    g = ctx;
    if (!paused) updateParticles(dt);
    R(0, 0, W, H, P.k);

    // 统计各场景活跃度
    STAGES.forEach(st => { st.act = 0; st.flag.portal = 0; st.flag.radar = 0; });
    let loopActive = false;
    sessions.forEach(s => {
      if (!s.walking && s.status === 'running') STAGES[s.stage].act++;
      if (s.mode === 'tube') loopActive = true;
      if (s.stage === 4 && s.tool === 'subagent') STAGES[4].flag.portal = 1;
      if (s.stage === 4 && (s.tool === 'web.search' || s.tool === 'web.fetch')) STAGES[4].flag.radar = 1;
    });

    STAGES.forEach((st, i) => SCENES[st.key](st, t, st.act > 0 || (i === 2 && st.flag.compact > 0)));
    drawConnectors(t, loopActive);

    // 选中轨迹
    const sel = selectedId && sessions.get(selectedId);
    if (sel) drawTrail(sel);

    // 父子连线
    sessions.forEach(s => {
      if (s.parent) { const p = sessions.get(s.parent); if (p) drawTether(p, s, t); }
    });

    // 小人按 y 排序（选中/悬停置顶）
    const list = [...sessions.values()].sort((a, b) => (a.id === selectedId) - (b.id === selectedId) || a.y - b.y);
    list.forEach(s => {
      g.globalAlpha = (s.fade ?? 1) * (selectedId && s.id !== selectedId && s.parent !== selectedId ? 0.72 : 1);
      drawSprite(s, t, s.id === selectedId, s.id === hoveredId);
      g.globalAlpha = 1;
    });

    // 粒子
    particles.forEach(p => {
      g.globalAlpha = Math.max(0, p.life / p.max);
      R(p.x, p.y, p.size, p.size, p.col);
    });
    g.globalAlpha = 1;
    if (paused) { g.globalAlpha = 0.28; R(0, 0, W, H, '#000'); g.globalAlpha = 1; }
  }

  return { W, H, RW, RH, WALK_TOP, WALK_BOT, X_LADDER, X_TUBE, P, STAGES, TOOL_SPOTS, render, spawn };
})();
