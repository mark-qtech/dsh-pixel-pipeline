'use strict';
// 趣味扩展：🏆 像素成就 · 🌦 天气指示 · 🎵 8-bit 动态 BGM · ⏪ 一键回放最近一轮 + 导出 GIF（零依赖）
window.PixelFun = (() => {
  const Art = window.PixelArt, Sim = window.PixelSim;
  const I18n = window.PixelI18n, L = (zh, en) => (I18n ? I18n.L(zh, en) : zh);
  const W = Art.W, H = Art.H;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
  };

  // =====================================================================
  // 🏆 像素成就系统（用真实事件解锁，本地持久化）+ 吉祥物装扮解锁
  // =====================================================================
  const ACH = [
    { id: 'first',    icon: '🐣', name: '新手上路',       enName: 'First Turn',      desc: '完成第 1 个轮次',                                  enDesc: 'Complete your first turn' },
    { id: 'survivor', icon: '🩹', name: '死里逃生',       enName: '429 Survivor',    desc: '同一轮撞上 ≥3 次 429 限流，最后仍然跑通',          enDesc: 'Survive ≥3 HTTP 429 retries in one turn' },
    { id: 'hundred',  icon: '🗡', name: '百人斩',         enName: 'Tool Centurion',  desc: '一轮里调用 ≥10 次工具',                            enDesc: 'Call ≥10 tools in a single turn' },
    { id: 'combo',    icon: '⚔️', name: '连招大师',       enName: 'Combo Master',    desc: '单轮调用 ≥5 次工具',                               enDesc: 'Call ≥5 tools in a single turn' },
    { id: 'clean',    icon: '🎯', name: '一把过',         enName: 'Flawless Run',    desc: '一轮 ≥3 次工具，零重试、零审批、零提问',           enDesc: '≥3 tools in one turn with 0 retries or prompts' },
    { id: 'marie',    icon: '🗜', name: '断舍离大师',     enName: 'Context Zen',     desc: '单次上下文压缩省下 ≥50k Token',                    enDesc: 'Save ≥50k tokens in a single compaction' },
    { id: 'token',    icon: '💰', name: '万字长文',       enName: '10k Wordsmith',   desc: '累计生成 10k Token',                               enDesc: 'Stream 10k cumulative tokens' },
    { id: 'nanny',    icon: '🍼', name: '带娃专家',       enName: 'Subagent Wrangler', desc: '同时有 2 个子代理在外奔波',                      enDesc: 'Run ≥2 active subagents concurrently' },
    { id: 'human',    icon: '🫡', name: '人类在环',       enName: 'Human-in-the-Loop', desc: '亲手批准或回答 5 次',                            enDesc: 'Approve or answer 5 prompts manually' },
    { id: 'cpr',      icon: '⏱', name: '起死回生',       enName: 'Session CPR',     desc: '亲手救活一个卡死的会话',                           enDesc: 'Recover a stalled session manually' },
    { id: 'steer',    icon: '📢', name: '握紧方向盘',     enName: 'Hands on Wheel',  desc: '第一次插话纠偏（agent.steer）',                    enDesc: 'Steer a live session with agent.steer' },
    { id: 'storm',    icon: '⛈', name: '风暴骑士',       enName: 'Storm Rider',     desc: '在雷暴天气中完成一轮',                             enDesc: 'Complete a turn during a thunderstorm' },
    { id: 'rainbow',  icon: '🌈', name: '雨过天晴',       enName: 'After the Storm', desc: '熬过一场真实的雷暴，看到彩虹',                     enDesc: 'Weather a live storm and spot a rainbow' },
    { id: 'social',   icon: '🤝', name: '社交达人',       enName: 'Social Butterfly', desc: '目击小人们互动 10 次',                            enDesc: 'Witness 10 sprite social interactions' },
    { id: 'twins',    icon: '🫠', name: '同是天涯打工人', enName: '429 Comrades',    desc: '目击两个小人互相吐槽 429',                         enDesc: 'Witness two sprites commiserate over 429' },
    { id: 'petter',   icon: '🐾', name: '摸鱼达人',       enName: 'Mascot Whisperer', desc: '撸吉祥物 10 次',                                  enDesc: 'Pet the world mascot 10 times' },
    { id: 'egg',      icon: '🥚', name: '彩蛋猎人',       enName: 'Easter Egg Hunter', desc: '发现 5 个不同的场景彩蛋',                        enDesc: 'Discover 5 interactive scene hotspots' },
    { id: 'travel',   icon: '🧳', name: '环球旅行家',     enName: 'World Traveler',  desc: '逛过至少 6 个不同的像素世界',                      enDesc: 'Visit at least 6 different pixel worlds' },
    { id: 'owl',      icon: '🦉', name: '夜猫子',         enName: 'Night Owl',       desc: '凌晨 0–5 点还有会话在跑',                          enDesc: 'Run an active session between 00:00–05:00' },
    { id: 'director', icon: '🎬', name: '名导演',         enName: 'Pixel Director',  desc: '回放一轮或导出一张 GIF',                           enDesc: 'Replay a turn or export a GIF' },
    { id: 'dj',       icon: '🎵', name: 'DJ 上线',        enName: '8-bit DJ',        desc: '打开 8-bit 背景音乐',                              enDesc: 'Turn on the 8-bit procedural BGM' },
  ];
  const MASCOT_ACCS = [
    { id: 'none',       zh: '🐾 原装',   en: '🐾 Classic',    reqZh: '默认解锁',               reqEn: 'Default',                 ok: () => true },
    { id: 'shades',     zh: '😎 墨镜',   en: '😎 Shades',     reqZh: '解锁 ≥1 枚成就',         reqEn: 'Unlock ≥1 achievement',   ok: (c) => c >= 1 },
    { id: 'headphones', zh: '🎧 耳机',   en: '🎧 Headphones', reqZh: '解锁「DJ 上线」或 ≥3 枚', reqEn: '8-bit DJ or ≥3 ach.',     ok: (c, u) => !!(u.dj || c >= 3) },
    { id: 'crown',      zh: '👑 皇冠',   en: '👑 Crown',      reqZh: '解锁 ≥5 枚成就',         reqEn: 'Unlock ≥5 achievements',  ok: (c) => c >= 5 },
    { id: 'scarf',      zh: '🧣 红围巾', en: '🧣 Scarf',      reqZh: '死里逃生/风暴骑士 或 ≥8', reqEn: 'Survivor/Storm or ≥8',   ok: (c, u) => !!(u.survivor || u.storm || c >= 8) },
    { id: 'halo',       zh: '✨ 金光环', en: '✨ Halo',       reqZh: '解锁 ≥10 枚成就',        reqEn: 'Unlock ≥10 achievements', ok: (c) => c >= 10 },
  ];
  const ACC_KEY = 'dsh_pixel_world_mascot_acc';
  const unlocked = store.get('dsh_pixel_world_ach', null) || store.get('dsh_pixel_ach', {});
  const prog = store.get('dsh_pixel_world_ach_prog', null) || store.get('dsh_pixel_ach_prog', { human: 0, meets: 0, eggs: [], themes: [], pets: 0 });
  let mascotAcc = store.get(ACC_KEY, 'none') || 'none';
  const saveProg = () => store.set('dsh_pixel_world_ach_prog', prog);
  const achCount = () => ACH.filter(a => unlocked[a.id]).length;
  const isAccUnlocked = (id) => {
    const def = MASCOT_ACCS.find(x => x.id === id);
    return def ? def.ok(achCount(), unlocked) : false;
  };
  function getMascotAcc() {
    return isAccUnlocked(mascotAcc) ? mascotAcc : 'none';
  }
  function setMascotAcc(id) {
    if (!isAccUnlocked(id)) return false;
    mascotAcc = id; store.set(ACC_KEY, id);
    return true;
  }
  const queue = [];
  let bannerBusy = false;
  const achTitle = a => L(a.name, a.enName || a.name);
  const achDesc = a => L(a.desc, a.enDesc || a.desc);

  function unlock(id) {
    if (unlocked[id]) return;
    const a = ACH.find(x => x.id === id); if (!a) return;
    unlocked[id] = Date.now(); store.set('dsh_pixel_world_ach', unlocked);
    queue.push(a); showNextBanner(); refreshAchBtn();
  }
  function showNextBanner() {
    if (bannerBusy || !queue.length) return;
    const a = queue.shift(), el = $('achBanner');
    bannerBusy = true;
    el.innerHTML = `<i>${a.icon}</i><div><small>${L('🏆 成就解锁！', '🏆 Achievement Unlocked!')}</small><b>${esc(achTitle(a))}</b><span>${esc(achDesc(a))}</span></div>`;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    Art.firework(W / 2 - 90, 60); Art.firework(W / 2 + 90, 60);
    Sim.sfx.play('achieve');
    setTimeout(() => { el.classList.remove('show'); setTimeout(() => { bannerBusy = false; showNextBanner(); }, 450); }, 3400);
  }
  function refreshAchBtn() {
    const btn = $('btnAch'); if (!btn) return;
    btn.textContent = `🏆 ${achCount()}/${ACH.length}`;
  }
  function openAch() {
    const n = achCount(), curAcc = getMascotAcc();
    const accStrip = `<div style="margin:0 0 10px;padding:7px 9px;background:#0e1326;border:1px solid var(--bd);border-radius:4px">
      <div style="font-size:11px;color:var(--mut);margin-bottom:6px">${L('🐾 常驻吉祥物像素装扮（随成就解锁，保持单世界 1 只吉祥物）', '🐾 Resident Mascot Pixel Accessories (unlock via achievements)')}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${MASCOT_ACCS.map(m => {
        const ok = m.ok(n, unlocked), on = curAcc === m.id;
        return `<button type="button" data-macc="${m.id}" ${ok ? '' : 'disabled'} class="${on ? 'on' : ''}" title="${esc(L(m.reqZh, m.reqEn))}">${ok ? esc(L(m.zh, m.en)) : '🔒 ' + esc(L(m.zh, m.en))} <small style="opacity:.7">(${esc(L(m.reqZh, m.reqEn))})</small></button>`;
      }).join('')}</div>
    </div>`;
    $('achBody').innerHTML = `<p class="mute" style="margin:0 0 8px">${L('已解锁', 'Unlocked')} <b style="color:var(--hi)">${n}</b> / ${ACH.length}（${L('数据只存在本机浏览器', 'Stored locally in browser')}）</p>
      ${accStrip}
      <div class="agrid">${ACH.map(a => {
        const at = unlocked[a.id];
        return `<div class="acard ${at ? 'on' : ''}" title="${esc(achDesc(a))}"><i>${at ? a.icon : '🔒'}</i><b>${esc(achTitle(a))}</b><span>${esc(achDesc(a))}</span>${at ? `<em>${new Date(at).toLocaleDateString()}</em>` : ''}</div>`;
      }).join('')}</div>
      <div style="text-align:right;margin-top:8px"><button id="achReset">${L('重置成就', 'Reset Achievements')}</button></div>`;
    $('achBody').querySelectorAll('[data-macc]').forEach(b => {
      b.onclick = () => { if (setMascotAcc(b.dataset.macc)) openAch(); };
    });
    $('achReset').onclick = () => {
      if (!confirm(L('确定清空所有成就进度？', 'Reset all unlocked achievements?'))) return;
      Object.keys(unlocked).forEach(k => delete unlocked[k]); store.set('dsh_pixel_world_ach', unlocked);
      Object.assign(prog, { human: 0, meets: 0, eggs: [], themes: [], pets: 0 }); saveProg();
      mascotAcc = 'none'; store.set(ACC_KEY, 'none');
      try { localStorage.removeItem('dsh_pixel_ach'); localStorage.removeItem('dsh_pixel_ach_prog'); } catch (_) {}
      refreshAchBtn(); openAch();
    };
    $('achModal').hidden = false;
  }

  // 每个会话当前轮次的计数器
  const turnCtr = new Map();
  let lastSaved = 0;
  Sim.onEvent((ev, s) => {
    const k = ev.kind, d = ev.data || {};
    const h = new Date().getHours();
    if (h < 5 && s && s.status === 'running') unlock('owl');
    if (k === 'turn/start' && s && !s.parent) turnCtr.set(s.id, { retries: 0, tools: 0, asks: 0, storm: Sim.weather.level === 'storm' });
    const c = s && turnCtr.get(s.id);
    if (c) {
      if (k === 'llm/retry') c.retries++;
      else if (k === 'tool/call') c.tools++;
      else if (k === 'approval/wait' || k === 'question/wait') c.asks++;
      if (Sim.weather.level === 'storm') c.storm = true;
    }
    if (k === 'turn/end' && c) {
      const ok = !d.reason || d.reason.kind === 'completed';
      if (ok) {
        unlock('first');
        if (c.retries >= 3) unlock('survivor');
        if (c.tools >= 10) unlock('hundred');
        if (c.tools >= 5) unlock('combo');
        if (c.tools >= 3 && !c.retries && !c.asks) unlock('clean');
        if (c.storm && Sim.weather.level === 'storm' && !Sim.weather.force) unlock('storm');
      }
      turnCtr.delete(s.id);
    }
    if (k === 'compaction/end') { if (Sim.stats.savedTokens - lastSaved >= 50000) unlock('marie'); }
    if (k === 'compaction/start') lastSaved = Sim.stats.savedTokens;
    if (k === 'subagent/start') setTimeout(() => { if ([...Sim.sessions.values()].filter(x => x.parent).length >= 2) unlock('nanny'); }, 1200);
    if (k === 'llm/stream' && Sim.stats.tokens >= 10000) unlock('token');
    if (k === 'social/meet') {
      prog.meets++; saveProg();
      if (prog.meets >= 10) unlock('social');
      if (d.kind === '429') unlock('twins');
    }
    if (k === 'weather/change' && d.rainbow && d.from === 'storm' && !Sim.weather.force) unlock('rainbow');
  });

  // 包装人类介入动作（只统计亲手操作，不统计演示模式自动继续）
  const origResolve = Sim.resolveWait;
  Sim.resolveWait = (sid, arg) => {
    const s = Sim.sessions.get(sid);
    const kind = s ? (s.waitingFor ? 'human' : s.stalled && arg !== 'abort' ? 'cpr' : null) : null;
    const r = origResolve(sid, arg);
    if (r && kind === 'human') { prog.human++; saveProg(); if (prog.human >= 5) unlock('human'); }
    if (r && kind === 'cpr') unlock('cpr');
    return r;
  };
  const origPoke = Sim.pokeSprite;
  Sim.pokeSprite = sid => {
    const s = Sim.sessions.get(sid);
    if (s && (s.waitingFor || s.stalled)) return Sim.resolveWait(sid, s.waitingFor === 'question' ? s.questionOpts?.[0] : s.stalled ? 'retry' : undefined);
    return origPoke(sid);
  };
  const origSteer = Sim.steerSession;
  Sim.steerSession = (sid, text) => { origSteer(sid, text); if (text) unlock('steer'); };
  const origPet = Sim.petCat;
  Sim.petCat = () => { const r = origPet(); prog.pets++; saveProg(); if (prog.pets >= 10) unlock('petter'); return r; };

  function track(kind, val) {
    if (kind === 'egg') {
      if (!prog.eggs.includes(val)) { prog.eggs.push(val); saveProg(); }
      if (prog.eggs.length >= 5) unlock('egg');
    } else if (kind === 'theme') {
      if (val === 'u___preview' || val === '__preview') return;
      if (!prog.themes.includes(val)) { prog.themes.push(val); saveProg(); }
      if (prog.themes.length >= 6) unlock('travel');
    }
  }

  // =====================================================================
  // 🌦 天气指示（自动随负载；点击可强制预览）
  // =====================================================================
  const FORCE_CYCLE = [null, 'calm', 'busy', 'storm', 'rainbow'];
  const DEFAULT_WN = { calm: '☀ 晴朗', busy: '🌧 忙碌小雨', storm: '⛈ 雷暴', rainbow: '🌈 彩虹' };
  const DEFAULT_WN_EN = { calm: '☀ Clear', busy: '🌧 Busy Rain', storm: '⛈ Storm', rainbow: '🌈 Rainbow' };
  function weatherLabel() {
    const w = Sim.weather;
    const key = w.rainbow > 0.25 && w.level !== 'storm' ? 'rainbow' : w.level;
    if (I18n && I18n.isEn()) return `${DEFAULT_WN_EN[key]}${w.force ? ' (Preview)' : ''}`;
    const wn = Object.assign({}, DEFAULT_WN, Art.getTheme().weatherNames || {});
    return `${wn[key]}${w.force ? '（预览）' : ''}`;
  }
  function refreshWeather() {
    const el = $('weatherPill'); if (!el) return;
    const txt = weatherLabel();
    if (el._t !== txt) { el._t = txt; el.textContent = txt; }
    el.classList.toggle('storm', Sim.weather.level === 'storm');
    el.title = L(
      `负载分 ${Sim.weather.score.toFixed(1)}（运行中会话 + 近 30s 限流×1.5 + 待处理 + 打转）≥3 忙碌，≥5 雷暴。点击循环预览天气。`,
      `Load score ${Sim.weather.score.toFixed(1)} (running + recent 429×1.5 + blocked + loops). ≥3 rain, ≥5 storm. Click to cycle preview.`
    );
  }
  function cycleWeather() {
    const i = FORCE_CYCLE.indexOf(Sim.weather.force);
    const next = FORCE_CYCLE[(i + 1) % FORCE_CYCLE.length];
    Sim.forceWeather(next);
    refreshWeather();
    return next;
  }

  // =====================================================================
  // 🎵 8-bit 动态 BGM（Web Audio 程序化合成；随天气/阻塞自动变紧张）
  // =====================================================================
  const DEFAULT_BGM = { bpm: 96, lead: 'square', bass: 'triangle', root: 60, scale: [0, 2, 4, 7, 9],
    melody: [0, null, 2, null, 4, null, 2, null, 3, null, 4, 5, 4, null, null, null, 2, null, 1, null, 0, null, 1, 2, 3, null, 2, null, 0, null, null, null],
    bassLine: [0, -2, -1, -3] };
  const bgm = { on: false, timer: null, step: 0, nextT: 0, master: null, noise: null };
  const midiHz = m => 440 * Math.pow(2, (m - 69) / 12);
  const deg = (spec, d) => { const L = spec.scale.length, o = Math.floor(d / L), i = ((d % L) + L) % L; return spec.root + 12 * o + spec.scale[i]; };
  function note(ctx, t, hz, dur, type, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(hz, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bgm.master); o.start(t); o.stop(t + dur + 0.02);
  }
  function hat(ctx, t, vol) {
    if (!bgm.noise) {
      const len = Math.floor(ctx.sampleRate * 0.05), buf = ctx.createBuffer(1, len, ctx.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      bgm.noise = buf;
    }
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = bgm.noise; f.type = 'highpass'; f.frequency.value = 6500;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    src.connect(f); f.connect(g); g.connect(bgm.master); src.start(t); src.stop(t + 0.05);
  }
  function tension() {
    const w = Sim.weather, blockers = [...Sim.sessions.values()].some(s => s.waitingFor || s.stalled);
    return Math.min(1, w.k.storm + (blockers ? 0.4 : 0));
  }
  function schedule() {
    const ctx = Sim.sfx.ctx; if (!ctx || !bgm.on) return;
    const spec = Object.assign({}, DEFAULT_BGM, Art.getTheme().bgm || {});
    const ten = tension(), busy = Sim.weather.k.busy;
    const eighth = 60 / (spec.bpm * (1 + ten * 0.28)) / 2;
    while (bgm.nextT < ctx.currentTime + 0.15) {
      const st = bgm.step % 32, bar = Math.floor(st / 8), t = bgm.nextT;
      const m = spec.melody[st];
      if (m !== null && m !== undefined) note(ctx, t, midiHz(deg(spec, m) + 12), eighth * 1.6, spec.lead, 0.05);
      const bd = spec.bassLine[bar % spec.bassLine.length];
      if (st % 2 === 0 || ten > 0.5) note(ctx, t, midiHz(deg(spec, bd) - 12), eighth * (ten > 0.5 ? 0.8 : 1.8), spec.bass, ten > 0.5 ? 0.05 : 0.065);
      if (busy > 0.4 && st % 2 === 1) hat(ctx, t, 0.02 + ten * 0.02);
      if (ten > 0.5 && st % 4 === 0) note(ctx, t, 55, 0.12, 'sine', 0.12);
      bgm.step++; bgm.nextT += eighth;
    }
  }
  function setBgm(on) {
    bgm.on = on;
    const ctx = Sim.sfx.ensure(); if (!ctx) return;
    if (!bgm.master) { bgm.master = ctx.createGain(); bgm.master.gain.value = 0.55; bgm.master.connect(ctx.destination); }
    clearInterval(bgm.timer);
    if (on) { bgm.nextT = ctx.currentTime + 0.05; bgm.timer = setInterval(schedule, 40); unlock('dj'); }
  }
  function syncBgmBtn() {
    const b = $('btnBgm'); if (b) b.textContent = bgm.on ? '🎵 BGM' : L('🎵 BGM 关', '🎵 BGM Off');
  }

  // =====================================================================
  // ⏪ 回放录制：环形缓冲最近 90 秒画面（逐帧自适应 256 色 + RLE 压缩）
  // =====================================================================
  const REC_FPS = 8, MAX_FRAMES = REC_FPS * 90;
  const rec = { frames: [], base: 0, markers: [] };
  const cap = document.createElement('canvas'); cap.width = W; cap.height = H;
  const cx2 = cap.getContext('2d', { willReadFrequently: true });
  let srcCanvas = null;

  function drawCaptureLabels(g) {
    g.font = '9px ui-monospace, Menlo, monospace'; g.textBaseline = 'top';
    Sim.sessions.forEach(s => {
      const txt = s.parent ? s.label : `${s.label} ${(s.quip || s.activity || '').slice(0, 12)}`;
      const w = Math.ceil(g.measureText(txt).width) + 6;
      const x = Math.round(Math.max(2, Math.min(W - w - 2, s.x - w / 2))), y = Math.round(s.y - (s.parent ? 40 : 46));
      g.fillStyle = '#0c1120'; g.fillRect(x, y, w, 12);
      g.fillStyle = s.color; g.fillRect(x, y, 2, 12);
      g.fillStyle = '#ece7da'; g.fillText(txt, x + 4, y + 1);
    });
    const th = Art.getTheme(), meta = I18n ? I18n.themeMeta(th) : { label: th.label };
    const cleanId = String(th?.id || '').replace(/^u_/, '');
    const idTag = cleanId && cleanId !== '__preview' ? ` · #${cleanId}` : '';
    const wm = `dsh-pixel-world · ${meta.label || th.label}${idTag} · ${new Date().toTimeString().slice(0, 8)}`;
    const ww = Math.ceil(g.measureText(wm).width) + 8;
    g.fillStyle = '#000000aa'; g.fillRect(W - ww - 2, H - 13, ww, 12);
    g.fillStyle = '#ffcc4d'; g.fillText(wm, W - ww + 2, H - 12);
  }

  // 零 GC 开放寻址哈希表 + FNV-1a 脏帧去重：静止/重复画面 O(1) 共享上一帧缓冲，动态画面量化提速 ~5×
  const HT_BITS = 16, HT_SIZE = 1 << HT_BITS, HT_MASK = HT_SIZE - 1, HT_CAP = (HT_SIZE * 3) >> 2;
  const htKeys = new Int32Array(HT_SIZE), htVals = new Int32Array(HT_SIZE), rleScratch = new Uint8Array(W * H * 2);
  let lastFrameSig = 0;

  function frameSignature(u32) {
    let h = 2166136261 >>> 0;
    for (let i = 0, n = u32.length; i < n; i += 5) h = Math.imul(h ^ (u32[i] & 0xffffff), 16777619) >>> 0;
    return h || 1;
  }

  function quantize(data) {
    const u32 = new Uint32Array(data.buffer), n = u32.length;
    htKeys.fill(-1);
    const usedSlots = [];
    const mask = u32.length > HT_CAP ? 0xfefefe : 0xffffff;
    const addCount = (color, cnt) => {
      let s = ((color * 2654435761) >>> (32 - HT_BITS)) & HT_MASK;
      while (htKeys[s] !== -1 && htKeys[s] !== color) s = (s + 1) & HT_MASK;
      if (htKeys[s] === -1) {
        if (usedSlots.length >= HT_CAP) return;
        htKeys[s] = color; htVals[s] = cnt; usedSlots.push(s);
      } else htVals[s] += cnt;
    };
    let last = -1, run = 0;
    for (let i = 0; i < n; i++) {
      const v = u32[i] & mask;
      if (v === last) { run++; continue; }
      if (last >= 0) addCount(last, run);
      last = v; run = 1;
    }
    if (last >= 0) addCount(last, run);
    usedSlots.sort((a, b) => htVals[b] - htVals[a]);
    const palN = Math.min(256, usedSlots.length), pal = new Uint8Array(768);
    for (let i = 0; i < palN; i++) {
      const s = usedSlots[i], v = htKeys[s];
      pal[i * 3] = v & 255; pal[i * 3 + 1] = (v >> 8) & 255; pal[i * 3 + 2] = (v >> 16) & 255;
      htVals[s] = i;
    }
    for (let j = palN; j < usedSlots.length; j++) {
      const s = usedSlots[j], v = htKeys[s], r = v & 255, gg = (v >> 8) & 255, b = v >> 16 & 255;
      let best = 0, bd = 1e9;
      for (let i = 0; i < palN; i++) {
        const dr = pal[i * 3] - r, dg = pal[i * 3 + 1] - gg, db = pal[i * 3 + 2] - b, dd = dr * dr * 2 + dg * dg * 4 + db * db * 3;
        if (dd < bd) { bd = dd; best = i; }
      }
      htVals[s] = best;
    }
    let o = 0; last = -1; let li = 0; run = 0;
    for (let i = 0; i < n; i++) {
      const v = u32[i] & mask;
      if (v !== last) {
        last = v;
        let s = ((v * 2654435761) >>> (32 - HT_BITS)) & HT_MASK;
        while (htKeys[s] !== -1 && htKeys[s] !== v) s = (s + 1) & HT_MASK;
        li = htKeys[s] === v ? htVals[s] : 0;
      }
      if (run && li === rleScratch[o + 1] && run < 255) { run++; continue; }
      if (run) { rleScratch[o] = run; o += 2; }
      rleScratch[o + 1] = li; run = 1;
    }
    rleScratch[o] = run; o += 2;
    return { pal, rle: rleScratch.slice(0, o) };
  }
  function decodeRLE(rle, idx) {
    for (let i = 0, p = 0; i < rle.length; i += 2) { const r = rle[i], v = rle[i + 1]; idx.fill(v, p, p + r); p += r; }
    return idx;
  }

  function captureFrame() {
    if (!srcCanvas || Sim.isPaused() || document.hidden) return;
    cx2.drawImage(srcCanvas, 0, 0);
    drawCaptureLabels(cx2);
    const imgData = cx2.getImageData(0, 0, W, H).data;
    const sig = frameSignature(new Uint32Array(imgData.buffer));
    const prev = rec.frames.length ? rec.frames[rec.frames.length - 1] : null;
    const q = (prev && sig === lastFrameSig) ? { pal: prev.pal, rle: prev.rle } : quantize(imgData);
    lastFrameSig = sig;
    rec.frames.push({ pal: q.pal, rle: q.rle, t: Date.now() });
    if (rec.frames.length > MAX_FRAMES) { rec.frames.shift(); rec.base++; }
    const recEl = $('recDot'); if (recEl) recEl.title = L(`录制缓冲：最近 ${(rec.frames.length / REC_FPS).toFixed(0)} 秒`, `Replay buffer: last ${(rec.frames.length / REC_FPS).toFixed(0)}s`);
  }
  const absIdx = () => rec.base + rec.frames.length;
  Sim.onEvent((ev, s) => {
    if (!s || s.parent) return;
    if (ev.kind === 'turn/start') rec.markers.push({ sid: s.id, label: s.label, task: s.task, turn: s.turn, start: absIdx(), end: null });
    else if (ev.kind === 'agent/status' && ev.data?.status === 'idle') {
      for (let i = rec.markers.length - 1; i >= 0; i--) { if (rec.markers[i].sid === s.id && rec.markers[i].end === null) { rec.markers[i].end = absIdx(); break; } }
    }
    if (rec.markers.length > 40) rec.markers.shift();
  });

  // ---------------- 回放弹窗 ----------------
  const player = { seg: null, pos: 0, playing: false, speed: 4, timer: 0, idx: new Uint8Array(W * H), img: null, raf: 0, lastT: 0 };
  function segments() {
    const segs = rec.markers.filter(m => m.end !== null && m.start >= rec.base && m.end > m.start)
      .slice(-8).reverse()
      .map(m => ({
        from: m.start - rec.base,
        to: m.end - rec.base,
        label: L(`${m.label} ${m.task} · 第${m.turn}轮（${((m.end - m.start) / REC_FPS).toFixed(0)}s）`, `${m.label} ${m.task} · Turn ${m.turn} (${((m.end - m.start) / REC_FPS).toFixed(0)}s)`),
      }));
    const n = rec.frames.length;
    if (n > 10) segs.push({ from: Math.max(0, n - REC_FPS * 30), to: n, label: L(`最近 ${Math.min(30, Math.round(n / REC_FPS))} 秒全景`, `Last ${Math.min(30, Math.round(n / REC_FPS))}s Panorama`) });
    return segs;
  }
  function drawPlayerFrame() {
    const seg = player.seg; if (!seg) return;
    const f = rec.frames[Math.min(seg.to - 1, seg.from + Math.floor(player.pos))]; if (!f) return;
    const g = $('replayCv').getContext('2d');
    if (!player.img) player.img = g.createImageData(W, H);
    const idx = decodeRLE(f.rle, player.idx), d = player.img.data, pal = f.pal;
    for (let i = 0, p = 0; i < idx.length; i++, p += 4) { const c = idx[i] * 3; d[p] = pal[c]; d[p + 1] = pal[c + 1]; d[p + 2] = pal[c + 2]; d[p + 3] = 255; }
    g.putImageData(player.img, 0, 0);
    const total = seg.to - seg.from;
    $('replaySeek').max = total - 1; $('replaySeek').value = Math.floor(player.pos);
    $('replayTime').textContent = `${(player.pos / REC_FPS).toFixed(1)}s / ${(total / REC_FPS).toFixed(1)}s`;
  }
  function playLoop(now) {
    if (!player.playing) return;
    const dt = Math.min(0.1, (now - player.lastT) / 1000); player.lastT = now;
    player.pos += dt * REC_FPS * player.speed;
    const total = player.seg.to - player.seg.from;
    if (player.pos >= total) player.pos = 0;
    drawPlayerFrame();
    player.raf = requestAnimationFrame(playLoop);
  }
  function setPlaying(on) {
    player.playing = on; $('replayPlay').textContent = on ? '⏸' : '▶';
    cancelAnimationFrame(player.raf);
    if (on) { player.lastT = performance.now(); player.raf = requestAnimationFrame(playLoop); }
  }
  function openReplay() {
    const segs = segments();
    const sel = $('replaySeg');
    if (!segs.length) {
      sel.innerHTML = `<option>${L('暂无录像，请稍等几秒', 'No recording yet — wait a few seconds')}</option>`;
      $('replayModal').hidden = false; return;
    }
    sel.innerHTML = segs.map((s, i) => `<option value="${i}">${esc(s.label)}</option>`).join('');
    sel.onchange = () => { player.seg = segs[+sel.value]; player.pos = 0; drawPlayerFrame(); };
    player.seg = segs[0]; player.pos = 0;
    $('gifOut').innerHTML = '';
    $('replayModal').hidden = false;
    drawPlayerFrame(); setPlaying(true);
    unlock('director');
  }
  function closeReplay() { setPlaying(false); $('replayModal').hidden = true; }

  // ---------------- 零依赖 GIF89a 编码器（扁平 Int32Array LZW 表 + 每帧局部 256 色表） ----------------
  const lzwTable = new Int32Array(4096 * 256);
  function ByteBuf() {
    let a = new Uint8Array(1 << 20), n = 0;
    const grow = k => { if (n + k > a.length) { const b = new Uint8Array(Math.max(a.length * 2, n + k)); b.set(a); a = b; } };
    return {
      u8(v) { grow(1); a[n++] = v & 255; },
      u16(v) { grow(2); a[n++] = v & 255; a[n++] = (v >> 8) & 255; },
      str(s) { for (let i = 0; i < s.length; i++) this.u8(s.charCodeAt(i)); },
      bytes(b, len = b.length) { grow(len); a.set(len === b.length ? b : b.subarray(0, len), n); n += len; },
      out: () => a.slice(0, n),
    };
  }
  function lzw(bb, idx, minCode) {
    bb.u8(minCode);
    const clear = 1 << minCode, eoi = clear + 1;
    let size = minCode + 1, next = eoi + 1, cur = 0, bits = 0;
    const sub = new Uint8Array(255); let sn = 0;
    const put = byte => { sub[sn++] = byte; if (sn === 255) { bb.u8(255); bb.bytes(sub); sn = 0; } };
    const emit = code => { cur |= code << bits; bits += size; while (bits >= 8) { put(cur & 255); cur >>>= 8; bits -= 8; } };
    lzwTable.fill(-1);
    emit(clear);
    let prefix = idx[0];
    for (let i = 1; i < idx.length; i++) {
      const k = idx[i], slot = (prefix << 8) | k, c = lzwTable[slot];
      if (c !== -1) { prefix = c; continue; }
      emit(prefix);
      if (next === 4096) { emit(clear); lzwTable.fill(-1); next = eoi + 1; size = minCode + 1; }
      else { if (next >= (1 << size)) size++; lzwTable[slot] = next++; }
      prefix = k;
    }
    emit(prefix); emit(eoi);
    if (bits > 0) put(cur & 255);
    if (sn) { bb.u8(sn); bb.bytes(sub, sn); }
    bb.u8(0);
  }
  async function exportGif() {
    const seg = player.seg; if (!seg) return;
    const btn = $('gifBtn'), outEl = $('gifOut');
    btn.disabled = true;
    let delay = 100 / REC_FPS / player.speed, step = 1;
    while (delay * step < 2) step++;
    delay = Math.max(2, Math.round(delay * step));
    const picks = [];
    for (let i = seg.from; i < seg.to; i += step) picks.push(i);
    while (picks.length > 420) picks.splice(1, 1);
    const bb = ByteBuf();
    bb.str('GIF89a'); bb.u16(W); bb.u16(H); bb.u8(0x00); bb.u8(0); bb.u8(0);
    bb.u8(0x21); bb.u8(0xff); bb.u8(11); bb.str('NETSCAPE2.0'); bb.u8(3); bb.u8(1); bb.u16(0); bb.u8(0);
    const idx = new Uint8Array(W * H);
    for (let n = 0; n < picks.length; n++) {
      const f = rec.frames[picks[n]];
      bb.u8(0x21); bb.u8(0xf9); bb.u8(4); bb.u8(0x04); bb.u16(delay); bb.u8(0); bb.u8(0);
      bb.u8(0x2c); bb.u16(0); bb.u16(0); bb.u16(W); bb.u16(H); bb.u8(0x87);
      bb.bytes(f.pal);
      lzw(bb, decodeRLE(f.rle, idx), 8);
      if (n % 6 === 0) { btn.textContent = L(`⏳ 编码中 ${Math.round(n / picks.length * 100)}%`, `⏳ Encoding ${Math.round(n / picks.length * 100)}%`); await new Promise(r => setTimeout(r, 0)); }
    }
    bb.u8(0x3b);
    const blob = new Blob([bb.out()], { type: 'image/gif' }), url = URL.createObjectURL(blob);
    const name = `pixel-world-${Art.getTheme().id}-${Date.now()}.gif`;
    outEl.innerHTML = `<a href="${url}" download="${name}">${L(`⬇ 下载 ${name}（${(blob.size / 1024 / 1024).toFixed(1)} MB · ${picks.length} 帧 · ${player.speed}× 速）`, `⬇ Download ${name} (${(blob.size / 1024 / 1024).toFixed(1)} MB · ${picks.length} frames · ${player.speed}×)`)}</a>`;
    const a = outEl.querySelector('a'); a.click();
    btn.disabled = false; btn.textContent = L('🎞 导出 GIF', '🎞 Export GIF');
  }

  // =====================================================================
  // 初始化
  // =====================================================================
  function init(canvas) {
    srcCanvas = canvas;
    refreshAchBtn();
    syncBgmBtn();
    setInterval(captureFrame, 1000 / REC_FPS);
    setInterval(refreshWeather, 500);
    $('btnAch').onclick = openAch;
    $('closeAch').onclick = () => { $('achModal').hidden = true; };
    $('achModal').onclick = e => { if (e.target.id === 'achModal') $('achModal').hidden = true; };
    $('weatherPill').onclick = cycleWeather;
    $('btnBgm').onclick = e => { setBgm(!bgm.on); e.target.classList.toggle('on', bgm.on); syncBgmBtn(); };
    $('btnReplay').onclick = openReplay;
    $('closeReplay').onclick = closeReplay;
    $('replayModal').onclick = e => { if (e.target.id === 'replayModal') closeReplay(); };
    $('replayPlay').onclick = () => setPlaying(!player.playing);
    $('replaySpeed').onchange = e => { player.speed = +e.target.value; };
    $('replaySeek').oninput = e => { player.pos = +e.target.value; setPlaying(false); drawPlayerFrame(); };
    $('gifBtn').onclick = exportGif;
    if (I18n && I18n.onChange) {
      I18n.onChange(() => {
        refreshAchBtn(); syncBgmBtn(); refreshWeather();
        if ($('achModal') && !$('achModal').hidden) openAch();
        const gBtn = $('gifBtn'); if (gBtn && !gBtn.disabled) gBtn.textContent = L('🎞 导出 GIF', '🎞 Export GIF');
      });
    }
  }

  return { init, track, unlock, ACH, MASCOT_ACCS, unlocked, prog, rec, cycleWeather, setBgm, openReplay, openAch, segments, getMascotAcc, setMascotAcc };
})();
