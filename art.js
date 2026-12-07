'use strict';
// 640×360 16-bit 像素核心引擎 + 双语国际化 (PixelI18n) + 主题注册架构 + 主题 1「🌙 深夜蒸汽工坊」
window.PixelI18n = (() => {
  const LANG_KEY = 'dsh_pixel_world_lang';
  const listeners = [];
  const STAGE_ZH = ['输入', '提交预处理', '上下文组装', '模型推理', '工具调用', '输出渲染', '收尾持久化', '等待下一轮'];
  const STAGE_EN = ['Input', 'Preprocess', 'Context', 'Inference', 'Tools', 'Output', 'Persist', 'Idle Camp'];
  const THEMES_EN = {
    workshop: { label: '🌙 Midnight Workshop', mascot: '🐱 Ginger Cat', places: ['Mail Depot', 'Security Gate', 'Archive Hall', 'Mind Reactor', 'Steam Forge', 'Typeset Press', 'Vault Archive', 'Starry Camp'], descs: ['Compose prompt or paste @refs; click wall board for Daily Report', 'Claim inbox message, validate format & start a new turn', 'Assemble system prompt, history & tools; auto-compact when high', 'Stream LLM tokens; grab wrench on HTTP 429 retries', 'Dispatch tools across terminal, blueprint, anvil, radar & subagent gate', 'Typeset and render final markdown response', 'Finish turn and flush session logs & token stats', 'Idle camp: sip coffee, pet the cat, or wish upon a meteor'] },
    kitchen: { label: '🍜 Midnight Kitchen', mascot: '🐱 Calico Cat', places: ['Order Window', 'Prep Sink', 'Broth Pantry', 'Wok Burner', 'Chef Station', 'Plating Pass', 'Dish Ledger', 'Tea Courtyard'], descs: ['Take incoming order ticket', 'Wash & prep ingredients for the turn', 'Gather spices, recipes & context stock', 'High-heat wok inference; stir faster on 429!', 'Chop, simmer, plate & call sous-chef subagents', 'Garnish and serve the final dish', 'Record kitchen ledger & clean up', 'Backyard tea break between orders'] },
    fantasy: { label: '🏰 Adventurer Guild', mascot: '💧 Blue Slime', places: ['Quest Board', 'Rune Gate', 'Mage Library', 'Astral Altar', 'Dwarf Forge', 'Royal Seal Desk', 'Dragon Treasury', 'Tavern Oak Yard'], descs: ['Post a new quest scroll on the board', 'Inspect gear & verify guild seal', 'Consult ancient grimoires & compress scrolls', 'Channel mana at the astral circle', 'Forge code, cast spells & summon party familiars', 'Stamp royal wax seal on the scroll', 'Store loot & chronicle in the vault', 'Rest by the tavern hearth'] },
    space: { label: '🚀 Orbital Station', mascot: '🤖 Space Roomba', places: ['Comms Bridge', 'Airlock Gate', 'Quantum Memory', 'Warp Core', 'Robotics Bay', 'Holo Broadcast', 'Blackbox Vault', 'Zero-G Dome'], descs: ['Receive deep-space transmission', 'Decompress airlock & verify mission', 'Load quantum memory banks; compress overflow', 'Ignite warp core for token stream', 'Operate robotic arms, probes & drone subagents', 'Project holographic response', 'Commit flight telemetry to blackbox', 'Float in the zero-G stargazing lounge'] },
    train: { label: '🚂 Steam Magic Express', mascot: '🐈 Conductor Cat', places: ['Ticket Car', 'Check-in Car', 'Baggage Car', 'Boiler Engine', 'Workshop Car', 'Postal Car', 'Treasury Car', 'Caboose Deck'], descs: ['Punch ticket & board the express', 'Inspect luggage & claim turn', 'Stack trunks & compact heavy baggage', 'Stoke the magic boiler locomotive', 'Tune gears, telegraphs & dispatch carrier owls', 'Sort & stamp outgoing mail', 'Lock ledgers in the armored vault car', 'Enjoy rolling scenery on the caboose deck'] },
    xianxia: { label: '🏯 Immortal Sect', mascot: '🐼 Spirit Panda', places: ['Mountain Gate', 'Spirit Mirror', 'Sutra Pavilion', 'Alchemy Furnace', 'Artifact Forge', 'Jade Talisman', 'Sect Treasury', 'Cloud Meditation'], descs: ['Receive mortal decree at the mountain gate', 'Test spirit roots & open cultivation turn', 'Study jade slips & condense memory essence', 'Refine nine-turn pills & weather 429 tribulations', 'Wield flying swords, arrays & clone avatars', 'Inscribe response onto flying talisman', 'Seal records inside the sect treasury', 'Meditate above the sea of clouds'] },
    snowtown: { label: '❄️ Cutout Snow Town', mascot: '⛄ Little Snowman', places: ['Bus Stop', 'Snow Booth', 'Snow Cellar', 'Roast Cabin', 'General Store', 'Town Press', 'Mountain Bank', 'Rocky Backyard'], descs: ['Wait by the snowy bus stop sign', 'Check pass at the snow booth', 'Stack books in the warm cellar', 'Brew ideas by the roaster core', 'Tinker at the town workshop', 'Print the town gazette', 'File records in the mountain bank', 'Chill in the snowy backyard'] },
    geekapt: { label: '⚛️ Geek Sitcom Apt', mascot: '🐱 Quantum Cat', places: ['Apt Hallway', 'Foyer Board', 'Comic Study', 'Couch Spot', 'Physics Lab', 'Paper Printer', 'Takeout Cabinet', 'Rooftop Scope'], descs: ['Knock three times at the hallway door', 'Sketch equations on the whiteboard', 'Search comic boxes & whitepapers', 'Brainstorm from the reserved couch spot', 'Run experiments & helper bots', 'Print physics manuscript', 'Archive takeout & lab notes', 'Stargaze on the apartment roof'] },
    desertlab: { label: '🧪 Desert RV Lab', mascot: '🦎 Desert Gecko', places: ['Desert Mailbox', 'Air Shower', 'Barrel Depot', 'RV Reactor', 'Assay Bench', 'Purity Desk', 'Subterranean Vault', 'Mesa Campfire'], descs: ['Pick up coded drop at desert mailbox', 'Suit up in the air-shower chamber', 'Measure precursor drums & compress stock', 'Run high-purity synthesis in the RV', 'Analyze samples & coordinate field runners', 'Package 99.1% clean output', 'Store batch logs underground', 'Watch sunset over the desert mesa'] },
    yellowtown: { label: '🍩 Donut Power Plant', mascot: '🍩 Frosted Donut', places: ['Porch Mailbox', 'Plant Turnpike', 'Manual Locker', 'Sector 7G Core', 'Cooling Workshop', 'Town TV Studio', 'Isotope Vault', 'Couch & Yard'], descs: ['Check the suburban porch mailbox', 'Badge through plant security gate', 'Flip safety manuals (& panic-compress)', 'Monitor Sector 7G reactor console', 'Pull levers, weld pipes & send interns', 'Broadcast live from the studio', 'Lock logs in the containment vault', 'Grab a donut on the family couch'] },
    portallab: { label: '🌀 Garage Portal Lab', mascot: '🥒 Glow Pickle', places: ['Garage Shutter', 'Dimension Gate', 'Blueprint Rack', 'Portal Core', 'Invention Bench', 'Interdim Cable', 'Curio Vault', 'Driveway Sky'], descs: ['Roll open the suburban garage door', 'Scan dimensional signature', 'Sort multiverse blueprints & memory vials', 'Spin up the green portal reactor', 'Build gadgets & summon helper clones', 'Beam reply across interdimensional TV', 'Stash artifacts in the curio vault', 'Park spaceship on the night driveway'] },
    coffeelounge: { label: '☕ Orange Sofa Cafe', mascot: '🐥 Chick & Duck', places: ['Cafe Foyer', 'Espresso Bar', 'Purple Book Nook', 'Orange Sofa', 'Barista Counter', 'Pour-Over Pass', 'Bean Roastery', 'Sunset Patio'], descs: ['Ring the bell at the cafe door', 'Take order at the chalk menu bar', 'Browse notes in the purple apartment nook', 'Chat & think on the iconic orange sofa', 'Pull shots, steam milk & call friends', 'Serve fresh pour-over cup', 'Log recipes in the bean pantry', 'Unwind on the sunset balcony'] },
    wulininn: { label: '🏮 Jianghu Tavern Inn', mascot: '🐱 Chubby Inn Cat', places: ['Tavern Hall', 'Welcome Arch', 'Abacus Loft', 'Backyard Stove', 'Martial Smithy', 'Storyteller Stage', 'Silver Vault', 'Moonlit Eaves'], descs: ['Greet travelers in the lively tavern hall', 'Check hero token at the archway', 'Tally ledgers & condense jianghu scrolls', 'Simmer ideas over the courtyard hearth', 'Practice kung-fu tools & dispatch scouts', 'Deliver tale from the storyteller desk', 'Lock silver & scrolls in the inn vault', 'Sit on moonlit roof tiles with a breeze'] },
  };
  function detect() {
    try {
      const q = new URLSearchParams(location.search || '').get('lang');
      if (q === 'en' || q === 'zh') return q;
    } catch (_) {}
    try {
      const s = localStorage.getItem(LANG_KEY);
      if (s === 'en' || s === 'zh') return s;
    } catch (_) {}
    try {
      const nav = typeof navigator !== 'undefined' ? String(navigator.language || '') : '';
      if (/^en\b/i.test(nav)) return 'en';
    } catch (_) {}
    return 'zh';
  }
  let lang = detect();
  function setLang(next) {
    const v = next === 'en' ? 'en' : 'zh';
    if (v === lang) return lang;
    lang = v;
    try { localStorage.setItem(LANG_KEY, v); } catch (_) {}
    listeners.forEach(fn => { try { fn(v); } catch (_) {} });
    return lang;
  }
  return {
    get lang() { return lang; },
    isEn: () => lang === 'en',
    L: (zh, en) => (lang === 'en' ? en : zh),
    setLang,
    toggle: () => setLang(lang === 'en' ? 'zh' : 'en'),
    onChange(fn) { listeners.push(fn); },
    stageName: i => (lang === 'en' ? STAGE_EN[i] : STAGE_ZH[i]) || STAGE_ZH[i],
    themeMeta(th) {
      if (!th) return { label: '', places: [], descs: [], mascotName: '' };
      const en = lang === 'en' && THEMES_EN[th.id];
      return {
        label: en ? en.label : th.label,
        places: en ? en.places : th.places,
        descs: en ? en.descs : th.descs,
        mascotName: en ? en.mascot : (th.mascot?.name || ''),
      };
    },
  };
})();

