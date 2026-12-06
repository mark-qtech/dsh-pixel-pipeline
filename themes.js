'use strict';
// 3 套完全重新设计的独立像素世界主题（所有 8 房间、通道、人物装扮、道具、吉祥物、彩蛋互动与台词均独立绘制）
(() => {
  const Art = window.PixelArt, A = Art.api;
  const { W, H, RW, RH, MX, TOP_Y, BOT_Y, WALK_TOP, WALK_BOT, X_LADDER, X_TUBE, P, STAGES } = A;
  const { R, hash, spawn, burst, addMeteor, boostSpecial } = A;

  // =========================================================================
  // 主题 2：🍜 像素中华料理后厨（胡闹厨房风）
  // =========================================================================
  const drawTileWall = (x, y, w, h, c1, c2, topC) => {
    R(x, y, w, h, c1); R(x, y, w, 12, topC); R(x, y + 12, w, 2, '#d44533');
    for (let ry = y + 16; ry < y + h - 24; ry += 12) {
      R(x, ry, w, 1, c2);
      for (let rx = x; rx < x + w; rx += 16) R(rx, ry, 1, 12, c2);
    }
  };
  const drawCheckFloor = (s, a, b, trim) => {
    const fy = s.y + 132; R(s.x, fy, s.w, 28, a); R(s.x, fy, s.w, 3, trim);
    for (let gx = 0; gx < 10; gx++) for (let gy = 0; gy < 2; gy++)
      if ((gx + gy) % 2) R(s.x + gx * 16, fy + 4 + gy * 12, 16, 12, b);
  };
  const drawLantern = (x, y, t, glow) => {
    const sw = Math.round(Math.sin(t * 2.5 + x) * 1);
    R(x + sw, y, 2, 7, P.ye); R(x - 5 + sw, y + 7, 12, 12, '#e02834'); R(x - 3 + sw, y + 8, 8, 10, '#ff4d4d');
    R(x - 4 + sw, y + 6, 10, 2, P.ye); R(x - 4 + sw, y + 19, 10, 2, P.ye); R(x + sw, y + 21, 2, 5, P.ye);
    if (glow) { const g = A.ctx(); g.globalAlpha = 0.16; R(x - 18, y + 2, 38, 30, P.or); g.globalAlpha = 1; }
  };

  Art.registerTheme({
    id: 'kitchen', label: '🍜 料理后厨',
    places: ['点菜窗口', '洗菜备料', '配料高汤架', '猛火炒锅灶', '料理工作站', '摆盘出餐口', '账房洗碗间', '茶歇后院'],
    descs: [
      '新订单进来！点黑板菜单看今日战报，点柜台招财猫撒金币',
      '流水洗菜、菜刀哒哒切配，核对菜单备注与忌口',
      '配齐葱姜蒜与秘制料；锅太满时盖上高压锅盖狂喷蒸汽浓缩高汤',
      '三眼烈火猛炒颠锅；429 断火时厨师拿大汤勺敲灶台重新点火',
      '分灶台料理：蒸笼(bash) / 帮厨传菜口(子代理) / 试菜谱(读) / 铁板剁菜(改) / 采购对讲机(查)',
      '保温灯下装盘撒葱花，盖上银色餐罩热气腾腾出餐',
      '拨算盘记账、亮晶晶瓷盘归位、贴上结账单',
      '深夜竹篱后院：喝热茶摇蒲扇；点红灯笼亮金光、点茶壶倒热茶',
    ],
    mascot: { name: '🐱 三花店猫', kbMsg: '🐟 偷瞄灶台小鱼干!', petMsgs: ['♥ 喵~ 赏条小鱼干!', '♥ 呼噜噜别抢我位置', '🐾 本猫来监工啦'], sound: 'meow' },
    quips: {
      loop: ['🔥 颠勺颠冒烟了!', '🧂 咸了加水，淡了加盐…', '🍳 再回锅翻炒一下', '🥵 这道菜返工三次了'],
      retry: ['🥄 拍两下煤气灶就好了', '🔥 灶火灭了，重新打火!'],
      compact: ['♨️ 高压锅浓缩精华高汤!', '🗜 熬成一勺浓汤宝'],
      abort: ['🛑 客官退单啦! 停火!', '🛑 好好好不炒了!'],
      poke: ['👨‍🍳 别催! 火候刚到!', '🥟 马上出锅别偷吃!', '🍵 先喝口茶等两秒'],
      done: ['🎉 完美出锅! 五星好评!', '🍜 满汉全席搞定!'],
      wait: ['🛎 叮! 请掌柜试味批准', '⏳ 客官，要加香菜吗?'],
      idleA: '🍵 后院喝热茶', idleB: '🪭 摇蒲扇乘凉',
      subDeliver: '🥟 端着配菜跑回来!', subRecv: '👍 料齐了，下锅!',
    },
    hotspots: [
      { id: 'board', x: STAGES[0].x + 48, y: STAGES[0].y + 28, w: 46, h: 34, report: true },
      { id: 'lucky', x: STAGES[0].x + 124, y: STAGES[0].y + 78, w: 22, h: 24, sound: 'done',
        hit() { burst(STAGES[0].x + 134, STAGES[0].y + 82, P.ye, 16, 70); return '<b>🐱 柜台招财猫</b>疯狂招手！哗啦啦掉出一地像素金币，保佑今日零报错！'; } },
      { id: 'lantern', x: STAGES[7].x + 114, y: STAGES[7].y + 18, w: 26, h: 34, sound: 'poke',
        hit() { boostSpecial(3.2); burst(STAGES[7].x + 126, STAGES[7].y + 34, P.ye, 10, 15); return '<b>🏮 后院红灯笼</b>晃了晃亮起暖金光，深夜食堂氛围拉满！'; } },
      { id: 'teapot', x: STAGES[7].x + 98, y: STAGES[7].y + 102, w: 34, h: 32, sound: 'tool',
        hit() { for (let i = 0; i < 10; i++) spawn(STAGES[7].x + 116, STAGES[7].y + 108, (Math.random() - 0.5) * 16, -24 - Math.random() * 14, P.wh, 0.9, 2);
          return '<b>🍵 热茶壶</b>咕噜噜沏了一壶龙井，茶香四溢！'; } },
    ],
    scenes: {
      input(s, t, a) {
        drawTileWall(s.x, s.y, s.w, 132, '#f5e7cf', '#e4d2b4', '#5c241e'); drawCheckFloor(s, '#d8c3a5', '#c5ad8b', '#8f5236');
        drawLantern(s.x + 114, s.y + 12, t, true);
        // 黑板菜单（可点看战报）
        R(s.x + 50, s.y + 30, 44, 30, P.br2); R(s.x + 53, s.y + 33, 38, 24, '#1b382a');
        R(s.x + 56, s.y + 37, 16, 2, P.ye); R(s.x + 56, s.y + 42, 26, 2, P.wh); R(s.x + 56, s.y + 47, 20, 2, P.wh); R(s.x + 56, s.y + 52, 24, 2, P.pk);
        // 木质出单柜台 + 出单机 + 招财猫
        R(s.x + 48, s.y + 100, 100, 32, P.br); R(s.x + 46, s.y + 96, 104, 5, P.br3);
        R(s.x + 62, s.y + 82, 26, 14, P.dk); R(s.x + 66, s.y + 74, 16, 10, P.ye); // 吐黄菜单
        // 招财猫（右手挥动！）
        const mx = s.x + 128, my = s.y + 80, wave = Math.floor(t * 5) % 2;
        R(mx, my + 4, 12, 12, P.wh); R(mx + 1, my, 10, 6, P.wh); R(mx + 1, my - 2, 3, 2, P.rd); R(mx + 8, my - 2, 3, 2, P.rd);
        R(mx + 2, my + 6, 8, 2, P.rd); R(mx + 4, my + 8, 4, 4, P.ye);
        R(mx + 11, my + (wave ? 1 : 4), 3, 5, P.wh);
        if (a) { const p = (t * 1.2) % 1; R(s.x + 70 + p * 54, s.y + 68 - Math.sin(p * Math.PI) * 18, 9, 10, P.ye); R(s.x + 72 + p * 54, s.y + 71 - Math.sin(p * Math.PI) * 18, 5, 1, P.rd); }
      },
      prep(s, t, a) {
        drawTileWall(s.x, s.y, s.w, 132, '#e8f1f2', '#cfe0e3', '#385763'); drawCheckFloor(s, '#cfd6dc', '#b8c3cc', '#708291');
        // 不锈钢洗菜池 + 水龙头流水
        R(s.x + 18, s.y + 92, 54, 40, P.lg); R(s.x + 22, s.y + 96, 46, 12, '#4ea8de');
        R(s.x + 42, s.y + 74, 4, 18, P.dk); R(s.x + 42, s.y + 74, 12, 4, P.dk);
        if (a) { R(s.x + 51, s.y + 78, 3, 20, P.cy); if (Math.random() < 0.35) spawn(s.x + 52, s.y + 96, (Math.random() - 0.5) * 24, -18, P.cy, 0.45, 2, 60); }
        // 切菜案板 + 哒哒跳动的大菜刀 + 蔬菜
        R(s.x + 84, s.y + 96, 58, 36, P.br); R(s.x + 88, s.y + 92, 50, 5, P.pe);
        R(s.x + 96, s.y + 88, 12, 4, P.gr); R(s.x + 112, s.y + 88, 10, 4, P.or);
        const chop = a ? (Math.floor(t * 12) % 2 ? -7 : 0) : -3;
        R(s.x + 106, s.y + 78 + chop, 14, 9, P.lg); R(s.x + 106, s.y + 85 + chop, 14, 2, P.wh); R(s.x + 120, s.y + 80 + chop, 7, 3, P.br2);
        // 墙上挂厨具架
        R(s.x + 30, s.y + 42, 96, 3, P.dk);
        for (let i = 0; i < 4; i++) { R(s.x + 42 + i * 22, s.y + 45, 3, 14, P.lg); R(s.x + 39 + i * 22, s.y + 58, 9, 8, P.dk2); }
      },
      context(s, t, a) {
        drawTileWall(s.x, s.y, s.w, 132, '#f2e2c8', '#dfc9a6', '#6b3e26'); drawCheckFloor(s, '#d4b48a', '#c09c6e', '#85532f');
        // 四层配菜食材架
        R(s.x + 10, s.y + 26, 76, 106, P.br2); R(s.x + 13, s.y + 29, 70, 100, '#3a2417');
        const foods = [P.gr, P.rd, P.ye, P.or, P.wh, P.gr2, P.pk];
        for (let sh = 0; sh < 4; sh++) {
          const sy = s.y + 50 + sh * 24; R(s.x + 13, sy, 70, 3, P.br3);
          for (let b = 0; b < 6; b++) {
            const c = foods[(sh * 5 + b) % foods.length];
            R(s.x + 16 + b * 11, sy - 11, 8, 11, c); R(s.x + 17 + b * 11, sy - 13, 6, 2, P.wh);
          }
        }
        // 水位计
        const compacting = s.flag.compact > 0, fillH = Math.round((A.ctxGauge() / 100) * 58);
        R(s.x + 90, s.y + 42, 5, 62, P.k2); R(s.x + 91, s.y + 102 - fillH, 3, fillH, A.ctxGauge() > 80 ? P.rd : P.or);
        // 高汤大砂锅 / 压缩时变高压锅狂喷白蒸汽！
        R(s.x + 100, s.y + 108, 46, 24, P.dk2);
        const shake = compacting ? (Math.floor(t * 20) % 2 ? 1 : -1) : 0;
        R(s.x + 104 + shake, s.y + 82, 38, 26, compacting ? P.lg : '#8a3a26');
        R(s.x + 100 + shake, s.y + 84, 46, 4, P.dk);
        if (compacting) {
          R(s.x + 104 + shake, s.y + 74, 38, 8, P.wh); R(s.x + 120 + shake, s.y + 68, 6, 6, P.rd);
          if (Math.random() < 0.65) spawn(s.x + 123, s.y + 66, (Math.random() - 0.5) * 32, -32, P.wh, 0.7, 3);
        } else {
          R(s.x + 108, s.y + 80, 30, 4, P.ye);
          if (a) { const p = (t * 1.4) % 1; R(s.x + 56 + p * 64, s.y + 56 + p * 26 - Math.sin(p * Math.PI) * 26, 6, 6, P.gr); }
        }
      },
      infer(s, t, a) {
        drawTileWall(s.x, s.y, s.w, 132, '#2d1c1e', '#221416', '#170d0f'); drawCheckFloor(s, '#4a3a3a', '#3a2c2c', '#6e5252');
        const retry = !!s.flag.retry;
        // 抽油烟机
        R(s.x + 18, s.y + 14, 90, 26, P.lg); R(s.x + 14, s.y + 38, 98, 6, P.dk);
        // 中华大灶台 + 熊熊烈火 + 颠锅大铁锅！
        R(s.x + 14, s.y + 98, 98, 34, P.dk); R(s.x + 14, s.y + 94, 98, 5, P.lg);
        const f = Math.floor(t * 12) % 3, lift = a && !retry ? Math.round(Math.sin(t * 12) * 3) : 0;
        if (!retry && (a || true)) {
          const fh = a ? 14 + f * 3 : 5;
          R(s.x + 42, s.y + 94 - fh, 42, fh, P.or); R(s.x + 48, s.y + 94 - (fh >> 1), 30, fh >> 1, P.ye);
        }
        // 大炒锅
        R(s.x + 36, s.y + 76 - lift, 54, 14, P.k2); R(s.x + 42, s.y + 88 - lift, 42, 5, P.k); R(s.x + 88, s.y + 78 - lift, 18, 4, P.br2);
        if (a && !retry && Math.random() < 0.45) {
          spawn(s.x + 46 + Math.random() * 34, s.y + 72 - lift, (Math.random() - 0.5) * 26, -34, [P.ye, P.gr, P.rd, P.wh][Math.floor(Math.random() * 4)], 0.85, 2, 55);
        }
        if (retry && Math.random() < 0.55) spawn(s.x + 62 + (Math.random() - 0.5) * 24, s.y + 74, (Math.random() - 0.5) * 28, -28, P.dk, 0.9, 3);
      },
      tools(s, t, a) {
        drawTileWall(s.x, s.y, s.w, 132, '#f0dec6', '#dec8aa', '#5e2c1c'); drawCheckFloor(s, '#c9ab88', '#b5946e', '#7c4c2e');
        // 工位 A：多层竹蒸笼 (bash)
        R(s.x + 10, s.y + 106, 26, 26, P.dk);
        for (let i = 0; i < 4; i++) { R(s.x + 12, s.y + 98 - i * 8, 22, 7, P.pe2); R(s.x + 12, s.y + 103 - i * 8, 22, 2, P.br); }
        if (a && Math.random() < 0.35) spawn(s.x + 22, s.y + 68, (Math.random() - 0.5) * 10, -20, P.wh, 0.7, 2);
        // 工位 B：帮厨传菜小门 (subagent)
        const portal = s.flag.portal > 0;
        R(s.x + 40, s.y + 76, 20, 56, P.br2); R(s.x + 43, s.y + 80, 14, 48, portal ? '#52211c' : '#241512');
        R(s.x + 42, s.y + 78, 16, 8, '#e02834'); // 红门帘
        if (portal) { R(s.x + 45, s.y + 88, 10, 4, P.ye); }
        // 工位 C：铁板烧 / 剁肉台 (fs.edit & read)
        R(s.x + 64, s.y + 106, 32, 26, P.dk); R(s.x + 66, s.y + 100, 28, 6, P.dk2); R(s.x + 70, s.y + 97, 10, 3, P.br3); R(s.x + 82, s.y + 97, 8, 3, P.gr);
        R(s.x + 56, s.y + 38, 34, 24, P.wh); R(s.x + 58, s.y + 40, 30, 20, '#fff7e6'); R(s.x + 61, s.y + 44, 20, 2, P.rd); R(s.x + 61, s.y + 49, 24, 2, P.dk); // 菜谱贴纸
        // 工位 D：生鲜采购电话机 (web)
        R(s.x + 100, s.y + 92, 18, 40, P.br); R(s.x + 102, s.y + 80, 14, 12, P.rd); R(s.x + 100, s.y + 76, 18, 4, P.k2);
        if (s.flag.radar) { const g = A.ctx(); g.strokeStyle = P.ye; g.lineWidth = 1; g.beginPath(); g.arc(s.x + 108, s.y + 76, 5 + ((t * 28) % 16), -2.5, -0.5); g.stroke(); }
      },
      output(s, t, a) {
        drawTileWall(s.x, s.y, s.w, 132, '#f5e6cf', '#e3d0b3', '#6b2822'); drawCheckFloor(s, '#d6c1a3', '#c2aa89', '#8a5236');
        // 暖光出餐保温灯排
        for (let i = 0; i < 3; i++) A.drawLamp(s.x + 36 + i * 42, s.y, t, a, P.ye);
        // 出餐不锈钢长台 + 银色餐罩滑出
        R(s.x + 16, s.y + 94, 124, 38, P.lg); R(s.x + 16, s.y + 90, 124, 5, P.wh);
        const px = a ? s.x + 28 + ((t * 36) % 72) : s.x + 64;
        R(px, s.y + 86, 26, 4, P.wh); R(px + 3, s.y + 74, 20, 12, P.lg); R(px + 5, s.y + 72, 16, 4, P.wh); R(px + 11, s.y + 69, 4, 3, P.ye);
        if (a && Math.random() < 0.25) spawn(px + 13, s.y + 68, 0, -16, P.wh, 0.7, 2);
      },
      persist(s, t, a) {
        drawTileWall(s.x, s.y, s.w, 132, '#e8d7be', '#d6c1a2', '#523426'); drawCheckFloor(s, '#bfa07a', '#ab8b65', '#734b30');
        // 算盘/收银账台
        R(s.x + 14, s.y + 96, 52, 36, P.br); R(s.x + 20, s.y + 74, 34, 22, P.dk); R(s.x + 24, s.y + 78, 26, 8, '#0c2418');
        R(s.x + 27, s.y + 80, 16, 3, P.gr);
        // 碗柜 + 叠得亮晶晶的盘子
        R(s.x + 78, s.y + 34, 62, 98, P.br2); R(s.x + 82, s.y + 38, 54, 90, '#2e1d15');
        for (let sh = 0; sh < 3; sh++) {
          const sy = s.y + 64 + sh * 28; R(s.x + 82, sy, 54, 3, P.br3);
          for (let p = 0; p < 4; p++) { R(s.x + 88 + p * 12, sy - 8, 9, 8, P.wh); R(s.x + 89 + p * 12, sy - 6, 7, 2, P.cy); }
        }
        if (a && Math.random() < 0.25) spawn(s.x + 36, s.y + 70, 0, -20, P.ye, 0.7, 2);
      },
      next(s, t) {
        R(s.x, s.y, s.w, 132, '#181a30'); R(s.x, s.y + 78, s.w, 54, '#24223a');
        for (let i = 0; i < 14; i++) R(s.x + 8 + hash(i * 7) * 140, s.y + 14 + hash(i * 11) * 56, 1, 1, P.wh);
        // 竹篱笆
        for (let bx = s.x + 10; bx < s.x + s.w - 6; bx += 10) R(bx, s.y + 92, 5, 40, '#6e8c4c');
        R(s.x + 6, s.y + 104, s.w - 12, 4, '#4e6b34'); R(s.x + 6, s.y + 120, s.w - 12, 4, '#4e6b34');
        drawLantern(s.x + 126, s.y + 16, t, true);
        if (A.special() > 0) { const g = A.ctx(); g.globalAlpha = 0.2; R(s.x + 96, s.y + 10, 56, 60, P.ye); g.globalAlpha = 1; }
        // 青石院地
        R(s.x, s.y + 132, s.w, 28, '#4a525c'); R(s.x, s.y + 132, s.w, 3, '#6b7582'); R(s.x, s.y + 141, s.w, 11, '#82715c');
        // 木茶桌 + 热茶壶 + 蒸包子盘
        R(s.x + 90, s.y + 114, 48, 18, P.br); R(s.x + 88, s.y + 110, 52, 4, P.br3);
        R(s.x + 110, s.y + 98, 14, 12, '#9e3b2e'); R(s.x + 124, s.y + 101, 4, 5, '#9e3b2e'); R(s.x + 114, s.y + 95, 6, 3, P.ye);
        R(s.x + 94, s.y + 104, 12, 6, P.wh); R(s.x + 96, s.y + 101, 8, 4, P.wh); // 大包子
        if (Math.random() < 0.14) spawn(s.x + 117, s.y + 94, 0, -14, '#ffffff88', 0.8, 2);
      },
    },
    connectors(t, loopActive, loopWarn) {
      R(MX, TOP_Y + RH, W - MX * 2, BOT_Y - TOP_Y - RH, '#381e19'); R(MX, TOP_Y + RH, W - MX * 2, 2, '#d44533'); R(MX, BOT_Y - 2, W - MX * 2, 2, P.k);
      for (let i = 0; i < 6; i++) R(MX + 48 + ((t * 36 + i * 92) % (W - MX * 2 - 104)), TOP_Y + RH + 10, 10, 3, P.ye);
      for (let c = 1; c <= 3; c++) { const wx = MX + c * RW - 2; R(wx, TOP_Y, 4, 100, '#381e19'); R(wx, BOT_Y, 4, 100, '#381e19'); }
      // 左侧竹梯
      const lx = X_LADDER - 8; R(lx, TOP_Y + 124, 3, WALK_BOT - TOP_Y - 122, '#7da349'); R(lx + 13, TOP_Y + 124, 3, WALK_BOT - TOP_Y - 122, '#7da349');
      for (let ry = TOP_Y + 132; ry < WALK_BOT; ry += 10) R(lx + 3, ry, 10, 3, '#a4c76b');
      // 右侧红木传菜升降梯（滑轮绳索）
      const tx = X_TUBE - 12;
      R(tx - 2, TOP_Y + 106, 28, WALK_BOT - TOP_Y - 102, '#2b1210');
      R(tx, TOP_Y + 106, 3, WALK_BOT - TOP_Y - 102, '#c92e2e'); R(tx + 21, TOP_Y + 106, 3, WALK_BOT - TOP_Y - 102, '#c92e2e');
      R(tx + 11, TOP_Y + 108, 2, WALK_BOT - TOP_Y - 106, loopWarn ? P.or : P.ye); // 拉绳
      const cy = TOP_Y + 120 + ((Math.sin(t * (loopActive ? 5 : 1.2)) + 1) / 2) * 120;
      R(tx + 3, cy, 18, 4, P.br3);
      R(tx - 16, TOP_Y + RH + 6, 2, 12, loopWarn ? P.or : P.ye); R(tx - 8, TOP_Y + RH + 6, 2, 12, P.rd);
    },
    drawBody(s, x, y, t, leg, climb) {
      // 白厨师服 + 彩色围裙/领巾 + 高厨师帽！
      R(x - 1, y + 9, 10, 7, P.wh); R(x + 1, y + 11, 6, 5, s.color); // 围裙
      R(x + 1, y + 9, 6, 2, s.color); // 领巾
      const arm = climb ? (Math.floor(t * 10) % 2 ? -2 : 1) : 0;
      R(x - 3, y + 10 + arm, 2, 5, P.wh); R(x - 3, y + 14 + arm, 2, 2, P.pe);
      R(x + 9, y + 10 - arm, 2, 5, P.wh); R(x + 9, y + 14 - arm, 2, 2, P.pe);
      R(x, y + 16, 3, 3 - (leg ? 1 : 0), P.dk2); R(x + 5, y + 16, 3, 3 - (leg ? 0 : 1), P.dk2);
      R(x, y + 2, 8, 7, P.pe);
      const ex = s.dir < 0 ? 1 : 2;
      if (!climb) { R(x + ex, y + 4, 2, 2, P.k); R(x + ex + 4, y + 4, 2, 2, P.k); }
      // 蓬松白色大厨帽
      R(x - 1, y - 5, 10, 5, P.wh); R(x, y - 7, 8, 3, P.wh); R(x, y, 8, 2, s.color);
    },
    drawSubagent(s, t, px, py) {
      // 戴小厨帽的传菜帮厨小车！
      const fy = py - 14 + Math.round(Math.sin(t * 9) * 1);
      R(px - 6, fy + 4, 12, 8, P.wh); R(px - 6, fy + 8, 12, 3, s.color);
      R(px - 5, fy - 2, 10, 6, P.wh); R(px - 3, fy - 5, 6, 3, P.wh); // 小厨帽
      R(px - 3, fy + 5, 2, 2, P.k); R(px + 2, fy + 5, 2, 2, P.k);
      R(px - 5, fy + 12, 3, 2, P.dk2); R(px + 2, fy + 12, 3, 2, P.dk2);
      if (s.returning) { R(px - 5, fy - 9, 10, 4, P.ye); R(px - 3, fy - 11, 6, 2, P.wh); } // 头顶金菜罩
      if (s.alert > 0) A.drawAlert(px, fy - 16);
    },
    drawProp(s, x, y, t) {
      const st = s.stage, tool = s.tool;
      if (st === 0) { R(x + 9, y + 6, 6, 7, P.ye); R(x + 10, y + 8, 4, 1, P.rd); }
      else if (st === 1) { const ch = Math.sin(t * 14) > 0; R(x + 9, y + (ch ? 8 : 3), 7, 5, P.lg); }
      else if (st === 2) { R(x + 8, y + 6, 8, 6, P.gr); R(x + 10, y + 3, 4, 4, P.rd); }
      else if (st === 3) { const flip = Math.sin(t * 14) > 0; R(x + 9, y + (flip ? 4 : 8), 9, 2, P.lg); R(x + 17, y + (flip ? 2 : 7), 4, 4, P.dk); }
      else if (st === 4) {
        if (tool === 'fs.edit') { const ch = Math.sin(t * 16) > 0; R(x + 9, y + (ch ? 8 : 2), 8, 5, P.lg); R(x + 9, y + (ch ? 12 : 6), 8, 1, P.wh); }
        else if (tool === 'bash') { R(x + 9, y + 6, 7, 6, P.pe2); }
        else { R(x + 9, y + 6, 7, 2, P.lg); R(x + 15, y + 5, 3, 4, P.ye); }
      } else if (st === 5) { R(x + 8, y + 7, 10, 2, P.wh); R(x + 10, y + 3, 6, 4, P.lg); }
      else if (st === 6) { R(x + 8, y + 5, 7, 7, P.br3); R(x + 10, y + 7, 3, 3, P.ye); }
      else if (st === 7 && s.status === 'idle') { R(x + 9, y + 6, 6, 5, P.gr2); R(x + 11, y + 11, 2, 3, P.br); }
    },
    drawMascot(cat, t) {
      // 三花店猫（白底+橘黑花纹+红项圈金铃铛）
      const x = Math.round(cat.x), y = Math.round(cat.y), d = cat.dir;
      R(x - 6, y - 1, 12, 2, '#00000044'); R(x - 5, y - 6, 10, 5, P.wh); R(x - 4, y - 6, 3, 3, P.or); R(x + 1, y - 6, 3, 2, P.k2);
      const tx = d > 0 ? x - 7 : x + 5; R(tx, y - 9 + (Math.sin(t * 5) > 0 ? -1 : 0), 2, 5, P.or);
      const hx = d > 0 ? x + 2 : x - 7; R(hx, y - 10, 6, 5, P.wh); R(hx, y - 12, 2, 2, P.or); R(hx + 4, y - 12, 2, 2, P.k2);
      R(hx + 1, y - 6, 4, 1, P.rd); R(hx + 2, y - 5, 2, 2, P.ye); // 金铃铛
      R(hx + 1, y - 9, 1, 1, P.k); R(hx + 4, y - 9, 1, 1, P.k);
      if (cat.hearts > 0) { const hy = y - 17 - (1.4 - cat.hearts) * 8; R(x - 2, hy, 2, 2, P.pk); R(x + 1, hy, 2, 2, P.pk); R(x - 1, hy + 1, 3, 2, P.rd); }
    },
  });

  // =========================================================================
  // 主题 3：🏰 像素勇者奇幻公会（RPG 冒险风）
  // =========================================================================
  const drawStoneWall = (x, y, w, h, c1, c2, topC) => {
    R(x, y, w, h, c1); R(x, y, w, 10, topC);
    for (let ry = y + 14; ry < y + h - 22; ry += 14) {
      R(x, ry, w, 1, c2);
      const off = ((ry / 14) | 0) % 2 ? 12 : 0;
      for (let rx = x + off; rx < x + w; rx += 24) R(rx, ry, 1, 14, c2);
    }
  };
  const drawTorch = (x, y, t) => {
    R(x, y + 6, 3, 10, P.br2); const f = Math.floor(t * 10) % 2;
    R(x - 1, y + 1 - f, 5, 6 + f, P.or); R(x, y + 2 - f, 3, 4, P.ye);
    const g = A.ctx(); g.globalAlpha = 0.14; R(x - 14, y - 6, 32, 32, P.or); g.globalAlpha = 1;
  };

  Art.registerTheme({
    id: 'fantasy', label: '🏰 勇者公会',
    places: ['悬赏布告栏', '装备鉴定门', '大法师书阁', '炼金占星阵', '铁匠锻造坊', '皇家封蜡台', '龙巢宝箱库', '酒馆橡树庭'],
    descs: [
      '公会接悬赏任务！点木悬赏榜看今日冒险战报，猫头鹰信使送来委托',
      '蓝水晶鉴定装备与携带卷轴，核查同行许可',
      '翻阅古老魔导书；背囊超重时天降金色炼成阵浓缩成魔力宝石',
      '翡翠炼金大坩埚与旋转魔法阵冥想推演；429 炸锅时勇者拿法杖猛搅',
      '多工坊协同：符文法阵(bash) / 使魔召唤门(子代理) / 羊皮古地图(读) / 矮人熔炉(改) / 观星望远镜(查)',
      '展开皇家金边羊皮卷轴，落下鲜红火漆印章',
      '战利品存入龙巢宝箱，记忆石碑铭刻今日史诗',
      '橡树酒馆庭院：畅饮麦酒看双月；点宝箱爆金币、点蓝魔火、点星空降星尘',
    ],
    mascot: { name: '💧 蓝色史莱姆', kbMsg: '✨ 史莱姆跳上柜台!', petMsgs: ['♥ 噗叽噗叽~', '✨ 经验值 +1!', '💧 别打我我是吉祥物'], sound: 'poke' },
    quips: {
      loop: ['⚔ 史莱姆又复活了!', '🔮 魔力快见底啦…', '🗺 这迷宫怎么还在绕?', '🛡 再喝一瓶红药水'],
      retry: ['💥 坩埚炸烟了! 猛搅!', '🔮 魔法阵过载冷却中…'],
      compact: ['✨ 金色炼成阵浓缩魔导书!', '💎 提炼成魔力结晶!'],
      abort: ['🛑 领主召回! 停止讨伐!', '🏳 战略性撤退!'],
      poke: ['⚔ 勇者正在蓄力别戳!', '🧙 施法被打断会炸的!', '🍺 干完这单就去酒馆'],
      done: ['🏆 讨伐成功! 干杯!', '🎉 获得 S 级冒险评价!'],
      wait: ['📜 请领主御批圣旨!', '⏳ 等勇者大人做抉择…'],
      idleA: '🍺 酒馆喝麦酒', idleB: '🎵 篝火旁弹琴',
      subDeliver: '💎 使魔抱宝箱飞回!', subRecv: '👍 战利品收到!',
    },
    hotspots: [
      { id: 'board', x: STAGES[0].x + 48, y: STAGES[0].y + 28, w: 46, h: 36, report: true },
      { id: 'chest', x: STAGES[6].x + 20, y: STAGES[6].y + 100, w: 38, h: 32, sound: 'done',
        hit() { burst(STAGES[6].x + 38, STAGES[6].y + 102, P.ye, 18, 70); return '<b>💰 龙巢宝箱</b>砰地弹开！喷出一串叮当作响的像素金币！'; } },
      { id: 'mfire', x: STAGES[7].x + 106, y: STAGES[7].y + 102, w: 34, h: 34, sound: 'portal',
        hit() { boostSpecial(3.2); burst(STAGES[7].x + 122, STAGES[7].y + 112, P.cy, 16, 20); return '<b>🔮 蓝色魔法篝火</b>烈焰升腾！全队精神回复 +50！'; } },
      { id: 'sky', x: STAGES[7].x + 6, y: STAGES[7].y + 18, w: 144, h: 72,
        hit(p) { addMeteor(p.x, p.y); return '<b>🌠 魔法星尘</b>一颗许愿流星划过双月夜空！'; } },
    ],
    scenes: {
      input(s, t, a) {
        drawStoneWall(s.x, s.y, s.w, 132, '#3b2e26', '#2e221b', '#211812'); A.drawFloor(s, '#5e412c', '#4a311f', '#80593c');
        drawTorch(s.x + 132, s.y + 42, t);
        // 悬赏木布告栏（可点看战报）
        R(s.x + 50, s.y + 28, 44, 34, P.br2); R(s.x + 53, s.y + 31, 38, 28, '#8a5d3b');
        R(s.x + 56, s.y + 35, 11, 12, P.pe); R(s.x + 70, s.y + 34, 12, 11, P.wh); R(s.x + 62, s.y + 49, 16, 8, P.ye);
        R(s.x + 60, s.y + 35, 2, 2, P.rd); R(s.x + 75, s.y + 34, 2, 2, P.rd);
        // 公会木柜台 + 羽笔卷轴
        R(s.x + 58, s.y + 100, 84, 32, P.br); R(s.x + 56, s.y + 96, 88, 5, P.br3);
        R(s.x + 76, s.y + 88, 20, 8, P.pe); R(s.x + 98, s.y + 78, 3, 14, P.wh); R(s.x + 101, s.y + 74, 4, 6, P.wh);
        // 飞入送信猫头鹰
        if (a) { const p = (t * 0.9) % 1, ox = s.x + 140 - p * 84, oy = s.y + 40 - Math.sin(p * Math.PI) * 18;
          R(ox, oy, 10, 8, P.br3); R(ox + 2, oy + 2, 2, 2, P.ye); R(ox + 6, oy + 2, 2, 2, P.ye);
          const wf = Math.floor(t * 10) % 2; R(ox - 4, oy + (wf ? -2 : 2), 4, 4, P.br); R(ox + 10, oy + (wf ? -2 : 2), 4, 4, P.br);
          R(ox + 2, oy + 8, 6, 3, P.wh); }
      },
      prep(s, t, a) {
        drawStoneWall(s.x, s.y, s.w, 132, '#2d2d3d', '#222230', '#181824'); A.drawFloor(s, '#464857', '#353745', '#686b80');
        // 石拱门 + 顶部蓝色鉴定水晶球
        R(s.x + 34, s.y + 38, 14, 94, P.gy); R(s.x + 108, s.y + 38, 14, 94, P.gy);
        R(s.x + 30, s.y + 24, 96, 16, P.dk); R(s.x + 70, s.y + 22, 16, 16, a ? P.cy : P.bl2); R(s.x + 74, s.y + 25, 6, 6, P.wh);
        if (a) { const ly = s.y + 44 + ((Math.sin(t * 5) + 1) / 2) * 80; R(s.x + 48, ly, 60, 2, '#c084fc');
          const g = A.ctx(); g.globalAlpha = 0.16; R(s.x + 48, ly - 5, 60, 12, '#c084fc'); g.globalAlpha = 1; }
      },
      context(s, t, a) {
        drawStoneWall(s.x, s.y, s.w, 132, '#2e1f38', '#22162b', '#170f1f'); A.drawFloor(s, '#573a2c', '#422b20', '#78503e');
        R(s.x + 10, s.y + 24, 78, 108, P.br2); R(s.x + 13, s.y + 27, 72, 102, '#1f1229');
        const cols = ['#c084fc', P.ye, P.bl, P.rd, P.gr, P.cy];
        for (let sh = 0; sh < 4; sh++) { const sy = s.y + 48 + sh * 24; R(s.x + 13, sy, 72, 3, P.br3);
          for (let b = 0; b < 9; b++) R(s.x + 16 + b * 7, sy - 13, 5, 13, cols[(sh * 3 + b) % cols.length]); }
        const compacting = s.flag.compact > 0, fillH = Math.round((A.ctxGauge() / 100) * 58);
        R(s.x + 92, s.y + 40, 5, 64, P.k2); R(s.x + 93, s.y + 102 - fillH, 3, fillH, A.ctxGauge() > 80 ? P.rd : '#c084fc');
        // 魔法祭坛 + 金色炼成压缩阵！
        R(s.x + 102, s.y + 110, 42, 22, P.gy); R(s.x + 106, s.y + 104, 34, 6, P.ye);
        if (compacting) {
          const py = s.y + 44 + ((Math.sin(t * 9) + 1) / 2) * 38;
          R(s.x + 100, py, 46, 4, P.ye); const g = A.ctx(); g.globalAlpha = 0.22; R(s.x + 104, py + 4, 38, 100 - (py - s.y), P.ye); g.globalAlpha = 1;
          R(s.x + 118, s.y + 94, 10, 10, P.cy);
          if (Math.random() < 0.5) spawn(s.x + 123, s.y + 98, (Math.random() - 0.5) * 36, -24, P.ye, 0.7, 2);
        } else {
          for (let i = 0; i < Math.max(2, Math.round(A.ctxGauge() / 18)); i++) R(s.x + 110, s.y + 98 - i * 6, 26, 5, cols[i % cols.length]);
        }
      },
      infer(s, t, a) {
        drawStoneWall(s.x, s.y, s.w, 132, '#181833', '#111126', '#0b0b1a'); A.drawFloor(s, '#2f2d45', '#232136', '#4c496e');
        const retry = !!s.flag.retry;
        // 发光地面魔法阵 + 翡翠冒泡大坩埚
        const cx = s.x + 62, cy = s.y + 114;
        R(cx - 38, cy + 12, 76, 4, retry ? P.rd : (a ? P.ye : P.gy));
        R(cx - 24, s.y + 82, 48, 36, P.dk2); R(cx - 28, s.y + 78, 56, 6, P.dk);
        const brew = retry ? (Math.floor(t * 10) % 2 ? P.rd : '#c084fc') : (a ? P.gr : P.dg);
        R(cx - 20, s.y + 75, 40, 5, brew);
        // 上升魔法星光泡 / 炸锅黑紫烟
        if (a && !retry && Math.random() < 0.45) spawn(cx + (Math.random() - 0.5) * 32, s.y + 72, (Math.random() - 0.5) * 14, -30, Math.random() < 0.5 ? P.gr : P.ye, 0.9, 2);
        if (retry && Math.random() < 0.55) spawn(cx + (Math.random() - 0.5) * 26, s.y + 70, (Math.random() - 0.5) * 34, -30, '#83769c', 0.9, 4);
        // 悬浮占星环
        for (let i = 0; i < 4; i++) { const an = t * (a ? 3 : 0.7) + i * 1.57; R(cx + Math.cos(an) * 26 - 2, s.y + 52 + Math.sin(an) * 10 - 2, 4, 4, retry ? P.rd : P.ye); }
      },
      tools(s, t, a) {
        drawStoneWall(s.x, s.y, s.w, 132, '#302226', '#24181c', '#1a1114'); A.drawFloor(s, '#4d3a2f', '#3b2b22', '#705445');
        // 工位 A：绿光符文石碑 (bash)
        R(s.x + 12, s.y + 76, 22, 56, P.gy); R(s.x + 15, s.y + 82, 16, 36, '#142420');
        for (let i = 0; i < 4; i++) R(s.x + 18, s.y + 86 + i * 7, 10, 2, a ? P.gr : P.dg);
        // 工位 B：紫色使魔召唤拱门 (subagent)
        const portal = s.flag.portal > 0;
        R(s.x + 40, s.y + 74, 20, 58, P.gy); R(s.x + 43, s.y + 78, 14, 50, portal ? '#4c1d95' : '#1b132b');
        if (portal) for (let y = 0; y < 44; y += 7) R(s.x + 45, s.y + 80 + ((t * 42 + y) % 44), 10, 2, P.pk);
        // 工位 C：矮人锻造熔炉 + 铁砧 (fs.edit & read)
        R(s.x + 64, s.y + 72, 30, 32, P.dk2); R(s.x + 70, s.y + 84, 18, 16, P.or); R(s.x + 73, s.y + 90, 12, 10, P.ye);
        R(s.x + 68, s.y + 114, 24, 18, P.dk); R(s.x + 65, s.y + 110, 30, 4, P.lg);
        // 工位 D：观星黄铜望远镜 (web)
        R(s.x + 106, s.y + 102, 4, 30, P.br2); R(s.x + 98, s.y + 88, 20, 8, P.ye); R(s.x + 114, s.y + 86, 5, 10, P.cy);
        if (s.flag.radar) { const g = A.ctx(); g.strokeStyle = P.ye; g.lineWidth = 1; g.beginPath(); g.arc(s.x + 118, s.y + 88, 5 + ((t * 28) % 16), -1.8, 0.2); g.stroke(); }
      },
      output(s, t, a) {
        drawStoneWall(s.x, s.y, s.w, 132, '#2d2336', '#211929', '#17111f'); A.drawFloor(s, '#523b30', '#3f2d24', '#755444');
        drawTorch(s.x + 24, s.y + 42, t);
        // 皇家卷轴封蜡长桌
        R(s.x + 28, s.y + 94, 100, 38, P.br); R(s.x + 26, s.y + 90, 104, 5, P.br3);
        const len = a ? 26 + ((t * 32) % 52) : 44;
        R(s.x + 36, s.y + 78, len, 14, P.pe); R(s.x + 34, s.y + 76, 4, 18, P.ye); R(s.x + 36 + len, s.y + 76, 4, 18, P.ye);
        R(s.x + 36 + len - 10, s.y + 82, 6, 6, P.rd); // 红火漆印
        if (a && Math.random() < 0.25) spawn(s.x + 36 + len, s.y + 78, 0, -18, P.ye, 0.7, 2);
      },
      persist(s, t, a) {
        drawStoneWall(s.x, s.y, s.w, 132, '#24222e', '#1a1924', '#12111a'); A.drawFloor(s, '#3e3d4c', '#2f2e3b', '#5d5c70');
        // 龙巢大金币宝箱（可点喷金币！）
        R(s.x + 22, s.y + 106, 36, 26, P.br2); R(s.x + 22, s.y + 100, 36, 8, P.br3); R(s.x + 22, s.y + 110, 36, 3, P.ye); R(s.x + 37, s.y + 108, 6, 8, P.ye);
        // 史诗记忆石碑
        R(s.x + 82, s.y + 38, 48, 94, P.gy); R(s.x + 88, s.y + 44, 36, 82, '#242436');
        for (let i = 0; i < 5; i++) R(s.x + 94, s.y + 54 + i * 14, 24, 3, a ? P.cy : P.bl2);
        if (a && Math.random() < 0.25) spawn(s.x + 106, s.y + 52, (Math.random() - 0.5) * 18, -22, P.ye, 0.7, 2);
      },
      next(s, t) {
        R(s.x, s.y, s.w, 132, '#0d1430'); R(s.x, s.y + 78, s.w, 54, '#151c40');
        for (let i = 0; i < 18; i++) R(s.x + 6 + hash(i * 5) * 144, s.y + 12 + hash(i * 9) * 70, 1, 1, P.wh);
        A.meteors().forEach(m => { R(m.x, m.y, 3, 2, P.wh); R(m.x + 3, m.y - 1, 7, 1, P.ye); });
        // 双月奇幻夜空！
        R(s.x + 114, s.y + 22, 16, 16, P.ye); R(s.x + 96, s.y + 32, 9, 9, P.pk);
        // 绿草 + 橡树
        R(s.x, s.y + 132, s.w, 28, '#204f32'); R(s.x, s.y + 132, s.w, 3, '#337a49'); R(s.x, s.y + 141, s.w, 11, '#614d3b');
        R(s.x + 56, s.y + 84, 14, 48, P.br2); R(s.x + 38, s.y + 54, 50, 34, P.dg); R(s.x + 46, s.y + 44, 34, 16, P.gr2);
        // 酒桶 + 蓝色魔法篝火
        R(s.x + 86, s.y + 112, 16, 20, P.br); R(s.x + 86, s.y + 116, 16, 2, P.dk2); R(s.x + 86, s.y + 126, 16, 2, P.dk2);
        const boost = A.special() > 0 ? 6 : 0, f = Math.floor(t * 10) % 3;
        R(s.x + 112, s.y + 128, 22, 5, P.gy);
        R(s.x + 115, s.y + 116 - f * 2 - boost, 16, 12 + f * 2 + boost, P.bl);
        R(s.x + 118, s.y + 112 - f * 2 - boost, 10, 12 + boost, P.cy); R(s.x + 121, s.y + 116 - f, 4, 6, P.wh);
        if (Math.random() < (boost ? 0.5 : 0.18)) spawn(s.x + 123, s.y + 110 - boost, (Math.random() - 0.5) * 14, -24, P.cy, 0.9, 2);
      },
    },
    connectors(t, loopActive, loopWarn) {
      R(MX, TOP_Y + RH, W - MX * 2, BOT_Y - TOP_Y - RH, '#1c1824'); R(MX, TOP_Y + RH, W - MX * 2, 2, P.ye); R(MX, BOT_Y - 2, W - MX * 2, 2, P.k);
      for (let i = 0; i < 6; i++) R(MX + 48 + ((t * 32 + i * 92) % (W - MX * 2 - 104)), TOP_Y + RH + 10, 8, 3, '#c084fc');
      for (let c = 1; c <= 3; c++) { const wx = MX + c * RW - 2; R(wx, TOP_Y, 4, 100, '#1c1824'); R(wx, BOT_Y, 4, 100, '#1c1824'); }
      // 左侧常春藤蔓梯
      const lx = X_LADDER - 8; R(lx, TOP_Y + 124, 3, WALK_BOT - TOP_Y - 122, P.dg); R(lx + 13, TOP_Y + 124, 3, WALK_BOT - TOP_Y - 122, P.dg);
      for (let ry = TOP_Y + 132; ry < WALK_BOT; ry += 10) { R(lx + 3, ry, 10, 3, P.gr2); R(lx + (ry % 20 ? -2 : 16), ry, 3, 3, P.gr); }
      // 右侧紫金魔法传送光柱
      const tx = X_TUBE - 12, g = A.ctx();
      R(tx - 2, TOP_Y + 106, 28, WALK_BOT - TOP_Y - 102, '#1a0e2e');
      R(tx, TOP_Y + 106, 2, WALK_BOT - TOP_Y - 102, loopWarn ? P.or : P.ye); R(tx + 22, TOP_Y + 106, 2, WALK_BOT - TOP_Y - 102, loopWarn ? P.or : P.ye);
      g.globalAlpha = loopActive ? 0.28 : 0.14; R(tx + 2, TOP_Y + 108, 20, WALK_BOT - TOP_Y - 106, '#a855f7'); g.globalAlpha = 1;
      R(tx + 5, TOP_Y + 118 + ((t * 58) % 140), 14, 3, P.ye);
      R(tx - 16, TOP_Y + RH + 6, 2, 12, P.ye); R(tx - 8, TOP_Y + RH + 6, 2, 12, P.pk);
    },
    drawBody(s, x, y, t, leg, climb) {
      // 勇者披风 + 铠甲/法袍 + 骑士盔或大法师帽
      R(x - 2, y + 10, 12, 7, s.color); // 飘逸披风
      R(x, y + 9, 8, 7, P.lg); R(x + 1, y + 12, 6, 2, P.ye); // 金腰带
      R(x, y + 16, 3, 3 - (leg ? 1 : 0), P.br2); R(x + 5, y + 16, 3, 3 - (leg ? 0 : 1), P.br2);
      R(x, y + 2, 8, 7, P.pe);
      const ex = s.dir < 0 ? 1 : 2;
      if (!climb) { R(x + ex, y + 4, 2, 2, P.k); R(x + ex + 4, y + 4, 2, 2, P.k); }
      if (s.style % 2 === 0) { // 勇者头盔 + 红羽
        R(x - 1, y - 2, 10, 4, P.lg); R(x + 2, y - 5, 4, 3, s.color);
      } else { // 大法师星辰尖帽
        R(x - 3, y, 14, 2, s.color); R(x - 1, y - 3, 10, 3, s.color); R(x + 2, y - 7, 4, 4, s.color); R(x + 3, y - 8, 2, 2, P.ye);
      }
    },
    drawSubagent(s, t, px, py) {
      // 带发光小翅膀的魔法使魔/小精灵！
      const fy = py - 16 + Math.round(Math.sin(t * 9 + s.born) * 3), wf = Math.floor(t * 14) % 2;
      R(px - 9, fy + (wf ? 0 : 3), 4, 4, P.wh); R(px + 5, fy + (wf ? 0 : 3), 4, 4, P.wh);
      R(px - 5, fy, 10, 9, s.color); R(px - 4, fy + 1, 8, 7, P.cy);
      R(px - 3, fy + 3, 2, 2, P.k); R(px + 1, fy + 3, 2, 2, P.k);
      if (s.returning) { R(px - 4, fy + 9, 8, 6, P.br); R(px - 4, fy + 11, 8, 2, P.ye); } // 抱小宝箱
      if (s.alert > 0) A.drawAlert(px, fy - 12);
    },
    drawProp(s, x, y, t) {
      const st = s.stage;
      if (st === 0 || st === 5) { R(x + 9, y + 6, 7, 5, P.pe); R(x + 11, y + 7, 3, 3, P.rd); }
      else if (st === 2 || st === 3) { // 发光法杖
        const bob = Math.sin(t * 10) > 0 ? 0 : 2;
        R(x + 10, y + 2 + bob, 2, 14, P.br3); R(x + 9, y - 1 + bob, 4, 4, STAGES[3].flag.retry ? P.rd : P.cy);
      } else if (st === 4) { // 勇者宝剑/锻造锤挥舞
        const sw = Math.sin(t * 14) > 0;
        R(x + 9, y + (sw ? 8 : 0), sw ? 10 : 2, sw ? 2 : 10, P.wh); R(x + 9, y + (sw ? 6 : 8), 4, 4, P.ye);
        if (sw && Math.random() < 0.3) spawn(s.x + 16, s.y - 8, (Math.random() - 0.5) * 40, -28, P.ye, 0.4, 2, 70);
      } else if (st === 6) { R(x + 8, y + 6, 7, 6, P.ye); }
      else if (st === 7 && s.status === 'idle') { R(x + 9, y + 6, 5, 6, P.or); R(x + 9, y + 4, 5, 2, P.wh); } // 泡沫麦酒杯
    },
    drawMascot(cat, t) {
      // Q弹跳动的蓝色 RPG 史莱姆！
      const x = Math.round(cat.x), y = Math.round(cat.y), sq = Math.sin(t * 7) > 0 ? 1 : 0;
      R(x - 6, y - 1, 12, 2, '#00000044');
      R(x - 6 - sq, y - 7 + sq, 12 + sq * 2, 7 - sq, P.bl); R(x - 4, y - 9 + sq, 8, 3, P.cy);
      R(x - 3, y - 5 + sq, 2, 2, P.wh); R(x + 2, y - 5 + sq, 2, 2, P.wh); R(x - 2, y - 4 + sq, 1, 1, P.k); R(x + 3, y - 4 + sq, 1, 1, P.k);
      if (cat.hearts > 0) { const hy = y - 16 - (1.4 - cat.hearts) * 8; R(x - 2, hy, 5, 2, P.ye); R(x, hy - 2, 1, 6, P.ye); }
    },
  });

  // =========================================================================
  // 主题 4：🚀 像素星际空间站（科幻太空风）
  // =========================================================================
  let ufo = null;
  const drawHullWall = (x, y, w, h, c1, stripe) => {
    R(x, y, w, h, c1); R(x, y, w, 10, '#0a0e1a'); R(x, y + 10, w, 2, stripe);
    for (let rx = x + 24; rx < x + w; rx += 32) { R(rx, y + 14, 1, h - 22, '#ffffff14'); R(rx + 2, y + 18, 2, 2, '#ffffff22'); }
  };
  const drawDeckFloor = (s, a, trim) => {
    const fy = s.y + 132; R(s.x, fy, s.w, 28, a); R(s.x, fy, s.w, 3, trim);
    for (let px = s.x + 6; px < s.x + s.w; px += 12) R(px, fy + 6, 6, 2, '#ffffff18');
    R(s.x, fy + 16, s.w, 2, '#00000044');
  };

  Art.registerTheme({
    id: 'space', label: '🚀 星际空间站',
    places: ['深空通讯桥', '气闸消毒舱', '量子记忆库', '曲率反应堆', '机械科研舱', '全息广播室', '黑匣子冷库', '零重力观星舱'],
    descs: [
      '深空舰桥接收无线电波！点星图屏看今日航行战报，舷窗外土星旋转',
      '双开气闸舱门喷射消毒雾气，校验指令帧与权限',
      '量子磁芯列阵装填上下文；超限时启动奇点引力场坍缩压缩',
      '等离子曲率核心高速脉冲；429 过载时宇航员举激光焊枪抢修',
      '多实验位：主控终端(bash) / 探测卫星弹射舱(子代理) / 全息星球桌(读) / 焊臂(改) / 深空雷达(查)',
      '立体全息投影仪广播最终应答，脉冲天线向母星回传',
      '钛合金黑匣子锁存入库，写入航行日志与能耗账单',
      '零重力观星休息舱：漂浮喝管装咖啡；点舷窗召小 UFO 掠过、点咖啡机冒泡泡',
    ],
    mascot: { name: '🤖 太空扫地机', kbMsg: '🛸 巡逻清扫舰桥中!', petMsgs: ['♥ 哔哔! 清洁度 100%', '⚡ 扫地机原地转圈!', '🤖 主人别挡我充电'], sound: 'poke' },
    quips: {
      loop: ['🛸 信号延迟，轨道偏移!', '🌌 又绕回同一个星系了', '🔧 再校准一次传感器…', '⚡ 警告：推进器原地打转'],
      retry: ['⚡ 429 太阳风暴干扰!', '🔧 激光电焊抢修曲率管!'],
      compact: ['🌌 启动奇点引力坍缩!', '✨ 压缩为白矮星数据核'],
      abort: ['🛑 紧急制动推进器!', '🛑 收到，中止跃迁!'],
      poke: ['👨‍🚀 零重力别推我! 要飘走了', '📡 收到指令，正在执行', '☕ 别晃，咖啡球飘出来了'],
      done: ['🚀 跃迁完成! 任务达标!', '🪐 返回观星舱漂浮~'],
      wait: ['📡 等待指挥官授权…', '⏳ 地面控制中心请回复'],
      idleA: '☕ 零重力吸咖啡', idleB: '🪐 舷窗看土星',
      subDeliver: '🛰 探测器带回星核!', subRecv: '👍 数据核已对接!',
    },
    hotspots: [
      { id: 'board', x: STAGES[0].x + 48, y: STAGES[0].y + 28, w: 46, h: 34, report: true },
      { id: 'ufo', x: STAGES[7].x + 12, y: STAGES[7].y + 20, w: 132, h: 78, sound: 'portal',
        hit() { ufo = { x: STAGES[7].x + 150, y: STAGES[7].y + 42 }; return '<b>🛸 未知飞行物！</b>一艘迷你外星飞碟嗖地掠过空间站舷窗！'; } },
      { id: 'coffee', x: STAGES[7].x + 106, y: STAGES[7].y + 92, w: 32, h: 40, sound: 'tool',
        hit() { boostSpecial(3.2); burst(STAGES[7].x + 122, STAGES[7].y + 100, P.cy, 14, -20); return '<b>☕ 零重力咖啡机</b>喷出一串漂浮的咖啡泡泡！'; } },
    ],
    scenes: {
      input(s, t, a) {
        drawHullWall(s.x, s.y, s.w, 132, '#162038', P.cy); drawDeckFloor(s, '#24304a', '#3b527a');
        // 全息星图屏（可点看战报）
        R(s.x + 50, s.y + 30, 44, 30, P.dk); R(s.x + 52, s.y + 32, 40, 26, '#081b2e');
        R(s.x + 56, s.y + 37, 14, 2, P.cy); R(s.x + 56, s.y + 42, 24, 2, P.gr); R(s.x + 56, s.y + 48, 18, 2, P.ye);
        // 太空舷窗 + 带光环的土星
        R(s.x + 102, s.y + 28, 40, 34, P.lg); R(s.x + 104, s.y + 30, 36, 30, '#050814');
        R(s.x + 118, s.y + 40, 10, 10, P.or); R(s.x + 112, s.y + 44, 22, 2, P.ye); // 土星环
        // 深空通讯台
        R(s.x + 54, s.y + 98, 92, 34, P.dk2); R(s.x + 52, s.y + 94, 96, 5, P.lg);
        R(s.x + 64, s.y + 78, 26, 16, '#0a2236'); R(s.x + 68, s.y + 84, 18, 3, a ? P.gr : P.cy);
        if (a) { const p = (t * 1.4) % 1; R(s.x + 136 - p * 70, s.y + 68, 10, 3, P.cy); }
      },
      prep(s, t, a) {
        drawHullWall(s.x, s.y, s.w, 132, '#1a2233', P.ye); drawDeckFloor(s, '#2a3345', '#4b5a75');
        for (let i = 0; i < 6; i++) R(s.x + 36 + i * 14, s.y + 134, 8, 4, i % 2 ? P.ye : P.k);
        // 金属双开气闸门 + 消毒喷雾
        const open = a ? 14 : 2;
        R(s.x + 32, s.y + 30, 92, 102, P.dk2); R(s.x + 38, s.y + 36, 80, 96, '#0c1524');
        R(s.x + 38, s.y + 36, 40 - open, 96, P.lg); R(s.x + 78 + open, s.y + 36, 40 - open, 96, P.lg);
        if (a && Math.random() < 0.4) { spawn(s.x + 42, s.y + 52, 24, 18, P.cy, 0.5, 2); spawn(s.x + 114, s.y + 52, -24, 18, P.cy, 0.5, 2); }
      },
      context(s, t, a) {
        drawHullWall(s.x, s.y, s.w, 132, '#131d33', '#a855f7'); drawDeckFloor(s, '#222b44', '#3d4c75');
        // 量子磁芯柱列阵
        for (let c = 0; c < 4; c++) {
          R(s.x + 14 + c * 18, s.y + 28, 12, 104, P.dk2);
          for (let r = 0; r < 7; r++) R(s.x + 16 + c * 18, s.y + 34 + r * 13, 8, 6, ((Math.floor(t * 4) + c + r) % 3 === 0) ? P.cy : P.bl2);
        }
        const compacting = s.flag.compact > 0, fillH = Math.round((A.ctxGauge() / 100) * 58);
        R(s.x + 90, s.y + 40, 5, 64, P.k2); R(s.x + 91, s.y + 102 - fillH, 3, fillH, A.ctxGauge() > 80 ? P.rd : P.cy);
        // 奇点引力压缩室
        R(s.x + 102, s.y + 46, 44, 86, '#0c1124'); R(s.x + 102, s.y + 46, 44, 4, P.lg);
        const gx = s.x + 124, gy = s.y + 88;
        if (compacting) {
          const r = 18 - ((t * 24) % 16);
          const g = A.ctx(); g.strokeStyle = '#c084fc'; g.lineWidth = 2; g.beginPath(); g.arc(gx, gy, r, 0, Math.PI * 2); g.stroke();
          R(gx - 4, gy - 4, 8, 8, P.wh);
          if (Math.random() < 0.5) spawn(gx + (Math.random() - 0.5) * 32, gy + (Math.random() - 0.5) * 32, (gx - (gx + (Math.random() - 0.5) * 32)), 0, P.cy, 0.5, 2);
        } else {
          for (let i = 0; i < Math.max(2, Math.round(A.ctxGauge() / 18)); i++) R(s.x + 110, s.y + 118 - i * 8, 28, 5, i % 2 ? P.cy : '#a855f7');
        }
      },
      infer(s, t, a) {
        drawHullWall(s.x, s.y, s.w, 132, '#0e172c', P.cy); drawDeckFloor(s, '#1e2842', '#354875');
        const retry = !!s.flag.retry, cx = s.x + 62;
        // 双层玻璃曲率核心柱
        R(cx - 24, s.y + 14, 48, 118, '#081020'); R(cx - 26, s.y + 14, 4, 118, P.lg); R(cx + 22, s.y + 14, 4, 118, P.lg);
        const col = retry ? (Math.floor(t * 10) % 2 ? P.rd : P.or) : (a ? P.cy : P.bl2);
        R(cx - 8, s.y + 18, 16, 110, col);
        for (let y = 0; y < 100; y += 16) R(cx - 18, s.y + 20 + ((t * 60 + y) % 100), 36, 4, P.wh);
        if (a && !retry && Math.random() < 0.4) spawn(cx + (Math.random() - 0.5) * 30, s.y + 70, (Math.random() - 0.5) * 24, -36, P.cy, 0.7, 2);
        if (retry && Math.random() < 0.5) spawn(cx + (Math.random() - 0.5) * 24, s.y + 70, (Math.random() - 0.5) * 40, -24, P.or, 0.6, 3);
      },
      tools(s, t, a) {
        drawHullWall(s.x, s.y, s.w, 132, '#171f33', P.gr); drawDeckFloor(s, '#242e47', '#405278');
        // 工位 A：星舰指令终端 (bash)
        R(s.x + 8, s.y + 82, 26, 50, P.dk2); R(s.x + 11, s.y + 86, 20, 18, '#061f18'); R(s.x + 13, s.y + 90, 12, 2, P.gr); R(s.x + 13, s.y + 95, 16, 2, P.cy);
        // 工位 B：探测卫星弹射舱 (subagent)
        const portal = s.flag.portal > 0;
        R(s.x + 38, s.y + 72, 22, 60, P.lg); R(s.x + 41, s.y + 76, 16, 52, portal ? '#0d3654' : '#0b1020');
        if (portal) R(s.x + 43, s.y + 78 + ((t * 50) % 44), 12, 3, P.cy);
        // 工位 C：全息星球分析桌 & 焊臂 (read & edit)
        R(s.x + 64, s.y + 104, 30, 28, P.dk); R(s.x + 73, s.y + 82 + Math.round(Math.sin(t * 4) * 2), 12, 12, P.cy); R(s.x + 69, s.y + 87, 20, 2, P.ye);
        // 工位 D：深空射电雷达 (web)
        R(s.x + 104, s.y + 104, 6, 28, P.lg); R(s.x + 98, s.y + 84, 18, 18, P.wh); R(s.x + 105, s.y + 88, 4, 8, P.rd);
        if (s.flag.radar) { const g = A.ctx(); g.strokeStyle = P.cy; g.lineWidth = 1; g.beginPath(); g.arc(s.x + 108, s.y + 86, 5 + ((t * 30) % 18), -2.5, -0.5); g.stroke(); }
      },
      output(s, t, a) {
        drawHullWall(s.x, s.y, s.w, 132, '#132238', P.cy); drawDeckFloor(s, '#20324d', '#3a5785');
        // 全息广播投影基座 + 立体投影框
        R(s.x + 32, s.y + 114, 92, 18, P.lg); R(s.x + 46, s.y + 108, 64, 6, P.cy);
        const g = A.ctx();
        g.globalAlpha = a ? 0.28 : 0.1; R(s.x + 42, s.y + 42, 72, 66, P.cy); g.globalAlpha = 1;
        const fy = Math.round(Math.sin(t * 4) * 3);
        R(s.x + 48, s.y + 48 + fy, 60, 34, '#0c2a42'); R(s.x + 48, s.y + 48 + fy, 60, 2, P.cy);
        R(s.x + 54, s.y + 56 + fy, 32, 3, P.wh); R(s.x + 54, s.y + 64 + fy, 46, 2, P.cy); R(s.x + 54, s.y + 70 + fy, 26, 2, P.gr);
      },
      persist(s, t, a) {
        drawHullWall(s.x, s.y, s.w, 132, '#181e2e', P.or); drawDeckFloor(s, '#262d42', '#475375');
        // 钛金黑匣子保险舱
        R(s.x + 18, s.y + 82, 44, 50, P.or); R(s.x + 22, s.y + 86, 36, 42, P.k2); R(s.x + 28, s.y + 100, 24, 6, a ? P.gr : P.ye);
        // 数据冷冻晶柱
        for (let i = 0; i < 3; i++) {
          R(s.x + 76 + i * 22, s.y + 40, 16, 92, P.dk2);
          R(s.x + 79 + i * 22, s.y + 48, 10, 74, a ? P.cy : P.bl2);
        }
      },
      next(s, t) {
        drawHullWall(s.x, s.y, s.w, 132, '#141c30', P.cy); drawDeckFloor(s, '#222d47', '#3f5380');
        // 超大全景太空观景窗
        R(s.x + 10, s.y + 20, 136, 76, P.lg); R(s.x + 14, s.y + 24, 128, 68, '#050814');
        for (let i = 0; i < 22; i++) R(s.x + 18 + hash(i * 5) * 120, s.y + 28 + hash(i * 9) * 60, 1, 1, P.wh);
        // 蓝色行星
        R(s.x + 98, s.y + 42, 24, 24, P.bl); R(s.x + 102, s.y + 46, 12, 8, P.gr2); R(s.x + 106, s.y + 56, 10, 6, P.wh);
        // 彩蛋飞碟 UFO！
        if (ufo) {
          ufo.x -= 1.8;
          R(ufo.x - 8, ufo.y, 16, 5, P.lg); R(ufo.x - 4, ufo.y - 4, 8, 4, P.cy);
          R(ufo.x - 6, ufo.y + 2, 2, 2, P.gr); R(ufo.x, ufo.y + 2, 2, 2, P.ye); R(ufo.x + 4, ufo.y + 2, 2, 2, P.pk);
          if (ufo.x < s.x + 14) ufo = null;
        }
        // 零重力咖啡机
        R(s.x + 108, s.y + 98, 28, 34, P.lg); R(s.x + 112, s.y + 104, 20, 14, '#0c2438'); R(s.x + 118, s.y + 110, 8, 4, P.or);
        if (A.special() > 0 && Math.random() < 0.35) spawn(s.x + 122, s.y + 96, (Math.random() - 0.5) * 20, -16, P.cy, 0.8, 2);
      },
    },
    connectors(t, loopActive, loopWarn) {
      R(MX, TOP_Y + RH, W - MX * 2, BOT_Y - TOP_Y - RH, '#0b1020'); R(MX, TOP_Y + RH, W - MX * 2, 2, P.cy); R(MX, BOT_Y - 2, W - MX * 2, 2, P.k);
      for (let i = 0; i < 6; i++) R(MX + 48 + ((t * 50 + i * 92) % (W - MX * 2 - 104)), TOP_Y + RH + 10, 14, 2, P.cy);
      for (let c = 1; c <= 3; c++) { const wx = MX + c * RW - 2; R(wx, TOP_Y, 4, 100, '#0b1020'); R(wx, BOT_Y, 4, 100, '#0b1020'); }
      // 左侧零重力蓝色悬浮通道
      const lx = X_LADDER - 9, g = A.ctx();
      R(lx, TOP_Y + 112, 18, WALK_BOT - TOP_Y - 108, '#0c1c36');
      R(lx, TOP_Y + 112, 2, WALK_BOT - TOP_Y - 108, P.cy); R(lx + 16, TOP_Y + 112, 2, WALK_BOT - TOP_Y - 108, P.cy);
      for (let y = 0; y < 140; y += 28) R(lx + 3, WALK_BOT - ((t * 48 + y) % 150), 12, 2, '#7fe8ff88');
      // 右侧曲率跃迁光束井
      const tx = X_TUBE - 12;
      R(tx - 2, TOP_Y + 106, 28, WALK_BOT - TOP_Y - 102, '#08142a');
      R(tx, TOP_Y + 106, 2, WALK_BOT - TOP_Y - 102, loopWarn ? P.or : P.cy); R(tx + 22, TOP_Y + 106, 2, WALK_BOT - TOP_Y - 102, loopWarn ? P.or : P.cy);
      g.globalAlpha = loopActive ? 0.3 : 0.14; R(tx + 2, TOP_Y + 108, 20, WALK_BOT - TOP_Y - 106, P.bl); g.globalAlpha = 1;
      R(tx + 4, TOP_Y + 118 + ((t * 70) % 140), 16, 3, P.wh);
      R(tx - 16, TOP_Y + RH + 6, 2, 12, P.ye); R(tx - 8, TOP_Y + RH + 6, 2, 12, P.cy);
    },
    drawBody(s, x, y, t, leg, climb) {
      // 白色宇航服 + 喷气背包 + 反光透明头盔！
      const floatY = (s.stage === 7 && s.status === 'idle') ? Math.round(Math.sin(t * 3 + s.born) * 3) : 0;
      y += floatY;
      R(x - 3, y + 8, 3, 7, P.lg); // 喷气背包
      if (climb || s.mode === 'tube') R(x - 3, y + 15, 3, 3, P.cy);
      R(x - 1, y + 9, 10, 7, P.wh); R(x, y + 11, 8, 2, s.color); // 太空服色带
      R(x, y + 16, 3, 3 - (leg ? 1 : 0), P.lg); R(x + 5, y + 16, 3, 3 - (leg ? 0 : 1), P.lg);
      R(x - 1, y, 10, 9, P.wh); R(x + 1, y + 2, 7, 5, '#183a66'); R(x + 2, y + 3, 3, 2, P.cy); // 反光面罩
    },
    drawSubagent(s, t, px, py) {
      // 带蓝色太阳能帆板的球形侦察卫星！
      const fy = py - 16 + Math.round(Math.sin(t * 7 + s.born) * 2);
      R(px - 11, fy + 2, 6, 5, P.bl); R(px + 5, fy + 2, 6, 5, P.bl); // 帆板
      R(px - 4, fy, 8, 8, P.wh); R(px - 2, fy + 2, 4, 4, s.color); R(px - 1, fy + 3, 2, 2, P.cy);
      if (s.returning) { R(px - 3, fy + 9, 6, 5, P.cy); R(px - 2, fy + 10, 4, 3, P.wh); }
      if (s.alert > 0) A.drawAlert(px, fy - 12);
    },
    drawProp(s, x, y, t) {
      const st = s.stage;
      if (st === 3 && STAGES[3].flag.retry) { // 激光电焊抢修
        R(x + 9, y + 6, 7, 3, P.lg); R(x + 16, y + 7, 5, 1, P.cy);
        if (Math.random() < 0.4) spawn(s.x + 18, s.y - 10, (Math.random() - 0.5) * 40, -25, P.ye, 0.35, 2, 60);
      } else if (st === 4) { R(x + 9, y + 5, 6, 5, P.cy); R(x + 10, y + 6, 4, 3, P.wh); }
      else if (st === 7 && s.status === 'idle') { R(x + 9, y + 6, 5, 6, P.lg); R(x + 10, y + 4, 1, 2, P.wh); }
      else { R(x + 9, y + 6, 6, 5, P.dk); R(x + 10, y + 7, 4, 3, P.cy); }
    },
    drawMascot(cat, t) {
      // 太空圆盘扫地机器人（带闪烁绿灯和前方扫描光）
      const x = Math.round(cat.x), y = Math.round(cat.y), d = cat.dir;
      R(x - 7, y - 4, 14, 4, P.lg); R(x - 5, y - 6, 10, 2, P.wh);
      R(x - 1, y - 5, 2, 2, Math.floor(t * 4) % 2 ? P.gr : P.cy);
      const g = A.ctx(); g.globalAlpha = 0.25; R(d > 0 ? x + 7 : x - 15, y - 2, 8, 2, P.cy); g.globalAlpha = 1;
      if (cat.hearts > 0) { const hy = y - 14 - (1.4 - cat.hearts) * 8; R(x - 2, hy, 2, 2, P.cy); R(x + 1, hy, 2, 2, P.cy); R(x - 1, hy + 1, 3, 2, P.wh); }
    },
  });

  // =========================================================================
  // 三个世界的社交动作 / 天气氛围 / 8-bit BGM（各自完全不同）
  // =========================================================================
  const alpha = (a, fn) => { const g = A.ctx(); g.globalAlpha = Math.max(0, Math.min(1, a)); fn(); g.globalAlpha = 1; };
  const CORR = { x: MX, y: TOP_Y + RH, w: W - MX * 2, h: BOT_Y - TOP_Y - RH };
  const camp = STAGES[7];

  // ---------- 🍜 后厨：递酱油 / 碰茶杯 / 爆单排长队 ----------
  const K = Art.THEMES.kitchen;
  Object.assign(K.quips, {
    meet: [['🍶 递瓶酱油！', '🙏 谢了兄弟'], ['🧂 盐在哪？', '👉 左手第二格'], ['🔥 让一让，热油！', '😱 闪！'], ['🥢 尝一口？', '😋 绝了']],
    meet429: [['😵 你的灶也断火了？', '🫠 煤气公司限流了…'], ['⚡ 又 429 了', '🍵 先喝口茶等等']],
    chat: [['🍵 这茶不错', '🍡 来个包子'], ['🪭 今天单子真多', '😮‍💨 腰都直不起来'], ['🐱 猫又偷鱼了', '😂 让它吃吧']],
    salute: ['🫡 主厨，我去拿料！', '🏃 马上端回来！'],
  });
  K.weatherNames = { calm: '🍵 清闲时段', busy: '🔥 上客了', storm: '🧾 爆单高峰！', rainbow: '🎉 打烊庆功' };
  K.noThunder = true;
  K.bgm = { bpm: 112, lead: 'square', bass: 'triangle', root: 62, scale: [0, 2, 4, 7, 9],
    melody: [0, 2, 4, 2, 4, 5, 4, null, 7, null, 5, 4, 2, null, null, null, 2, 4, 5, 4, 2, 0, 2, null, 4, 2, 0, -1, 0, null, null, null],
    bassLine: [0, 3, 1, 2] };
  K.drawMeet = (m, t) => {
    const p = m.age / m.dur, x = Math.round(m.x), y = Math.round(m.y - 30);
    if (m.kind === 'salute') { R(x - 3, y - 2, 6, 4, P.wh); R(x - 2, y - 5, 4, 3, P.wh); return; }
    if (m.kind === 'chat') { R(x - 7, y, 5, 4, P.wh); R(x + 2, y, 5, 4, P.wh); R(x - 6, y + 1, 3, 1, '#9e6b3b'); R(x + 3, y + 1, 3, 1, '#9e6b3b');
      if (Math.random() < 0.2) spawn(x, y - 2, 0, -12, '#ffffff88', 0.6, 1); return; }
    // 酱油瓶抛物线传递
    const bx = Math.round(x - 10 + p * 20), by = Math.round(y + 4 - Math.sin(Math.min(1, p) * Math.PI) * 12);
    R(bx, by, 4, 8, '#3b1d0e'); R(bx + 1, by - 2, 2, 2, '#3b1d0e'); R(bx, by + 3, 4, 3, P.rd); R(bx + 1, by - 3, 2, 1, P.ye);
    if (m.kind === '429') { R(x - 1, y - 12, 2, 5, P.or); R(x - 1, y - 6, 2, 2, P.or); }
  };
  K.drawWeather = (w, t) => {
    const kb = w.k.busy, ks = w.k.storm;
    if (kb > 0.03) {
      // 走廊排队的食客剪影（越忙排越长）
      const n = Math.round(3 * kb + 11 * ks);
      for (let i = 0; i < n; i++) {
        const qx = CORR.x + 54 + i * 13, bob = Math.floor(t * 3 + i) % 2;
        alpha(0.85, () => { R(qx, CORR.y + 9 - bob, 6, 4, '#1a0d0b'); R(qx - 1, CORR.y + 13 - bob, 8, 9, ['#4a2a22', '#2e3a4f', '#3f4a2a'][i % 3]); });
        if (ks > 0.5 && i % 3 === 0 && Math.floor(t * 2 + i) % 3 === 0) R(qx + 7, CORR.y + 6, 2, 2, P.rd); // 不耐烦的红点
      }
      // 订单小票满天飞
      const tickets = Math.round(4 * kb + 22 * ks);
      for (let i = 0; i < tickets; i++) {
        const tx = CORR.x + ((hash(i * 5.3) * CORR.w + t * (30 + hash(i) * 40)) % CORR.w);
        const ty = 20 + ((hash(i * 2.1) * 320 + t * (28 + hash(i + 3) * 30)) % 320);
        alpha(0.75, () => { R(tx, ty, 5, 6, P.wh); R(tx + 1, ty + 1, 3, 1, P.rd); R(tx + 1, ty + 3, 3, 1, P.dk); });
      }
    }
    if (ks > 0.05) {
      const blink = Math.floor(t * 3) % 2;
      A.tint('#ff3b1f', 0.06 * ks * (blink ? 1 : 0.4));
      const sx = W / 2 - 26; R(sx, CORR.y + 3, 52, 18, blink ? '#e02834' : '#8f1018'); R(sx + 2, CORR.y + 5, 48, 14, '#1a0606');
      const g = A.ctx(); g.font = 'bold 11px ui-monospace, Menlo, "PingFang SC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = blink ? P.ye : P.or; g.fillText('爆单!!', W / 2, CORR.y + 12); g.textAlign = 'left';
    }
    if (w.rainbow > 0) {
      A.rainbow(camp.x + 78, camp.y + 96, 58, w.rainbow * 0.7);
      for (let i = 0; i < 10; i++) { const cx = camp.x + hash(i * 3) * 150, cy = camp.y + ((t * 30 + hash(i) * 120) % 120);
        alpha(w.rainbow, () => R(cx, cy, 2, 2, [P.rd, P.ye, P.gr, P.pk, P.cy][i % 5])); }
    }
  };

  // ---------- 🏰 公会：碰麦酒杯 / 血月 Boss 战 / 雨后彩虹 ----------
  const F = Art.THEMES.fantasy;
  Object.assign(F.quips, {
    meet: [['🍺 干杯！', '🍺 为了公会！'], ['⚔ 一起刷副本？', '🛡 我来坦'], ['🧙 借根法杖', '✨ 记得还'], ['📜 有新悬赏！', '💰 分我一半']],
    meet429: [['😵 你也被魔力冷却了？', '🫠 法力值见底…'], ['⚡ 又 429 了', '🍺 喝一杯回回蓝']],
    chat: [['🎵 来首吟游诗？', '🍺 先干了这杯'], ['🐉 听说龙巢有宝', '😏 明天组队'], ['💧 史莱姆又跳柜台了', '😂 它是吉祥物']],
    salute: ['🧚 主人，我去去就回！', '✨ 使魔出击！'],
  });
  F.weatherNames = { calm: '🌙 双月静夜', busy: '🌫 魔雾弥漫', storm: '🩸 血月 Boss 战！', rainbow: '🌈 雨后彩虹' };
  F.bgm = { bpm: 92, lead: 'triangle', bass: 'square', root: 57, scale: [0, 2, 3, 5, 7, 8, 10],
    melody: [4, null, 5, 6, 7, null, 6, 5, 4, null, 2, null, 3, 4, null, null, 4, null, 2, 3, 4, null, 3, 2, 1, null, 2, null, 0, null, null, null],
    bassLine: [0, 5, 3, 4] };
  F.drawMeet = (m, t) => {
    const p = m.age / m.dur, x = Math.round(m.x), y = Math.round(m.y - 30);
    if (m.kind === 'salute') { R(x - 1, y - 3, 2, 2, P.ye); R(x - 4, y, 2, 2, P.pk); R(x + 2, y, 2, 2, P.pk); return; }
    const gap = Math.max(0, Math.round(8 - p * 20));
    const mug = mx => { R(mx, y, 6, 7, '#c98a3a'); R(mx, y - 2, 6, 2, P.wh); R(mx + 6, y + 2, 2, 3, '#8a5a24'); R(mx + 1, y + 2, 1, 4, '#e8b060'); };
    mug(x - 7 - gap); mug(x + 1 + gap);
    if (gap === 0 && Math.random() < 0.5) spawn(x, y - 3, (Math.random() - 0.5) * 30, -20 - Math.random() * 10, P.wh, 0.5, 2, 60);
    if (m.kind === '429') { R(x - 6, y - 14, 12, 4, '#4a3d6b'); R(x - 1, y - 10, 2, 4, P.ye); }
  };
  F.drawWeather = (w, t) => {
    const kb = w.k.busy, ks = w.k.storm;
    if (kb > 0.03) {
      // 紫色魔雾在走廊与庭院流动
      for (let i = 0; i < 7; i++) { const mx = CORR.x + ((i * 92 + t * 14) % (CORR.w + 60)) - 60;
        alpha(0.22 * kb, () => R(mx, CORR.y + 4 + (i % 3) * 5, 70, 8, '#a78bfa')); }
      A.rain({ x: camp.x, y: camp.y, w: camp.w, h: 132 }, Math.round(6 * kb + 30 * ks), t, '#c4b5fd88', 160 + ks * 100, -0.3);
    }
    if (ks > 0.03) {
      A.tint('#5a0010', 0.2 * ks);
      // 血月
      alpha(ks, () => { R(camp.x + 106, camp.y + 22, 22, 22, '#d1122e'); R(camp.x + 104, camp.y + 26, 26, 14, '#d1122e'); R(camp.x + 112, camp.y + 28, 5, 4, '#9a0a20'); });
      alpha(0.18 * ks, () => R(camp.x + 92, camp.y + 10, 50, 46, '#ff2040'));
      // Boss 巨龙剪影掠过走廊上空
      const dx = ((t * 46) % (W + 160)) - 80, dy = CORR.y - 2 + Math.round(Math.sin(t * 2) * 3), wing = Math.floor(t * 4) % 2;
      alpha(0.9 * ks, () => {
        R(dx, dy + 6, 30, 8, '#1a0508'); R(dx + 28, dy + 3, 10, 7, '#1a0508'); R(dx + 36, dy + 5, 4, 2, P.rd);
        R(dx - 12, dy + 9, 14, 3, '#1a0508'); R(dx - 18, dy + 11, 8, 2, '#1a0508');
        if (wing) { R(dx + 6, dy - 8, 16, 14, '#2a0a10'); R(dx + 2, dy - 12, 10, 6, '#2a0a10'); }
        else { R(dx + 6, dy + 12, 16, 10, '#2a0a10'); }
      });
      const L = A.lightning();
      if (L.flash > 0) { A.bolt(L.x, camp.y + 14, camp.y + 96, L.seed, '#ff9db0'); A.tint('#ffd0d8', L.flash * 0.5); }
    }
    if (w.rainbow > 0) A.rainbow(camp.x + 78, camp.y + 100, 60, w.rainbow * 0.8);
  };

  // ---------- 🚀 空间站：零重力击掌 / 红色警报 + 流星雨 / 极光 ----------
  const S = Art.THEMES.space;
  Object.assign(S.quips, {
    meet: [['🙌 零重力击掌！', '🌀 转起来了！'], ['🚀 舱外见？', '🛰 记得系安全绳'], ['☕ 太空咖啡来一包', '🧃 吸管给你'], ['👽 看到 UFO 了吗', '🤫 别告诉指挥官']],
    meet429: [['😵 你也被地面站限流了？', '📡 信号排队中…'], ['⚡ 429 again', '🫠 Houston, we have a problem']],
    chat: [['🌍 地球真蓝', '🥹 想家了'], ['🧑‍🚀 今天第 3 次日出', '😴 生物钟乱了'], ['🤖 扫地机又撞墙了', '😂 它在巡逻']],
    salute: ['🫡 指挥官，探测器出发！', '🛰 卫星入轨！'],
  });
  S.weatherNames = { calm: '✨ 星空巡航', busy: '🟠 黄色戒备', storm: '🚨 红色警报！', rainbow: '🌌 极光庆祝' };
  S.noThunder = true;
  S.bgm = { bpm: 100, lead: 'sawtooth', bass: 'sine', root: 52, scale: [0, 3, 5, 7, 10],
    melody: [0, 2, 4, 7, 4, 2, 0, 2, 1, 3, 5, 8, 5, 3, 1, 3, 0, 2, 4, 7, 9, 7, 4, 2, 3, 5, 7, 10, 7, 5, 3, null],
    bassLine: [0, 1, -2, -1] };
  S.drawMeet = (m, t) => {
    const p = m.age / m.dur, x = Math.round(m.x), y = Math.round(m.y - 26);
    if (m.kind === 'salute') { R(x - 1, y - 4, 2, 4, P.lg); R(x - 2, y - 6, 4, 2, Math.floor(t * 8) % 2 ? P.rd : P.cy); return; }
    const g = A.ctx(), col = m.kind === '429' ? P.rd : P.cy;
    g.save(); g.strokeStyle = col; g.globalAlpha = 1 - p; g.lineWidth = 1;
    g.beginPath(); g.arc(x, y, 3 + p * 16, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(x, y, 1 + p * 9, 0, Math.PI * 2); g.stroke(); g.restore();
    for (let i = 0; i < 4; i++) { const a = t * 3 + i * 1.57; R(x + Math.cos(a) * (6 + p * 10), y + Math.sin(a) * (6 + p * 10), 2, 2, P.wh); }
  };
  S.drawWeather = (w, t) => {
    const kb = w.k.busy, ks = w.k.storm, sky = { x: camp.x + 6, y: camp.y + 18, w: 144, h: 74 };
    if (kb > 0.03) {
      // 走廊信标灯
      const on = Math.floor(t * (ks > 0.5 ? 4 : 1.5)) % 2;
      for (let i = 0; i < 6; i++) { const bx = CORR.x + 40 + i * 104; R(bx, CORR.y + 2, 6, 4, P.dk);
        R(bx + 1, CORR.y + 3, 4, 2, on ? (ks > 0.5 ? P.rd : P.or) : '#3a2a1a');
        if (on) alpha(0.18, () => R(bx - 10, CORR.y + 6, 26, 16, ks > 0.5 ? P.rd : P.or)); }
      A.tint('#ff9a1f', 0.04 * kb * (1 - ks));
    }
    if (ks > 0.03) {
      A.tint('#ff1030', (Math.sin(t * 6) > 0 ? 0.13 : 0.04) * ks);
      // 流星雨划过观景窗与走廊
      const g = A.ctx(); g.save(); g.beginPath(); g.rect(sky.x, sky.y, sky.w, sky.h); g.rect(CORR.x, CORR.y, CORR.w, CORR.h); g.clip();
      for (let i = 0; i < Math.round(14 * ks); i++) {
        const sp = 120 + hash(i) * 80, ph = (t * sp / 300 + hash(i * 7)) % 1;
        const mx = sky.x + 300 - ph * 420 + hash(i * 3) * 200, my = (i % 2 ? sky.y : CORR.y) + ph * 40 + hash(i * 5) * 20;
        R(mx, my, 3, 2, P.wh); R(mx + 3, my - 1, 8, 1, P.or); R(mx + 11, my - 2, 6, 1, '#ff4d6d88');
      }
      g.restore();
    }
    if (w.rainbow > 0) {
      // 极光（绿/紫波浪光带）
      for (let band = 0; band < 3; band++) for (let i = 0; i < 36; i++) {
        const ax = sky.x + i * 4, ay = sky.y + 10 + band * 9 + Math.sin(t * 1.5 + i * 0.35 + band) * 6;
        alpha(w.rainbow * (0.35 - band * 0.08), () => R(ax, ay, 4, 10 + band * 2, band === 1 ? '#a78bfa' : '#34e89e'));
      }
    }
  };
})();
