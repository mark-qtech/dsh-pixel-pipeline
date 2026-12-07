'use strict';
// 状态机、走廊/梯子/光柱寻路、剧本+彩蛋+梗、橘猫、待审批、耗时统计与战报
window.PixelSim = (() => {
  const { STAGES, TOOL_SPOTS, WALK_TOP, WALK_BOT, X_LADDER, X_TUBE, P, spawn, firework } = window.PixelArt;
  const I18n = window.PixelI18n, L = (zh, en) => (I18n ? I18n.L(zh, en) : zh);
  const COLORS = [P.rd, P.bl, P.gr, P.or, P.pk, P.ye, '#5eead4', '#b8f26b'];

  const sfx = {
    on: false, ctx: null,
    ensure() {
      try { this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); } catch (_) {}
      return this.ctx;
    },
    tone(freq, dur = 0.06, type = 'square', vol = 0.04, slide = 0) {
      if (!this.on) return;
      try {
        this.ensure();
        const o = this.ctx.createOscillator(), gn = this.ctx.createGain();
        o.type = type; o.frequency.setValueAtTime(freq, this.ctx.currentTime);
        if (slide) o.frequency.exponentialRampToValueAtTime(slide, this.ctx.currentTime + dur);
        gn.gain.setValueAtTime(vol, this.ctx.currentTime);
        gn.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
        o.connect(gn); gn.connect(this.ctx.destination);
        o.start(); o.stop(this.ctx.currentTime + dur);
      } catch (_) {}
    },
    play(k) {
      if (k === 'tool') this.tone(420, 0.05, 'triangle', 0.05, 620);
      else if (k === 'portal') this.tone(300, 0.14, 'sine', 0.05, 880);
      else if (k === 'compact') this.tone(180, 0.14, 'sawtooth', 0.04, 90);
      else if (k === 'done') { this.tone(523, 0.07); setTimeout(() => this.tone(659, 0.09), 70); setTimeout(() => this.tone(784, 0.1), 150); }
      else if (k === 'alert') this.tone(240, 0.12, 'sawtooth', 0.06, 150);
      else if (k === 'wait') { this.tone(587, 0.07, 'triangle', 0.05); setTimeout(() => this.tone(440, 0.1, 'triangle', 0.05), 90); }
      else if (k === 'meow') this.tone(620, 0.12, 'sine', 0.05, 860);
      else if (k === 'quack') this.tone(340, 0.09, 'sawtooth', 0.04, 260);
      else if (k === 'poke') this.tone(520, 0.05, 'square', 0.04, 680);
      else if (k === 'meet') { this.tone(660, 0.05, 'square', 0.035); setTimeout(() => this.tone(990, 0.07, 'square', 0.035), 60); }
      else if (k === 'thunder') { this.tone(70, 0.6, 'sawtooth', 0.05, 28); setTimeout(() => this.tone(50, 0.5, 'square', 0.03, 25), 120); }
      else if (k === 'achieve') [523, 659, 784, 1046, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, i === 5 ? 0.22 : 0.08, 'square', 0.045), i * 85));
    },
  };

  const pick = a => a[Math.floor(Math.random() * a.length)];
  const tq = () => window.PixelArt.getTheme().quips;
  const tm = () => window.PixelArt.getTheme().mascot;

  const SCENARIOS = [
    { workspace: 'auth-svc', task: '修 OAuth 登录 500', steps: [
      ['fs.read', 'src/auth.ts'], ['fs.read', 'src/callback.ts'],
      ['fs.edit', 'src/callback.ts'], ['bash', 'npm test auth'] ] },
    { workspace: 'parser-core', task: '给解析器补单测', steps: [
      ['fs.glob', 'src/parser/*.ts'], ['fs.read', 'src/parser/ast.ts'],
      ['fs.edit', 'test/ast.test.ts'], ['bash', 'vitest run'] ] },
    { workspace: 'ci-runner', task: '排查 CI 构建超时', steps: [
      ['web.fetch', 'CI job #842 日志'], ['subagent', '对比依赖锁文件'],
      ['fs.edit', '.github/ci.yml'], ['bash', 'pnpm build'] ] },
    { workspace: 'webgpu-lab', task: '调研 WebGPU 方案', steps: [
      ['web.search', 'WebGPU adapter 兼容'], ['web.fetch', 'MDN WebGPU 指南'],
      ['todo.write', '整理 4 条迁移清单'] ] },
    { workspace: 'sqlite-db', task: '优化 SQLite 慢查询', steps: [
      ['fs.read', 'db/queries.sql'], ['bash', 'EXPLAIN QUERY PLAN'],
      ['fs.edit', 'db/schema.sql'], ['bash', 'npm run bench'] ] },
    { workspace: 'dsh-ui', task: '重构插件设置页', steps: [
      ['fs.read', 'config-ui.js'], ['subagent', '检查多语言键'],
      ['fs.edit', 'config-ui.js'], ['bash', 'node --test'] ] },
    { workspace: 'arxiv-bot', task: '总结 arXiv 论文', steps: [
      ['web.fetch', 'arxiv/2611.0412'], ['todo.write', '提炼 3 个核心公式'] ] },
    { workspace: 'api-gw', task: '清理过期接口代码', steps: [
      ['fs.glob', 'api/v1/**/*.ts'], ['fs.edit', 'api/router.ts'], ['bash', 'tsc --noEmit'] ] },
    { workspace: 'user-core', task: '大规模重命名 userId', steps: [
      ['fs.glob', 'src/**/*.ts'], ['fs.read', 'src/models/user.ts'], ['fs.edit', 'src/models/user.ts'],
      ['fs.edit', 'src/api/session.ts'], ['fs.edit', 'src/api/profile.ts'], ['fs.edit', 'src/db/migrate.ts'],
      ['bash', 'tsc --noEmit'], ['fs.edit', 'src/api/legacy.ts'], ['todo.write', '记录 2 处遗留 TODO'], ['bash', 'npm test'] ] },
  ];
  const SUB_TASKS = [
    ['查依赖版本冲突', [['fs.read', 'package-lock.json'], ['bash', 'npm ls']]],
    ['复现失败用例', [['fs.read', 'test/e2e.spec.ts'], ['bash', 'node --test']]],
    ['核对翻译键缺失', [['fs.glob', 'locale/*.json'], ['fs.read', 'locale/zh.json']]],
    ['检索历史提交', [['bash', 'git log -n 10'], ['fs.read', 'CHANGELOG.md']]],
  ];

  // 常驻吉祥物（随主题切换为橘猫 / 三花店猫 / 蓝色史莱姆 / 太空扫地机，不计入会话数）
  const cat = {
    x: STAGES[7].x + 90, y: WALK_BOT + 2, tx: STAGES[7].x + 90,
    dir: 1, state: 'nap', timer: 4, hearts: 0, msg: '', msgT: 0,
  };
  function updateCat(dt) {
    if (cat.hearts > 0) cat.hearts = Math.max(0, cat.hearts - dt);
    if (cat.msgT > 0) { cat.msgT -= dt; if (cat.msgT <= 0) cat.msg = ''; }
    if (cat.state === 'walk') {
      const dx = cat.tx - cat.x, v = 28 * dt;
      if (Math.abs(dx) <= v) {
        cat.x = cat.tx;
        cat.state = Math.random() < 0.5 ? 'nap' : 'sit';
        cat.timer = 4 + Math.random() * 6;
      } else {
        cat.dir = dx > 0 ? 1 : -1; cat.x += Math.sign(dx) * v;
      }
    } else {
      cat.timer -= dt;
      if (cat.timer <= 0) {
        if (Math.random() < 0.24 && cat.y > 200) {
          cat.y = STAGES[0].y + 98; cat.x = STAGES[0].x + 116; cat.tx = cat.x;
          cat.state = 'sit'; cat.timer = 6; cat.msg = tm().kbMsg; cat.msgT = 3.2;
        } else {
          cat.y = WALK_BOT + 2;
          cat.tx = STAGES[7].x + 52 + Math.random() * 340;
          cat.state = 'walk';
        }
      }
    }
  }

  // 今日统计（支撑像素战报）
  const stats = {
    turns: 0, tokens: 0, savedTokens: 0, subagents: 0, compactions: 0,
    retries: 0, approvals: 0, questions: 0, stalls: 0, catPets: 0, meets: 0,
    tools: {}, timeBy: { infer: 0, tools: 0, compact: 0, wait: 0, other: 0 }, startedAt: Date.now(),
  };
  function resetStats() {
    Object.assign(stats, {
      turns: 0, tokens: 0, savedTokens: 0, subagents: 0, compactions: 0,
      retries: 0, approvals: 0, questions: 0, stalls: 0, catPets: 0, meets: 0,
      tools: {}, timeBy: { infer: 0, tools: 0, compact: 0, wait: 0, other: 0 }, startedAt: Date.now(),
    });
  }

  const QUESTIONS = [
    { q: '配置存哪？', opts: ['SQLite', 'YAML 文件'] },
    { q: '旧接口怎么处理？', opts: ['保留兼容', '直接删除'] },
    { q: '要顺手改单测吗？', opts: ['一起补上', '先只修源码'] },
  ];

  const sessions = new Map();
  const packets = [];
  let seq = 0, topNum = 0, colorIdx = 0, speed = 1, paused = false, simOn = true;
  let onLog = () => {}, onChange = () => {};
  const evListeners = [];
  const notify = (ev, s) => evListeners.forEach(f => { try { f(ev, s); } catch (e) { console.error(e); } });
  const flags = { abort: new Set(), compact: new Set(), subagent: new Set(), retry: new Set(), approval: new Set(), question: new Set(), stall: new Set() };
  const waitResolvers = new Map();

  function spawnPacket(fromId, toId, kind, ok = true) {
    const a = sessions.get(fromId), b = sessions.get(toId);
    const portalPos = { x: STAGES[4].x + 50, y: WALK_BOT };
    packets.push({
      fromId, toId, kind, ok, age: 0, dur: kind === 'result' ? 0.85 : 0.95,
      fromPos: a ? { x: a.x, y: a.y } : { x: portalPos.x, y: portalPos.y },
      toPos: b ? { x: b.x, y: b.y } : { x: portalPos.x, y: portalPos.y },
    });
    if (packets.length > 24) packets.shift();
  }

  function upsertSubHistory(par, childId, patch) {
    if (!par || !childId) return;
    if (!par.subHistory) par.subHistory = [];
    let item = par.subHistory.find(x => x.id === childId);
    if (!item) {
      item = { id: childId, label: childId.slice(-6), task: '', status: 'running', tool: '' };
      par.subHistory.unshift(item);
      if (par.subHistory.length > 6) par.subHistory.pop();
    }
    Object.assign(item, patch);
  }

  function flashQuip(s, text, sec = 2.2) { s.quip = text; s.quipT = sec; }

  function getSession(id, parent) {
    let s = sessions.get(id);
    if (!s) {
      const par = parent && sessions.get(parent);
      const startStage = par ? 4 : 7;
      const st = STAGES[startStage];
      const ci = par ? par.colorIdx : (colorIdx++);
      let label;
      if (par) { par.subCount = (par.subCount || 0) + 1; label = `${par.label}·${L('子', 'sub')}${par.subCount}`; }
      else { label = `#${++topNum}`; }
      s = {
        id, parent: parent || null, label,
        workspace: par ? (par.workspace || '') : '',
        colorIdx: ci, color: par ? par.color : COLORS[ci % COLORS.length],
        style: ci % 6,
        stage: startStage, logical: startStage,
        x: par ? STAGES[4].x + 50 : st.ax, y: st.ay,
        dir: 1, mode: 'walk', walking: false, wp: [],
        status: par ? 'running' : 'idle',
        turn: 0, step: 0, loopSteps: 0, retriesInTurn: 0, tokens: 0,
        ctxPct: par ? 16 : 22 + Math.floor(Math.random() * 18),
        timeBy: { infer: 0, tools: 0, compact: 0, wait: 0, other: 0 },
        waitingFor: null, questionOpts: null, stalled: false, stallSec: 0, returning: false,
        task: par ? L('执行子任务', 'Subagent task') : L('等待任务', 'Waiting for task'),
        activity: par ? L('🤖 启动中', '🤖 Starting') : L('☕ 待机', '☕ Idle'),
        quip: '', quipT: 0, hop: 0,
        tool: '', toolTarget: '',
        toolsUsed: {}, history: [], trail: [], subHistory: [],
        alert: 0, done: false, fade: 1, born: performance.now(),
      };
      if (par) upsertSubHistory(par, id, { label });
      sessions.set(id, s);
      onChange();
    }
    return s;
  }

  function buildWaypoints(fromStage, toStage, targetX) {
    if (fromStage === toStage) return [{ x: targetX, y: STAGES[toStage].ay, mode: 'walk', stage: toStage }];
    const fw = (toStage - fromStage + 8) % 8, bw = (fromStage - toStage + 8) % 8;
    const stepDir = fw <= bw ? 1 : -1, hops = Math.min(fw, bw), pts = [];
    let cur = fromStage;
    for (let i = 0; i < hops; i++) {
      const nxt = (cur + stepDir + 8) % 8;
      if (cur === 3 && nxt === 4) {
        pts.push({ x: X_TUBE, y: WALK_TOP, mode: 'walk' }, { x: X_TUBE, y: WALK_BOT, mode: 'tube', stage: 4 });
      } else if (cur === 4 && nxt === 3) {
        pts.push({ x: X_TUBE, y: WALK_BOT, mode: 'walk' }, { x: X_TUBE, y: WALK_TOP, mode: 'tube', stage: 3 });
      } else if (cur === 7 && nxt === 0) {
        pts.push({ x: X_LADDER, y: WALK_BOT, mode: 'walk' }, { x: X_LADDER, y: WALK_TOP, mode: 'climb', stage: 0 });
      } else if (cur === 0 && nxt === 7) {
        pts.push({ x: X_LADDER, y: WALK_TOP, mode: 'walk' }, { x: X_LADDER, y: WALK_BOT, mode: 'climb', stage: 7 });
      } else {
        pts.push({ x: i === hops - 1 ? targetX : STAGES[nxt].ax, y: STAGES[nxt].ay, mode: 'walk', stage: nxt });
      }
      cur = nxt;
    }
    const last = pts[pts.length - 1];
    if (!last || Math.abs(last.x - targetX) > 2) pts.push({ x: targetX, y: STAGES[toStage].ay, mode: 'walk', stage: toStage });
    return pts;
  }

  function targetXFor(s, stage) {
    const st = STAGES[stage];
    if (stage === 4 && s.tool && TOOL_SPOTS[s.tool]) {
      const sameTool = [...sessions.values()].filter(o => o.logical === 4 && o.tool === s.tool);
      const idx = Math.max(0, sameTool.indexOf(s)), n = Math.max(1, sameTool.length);
      const off = n <= 1 ? 0 : (idx - (n - 1) / 2) * 16;
      return Math.max(st.x + 14, Math.min(st.x + 114, st.x + TOOL_SPOTS[s.tool].dx + off));
    }
    const maxR = (stage === 3 || stage === 4) ? st.x + 114 : st.x + st.w - 22;
    const minL = (stage === 0 || stage === 7) ? st.x + 48 : st.x + 22;
    const peers = [...sessions.values()].filter(o => o.logical === stage);
    const idx = Math.max(0, peers.indexOf(s)), n = Math.max(1, peers.length);
    const spread = n <= 1 ? 0 : (idx - (n - 1) / 2) * Math.min(26, 84 / n);
    return Math.max(minL, Math.min(maxR, st.ax + spread));
  }

  function moveTo(s, stage) {
    s.logical = stage;
    const from = s.wp.length ? (s.wp[s.wp.length - 1].stage ?? s.stage) : s.stage;
    const tx = targetXFor(s, stage);
    if (s.wp.length > 4) s.wp = buildWaypoints(s.stage, stage, tx);
    else s.wp.push(...buildWaypoints(from, stage, tx));
  }

  function pushHist(s, text, stage) {
    s.history.unshift({ tm: new Date().toTimeString().slice(0, 8), text, stage });
    if (s.history.length > 10) s.history.pop();
  }

  function stageFor(ev) {
    const k = ev.kind, d = ev.data || {};
    switch (k) {
      case 'agent/inbox/spliced': return 0;
      case 'agent/inbox/claimed': case 'turn/start': return 1;
      case 'agent/pre-step': case 'request/header': case 'compaction/start': case 'compaction/end': return 2;
      case 'agent/request': case 'llm/stream': case 'llm/retry': return 3;
      case 'assistant/message': return d.toolCalls > 0 ? 3 : 5;
      case 'tool/call': case 'tool/result': case 'todo/write': case 'subagent/start': case 'subagent/end':
      case 'approval/wait': case 'question/wait': return 4;
      case 'turn/end': case 'session/flush': return 6;
      case 'agent/status': return d.status === 'idle' ? 7 : null;
      default: return null;
    }
  }

  let dshLive = false;

  function ingest(ev) {
    if (!ev || !ev.kind) return;
    const d = ev.data || {}, k = ev.kind;
    if (k === 'dsh/hello') {
      dshLive = true; simOn = false;
      sessions.clear(); waitResolvers.clear(); meets.length = 0; packets.length = 0; pairCool.clear();
      onLog(ev, null); notify(ev, null); onChange();
      return;
    }
    if (k.startsWith('dsh/')) {
      notify(ev, sessions.get(ev.sid) || null);
      return;
    }
    if (k === 'session/disposed' || k === 'agent/disposed') {
      const existing = sessions.get(ev.sid);
      waitResolvers.delete(ev.sid);
      if (existing) {
        if (existing.parent) {
          const par = sessions.get(existing.parent);
          if (par) upsertSubHistory(par, existing.id, { status: 'done' });
        }
        sessions.delete(ev.sid);
        onLog(ev, existing); notify(ev, existing); onChange();
      }
      return;
    }

    const s = getSession(ev.sid, ev.parent);
    if (k === 'session/snapshot') {
      if (d.task) s.task = d.task;
      if (d.workspace) s.workspace = d.workspace;
      if (d.status) s.status = d.status;
      if (d.turn !== undefined) s.turn = d.turn;
      if (d.step !== undefined) s.step = d.step;
      if (Number.isFinite(d.tokens)) s.tokens = d.tokens;
      if (Number.isFinite(d.ctxPct)) s.ctxPct = d.ctxPct;
      if (d.tool !== undefined) s.tool = d.tool;
      if (d.toolTarget !== undefined) s.toolTarget = d.toolTarget;
      if (d.toolsUsed && typeof d.toolsUsed === 'object') s.toolsUsed = Object.assign({}, d.toolsUsed);
      s.waitingFor = d.waitingFor || null;
      s.questionOpts = d.questionOpts || null;
      s.stalled = !!d.stalled;
      s.stallSec = d.stallSec || 0;
      if (d.activity) s.activity = d.activity;
      const stIdx = Number.isInteger(d.stage) ? Math.max(0, Math.min(7, d.stage)) : (s.parent ? 4 : s.status === 'idle' ? 7 : 1);
      s.logical = stIdx; s.stage = stIdx; s.wp = [];
      s.x = targetXFor(s, stIdx); s.y = STAGES[stIdx].ay;
      if (s.parent) {
        const par = sessions.get(s.parent);
        if (par) upsertSubHistory(par, s.id, { label: s.label, task: s.task, status: s.status === 'idle' ? 'done' : 'running', tool: s.tool });
      }
      notify(ev, s); onChange();
      return;
    }

    if (k !== 'agent/stalled' && k !== 'ui/jump-session') { s.stalled = false; s.stallSec = 0; }
    if (k === 'session/created') {
      if (d.task) s.task = d.task;
      if (d.workspace) s.workspace = d.workspace;
      if (d.summary) s.activity = d.summary;
      if (s.parent) {
        const par = sessions.get(s.parent);
        if (par) {
          upsertSubHistory(par, s.id, { label: s.label, task: s.task, status: 'running' });
          if (!packets.some(p => p.toId === s.id && p.kind === 'dispatch')) spawnPacket(s.parent, s.id, 'dispatch');
        }
      }
    } else if (k === 'session/title') {
      if (d.title) s.task = d.title;
      if (s.parent) { const par = sessions.get(s.parent); if (par) upsertSubHistory(par, s.id, { task: s.task }); }
    } else if (k === 'agent/inbox/spliced') {
      if (d.task || d.summary) s.task = d.task || d.summary;
      if (d.workspace) s.workspace = d.workspace;
      s.status = 'running'; s.tool = ''; s.waitingFor = null; s.questionOpts = null; s.loopSteps = 0;
      s.activity = `💬 ${s.task}`;
      if (s.parent) { const par = sessions.get(s.parent); if (par) upsertSubHistory(par, s.id, { label: s.label, task: s.task, status: 'running' }); }
      pushHist(s, L(`收到：${s.task}`, `Inbox: ${s.task}`), 0);
    } else if (k === 'turn/start' || k === 'agent/inbox/claimed') {
      s.turn = d.turn ?? s.turn; s.step = 0; s.retriesInTurn = 0; s.status = 'running';
      s.activity = L(`🛂 预处理 · 第${s.turn}轮`, `🛂 Prep · Turn ${s.turn}`);
      if (k === 'turn/start') pushHist(s, L(`开启第 ${s.turn} 轮`, `Turn ${s.turn} started`), 1);
    } else if (k === 'agent/pre-step') {
      s.ctxPct = Math.min(96, s.ctxPct + 6);
      s.activity = s.ctxPct > 75 ? L('💦 记忆快溢出了', '💦 Context nearly full') : L(`📚 装填上下文 ${s.ctxPct}%`, `📚 Context ${s.ctxPct}%`);
    } else if (k === 'compaction/start') {
      STAGES[2].flag.compact = (STAGES[2].flag.compact || 0) + 1;
      stats.compactions++;
      s.activity = pick(tq().compact); sfx.play('compact');
      pushHist(s, d.summary || L('上下文超限，启动压缩', 'Context limit hit, compacting'), 2);
    } else if (k === 'compaction/summary') {
      if (Number.isFinite(d.savedTokens) && d.savedTokens > 0) {
        stats.savedTokens += d.savedTokens;
        s._compactSummed = true;
      }
      pushHist(s, d.summary || L('压缩摘要完成', 'Compaction summary ready'), 2);
    } else if (k === 'compaction/end') {
      STAGES[2].flag.compact = Math.max(0, (STAGES[2].flag.compact || 0) - 1);
      if (!s._compactSummed) {
        const saved = Math.max(12000, Math.round((s.ctxPct - 22) * 800));
        stats.savedTokens += saved;
      }
      s._compactSummed = false;
      s.ctxPct = 22; s.activity = L('✨ 浓缩完成！', '✨ Compacted!');
    } else if (k === 'agent/request') {
      s.step = d.step ?? s.step; s.tool = '';
      if (s.step >= 3) { s.loopSteps = s.step - 1; }
      s.activity = s.loopSteps >= 3 ? pick(tq().loop) : L(`🧠 推理 · 步${s.step}`, `🧠 Think · Step ${s.step}`);
    } else if (k === 'llm/stream') {
      const add = d.tokens || 90; s.tokens += add; stats.tokens += add;
      s.ctxPct = Math.min(96, s.ctxPct + 2);
      s.activity = L(`🧠 生成中 +${add}tok`, `🧠 Streaming +${add}tok`);
    } else if (k === 'llm/retry') {
      STAGES[3].flag.retry = performance.now() + 2000;
      stats.retries++; s.retriesInTurn = (s.retriesInTurn || 0) + 1;
      s.alert = 1.8; s.lastRetryAt = performance.now(); retryTimes.push(s.lastRetryAt);
      s.activity = pick(tq().retry); sfx.play('alert');
      pushHist(s, d.summary || L('限流 429，紧急抢修', 'HTTP 429 rate limit retry'), 3);
    } else if (k === 'assistant/message') {
      if (Number.isFinite(d.tokens) && d.tokens > 0) { s.tokens += d.tokens; stats.tokens += d.tokens; }
      if (Number.isFinite(d.ctxPct)) s.ctxPct = d.ctxPct;
      s.activity = d.toolCalls > 0 ? L(`💡 调 ${d.toolCalls} 个工具`, `💡 Calling ${d.toolCalls} tool(s)`) : L('🖨 排版最终回复', '🖨 Rendering reply');
    } else if (k === 'approval/wait') {
      s.waitingFor = 'approval'; s.questionOpts = null; stats.approvals++;
      s.activity = L(`✋ 等批示: ${d.target || '敏感命令'}`, `✋ Await approval: ${d.target || 'command'}`);
      flashQuip(s, pick(tq().wait), 2.2); sfx.play('wait');
      pushHist(s, L(`✋ 等待人类批准：${d.target || ''}`, `✋ Waiting approval: ${d.target || ''}`), 4);
    } else if (k === 'approval/resolved') {
      s.waitingFor = null; s.hop = 0.6;
      flashQuip(s, d.outcome === 'rejected' ? L('✋ 已拒绝', '✋ Rejected') : L('🫡 收到批示，开干！', '🫡 Approved, on it!'), 1.6); sfx.play('poke');
    } else if (k === 'question/wait') {
      s.waitingFor = 'question'; s.questionOpts = d.options || [L('继续', 'Continue'), L('跳过', 'Skip')]; stats.questions++;
      s.activity = `❓ ${d.question || L('等你回答', 'Waiting for answer')}`;
      sfx.play('wait');
      pushHist(s, L(`❓ 提问：${d.question || ''}`, `❓ Question: ${d.question || ''}`), 4);
    } else if (k === 'question/answered') {
      s.waitingFor = null; s.questionOpts = null; s.hop = 0.6;
      flashQuip(s, L(`👌 按「${d.choice || '好的'}」办！`, `👌 Going with "${d.choice || 'OK'}"!`), 1.8); sfx.play('poke');
      pushHist(s, L(`💬 已回复：${d.choice || '已确认'}`, `💬 Answered: ${d.choice || 'Confirmed'}`), 4);
    } else if (k === 'agent/stalled') {
      s.stalled = true; s.stallSec = d.sec || 15; stats.stalls++; s.alert = 2;
      s.activity = L(`⏱ 卡住 ${Math.round(s.stallSec)}s (${d.target || s.tool || 'bash'})`, `⏱ Stalled ${Math.round(s.stallSec)}s (${d.target || s.tool || 'bash'})`);
      sfx.play('alert');
      pushHist(s, L(`⏱ 超时无响应：${d.target || s.tool || ''}`, `⏱ Timed out: ${d.target || s.tool || ''}`), s.stage);
    } else if (k === 'tool/call') {
      s.tool = d.name || 'bash'; s.toolTarget = d.target || d.summary || s.tool;
      s.toolsUsed[s.tool] = (s.toolsUsed[s.tool] || 0) + 1;
      stats.tools[s.tool] = (stats.tools[s.tool] || 0) + 1;
      s.ctxPct = Math.min(96, s.ctxPct + 4);
      const meta = TOOL_SPOTS[s.tool] || { icon: '🔧', verb: s.tool };
      const verb = I18n && I18n.isEn() ? s.tool : meta.verb;
      s.activity = `${meta.icon} ${verb} ${d.target || ''}`.trim();
      if (s.parent) { const par = sessions.get(s.parent); if (par) upsertSubHistory(par, s.id, { tool: s.tool }); }
      sfx.play(s.tool === 'subagent' ? 'portal' : 'tool');
      pushHist(s, `${meta.icon} ${s.tool}: ${d.target || ''}`.trim(), 4);
    } else if (k === 'tool/result') {
      s.activity = L(`✓ ${d.target || d.name || '工具'} 完成`, `✓ ${d.target || d.name || 'tool'} done`);
    } else if (k === 'todo/write') {
      s.tool = 'todo.write';
      s.activity = `📋 ${d.summary || L('更新待办', 'Updated checklist')}`;
      pushHist(s, s.activity, 4);
    } else if (k === 'subagent/start') {
      stats.subagents++; s.tool = 'subagent'; s.activity = L('🤖 派子代理出动', '🤖 Subagent dispatched');
      sfx.play('portal');
      spawn(STAGES[4].x + 50, WALK_BOT - 24, 0, -25, P.cy, 0.8, 3);
      if (d.child) {
        const child = sessions.get(d.child);
        upsertSubHistory(s, d.child, {
          label: child ? child.label : `${s.label}·${L('子', 'sub')}${(s.subCount || 0) + 1}`,
          task: d.task || d.summary || '',
          status: 'running',
        });
        spawnPacket(s.id, d.child, 'dispatch');
      }
    } else if (k === 'subagent/end') {
      s.activity = L('📦 回收子代理成果', '📦 Subagent returned');
      if (d.child) {
        const okEnd = d.stopReason !== 'error' && d.ok !== false;
        upsertSubHistory(s, d.child, { status: okEnd ? 'done' : 'err' });
        spawnPacket(d.child, s.id, 'result', okEnd);
        const c = sessions.get(d.child);
        if (c) { c.returning = true; c.wp = []; c.activity = tq().subDeliver; }
      }
    } else if (k === 'turn/end') {
      s.waitingFor = null; s.questionOpts = null; s.stalled = false;
      const ok = !d.reason || d.reason.kind === 'completed';
      if (!s.parent && ok) stats.turns++;
      if (!ok) {
        s.alert = 3; s.hop = 0.7; s.activity = pick(tq().abort); sfx.play('alert');
        pushHist(s, L(`轮次中断 (${d.reason.kind})`, `Turn ended (${d.reason.kind})`), 6);
      } else {
        s.activity = L('💾 写入档案', '💾 Persisting'); sfx.play('done');
        pushHist(s, L(`第 ${s.turn} 轮完成`, `Turn ${s.turn} complete`), 6);
      }
    } else if (k === 'session/flush') {
      s.activity = L(`💾 落盘 · ${(s.tokens / 1000).toFixed(1)}k`, `💾 Flushed · ${(s.tokens / 1000).toFixed(1)}k`);
    } else if (k === 'agent/status') {
      s.status = d.status;
      if (d.status === 'idle') {
        s.tool = ''; s.loopSteps = 0; s.stalled = false;
        if (!s.parent && s.step >= 3) {
          firework(STAGES[7].x + 76, STAGES[7].y + 46);
          flashQuip(s, pick(tq().done), 2.8);
        }
        s.activity = s.style % 2 ? tq().idleB : tq().idleA;
      }
    } else if (k === 'agent/request-error') {
      s.alert = 3; s.activity = L('❌ 请求失败', '❌ Request failed'); sfx.play('alert');
      pushHist(s, d.summary || L('请求异常', 'Request error'), 3);
    }

    if (!s.returning) {
      const st = stageFor(ev);
      if (st !== null) moveTo(s, st);
    }
    onLog(ev, s);
    notify(ev, s);
    onChange();
  }

  // ==================== 社交微剧情：走廊相遇击掌 / 同病相怜 429 / 营地闲聊 / 子代理敬礼 ====================
  const meets = [], pairCool = new Map();
  let meetCool = 0;
  const recent429 = (s, now) => s.lastRetryAt && now - s.lastRetryAt < 25000;
  function startMeet(a, b, kind) {
    const q = tq();
    a.dir = b.x >= a.x ? 1 : -1; b.dir = -a.dir;
    a.meetT = b.meetT = 1.1;
    if (kind === 'salute') {
      const c = a.parent ? a : b, p = c === a ? b : a;
      flashQuip(c, pick(q.salute || ['🫡 出发！']), 1.9); flashQuip(p, '👍 去吧，早点回来', 1.7);
    } else {
      const pool = (kind === '429' ? q.meet429 : kind === 'chat' ? q.chat : q.meet) || q.meet || [['👋 嗨', '👋 嗨']];
      const pr = pick(pool);
      flashQuip(a, pr[0], 2.4);
      setTimeout(() => sessions.has(b.id) && flashQuip(b, pr[1], 2.2), 650);
    }
    const mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y);
    meets.push({ x: mx, y: my, age: 0, dur: 1.6, kind, a: a.id, b: b.id });
    if (kind !== 'salute') window.PixelArt.burst(mx, my - 28, P.ye, 6, 30);
    stats.meets++; sfx.play('meet');
    notify({ kind: 'social/meet', sid: a.id, data: { kind, with: b.id }, t: Date.now() }, a);
  }
  function updateSocial(dt) {
    for (let i = meets.length - 1; i >= 0; i--) { meets[i].age += dt; if (meets[i].age >= meets[i].dur) meets.splice(i, 1); }
    if (meetCool > 0) { meetCool -= dt; return; }
    const now = performance.now();
    const list = [...sessions.values()].filter(s => !s.returning && s.mode === 'walk' && !s.waitingFor && !s.stalled && !(s.meetT > 0));
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (Math.abs(a.y - b.y) > 4) continue;
      const dx = Math.abs(a.x - b.x);
      const key = a.id < b.id ? a.id + '|' + b.id : b.id + '|' + a.id;
      if ((pairCool.get(key) || 0) > now) continue;
      let kind = null;
      const isChild = a.parent === b.id || b.parent === a.id;
      if (isChild) { if (dx < 26) kind = 'salute'; }
      else if (a.parent || b.parent) continue;
      else if (a.stage === 7 && b.stage === 7 && a.status === 'idle' && b.status === 'idle' && !a.walking && !b.walking) { if (dx < 34) kind = 'chat'; }
      else if ((a.walking || b.walking) && dx < 18) kind = (recent429(a, now) || recent429(b, now)) ? '429' : 'meet';
      if (!kind) continue;
      pairCool.set(key, now + (kind === 'salute' ? 1e9 : kind === 'chat' ? 30000 : 20000));
      startMeet(a, b, kind); meetCool = 2.2; return;
    }
  }

  // ==================== 天气：随负载实时变化（自动 / 可强制预览） ====================
  const retryTimes = [];
  const weather = { level: 'calm', k: { busy: 0, storm: 0 }, rainbow: 0, score: 0, force: null, pendT: 0 };
  function updateWeather(dt) {
    const now = performance.now();
    while (retryTimes.length && now - retryTimes[0] > 30000) retryTimes.shift();
    let running = 0, block = 0, loops = 0;
    sessions.forEach(s => {
      if (s.parent) return;
      if (s.status === 'running') running++;
      if (s.waitingFor || s.stalled) block++;
      if (s.loopSteps >= 3 && s.status === 'running') loops++;
    });
    const score = running + retryTimes.length * 1.5 + block + loops;
    weather.score = score;
    let lvl = score >= 5 ? 'storm' : score >= 3 ? 'busy' : 'calm';
    const f = weather.force;
    if (f) lvl = f === 'rainbow' ? 'calm' : f;
    if (lvl !== weather.level) {
      weather.pendT += dt;
      if (f || weather.pendT > 2.5) {
        const from = weather.level; weather.level = lvl; weather.pendT = 0;
        if (from === 'storm' && lvl !== 'storm') weather.rainbow = 1;
        notify({ kind: 'weather/change', sid: '—', data: { from, to: lvl, rainbow: weather.rainbow > 0 }, t: Date.now() }, null);
      }
    } else weather.pendT = 0;
    if (f === 'rainbow') weather.rainbow = 1;
    else if (weather.rainbow > 0) weather.rainbow = Math.max(0, weather.rainbow - dt / 14);
    const tb = lvl !== 'calm' ? 1 : 0, ts = lvl === 'storm' ? 1 : 0, r = Math.min(1, dt * 0.9);
    weather.k.busy += (tb - weather.k.busy) * r;
    weather.k.storm += (ts - weather.k.storm) * r;
  }
  window.PixelArt.on('thunder', () => sfx.play('thunder'));

  function tick(dt, now) {
    if (STAGES[3].flag.retry && now > STAGES[3].flag.retry) STAGES[3].flag.retry = 0;
    if (paused) return;
    const pktDt = dt * Math.min(2, speed);
    updateCat(pktDt);
    updateSocial(pktDt);
    for (let i = packets.length - 1; i >= 0; i--) {
      const pk = packets[i], a = sessions.get(pk.fromId), b = sessions.get(pk.toId);
      if (a) { pk.fromPos.x = a.x; pk.fromPos.y = a.y; }
      if (b) { pk.toPos.x = b.x; pk.toPos.y = b.y; }
      pk.age += pktDt;
      if (pk.age >= pk.dur) { packets[i] = packets[packets.length - 1]; packets.pop(); }
    }
    updateWeather(dt);
    const ms = dt * 1000 * speed;

    sessions.forEach(s => {
      if (s.alert > 0) s.alert = Math.max(0, s.alert - dt * speed);
      if (s.hop > 0) s.hop = Math.max(0, s.hop - dt * 2.2);
      if (s.quipT > 0) { s.quipT -= dt; if (s.quipT <= 0) s.quip = ''; }
      if (s.stalled) {
        s.stallSec += dt * speed;
        s.activity = L(`⏱ 卡住 ${Math.floor(s.stallSec)}s (${s.toolTarget || s.tool || 'bash'})`, `⏱ Stalled ${Math.floor(s.stallSec)}s (${s.toolTarget || s.tool || 'bash'})`);
      }

      if (s.status === 'running') {
        const bucket = (s.waitingFor || s.stalled) ? 'wait'
          : (s.stage === 2 && STAGES[2].flag.compact > 0) ? 'compact'
          : s.stage === 3 ? 'infer' : s.stage === 4 ? 'tools' : 'other';
        s.timeBy[bucket] += ms;
        stats.timeBy[bucket] += ms;
      }

      if (s.meetT > 0) { s.meetT = Math.max(0, s.meetT - dt * Math.min(2, speed)); s.walking = false; return; }

      if (s.returning && s.parent) {
        const par = sessions.get(s.parent);
        if (!par) { sessions.delete(s.id); onChange(); return; }
        const dx = par.x - s.x, dy = (par.y - 12) - s.y, d = Math.hypot(dx, dy), v = 185 * speed * dt;
        if (d <= v + 4) {
          for (let i = 0; i < 10; i++) spawn(par.x, par.y - 14, (Math.random() - 0.5) * 60, -25 - Math.random() * 25, P.ye, 0.7, 2, 40);
          par.hop = 0.5; flashQuip(par, tq().subRecv, 1.8);
          sessions.delete(s.id); onChange(); return;
        }
        s.x += dx / d * v; s.y += dy / d * v; s.walking = true;
        return;
      }

      if (s.wp.length) {
        const w = s.wp[0], dx = w.x - s.x, dy = w.y - s.y, d = Math.hypot(dx, dy);
        const v = (w.mode === 'tube' ? 210 : w.mode === 'climb' ? 115 : 135) * speed * dt;
        s.mode = w.mode; s.walking = true;
        if (Math.abs(dx) > 1) s.dir = dx > 0 ? 1 : -1;
        if (d <= v) {
          s.x = w.x; s.y = w.y;
          if (w.stage !== undefined) s.stage = w.stage;
          s.wp.shift();
          s.trail.push({ x: s.x, y: s.y - 6 }); if (s.trail.length > 14) s.trail.shift();
        } else {
          s.x += dx / d * v; s.y += dy / d * v;
        }
      } else {
        s.mode = 'walk'; s.walking = false;
        const tx = targetXFor(s, s.stage);
        s.x += (tx - s.x) * Math.min(1, dt * 6);
      }
    });
  }

  // ==================== 剧本式模拟器 ====================
  const sleep = ms => new Promise(res => {
    let left = ms;
    const step = () => { if (!simOn) return res(); if (!paused) left -= 50 * speed; left <= 0 ? res() : setTimeout(step, 50); };
    step();
  });
  const emit = (sid, kind, data = {}, parent) => ingest({ sid, parent, kind, data, t: Date.now() });

  function waitWithResolver(sid, kind, payload, onDone) {
    return new Promise(res => {
      emit(sid, kind, payload);
      let done = false;
      const finish = arg => {
        if (done) return; done = true; waitResolvers.delete(sid);
        onDone(arg); res(arg);
      };
      waitResolvers.set(sid, finish);
      sleep(9500).then(() => finish(null)); // 演示模式 9.5s 自动继续，避免无人操作永久停住
    });
  }

  async function simTurn(sid, turn, parent, customScen) {
    const scen = customScen || pick(SCENARIOS);
    emit(sid, 'agent/inbox/spliced', { task: scen.task, workspace: scen.workspace || '', summary: scen.task }, parent); await sleep(1500);
    emit(sid, 'agent/inbox/claimed', { turn }, parent);
    emit(sid, 'turn/start', { turn }, parent); await sleep(1200);

    emit(sid, 'agent/pre-step', { turn, summary: '系统提示 + 历史 + 工具定义' }, parent); await sleep(900);
    const cur = sessions.get(sid);
    if (flags.compact.delete(sid) || (!parent && ((cur && cur.ctxPct > 78) || Math.random() < 0.18))) {
      emit(sid, 'compaction/start', { turn, summary: '历史 78k → 16k tokens' }, parent); await sleep(2400);
      emit(sid, 'compaction/end', { turn, summary: '压缩完成' }, parent);
    }
    emit(sid, 'request/header', { summary: 'reason: step' }, parent); await sleep(650);

    const steps = scen.steps.slice();
    for (let i = 0; i <= steps.length; i++) {
      if (flags.abort.has(sid)) break;
      const stepNo = i + 1;
      emit(sid, 'agent/request', { turn, step: stepNo, summary: `第 ${stepNo} 步推理` }, parent); await sleep(800);
      for (let k = 0; k < 2; k++) {
        emit(sid, 'llm/stream', { tokens: 60 + Math.floor(Math.random() * 190), summary: '流式输出 tokens' }, parent);
        await sleep(580);
      }
      if (flags.retry.delete(sid) || Math.random() < 0.08) {
        emit(sid, 'llm/retry', { summary: 'HTTP 429 限流，退避重试' }, parent); await sleep(1800);
      }
      if (!parent && flags.compact.delete(sid)) {
        emit(sid, 'compaction/start', { turn, summary: '手动触发上下文压缩' }, parent); await sleep(2200);
        emit(sid, 'compaction/end', { turn }, parent);
      }
      if (!parent && flags.subagent.delete(sid)) steps.splice(i, 0, ['subagent', '并行调研子任务']);

      const isFinal = i === steps.length;
      emit(sid, 'assistant/message', { turn, step: stepNo, toolCalls: isFinal ? 0 : 1,
        summary: isFinal ? '输出最终答复' : `调用 ${steps[i][0]}` }, parent);
      await sleep(650);
      if (isFinal) break;

      const [tool, target] = steps[i];
      if (!parent && (flags.approval.delete(sid) || (tool === 'bash' && Math.random() < 0.18))) {
        await waitWithResolver(sid, 'approval/wait', { target: `${tool}: ${target}`, summary: `等待批准：${tool} ${target}` },
          () => emit(sid, 'approval/resolved', { target, summary: '人类已批准' }));
        if (flags.abort.has(sid)) break;
      } else if (!parent && (flags.question.delete(sid) || (i === 1 && Math.random() < 0.14))) {
        const q = pick(QUESTIONS);
        await waitWithResolver(sid, 'question/wait', { question: q.q, options: q.opts, summary: `提问：${q.q}` },
          choice => emit(sid, 'question/answered', { choice: choice || q.opts[0], summary: `回答：${choice || q.opts[0]}` }));
        if (flags.abort.has(sid)) break;
      }

      emit(sid, 'tool/call', { turn, step: stepNo, name: tool, target, summary: `${tool} ${target}` }, parent);
      if (!parent && flags.stall.delete(sid)) {
        await sleep(500);
        const action = await waitWithResolver(sid, 'agent/stalled', { target, sec: 18, summary: `${tool} ${target} 超时无响应` },
          act => { if (act === 'abort') flags.abort.add(sid); });
        if (action === 'abort' || flags.abort.has(sid)) break;
      } else if (tool === 'subagent') {
        await sleep(650);
        const childId = `${sid}.sub${++seq}`;
        const [subTask, subSteps] = pick(SUB_TASKS);
        emit(sid, 'subagent/start', { child: childId, task: subTask, summary: `派出子代理：${subTask}` }, parent);
        await simTurn(childId, 1, sid, { task: subTask, steps: subSteps });
        emit(sid, 'subagent/end', { child: childId, summary: '子代理带回包裹' }, parent);
        await sleep(1100);
      } else {
        await sleep(1650);
      }
      if (flags.abort.has(sid)) break;
      emit(sid, 'tool/result', { turn, step: stepNo, name: tool, target, summary: `${target} ✓` }, parent);
      await sleep(650);
    }

    if (parent) return;
    if (flags.abort.delete(sid)) {
      emit(sid, 'turn/end', { turn, reason: { kind: 'aborted' }, summary: '用户中断' }, parent);
    } else {
      await sleep(1300);
      emit(sid, 'turn/end', { turn, reason: { kind: 'completed' }, summary: '本轮完成' }, parent);
    }
    await sleep(850);
    emit(sid, 'session/flush', { summary: '会话日志 & 记忆落盘' }, parent); await sleep(950);
    emit(sid, 'agent/status', { status: 'idle', summary: '进入待机' }, parent);
  }

  async function spawnSimSession(idx) {
    const sid = 'ses_' + (++seq).toString(36) + Math.random().toString(36).slice(2, 4);
    emit(sid, 'session/created', { summary: '新建会话' });
    let turn = 1;
    while (simOn) {
      await simTurn(sid, turn++, null, idx !== undefined ? SCENARIOS[idx % SCENARIOS.length] : null);
      idx = undefined;
      await sleep(3200 + Math.random() * 4500);
    }
  }

  // ==================== 实时 SSE ====================
  let es = null;
  function connectSSE(url) {
    if (es) es.close();
    es = new EventSource(url);
    es.onmessage = m => { try { const ev = JSON.parse(m.data); if (!paused) ingest(ev); } catch (_) {} };
    es.onopen = () => onLog({ kind: 'sse/open', sid: '—', data: { summary: L(`已连接 ${url}`, `Connected ${url}`) } }, null);
    es.onerror = () => onLog({ kind: 'sse/error', sid: '—', data: { summary: L('连接中断，自动重连中…', 'Disconnected, reconnecting…') } }, null, true);
  }
  function closeSSE() { if (es) { es.close(); es = null; } }

  function postControl(path, payload) {
    if (!dshLive || typeof fetch !== 'function') return Promise.resolve(null);
    return fetch(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-dsh-pixel-world': '1' },
      body: JSON.stringify(payload),
    }).then(r => r.json().catch(() => null)).catch(() => null);
  }

  // 互动 & 介入 API
  function petCat() {
    const m = tm(), meta = I18n ? I18n.themeMeta(window.PixelArt.getTheme()) : null;
    const mName = (meta && meta.mascotName) || m.name;
    stats.catPets++; cat.hearts = 1.4; cat.state = 'sit'; cat.timer = 4;
    cat.msg = pick(m.petMsgs); cat.msgT = 2.2;
    sfx.play(m.sound || 'meow');
    return L(
      `<b>${mName}（常驻吉祥物，不占会话数）</b>${cat.msg} · 已互动 ${stats.catPets} 次`,
      `<b>${mName} (Resident Mascot)</b>${cat.msg} · Petted ${stats.catPets}x`
    );
  }
  function steerSession(sid, text, mode) {
    const s = sessions.get(sid); if (!s || !text) return;
    const effectiveMode = mode || (s.status === 'idle' ? 'followup' : 'steer');
    s.hop = 0.5; s.loopSteps = 0; sfx.play('poke');
    flashQuip(s, L(`📢 ${effectiveMode === 'followup' ? '续问' : '收到纠偏'}：${text.slice(0, 14)}`, `📢 ${effectiveMode === 'followup' ? 'Follow-up' : 'Steer'}: ${text.slice(0, 14)}`), 2.6);
    pushHist(s, L(`📢 ${effectiveMode === 'followup' ? '追加任务(followup)' : '插话纠偏(steer)'}：${text}`, `📢 ${effectiveMode === 'followup' ? 'Follow-up' : 'Steer'}: ${text}`), s.stage);
    if (dshLive) {
      postControl('/pixel-world/steer', { sid, text, mode: effectiveMode }).then(res => {
        if (res && res.ok === false) {
          s.alert = 1.5;
          onLog({ kind: 'steer/error', sid, data: { summary: res.error || L('发送失败', 'Send failed') }, t: Date.now() }, s, true);
        }
      });
    }
    try { window.parent !== window && window.parent.postMessage({ type: 'pixel-world/steer-session', sid, text, mode: effectiveMode, viaHttp: dshLive }, '*'); } catch (_) {}
    onLog({ kind: 'agent/' + effectiveMode, sid, data: { summary: text }, t: Date.now() }, s);
    onChange();
  }
  function cancelSession(sid) {
    const s = sessions.get(sid); if (!s) return false;
    s.alert = 1.5; s.hop = 0.5; sfx.play('alert');
    if (dshLive) {
      postControl('/pixel-world/cancel', { sid }).then(res => {
        if (res && res.ok === false) {
          onLog({ kind: 'cancel/error', sid, data: { summary: res.error || L('中断失败', 'Cancel failed') }, t: Date.now() }, s, true);
        }
      });
      pushHist(s, L('🛑 请求中断本轮 (agent.cancel)', '🛑 Cancel requested (agent.cancel)'), s.stage);
      onLog({ kind: 'agent/cancel', sid, data: { summary: L('请求中断本轮', 'Cancel requested') }, t: Date.now() }, s);
      onChange();
      return true;
    }
    return !!trigger('abort', sid);
  }
  function resolveWait(sid, arg) {
    if (dshLive) {
      const s = sessions.get(sid);
      if (!s) return false;
      const kind = s.waitingFor || (s.stalled ? 'stall' : null);
      if (!kind) return false;
      const decision = arg === 'abort' ? 'reject' : 'approve';
      const choice = (typeof arg === 'string' && arg !== 'abort' && arg !== 'retry') ? arg : undefined;
      postControl('/pixel-world/resolve', { sid, kind, decision, choice });
      if (kind === 'approval') {
        s.waitingFor = null; s.hop = 0.6;
        if (decision === 'reject') s.alert = 1.5;
        flashQuip(s, decision === 'reject' ? L('✋ 已拒绝', '✋ Rejected') : L('🫡 收到批示，开干！', '🫡 Approved, on it!'), 1.6);
      } else if (kind === 'question') {
        s.waitingFor = null; s.questionOpts = null; s.hop = 0.6;
        flashQuip(s, L(`👌 按「${choice || '好的'}」办！`, `👌 Going with "${choice || 'OK'}"!`), 1.8);
      } else if (kind === 'stall') {
        s.stalled = false; s.stallSec = 0;
      }
      onChange();
      return true;
    }
    const fn = waitResolvers.get(sid);
    if (fn) { fn(arg); return true; }
    const s = sessions.get(sid);
    if (!s) return false;
    if (s.waitingFor === 'approval') { ingest({ sid, kind: 'approval/resolved', data: {}, t: Date.now() }); return true; }
    if (s.waitingFor === 'question') { ingest({ sid, kind: 'question/answered', data: { choice: arg || L('已确认', 'Confirmed') }, t: Date.now() }); return true; }
    if (s.stalled) { s.stalled = false; if (arg === 'abort') flags.abort.add(sid); onChange(); return true; }
    return false;
  }
  function jumpToSession(sid) {
    const s = sessions.get(sid); if (!s) return;
    s.hop = 0.5; sfx.play('poke');
    try { window.parent !== window && window.parent.postMessage({ type: 'pixel-world/focus-session', sid, parent: s.parent || null }, '*'); } catch (_) {}
    onLog({ kind: 'ui/jump-session', sid, data: { summary: L(`跳转到会话 ${s.label} (${sid})`, `Jump to session ${s.label} (${sid})`) }, t: Date.now() }, s);
  }
  function pokeSprite(sid) {
    const s = sessions.get(sid); if (!s) return;
    if (s.waitingFor === 'approval') { resolveWait(sid); return; }
    if (s.waitingFor === 'question') { resolveWait(sid, s.questionOpts?.[0]); return; }
    if (s.stalled) { resolveWait(sid, 'retry'); return; }
    s.hop = 0.6; sfx.play('poke');
    flashQuip(s, pick(tq().poke), 2.0);
  }
  function trigger(type, sid) {
    const target = sid && sessions.has(sid) ? sid : [...sessions.values()].find(s => !s.parent && s.status === 'running')?.id;
    if (!target) return null;
    flags[type]?.add(target);
    const s = sessions.get(target);
    if (type === 'abort') {
      if (s) s.alert = 1.5;
      if (waitResolvers.has(target)) waitResolvers.get(target)('abort');
    }
    return target;
  }

  return {
    sessions, packets, cat, stats, sfx, meets, weather,
    onEvent(fn) { evListeners.push(fn); },
    forceWeather(v) { weather.force = v || null; if (!v) weather.rainbow = 0; },
    setHandlers(logFn, changeFn) { onLog = logFn; onChange = changeFn; },
    setSpeed(v) { speed = v; },
    getSpeed: () => speed,
    setPaused(v) { paused = v; },
    isPaused: () => paused,
    isLive: () => dshLive,
    setLiveMode(on) { dshLive = !!on; },
    setSimMode(on) { simOn = on; if (on) { dshLive = false; closeSSE(); } sessions.clear(); waitResolvers.clear(); meets.length = 0; packets.length = 0; pairCool.clear(); retryTimes.length = 0; seq = 0; topNum = 0; resetStats(); onChange(); },
    startDemo() { simOn = true; dshLive = false; spawnSimSession(0); setTimeout(() => simOn && spawnSimSession(2), 1800); setTimeout(() => simOn && spawnSimSession(4), 4200); },
    addSession: () => simOn && spawnSimSession(),
    trigger,
    petCat, steerSession, cancelSession, resolveWait, jumpToSession, pokeSprite,
    connectSSE, ingest, tick,
  };
})();