window.PixelArt = (() => {
  const I18n = window.PixelI18n;
  const W = 640, H = 360, RW = 156, RH = 160, MX = 8, TOP_Y = 8, BOT_Y = 192;
  const WALK_TOP = 148, WALK_BOT = 332, X_LADDER = 34, X_TUBE = 610;

  const P = {
    k:'#090b12', k2:'#151a28', nv:'#1d2b53', nv2:'#283a6e', pl:'#7e2553', dg:'#008751',
    br:'#ab5236', br2:'#753523', br3:'#d4794a', dk:'#5f574f', dk2:'#3d3836',
    lg:'#c2c3c7', wh:'#fff1e8', rd:'#ff004d', rd2:'#a8103c', or:'#ffa300',
    ye:'#ffec27', gr:'#00e436', gr2:'#18a858', bl:'#29adff', bl2:'#1565a8',
    cy:'#7fe8ff', gy:'#83769c', pk:'#ff77a8', pe:'#ffccaa', pe2:'#e0a37e',
  };

  const STAGES = [
    { key:'input',   name:I18n.stageName(0), place:'收件驿站', desc:'' },
    { key:'prep',    name:I18n.stageName(1), place:'安检闸门', desc:'' },
    { key:'context', name:I18n.stageName(2), place:'资料馆',   desc:'' },
    { key:'infer',   name:I18n.stageName(3), place:'思考反应堆', desc:'' },
    { key:'tools',   name:I18n.stageName(4), place:'蒸汽工坊', desc:'' },
    { key:'output',  name:I18n.stageName(5), place:'活字印刷台', desc:'' },
    { key:'persist', name:I18n.stageName(6), place:'金库档案室', desc:'' },
    { key:'next',    name:I18n.stageName(7), place:'星空营地', desc:'' },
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

  // 粒子 / 烟花 / 金币 / 流星 / 彩蛋状态
  const particles = [], meteors = [];
  let specialFX = 0, ctxGauge = 25, g = null;
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); };

  function spawn(x, y, vx, vy, col, life = 0.8, size = 2, grav = 0) {
    if (particles.length > 340) particles.shift();
    particles.push({ x, y, vx, vy, col, life, max: life, size, grav });
  }
  function firework(x, y) {
    const cols = [P.ye, P.pk, P.cy, P.gr, P.or, P.wh];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + Math.random() * 0.2, sp = 24 + Math.random() * 34;
      spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 12, cols[i % cols.length], 0.9 + Math.random() * 0.4, 2, 42);
    }
  }
  function burst(x, y, col = P.ye, n = 12, grav = 60) {
    for (let i = 0; i < n; i++) {
      spawn(x + (Math.random() - 0.5) * 10, y, (Math.random() - 0.5) * 60, -28 - Math.random() * 36,
        i % 3 === 0 ? P.wh : col, 0.7 + Math.random() * 0.35, 2, grav);
    }
  }
  function addMeteor(sx, sy) {
    const camp = STAGES[7];
    meteors.push({ x: sx ?? (camp.x + 80 + Math.random() * 64), y: sy ?? (camp.y + 20 + Math.random() * 24),
      vx: -95 - Math.random() * 40, vy: 30 + Math.random() * 18, life: 0.8 });
  }
  function boostSpecial(sec = 3.2) { specialFX = sec; }

  function updateFX(dt) {
    if (specialFX > 0) specialFX = Math.max(0, specialFX - dt);
    if (Math.random() < 0.004) addMeteor();
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.life -= dt;
      if (p.life <= 0) { particles[i] = particles[particles.length - 1]; particles.pop(); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
    }
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i]; m.life -= dt; m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.life <= 0) { meteors[i] = meteors[meteors.length - 1]; meteors.pop(); }
    }
  }

  // 离屏瓦片缓存：将手绘主题每帧 ~650 次重复砖墙/地板 fillRect 合并为单次 drawImage blit
  const tileCache = new Map();
  function getTile(key, w, h, drawFn) {
    if (!g || typeof g.drawImage !== 'function') return null;
    let cv = tileCache.get(key);
    if (cv !== undefined) return cv;
    try {
      cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h)
        : (typeof document !== 'undefined' && document.createElement ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : null);
      const oc = cv && cv.getContext && cv.getContext('2d');
      if (!oc) { tileCache.set(key, null); return null; }
      if (tileCache.size >= 64) tileCache.clear();
      const prev = g; g = oc;
      try { drawFn(); } finally { g = prev; }
      tileCache.set(key, cv);
      return cv;
    } catch (_) {
      tileCache.set(key, null);
      return null;
    }
  }

  // 共用绘制原语（提供给所有主题调用）
  function drawBrickWall(x, y, w, h, base, seam, shade) {
    const offY = ((y / 10) | 0) % 2;
    const tile = getTile(`bw:${w}:${h}:${offY}:${base}:${seam}:${shade}`, w, h, () => {
      R(0, 0, w, h, base); R(0, 0, w, 10, shade);
      for (let ry = 14; ry < h - 22; ry += 10) {
        R(0, ry, w, 1, seam);
        const off = (((y + ry) / 10) | 0) % 2 ? 9 : 0;
        for (let rx = off; rx < w; rx += 18) R(rx, ry, 1, 10, seam);
      }
    });
    if (tile) { g.drawImage(tile, x | 0, y | 0); return; }
    R(x, y, w, h, base); R(x, y, w, 10, shade);
    for (let ry = y + 14; ry < y + h - 22; ry += 10) {
      R(x, ry, w, 1, seam);
      const off = ((ry / 10) | 0) % 2 ? 9 : 0;
      for (let rx = x + off; rx < x + w; rx += 18) R(rx, ry, 1, 10, seam);
    }
  }
  function drawFloor(s, a, b, trim) {
    const fy = s.y + 132;
    const tile = getTile(`fl:${s.w}:${a}:${b}:${trim}`, s.w, 28, () => {
      R(0, 0, s.w, 28, a); R(0, 0, s.w, 3, trim);
      for (let px = 8; px < s.w; px += 20) R(px, 4, 1, 24, b);
      R(0, 14, s.w, 1, b); R(0, 9, s.w, 11, '#ffffff0e');
    });
    if (tile) { g.drawImage(tile, s.x | 0, fy | 0); return; }
    R(s.x, fy, s.w, 28, a); R(s.x, fy, s.w, 3, trim);
    for (let px = s.x + 8; px < s.x + s.w; px += 20) R(px, fy + 4, 1, 24, b);
    R(s.x, fy + 14, s.w, 1, b); R(s.x, fy + 9, s.w, 11, '#ffffff0e');
  }
  function drawLamp(x, y, t, active, col) {
    R(x, y, 2, 10, P.dk); R(x - 5, y + 10, 12, 4, P.dk2); R(x - 3, y + 14, 8, 2, active ? col : '#4a5066');
    if (active) { g.globalAlpha = 0.08 + 0.04 * Math.sin(t * 4); R(x - 24, y + 16, 50, 70, col); g.globalAlpha = 1; }
  }
  function drawAlert(px, y) { R(px - 4, y, 8, 10, P.rd); R(px - 1, y + 2, 2, 4, P.wh); R(px - 1, y + 7, 2, 2, P.wh); }
  function drawHourglass(x, y, t) {
    R(x, y, 8, 2, P.br3); R(x, y + 10, 8, 2, P.br3);
    R(x + 1, y + 2, 6, 3, P.lg); R(x + 2, y + 5, 4, 2, P.lg); R(x + 1, y + 7, 6, 3, P.lg);
    const drop = Math.floor(t * 6) % 3;
    R(x + 2, y + 3, 4, 2, P.ye); R(x + 3, y + 5 + drop, 2, 2, P.or); R(x + 2, y + 8, 4, 2, P.ye);
  }
  function drawWaitSign(x, y, kind, t, themeMode) {
    const blink = Math.floor(t * 5) % 2;
    R(x + 10, y - 2, 2, 12, P.br3);
    if (kind === 'question') {
      R(x + 5, y - 12, 12, 10, blink ? P.cy : P.bl);
      R(x + 8, y - 10, 5, 2, P.k); R(x + 11, y - 8, 2, 2, P.k); R(x + 9, y - 7, 2, 2, P.k); R(x + 9, y - 4, 2, 1, P.k);
    } else if (themeMode === 'kitchen') {
      // 后厨专属：金色服务铃「叮！」
      R(x + 5, y - 8, 12, 6, blink ? P.ye : P.or); R(x + 8, y - 10, 6, 2, P.wh); R(x + 4, y - 2, 14, 2, P.dk);
    } else if (themeMode === 'fantasy') {
      // 公会专属：御批金圣旨
      R(x + 4, y - 11, 14, 9, blink ? P.ye : P.pe); R(x + 4, y - 11, 2, 9, P.rd); R(x + 16, y - 11, 2, 9, P.rd); R(x + 10, y - 8, 2, 4, P.rd);
    } else {
      R(x + 5, y - 11, 12, 9, blink ? P.ye : P.or); R(x + 10, y - 9, 2, 4, P.k); R(x + 10, y - 4, 2, 1, P.k);
    }
  }
  function drawDizzy(px, y, t) {
    for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; R(px + Math.cos(a) * 8 - 1, y - 6 + Math.sin(a) * 2, 2, 2, P.ye); }
  }
  function drawZzz(px, y, t, born) {
    const z = (t + born / 1000) % 2;
    R(px + 8 + z * 4, y - 2 - z * 8, 4, 1, P.wh); R(px + 10 + z * 4, y - 1 - z * 8, 2, 1, P.wh); R(px + 8 + z * 4, y - z * 8, 4, 1, P.wh);
  }
  function drawTether(p, c, t) {
    const isErr = !!(c.stalled || c.alert > 0), isWait = !!c.waitingFor, isRet = !!c.returning;
    const col = isErr ? P.rd : isWait ? P.ye : isRet ? P.gr : P.cy;
    const x0 = p.x, y0 = p.y - 10, x1 = c.x, y1 = c.y - 10;
    g.save(); g.strokeStyle = col; g.globalAlpha = (isErr || isWait) ? 0.85 : 0.65; g.lineWidth = isErr ? 1.5 : 1;
    if (typeof g.setLineDash === 'function') { g.setLineDash([4, 4]); g.lineDashOffset = (isRet ? 1 : -1) * (t * 32); }
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore();
    const u = isRet ? (1 - ((t * 0.85) % 1)) : ((t * 0.7 + (c.born % 997) / 997) % 1);
    R(x0 + (x1 - x0) * u - 1, y0 + (y1 - y0) * u - 1, 2, 2, col);
  }
  function drawPackets(packets, sessions) {
    if (!packets || !packets.length) return;
    for (let i = 0; i < packets.length; i++) {
      const pk = packets[i], a = sessions.get(pk.fromId) || pk.fromPos, b = sessions.get(pk.toId) || pk.toPos;
      if (!a || !b) continue;
      const u = Math.max(0, Math.min(1, pk.age / (pk.dur || 0.9)));
      const arc = Math.sin(u * Math.PI) * 11;
      const px = a.x + (b.x - a.x) * u, py = (a.y - 10) + ((b.y - 10) - (a.y - 10)) * u - arc;
      const col = pk.kind === 'result' ? (pk.ok === false ? P.rd : P.gr) : P.cy;
      g.globalAlpha = 0.28; R(px - 4, py - 4, 9, 9, col); g.globalAlpha = 1;
      R(px - 2, py - 2, 5, 5, col); R(px - 1, py - 1, 3, 3, P.wh);
    }
  }
  function drawMascotAccessory(cat, acc, t) {
    if (!acc || acc === 'none') return;
    const x = Math.round(cat.x), y = Math.round(cat.y), d = cat.dir >= 0 ? 1 : -1;
    const hx = x + d * 4, hy = y - 11;
    if (acc === 'shades') {
      R(hx - 3, hy + 2, 7, 2, '#111111'); R(hx - 2, hy + 2, 2, 1, P.cy); R(hx + 2, hy + 2, 2, 1, P.cy);
    } else if (acc === 'headphones') {
      R(hx - 4, hy - 2, 8, 2, P.bl); R(hx - 5, hy, 2, 4, P.pk); R(hx + 3, hy, 2, 4, P.pk);
    } else if (acc === 'crown') {
      R(hx - 3, hy - 3, 7, 2, P.ye); R(hx - 3, hy - 5, 1, 2, P.ye); R(hx, hy - 5, 1, 2, P.ye); R(hx + 3, hy - 5, 1, 2, P.ye); R(hx, hy - 3, 1, 1, P.rd);
    } else if (acc === 'scarf') {
      R(hx - 3, hy + 5, 7, 2, P.rd); R(hx - d * 2, hy + 7, 2, 3 + (Math.floor(t * 4) % 2), P.rd);
    } else if (acc === 'halo') {
      const fy = hy - 5 + Math.round(Math.sin(t * 4) * 1);
      R(hx - 3, fy, 7, 1, P.ye); R(hx - 4, fy + 1, 1, 1, P.ye); R(hx + 4, fy + 1, 1, 1, P.ye); R(hx - 3, fy + 2, 7, 1, P.ye);
    }
  }
  function drawTrail(s) {
    if (!s.trail || s.trail.length < 2) return;
    g.save(); g.strokeStyle = s.color; g.globalAlpha = 0.35; g.lineWidth = 2;
    g.beginPath(); s.trail.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke(); g.restore();
  }

  // ==================== 简易事件总线（雷声、天气切换等通知给音效/成就模块） ====================
  const listeners = {};
  function on(evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); }
  function emit(evt, d) { (listeners[evt] || []).forEach(f => { try { f(d); } catch (_) {} }); }

  // ==================== 天气原语（雨 / 色调 / 闪电 / 彩虹） ====================
  const DEFAULT_OUTDOOR = [
    { x: MX, y: TOP_Y + RH, w: W - MX * 2, h: BOT_Y - TOP_Y - RH },
  ];
  const lightning = { flash: 0, next: 3, x: 0, seed: 0 };
  function rain(rect, n, t, col, spd = 170, slant = -0.25, len = 5) {
    if (n <= 0) return;
    g.save(); g.beginPath(); g.rect(rect.x, rect.y, rect.w, rect.h); g.clip();
    for (let i = 0; i < n; i++) {
      const x0 = rect.x + hash(i * 3.1 + 7) * (rect.w + 40);
      const y = rect.y + ((t * spd * (0.8 + hash(i + 9) * 0.4) + hash(i * 1.7) * rect.h) % rect.h);
      R(x0 + (y - rect.y) * slant, y, 1, len, col);
    }
    g.restore();
  }
  function tint(col, a) { if (a <= 0.003) return; g.globalAlpha = Math.min(1, a); R(0, 0, W, H, col); g.globalAlpha = 1; }
  function bolt(x, y0, y1, seed, col = P.wh) {
    let cx = x;
    for (let y = y0; y < y1; y += 6) { const nx = cx + (hash(seed + y) - 0.5) * 12; R(Math.min(cx, nx), y, Math.abs(nx - cx) + 2, 6, col); cx = nx; }
  }
  function rainbow(cx, cy, r, a) {
    if (a <= 0.01) return;
    const cols = [P.rd, P.or, P.ye, P.gr, P.bl, '#8b5cf6'];
    g.save(); g.globalAlpha = Math.min(1, a); g.lineWidth = 3;
    cols.forEach((c, i) => { g.strokeStyle = c; g.beginPath(); g.arc(cx, cy, r - i * 3, Math.PI, 0); g.stroke(); });
    g.restore();
  }
  function updateLightning(dt, storm) {
    if (lightning.flash > 0) lightning.flash = Math.max(0, lightning.flash - dt * 2.4);
    if (storm < 0.55 || (curTheme && curTheme.noThunder)) { lightning.next = Math.max(lightning.next, 1.5); return; }
    lightning.next -= dt;
    if (lightning.next <= 0) {
      lightning.flash = 0.45; lightning.next = 2.6 + Math.random() * 4.2;
      lightning.x = STAGES[7].x + 24 + Math.random() * 108; lightning.seed = Math.random() * 1000;
      emit('thunder', { theme: curTheme && curTheme.id });
    }
  }
  // 默认天气：夜空乌云 + 室外下雨 + 雷暴闪电 + 雨后彩虹（主题可通过 drawWeather 覆写）
  function drawWeatherDefault(w, t) {
    const kb = w.k.busy, ks = w.k.storm, camp = STAGES[7];
    const out = (curTheme && curTheme.outdoor) || [{ x: camp.x, y: camp.y, w: camp.w, h: 132 }, ...DEFAULT_OUTDOOR];
    if (kb > 0.02) {
      g.globalAlpha = Math.min(0.75, 0.4 * kb + 0.35 * ks);
      for (let i = 0; i < 5; i++) R(camp.x + 4 + i * 30 + Math.sin(t * 0.4 + i) * 5, camp.y + 16 + (i % 2) * 8, 34, 10, ks > 0.4 ? '#262a3d' : '#3b4466');
      g.globalAlpha = 1;
      out.forEach(r => rain(r, Math.round(8 * kb + 46 * ks), t, ks > 0.4 ? '#b8d4ffaa' : '#9fc4ff77', 170 + ks * 110, -0.25 - ks * 0.25));
    }
    tint('#05081a', 0.18 * ks);
    if (lightning.flash > 0) { bolt(lightning.x, camp.y + 14, camp.y + 96, lightning.seed); tint('#ffffff', lightning.flash * 0.6); }
    if (w.rainbow > 0) rainbow(camp.x + 78, camp.y + 104, 62, w.rainbow * 0.75);
  }
  // 默认社交动作：头顶迸出击掌火花（主题可通过 drawMeet 覆写为碰杯/递酱油/太空击掌）
  function drawMeetDefault(m, t) {
    const p = m.age / m.dur, y = Math.round(m.y - 30 - p * 6), x = Math.round(m.x);
    const c = Math.floor(t * 12) % 2 ? P.ye : P.wh;
    if (m.kind === 'salute') { R(x - 1, y - 2, 2, 6, P.ye); R(x - 3, y, 6, 2, P.ye); return; }
    R(x - 1, y - 5, 2, 11, c); R(x - 5, y - 1, 11, 2, c); R(x - 1, y - 1, 2, 2, P.wh);
    R(x - 5, y - 5, 2, 2, P.or); R(x + 4, y - 5, 2, 2, P.or); R(x - 5, y + 4, 2, 2, P.or); R(x + 4, y + 4, 2, 2, P.or);
  }

  // 提供给外部主题包的绘图工具箱
  const api = {
    W, H, RW, RH, MX, TOP_Y, BOT_Y, WALK_TOP, WALK_BOT, X_LADDER, X_TUBE, P, STAGES,
    hash, R, spawn, firework, burst, addMeteor, boostSpecial,
    drawBrickWall, drawFloor, drawLamp, drawAlert, drawHourglass, drawWaitSign, drawDizzy, drawZzz,
    rain, tint, bolt, rainbow, drawWeatherDefault, drawMeetDefault, emit,
    lightning: () => lightning,
    ctx: () => g,
    ctxGauge: () => ctxGauge,
    special: () => specialFX,
    meteors: () => meteors,
  };

  // ==================== 主题注册表 ====================
  const THEMES = {};
  let curTheme = null;
  function syncStagesLocale() {
    if (!curTheme) return;
    const meta = I18n.themeMeta(curTheme);
    STAGES.forEach((s, i) => {
      s.name = I18n.stageName(i);
      s.place = meta.places[i] || curTheme.places[i];
      s.desc = meta.descs[i] || curTheme.descs[i];
    });
  }
  I18n.onChange(syncStagesLocale);
  function registerTheme(def) {
    THEMES[def.id] = def;
    if (!curTheme) setTheme(def.id);
  }
  function setTheme(id) {
    if (!THEMES[id]) return curTheme;
    curTheme = THEMES[id];
    syncStagesLocale();
    return curTheme;
  }

  // ==================== 主题 1：🌙 深夜蒸汽工坊（经典） ====================
  function drawWindowNight(x, y, w, h, t, seed) {
    R(x - 2, y - 2, w + 4, h + 4, P.br2); R(x, y, w, h, '#0d1530');
    for (let i = 0; i < 6; i++) R(x + 3 + hash(seed + i * 3) * (w - 6), y + 3 + hash(seed + i * 7) * (h - 10), 1, 1, Math.sin(t * 2.5 + i * 2) > 0.3 ? P.wh : '#7a8ec2');
    R(x + 2, y + h - 8, 6, 8, '#162042'); R(x + 10, y + h - 12, 8, 12, '#162042'); R(x + 20, y + h - 6, 7, 6, '#162042');
    R(x + 12, y + h - 9, 2, 2, '#ffec2788'); R(x + 4, y + h - 5, 2, 2, '#ffec2766');
    R(x + (w >> 1), y, 2, h, P.br2); R(x, y + (h >> 1), w, 2, P.br2);
  }

  registerTheme({
    id: 'workshop', label: '🌙 深夜工坊',
    places: ['收件驿站', '安检闸门', '资料馆', '思考反应堆', '蒸汽工坊', '活字印刷台', '金库档案室', '星空营地'],
    descs: [
      '编辑消息、粘贴链接或 @ 引用；点墙上公告牌看今日战报',
      '领取收件箱消息、校验格式、展开引用并启动新轮次',
      '拼装系统提示、历史、记忆与工具定义；水位过高触发液压机压缩',
      '向模型发请求并流式生成 Token；限流时小人抄扳手抢修',
      '按工具分台作业（终端/蓝图/铁砧/雷达/子代理门）',
      '生成最终答复并排版渲染为对话气泡、代码与链接',
      '结束轮次、刷新会话日志、落盘记忆与用量统计',
      '空闲营地：喝咖啡、烤棉花糖；点篝火添柴、点橡皮鸭、点夜空许愿流星',
    ],
    mascot: { name: '🐱 橘猫', kbMsg: '🐾 猫踩键盘了!', petMsgs: ['♥ 呼噜呼噜~', '♥ 喵！再撸一下', '🐾 别看代码了撸我'], sound: 'meow' },
    quips: {
      loop: ['🌀 改一行，挂三个', '🌀 再试最后一次…', '🌀 先加个 console.log', '🌀 在我机器上能跑'],
      retry: ['🔧 敲两下就好了', '⚡ 429 排队喝茶中'],
      compact: ['🗜 忘掉不重要的事…', '🗜 把 80k 压成金豆'],
      abort: ['🛑 好好好我停了！', '🛑 收到，紧急刹车！'],
      poke: ['👀 干嘛？在写了！', '🫡 马上好别催', '☕ 别戳，书要掉了'],
      done: ['🎉 LGTM! 收工', '🎉 全绿通过！'],
      wait: ['✋ 等人类点允许…', '⏳ 人类还在吗？'],
      idleA: '☕ 待机喝咖啡', idleB: '🍡 营地烤棉花糖',
      subDeliver: '📦 送快递给老板!', subRecv: '👍 收到包裹！',
      meet: [['👊 碰拳！', '👊 冲！'], ['🙌 击掌！', '✋ 今天也要全绿'], ['👋 嗨老哥', '☕ 一会儿喝咖啡？'], ['🔧 借个扳手', '🔧 拿去别弄丢']],
      meet429: [['😵 你也 429 啦？', '🫠 排队喝茶中…'], ['⚡ 又被限流了', '🤝 同是天涯打工人']],
      chat: [['🍡 棉花糖烤焦了', '😂 焦的才好吃'], ['🌠 刚才有流星！', '🙏 许愿不加班'], ['🦆 鸭子说你代码有 bug', '🦆 嘎？']],
      salute: ['🫡 老板我出发了！', '🫡 保证完成任务！'],
    },
    weatherNames: { calm: '🌙 静谧星夜', busy: '🌧 夜雨绵绵', storm: '⛈ 雷暴赶工', rainbow: '🌈 雨后彩虹' },
    bgm: { bpm: 84, lead: 'triangle', bass: 'sine', root: 57, scale: [0, 3, 5, 7, 10],
      melody: [4, null, 3, null, 2, null, 3, 4, 5, null, 4, null, 2, null, null, null, 2, null, 3, 4, 3, null, 2, 1, 0, null, 1, null, 2, null, null, null],
      bassLine: [0, -2, -3, -1] },
    hotspots: [
      { id: 'board', x: STAGES[0].x + 54, y: STAGES[0].y + 30, w: 38, h: 30, report: true },
      { id: 'fire',  x: STAGES[7].x + 106, y: STAGES[7].y + 102, w: 34, h: 34,
        hit() { boostSpecial(3.2); burst(STAGES[7].x + 122, STAGES[7].y + 114, P.or, 14, 20); return '<b>🔥 篝火</b>添了根柴火！棉花糖烤得更香了。'; } },
      { id: 'duck',  x: STAGES[7].x + 92, y: STAGES[7].y + 122, w: 14, h: 14, sound: 'quack',
        hit() { burst(STAGES[7].x + 99, STAGES[7].y + 122, P.ye, 6, 40); return '<b>🦆 橡皮鸭调试法</b>嘎！把 Bug 一行行讲给鸭子听，讲完就懂了。'; } },
      { id: 'sky',   x: STAGES[7].x + 6, y: STAGES[7].y + 18, w: 144, h: 72,
        hit(p) { addMeteor(p.x, p.y); return '<b>🌠 许愿流星</b>流星划过星空——保佑下一轮测试一把全绿！'; } },
    ],
    scenes: {
      input(s, t, a) {
        drawBrickWall(s.x, s.y, s.w, 132, '#222e4f', '#1a2440', '#161e36'); drawFloor(s, '#4c382a', '#3d2c20', '#694e3a');
        drawWindowNight(s.x + 104, s.y + 30, 34, 34, t, 11); drawLamp(s.x + 76, s.y, t, a, P.ye);
        R(s.x + 56, s.y + 32, 34, 26, P.br2); R(s.x + 58, s.y + 34, 30, 22, '#996644');
        R(s.x + 61, s.y + 37, 10, 8, P.wh); R(s.x + 74, s.y + 38, 11, 7, P.ye); R(s.x + 63, s.y + 47, 16, 6, P.cy);
        R(s.x + 65, s.y + 38, 2, 2, Math.floor(t * 2) % 2 ? P.rd : P.or);
        R(s.x + 56, s.y + 92, 6, 40, P.br2); R(s.x + 44, s.y + 74, 30, 20, P.rd); R(s.x + 44, s.y + 74, 30, 4, '#ff4c7e');
        R(s.x + 48, s.y + 82, 16, 4, P.k); R(s.x + 74, s.y + 78, 8, 3, P.ye);
        R(s.x + 88, s.y + 102, 56, 30, P.br); R(s.x + 86, s.y + 98, 60, 5, P.br3); R(s.x + 92, s.y + 108, 48, 24, P.br2);
        R(s.x + 100, s.y + 74, 32, 22, P.dk); R(s.x + 103, s.y + 77, 26, 15, '#12263a');
        R(s.x + 105, s.y + 80, 12, 3, P.cy); R(s.x + 105, s.y + 85, 18, 2, P.lg);
        if (Math.floor(t * 4) % 2) R(s.x + 124, s.y + 85, 2, 3, P.gr);
        R(s.x + 108, s.y + 96, 16, 2, P.lg);
        R(s.x + 134, s.y + 92, 6, 6, P.wh); R(s.x + 140, s.y + 93, 2, 3, P.wh);
        if (Math.random() < 0.06) spawn(s.x + 137, s.y + 90, 0, -10, '#ffffff66', 0.6, 1);
        R(s.x + 136, s.y + 120, 12, 12, P.br); R(s.x + 134, s.y + 118, 16, 3, P.br3);
        R(s.x + 137, s.y + 108, 10, 10, P.dg); R(s.x + 139, s.y + 104, 6, 6, P.gr2);
        if (a) { const p = (t * 1.1) % 1, ex = s.x + 122 - p * 68, ey = s.y + 62 - Math.sin(p * Math.PI) * 24 + p * 16;
          R(ex, ey, 12, 8, P.wh); R(ex, ey, 12, 2, P.lg); R(ex + 4, ey + 3, 4, 2, P.rd); }
      },
      prep(s, t, a) {
        drawBrickWall(s.x, s.y, s.w, 132, '#202b44', '#182138', '#141b2e'); drawFloor(s, '#384252', '#2b3342', '#526075');
        for (let i = 0; i < 6; i++) R(s.x + 42 + i * 12, s.y + 135, 6, 4, i % 2 ? P.ye : P.k2);
        R(s.x + 36, s.y + 38, 12, 96, P.lg); R(s.x + 40, s.y + 38, 4, 96, P.wh);
        R(s.x + 108, s.y + 38, 12, 96, P.lg); R(s.x + 112, s.y + 38, 4, 96, P.wh);
        R(s.x + 30, s.y + 26, 96, 16, P.dk); R(s.x + 34, s.y + 30, 88, 8, P.k2);
        for (let i = 0; i < 5; i++) R(s.x + 50 + i * 12, s.y + 32, 8, 4, a ? ((Math.floor(t * 7) % 5) === i ? P.gr : P.dg) : '#2a3345');
        R(s.x + 124, s.y + 68, 26, 36, P.dk); R(s.x + 127, s.y + 72, 20, 18, '#0c1e26');
        R(s.x + 129, s.y + 75, 10, 2, P.gr); R(s.x + 129, s.y + 79, 14, 2, P.cy); R(s.x + 129, s.y + 83, 8, 2, a ? P.ye : P.dk);
        if (a) { const ly = s.y + 46 + ((Math.sin(t * 5.5) + 1) / 2) * 80; R(s.x + 48, ly, 60, 2, P.gr);
          g.globalAlpha = 0.16; R(s.x + 48, ly - 5, 60, 12, P.gr); g.globalAlpha = 1; }
      },
      context(s, t, a) {
        drawBrickWall(s.x, s.y, s.w, 132, '#2d233c', '#221a30', '#1b1426'); drawFloor(s, '#584030', '#453123', '#7a5a42');
        drawLamp(s.x + 46, s.y, t, a, P.or);
        R(s.x + 10, s.y + 24, 78, 108, P.br2); R(s.x + 13, s.y + 27, 72, 102, '#1d1526');
        const cols = [P.rd, P.bl, P.ye, P.gr, P.pk, P.or, P.cy, P.lg];
        for (let sh = 0; sh < 4; sh++) { const sy = s.y + 48 + sh * 24; R(s.x + 13, sy, 72, 3, P.br);
          for (let b = 0; b < 11; b++) { const bh = 12 + Math.floor(hash(sh * 13 + b) * 7);
            R(s.x + 15 + b * 6, sy - bh, 5, bh, cols[Math.floor(hash(sh * 7 + b * 3) * cols.length)]); } }
        const compacting = s.flag.compact > 0, fillH = Math.round((ctxGauge / 100) * 60);
        R(s.x + 92, s.y + 40, 5, 64, P.k2); R(s.x + 93, s.y + 102 - fillH, 3, fillH, ctxGauge > 80 ? P.rd : ctxGauge > 60 ? P.or : P.cy);
        R(s.x + 100, s.y + 114, 46, 18, P.dk); R(s.x + 102, s.y + 110, 42, 4, P.lg);
        const count = compacting ? 2 : Math.max(2, Math.min(8, Math.round(ctxGauge / 13)));
        for (let i = 0; i < count; i++) R(s.x + 106, s.y + 104 - i * 6, 32, 5, compacting ? P.ye : cols[i % cols.length]);
        R(s.x + 118, s.y + 12, 10, 14, P.dk);
        const pressY = compacting ? s.y + 62 + ((Math.sin(t * 9) + 1) / 2) * 26 : s.y + 34;
        R(s.x + 121, s.y + 26, 4, pressY - s.y - 26, P.lg); R(s.x + 100, pressY, 46, 10, compacting ? P.or : P.dk);
        if (compacting && Math.random() < 0.55) spawn(s.x + 102 + Math.random() * 42, pressY + 10, (Math.random() - 0.5) * 44, -18, P.wh, 0.65, 3);
        else if (a) { const p = (t * 1.4) % 1; R(s.x + 62 + p * 54, s.y + 58 + p * 34 - Math.sin(p * Math.PI) * 26, 8, 6, P.ye); }
      },
      infer(s, t, a) {
        drawBrickWall(s.x, s.y, s.w, 132, '#13203d', '#0f1a33', '#0b1326'); drawFloor(s, '#293044', '#1f2536', '#414d6e');
        const retry = !!s.flag.retry;
        R(s.x + 14, s.y + 24, 4, 108, P.dk2); R(s.x + 108, s.y + 24, 4, 108, P.dk2);
        if (a || retry) { const pulse = (t * 60) % 100; R(s.x + 15, s.y + 128 - pulse, 2, 10, retry ? P.or : P.cy); R(s.x + 109, s.y + 26 + pulse, 2, 10, retry ? P.or : P.cy); }
        R(s.x + 28, s.y + 114, 68, 18, P.dk2); R(s.x + 34, s.y + 108, 56, 6, P.dk); R(s.x + 42, s.y + 104, 40, 4, a ? P.cy : P.lg);
        const cx = s.x + 62, cy = s.y + 62 + Math.round(Math.sin(t * (a ? 5 : 2)) * 4);
        const core = retry ? (Math.floor(t * 10) % 2 ? P.rd : P.ye) : (a ? P.cy : P.bl2), mid = retry ? P.or : (a ? P.bl : '#1c4478');
        if (a || retry) { g.globalAlpha = 0.16; R(cx - 32, cy - 30, 64, 60, retry ? P.or : P.bl); g.globalAlpha = 1; }
        for (let i = 0; i < 20; i++) { const hw = i < 10 ? (i + 1) * 2 : (20 - i) * 2; R(cx - hw, cy - 20 + i * 2, hw * 2, 2, i > 4 && i < 15 ? mid : core); }
        R(cx - 5, cy - 12, 3, 10, P.wh);
        for (let i = 0; i < 3; i++) { const an = t * (a ? 3.2 : 0.8) + i * 2.1; R(cx + Math.cos(an) * 26 - 1, cy + Math.sin(an) * 9 - 1, 3, 3, retry ? P.ye : P.wh); }
        if (a && Math.random() < 0.4) spawn(cx + (Math.random() - 0.5) * 34, cy - 16, (Math.random() - 0.5) * 14, -30, P.cy, 0.9, 2);
        if (retry && Math.random() < 0.5) spawn(cx + (Math.random() - 0.5) * 22, cy - 10, (Math.random() - 0.5) * 34, -28, P.dk, 0.85, 3);
        R(s.x + 114, s.y + 42, 10, 8, retry ? (Math.floor(t * 10) % 2 ? P.rd : P.ye) : P.dk2);
      },
      tools(s, t, a) {
        drawBrickWall(s.x, s.y, s.w, 132, '#2b202b', '#211822', '#19111a'); drawFloor(s, '#4d3528', '#3c281d', '#6e4d3a');
        const gx = s.x + 24, gy = s.y + 42, ang = a ? t * 2.5 : t * 0.3;
        R(gx - 10, gy - 10, 20, 20, P.gy); R(gx - 4, gy - 4, 8, 8, '#2b202b');
        for (let i = 0; i < 8; i++) { const an = ang + i * Math.PI / 4; R(gx + Math.cos(an) * 12 - 2, gy + Math.sin(an) * 12 - 2, 4, 4, P.gy); }
        R(s.x + 8, s.y + 100, 28, 32, P.dk2); R(s.x + 11, s.y + 78, 22, 22, P.dk); R(s.x + 14, s.y + 81, 16, 14, '#081f14');
        for (let i = 0; i < 3; i++) R(s.x + 16, s.y + 83 + i * 4, a ? 5 + ((Math.floor(t * 5 + i * 3)) % 9) : 7, 2, i ? P.dg : P.gr);
        const portal = s.flag.portal > 0;
        R(s.x + 40, s.y + 74, 20, 58, P.dk2); R(s.x + 43, s.y + 78, 14, 50, portal ? '#1a385c' : '#131624');
        if (portal) { for (let y = 0; y < 46; y += 6) R(s.x + 45, s.y + 80 + ((t * 40 + y) % 46), 10, 2, P.cy); }
        R(s.x + 68, s.y + 114, 26, 8, P.dk); R(s.x + 74, s.y + 122, 14, 10, P.dk2); R(s.x + 65, s.y + 110, 32, 4, P.lg);
        R(s.x + 56, s.y + 38, 34, 24, P.bl2); R(s.x + 59, s.y + 41, 28, 18, '#1c4d8c'); R(s.x + 62, s.y + 45, 18, 2, P.wh); R(s.x + 62, s.y + 51, 12, 2, P.cy);
        R(s.x + 106, s.y + 104, 5, 28, P.dk); R(s.x + 98, s.y + 84, 20, 20, P.lg); R(s.x + 101, s.y + 87, 14, 14, P.dk); R(s.x + 107, s.y + 89, 3, 6, P.or);
        if (s.flag.radar) { g.strokeStyle = P.cy; g.lineWidth = 1; g.beginPath(); g.arc(s.x + 108, s.y + 86, 5 + ((t * 28) % 18), -2.5, -0.5); g.stroke(); }
      },
      output(s, t, a) {
        drawBrickWall(s.x, s.y, s.w, 132, '#1c3144', '#152536', '#101d2b'); drawFloor(s, '#3a4a3c', '#2c3a2e', '#526855');
        drawLamp(s.x + 78, s.y, t, a, P.cy);
        R(s.x + 26, s.y + 76, 68, 56, P.lg); R(s.x + 26, s.y + 76, 68, 5, P.wh); R(s.x + 32, s.y + 86, 56, 10, P.dk2);
        if (a) R(s.x + 38 + ((t * 48) % 40), s.y + 88, 6, 6, P.cy);
        R(s.x + 36, s.y + 106, 8, 6, a ? P.gr : P.dg); R(s.x + 48, s.y + 106, 8, 6, a ? P.ye : P.dk);
        const len = a ? 14 + ((t * 28) % 34) : 16; R(s.x + 94, s.y + 92, len, 24, P.wh);
        for (let i = 4; i < len - 4; i += 6) { R(s.x + 94 + i, s.y + 98, 4, 2, P.dk); R(s.x + 94 + i, s.y + 104, 3, 2, P.bl); }
        if (a) { const fy = Math.round(Math.sin(t * 4) * 3); R(s.x + 96, s.y + 34 + fy, 46, 26, P.wh); R(s.x + 102, s.y + 60 + fy, 6, 6, P.wh); R(s.x + 102, s.y + 42 + fy, 28, 2, P.bl); R(s.x + 102, s.y + 48 + fy, 22, 2, P.dk); }
      },
      persist(s, t, a) {
        drawBrickWall(s.x, s.y, s.w, 132, '#222b3b', '#1a2130', '#141a26'); drawFloor(s, '#3a3b48', '#2d2e3a', '#55576b');
        R(s.x + 16, s.y + 36, 44, 34, P.dk2); R(s.x + 18, s.y + 38, 40, 30, P.k2);
        for (let i = 0; i < 2; i++) { const rx = s.x + 29 + i * 18, ry = s.y + 52, an = a ? t * 6 * (i ? -1 : 1) : 0;
          R(rx - 6, ry - 6, 12, 12, P.lg); R(rx - 3, ry - 3, 6, 6, P.dk2); R(rx + Math.cos(an) * 4 - 1, ry + Math.sin(an) * 4 - 1, 2, 2, P.k); }
        R(s.x + 76, s.y + 34, 62, 98, P.dk);
        for (let i = 0; i < 4; i++) { const open = (a && i === Math.floor(t * 2) % 4) ? 10 : 0;
          R(s.x + 80 - open, s.y + 40 + i * 22, 54, 18, P.gy); R(s.x + 100 - open, s.y + 47 + i * 22, 14, 4, P.wh); }
        R(s.x + 16, s.y + 104, 46, 28, P.dk); R(s.x + 26, s.y + 78, 22, 26, '#1a384a'); R(s.x + 30, s.y + 84, 14, 14, a ? P.ye : P.bl2);
      },
      next(s, t) {
        R(s.x, s.y, s.w, 132, '#0f1734'); R(s.x, s.y + 80, s.w, 52, '#172245');
        for (let i = 0; i < 16; i++) R(s.x + i * 10, s.y + 102 + Math.floor(hash(i + 5) * 18), 16, 30, '#122436');
        for (let i = 0; i < 18; i++) R(s.x + 6 + hash(i * 5 + 3) * (s.w - 12), s.y + 14 + hash(i * 9 + 1) * 76, 1, 1, Math.sin(t * 2 + i) > 0 ? P.wh : '#6b7db3');
        meteors.forEach(m => { R(m.x, m.y, 3, 2, P.wh); R(m.x + 3, m.y - 1, 6, 1, P.cy); });
        R(s.x + 118, s.y + 24, 14, 14, P.ye); R(s.x + 123, s.y + 21, 14, 14, '#0f1734');
        R(s.x, s.y + 132, s.w, 28, '#234a31'); R(s.x, s.y + 132, s.w, 3, '#316b43'); R(s.x, s.y + 141, s.w, 11, '#5d4e3e');
        for (let i = 0; i < 26; i++) R(s.x + 68 - i, s.y + 80 + i * 2, i * 2, 2, (i % 5 === 0) ? P.br3 : P.br);
        R(s.x + 62, s.y + 106, 12, 26, '#1f120b');
        const dx = s.x + 95, dy = s.y + 125; R(dx, dy + 3, 8, 5, P.ye); R(dx + 4, dy, 5, 4, P.ye); R(dx + 9, dy + 2, 2, 2, P.or); R(dx + 6, dy + 1, 1, 1, P.k);
        const boost = specialFX > 0 ? 6 : 0, f = Math.floor(t * (boost ? 14 : 9)) % 3;
        R(s.x + 112, s.y + 128, 22, 5, P.br2); g.globalAlpha = 0.16 + f * 0.04; R(s.x + 94, s.y + 92 - boost, 58, 44 + boost, P.or); g.globalAlpha = 1;
        R(s.x + 115, s.y + 116 - f * 2 - boost, 16, 12 + f * 2 + boost, P.or); R(s.x + 118, s.y + 112 - f * 2 - boost, 10, 12 + boost, P.ye); R(s.x + 121, s.y + 116 - f, 4, 6, P.wh);
        if (Math.random() < (boost ? 0.5 : 0.18)) spawn(s.x + 123 + (Math.random() - 0.5) * 10, s.y + 110 - boost, (Math.random() - 0.5) * 12, -24, P.or, 0.9, 2);
      },
    },
    connectors(t, loopActive, loopWarn) {
      R(MX, TOP_Y + RH, W - MX * 2, BOT_Y - TOP_Y - RH, '#141928'); R(MX, TOP_Y + RH, W - MX * 2, 2, '#2d3756'); R(MX, BOT_Y - 2, W - MX * 2, 2, '#0a0d16');
      R(MX + 44, TOP_Y + RH + 10, W - MX * 2 - 92, 4, '#1d2742');
      for (let i = 0; i < 6; i++) R(MX + 48 + ((t * 40 + i * 92) % (W - MX * 2 - 104)), TOP_Y + RH + 11, 10, 2, '#29adff88');
      for (let c = 1; c <= 3; c++) { const wx = MX + c * RW - 2; R(wx, TOP_Y, 4, 100, '#0f1320'); R(wx, BOT_Y, 4, 100, '#0f1320'); }
      const lx = X_LADDER - 8; R(lx, TOP_Y + 124, 3, WALK_BOT - TOP_Y - 122, P.br3); R(lx + 13, TOP_Y + 124, 3, WALK_BOT - TOP_Y - 122, P.br3);
      for (let ry = TOP_Y + 132; ry < WALK_BOT; ry += 10) R(lx + 3, ry, 10, 3, P.br);
      const tx = X_TUBE - 12, rail = loopWarn && Math.floor(t * 6) % 2 ? P.or : P.cy;
      R(tx - 2, TOP_Y + 106, 28, WALK_BOT - TOP_Y - 102, '#0c1828'); R(tx, TOP_Y + 106, 2, WALK_BOT - TOP_Y - 102, rail); R(tx + 22, TOP_Y + 106, 2, WALK_BOT - TOP_Y - 102, rail);
      g.globalAlpha = loopWarn ? 0.28 : (loopActive ? 0.24 : 0.1); R(tx + 2, TOP_Y + 108, 20, WALK_BOT - TOP_Y - 106, loopWarn ? P.or : P.bl); g.globalAlpha = 1;
      R(tx + 3, TOP_Y + 120 + ((t * 60) % 140), 18, 2, loopActive ? P.ye : '#29adff55');
      R(tx - 16, TOP_Y + RH + 6, 2, 12, loopWarn ? P.or : P.ye); R(tx - 8, TOP_Y + RH + 6, 2, 12, P.cy);
    },
    drawMascot(cat, t) {
      const x = Math.round(cat.x), y = Math.round(cat.y), d = cat.dir, sitting = cat.state !== 'walk';
      R(x - 6, y - 1, 12, 2, '#00000044'); R(x - 5, y - 6, 10, 5, P.or); R(x - 3, y - 6, 2, 2, P.br); R(x + 1, y - 6, 2, 2, P.br);
      const tailX = d > 0 ? x - 7 : x + 5; R(tailX, y - 8 + (Math.sin(t * 5) > 0 ? -1 : 0), 2, 4, P.or); R(tailX + (d > 0 ? -1 : 1), y - 10, 2, 2, P.wh);
      const hx = d > 0 ? x + 2 : x - 7; R(hx, y - 10, 6, 5, P.or); R(hx, y - 12, 2, 2, P.or); R(hx + 4, y - 12, 2, 2, P.or); R(hx + 1, y - 7, 4, 2, P.wh);
      if (cat.state === 'nap') R(hx + 1, y - 9, 4, 1, P.k); else { R(hx + 1, y - 9, 1, 1, P.k); R(hx + 4, y - 9, 1, 1, P.k); }
      const st = !sitting && Math.floor(t * 10) % 2; R(x - 4 + (st ? 1 : 0), y - 1, 2, 1, P.wh); R(x + 2 - (st ? 1 : 0), y - 1, 2, 1, P.wh);
      if (cat.hearts > 0) { const hy = y - 17 - (1.4 - cat.hearts) * 8; R(x - 2, hy, 2, 2, P.pk); R(x + 1, hy, 2, 2, P.pk); R(x - 1, hy + 1, 3, 2, P.rd); }
    },
    drawHat(style, x, y, col) {
      if (style === 0) { R(x - 1, y - 1, 10, 2, col); R(x, y - 3, 8, 2, col); R(x + 6, y - 1, 4, 2, col); }
      else if (style === 1) { R(x - 2, y, 12, 2, col); R(x, y - 2, 8, 2, col); R(x + 2, y - 5, 4, 3, col); R(x + 3, y - 6, 2, 1, P.ye); }
      else if (style === 2) { R(x, y - 2, 8, 2, P.dk); R(x - 2, y + 1, 2, 5, col); R(x + 8, y + 1, 2, 5, col); }
      else if (style === 3) { R(x, y - 2, 8, 3, col); R(x + 1, y - 1, 2, 2, P.cy); R(x + 5, y - 1, 2, 2, P.cy); }
      else if (style === 4) { R(x - 3, y, 14, 2, col); R(x, y - 3, 8, 3, col); R(x, y - 1, 8, 1, P.ye); }
      else { R(x - 1, y, 10, 2, P.ye); R(x, y - 3, 8, 3, P.ye); R(x + 3, y - 4, 2, 1, P.wh); }
    },
    drawProp(s, x, y, t) {
      const st = s.stage, tool = s.tool;
      if (st === 0) { R(x + 9, y + 7, 6, 4, P.wh); R(x + 11, y + 8, 2, 1, P.rd); }
      else if (st === 2) { const n = Math.max(2, Math.min(6, Math.round((s.ctxPct || 30) / 15))), wob = (s.ctxPct || 0) > 72 ? Math.round(Math.sin(t * 14)) : 0;
        for (let i = 0; i < n; i++) R(x + 8 + (i > 2 ? wob : 0), y + 8 - i * 2, 7, 2, [P.rd, P.ye, P.bl, P.gr, P.pk, P.or][i % 6]);
        if ((s.ctxPct || 0) > 72 && Math.floor(t * 6) % 2) R(x - 3, y + 2, 2, 3, P.cy); }
      else if (st === 3) { if (STAGES[3].flag.retry) { const w = Math.sin(t * 16) > 0; R(x + 9, y + (w ? 6 : 0), w ? 8 : 2, w ? 2 : 8, P.lg); } else { R(x + 9, y + 5, 5, 6, P.dk); R(x + 10, y + 6, 3, 4, P.cy); } }
      else if (st === 4) {
        if (tool === 'fs.edit') { const dn = Math.sin(t * 14) > 0; R(x + 9, y + (dn ? 8 : 1), dn ? 8 : 2, dn ? 2 : 8, P.br3); R(x + (dn ? 15 : 7), y + (dn ? 5 : -1), dn ? 4 : 6, dn ? 6 : 4, P.lg);
          if (dn && Math.random() < 0.35) spawn(s.x + 14, s.y - 6, (Math.random() - 0.5) * 45, -30, P.ye, 0.4, 2, 80); }
        else if (tool === 'fs.read' || tool === 'fs.glob') { R(x + 9, y + 6, 3, 4, P.br); R(x + 10, y + 2, 5, 5, P.cy); R(x + 11, y + 3, 3, 3, P.wh); }
        else if (tool === 'bash') R(x + 8, y + 7 + (Math.floor(t * 12) % 2), 4, 2, P.pe);
        else if (tool === 'web.search' || tool === 'web.fetch') { R(x + 10, y + 2, 2, 8, P.lg); R(x + 9, y, 4, 2, P.cy); }
        else if (tool === 'todo.write') { R(x + 9, y + 4, 5, 7, P.br3); R(x + 10, y + 5, 3, 5, P.wh); }
      } else if (st === 5) { R(x + 9, y + 6, 5, 4, P.gr); R(x + 10, y + 4, 3, 2, P.br); }
      else if (st === 6) { R(x + 8, y + 6, 6, 6, P.or); R(x + 9, y + 7, 4, 2, P.ye); }
      else if (st === 7 && s.status === 'idle') {
        if (s.style % 2) { R(x + 9, y + 7, 9, 1, P.br3); R(x + 17, y + 5, 3, 4, P.wh); }
        else { R(x + 9, y + 8, 4, 4, P.wh); if (Math.random() < 0.08) spawn(s.x + 11, s.y - 12, 0, -10, '#ffffff66', 0.7, 1); }
      }
    },
  });

  // 默认角色/子代理绘制（各主题可覆写 drawCharacter / drawSubagent / drawHat / drawProp）
  function drawSubagentDefault(s, t, px, py) {
    const fy = py - 16 + Math.round(Math.sin(t * 7 + s.born) * 2);
    R(px - 1, fy - 5, 2, 4, P.lg); R(px - 2, fy - 7, 4, 2, Math.floor(t * 8) % 2 ? P.cy : s.color);
    R(px - 6, fy, 12, 9, s.color); R(px - 5, fy + 1, 10, 7, P.k2);
    R(px - 4, fy + 3, 3, 2, P.cy); R(px + 1, fy + 3, 3, 2, P.cy);
    R(px - 4, fy + 9, 8, 2, P.lg); R(px - 2, fy + 11, 4, 2 + (Math.floor(t * 14) % 2), P.cy);
    if (s.returning) { R(px - 4, fy + 9, 8, 6, P.or); R(px - 4, fy + 11, 8, 2, P.ye); R(px - 1, fy + 9, 2, 6, P.ye); }
    if (s.alert > 0) drawAlert(px, fy - 14);
  }

  function drawSprite(s, t, isSel, isHov) {
    const child = !!s.parent, walking = s.walking, working = !walking && s.status === 'running';
    const px = Math.round(s.x), py = Math.round(s.y);
    const jump = s.hop > 0 ? Math.round(Math.sin(s.hop * Math.PI * 3) * 6) : 0;
    const bob = (s.mode === 'tube' ? Math.round(Math.sin(t * 10) * 2) : (working ? (Math.floor(t * 6 + s.born) % 2) : 0)) + Math.abs(jump);

    R(px - (child ? 6 : 8), py - 1, child ? 12 : 16, 3, '#00000055');
    if (isSel || isHov) { const col = isSel ? P.ye : P.wh; R(px - 10, py - 2, 20, 4, col); R(px - 8, py - 1, 16, 2, '#00000055'); }

    if (child) {
      if (curTheme.drawSubagent) curTheme.drawSubagent(s, t, px, py);
      else drawSubagentDefault(s, t, px, py);
      return;
    }

    const x = px - 4, y = py - 19 - bob, leg = walking && (Math.floor(t * 10) % 2), climb = s.mode === 'climb';
    if (curTheme.drawBody) curTheme.drawBody(s, x, y, t, leg, climb);
    else {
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
      curTheme.drawHat(s.style, x, y + 2, s.color);
    }

    if (s.meetT > 0 && !climb && !walking) {
      const ax = s.dir > 0 ? x + 9 : x - 3;
      R(ax, y + 2, 2, 8, curTheme.armColor || s.color); R(ax, y, 2, 2, P.pe);
    }

    if (!walking && s.mode !== 'climb' && s.mode !== 'tube') {
      if (s.waitingFor) (curTheme.drawWaitSign || drawWaitSign)(x, y, s.waitingFor, t, curTheme.id);
      else if (s.stalled) { drawHourglass(x + 10, y + 1, t); if (Math.floor(t * 5) % 2) R(x - 3, y + 2, 2, 3, P.cy); }
      else curTheme.drawProp(s, x, y, t);
    }
    if (s.alert > 0) drawAlert(px, y - 12);
    else if (s.loopSteps >= 3 && s.status === 'running') drawDizzy(px, y, t);
    else if ((s.ctxPct || 0) >= 80) {
      const pulse = Math.floor(t * 5) % 2, fill = Math.max(6, Math.min(8, Math.round((s.ctxPct || 80) / 100 * 8)));
      R(px - 5, y - 8, 10, 4, P.k); R(px + 5, y - 7, 1, 2, pulse ? P.rd : P.dk);
      R(px - 4, y - 7, fill, 2, pulse ? P.rd : P.or);
    } else if (s.stage === 7 && !walking && s.status === 'idle' && !(s.meetT > 0)) drawZzz(px, y, t, s.born);
  }

  const CALM_WEATHER = { level: 'calm', k: { busy: 0, storm: 0 }, rainbow: 0 };
  const spriteBuf = [];
  function render(ctx, t, dt, sessions, mascot, selectedId, hoveredId, paused, world) {
    g = ctx;
    const weather = (world && world.weather) || CALM_WEATHER;
    if (!paused) { updateFX(dt); updateLightning(dt, weather.k.storm); }
    R(0, 0, W, H, P.k);

    for (let i = 0; i < 8; i++) { const st = STAGES[i]; st.act = 0; st.flag.portal = 0; st.flag.radar = 0; }
    let loopActive = false, loopWarn = false, maxCtx = 20;
    spriteBuf.length = 0;
    sessions.forEach(s => {
      spriteBuf.push(s);
      if (!s.walking && s.status === 'running') STAGES[s.stage].act++;
      if (s.mode === 'tube') loopActive = true;
      if (s.loopSteps >= 3 && s.status === 'running') loopWarn = true;
      if ((s.ctxPct || 0) > maxCtx) maxCtx = s.ctxPct;
      if (s.stage === 4 && s.tool === 'subagent') STAGES[4].flag.portal = 1;
      if (s.stage === 4 && (s.tool === 'web.search' || s.tool === 'web.fetch')) STAGES[4].flag.radar = 1;
    });
    ctxGauge = Math.max(5, Math.min(100, maxCtx));

    for (let i = 0; i < 8; i++) { const st = STAGES[i]; curTheme.scenes[st.key](st, t, st.act > 0 || (i === 2 && st.flag.compact > 0)); }
    curTheme.connectors(t, loopActive, loopWarn);

    const sel = selectedId && sessions.get(selectedId);
    if (sel) drawTrail(sel);
    for (let i = 0; i < spriteBuf.length; i++) { const s = spriteBuf[i]; if (s.parent) { const p = sessions.get(s.parent); if (p) drawTether(p, s, t); } }
    if (world && world.packets) drawPackets(world.packets, sessions);

    spriteBuf.sort((a, b) => (a.id === selectedId) - (b.id === selectedId) || a.y - b.y);
    for (let i = 0; i < spriteBuf.length; i++) {
      const s = spriteBuf[i];
      g.globalAlpha = (s.fade ?? 1) * (selectedId && s.id !== selectedId && s.parent !== selectedId ? 0.72 : 1);
      drawSprite(s, t, s.id === selectedId, s.id === hoveredId);
      g.globalAlpha = 1;
    }

    if (mascot && curTheme.drawMascot) {
      curTheme.drawMascot(mascot, t);
      if (world && world.mascotAcc) drawMascotAccessory(mascot, world.mascotAcc, t);
    }

    const meets = world && world.meets;
    if (meets) for (let i = 0; i < meets.length; i++) (curTheme.drawMeet || drawMeetDefault)(meets[i], t);
    (curTheme.drawWeather || drawWeatherDefault)(weather, t);

    for (let i = 0; i < particles.length; i++) { const p = particles[i]; g.globalAlpha = Math.max(0, p.life / p.max); R(p.x, p.y, p.size, p.size, p.col); }
    g.globalAlpha = 1;
    if (paused) { g.globalAlpha = 0.28; R(0, 0, W, H, '#000'); g.globalAlpha = 1; }
  }

  return {
    W, H, RW, RH, WALK_TOP, WALK_BOT, X_LADDER, X_TUBE, P, STAGES, TOOL_SPOTS,
    THEMES, registerTheme, setTheme, getTheme: () => curTheme, api, on, emit,
    render, spawn, firework, burst, addMeteor, boostSpecial,
  };
})();
