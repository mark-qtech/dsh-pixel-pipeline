'use strict';
// 状态机、走廊/梯子/光柱寻路、剧本式模拟器、SSE 接入、8-bit 可选音效
window.PixelSim = (() => {
  const { STAGES, TOOL_SPOTS, WALK_TOP, WALK_BOT, X_LADDER, X_TUBE, P, spawn } = window.PixelArt;
  const COLORS = [P.rd, P.bl, P.gr, P.or, P.pk, P.ye, '#5eead4', '#b8f26b'];

  // 8-bit 极简合成音效（默认关闭）
  const sfx = {
    on: false, ctx: null,
    tone(freq, dur = 0.06, type = 'square', vol = 0.04, slide = 0) {
      if (!this.on) return;
      try {
        this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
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
      else if (k === 'done') { this.tone(523, 0.07); setTimeout(() => this.tone(659, 0.09), 70); }
      else if (k === 'alert') this.tone(240, 0.12, 'sawtooth', 0.06, 150);
    },
  };

  // 具象化研发剧本：让每个会话一看就懂在干什么
  const SCENARIOS = [
    { task: '修 OAuth 登录 500', steps: [
      ['fs.read', 'src/auth.ts'], ['fs.read', 'src/callback.ts'],
      ['fs.edit', 'src/callback.ts'], ['bash', 'npm test auth'] ] },
    { task: '给解析器补单测', steps: [
      ['fs.glob', 'src/parser/*.ts'], ['fs.read', 'src/parser/ast.ts'],
      ['fs.edit', 'test/ast.test.ts'], ['bash', 'vitest run'] ] },
    { task: '排查 CI 构建超时', steps: [
      ['web.fetch', 'CI job #842 日志'], ['subagent', '对比依赖锁文件'],
      ['fs.edit', '.github/ci.yml'], ['bash', 'pnpm build'] ] },
    { task: '调研 WebGPU 方案', steps: [
      ['web.search', 'WebGPU adapter 兼容'], ['web.fetch', 'MDN WebGPU 指南'],
      ['todo.write', '整理 4 条迁移清单'] ] },
    { task: '优化 SQLite 慢查询', steps: [
      ['fs.read', 'db/queries.sql'], ['bash', 'EXPLAIN QUERY PLAN'],
      ['fs.edit', 'db/schema.sql'], ['bash', 'npm run bench'] ] },
    { task: '重构插件设置页', steps: [
      ['fs.read', 'config-ui.js'], ['subagent', '检查多语言键'],
      ['fs.edit', 'config-ui.js'], ['bash', 'node --test'] ] },
    { task: '总结 arXiv 论文', steps: [
      ['web.fetch', 'arxiv/2611.0412'], ['todo.write', '提炼 3 个核心公式'] ] },
    { task: '清理过期接口代码', steps: [
      ['fs.glob', 'api/v1/**/*.ts'], ['fs.edit', 'api/router.ts'], ['bash', 'tsc --noEmit'] ] },
  ];
  const SUB_TASKS = [
    ['查依赖版本冲突', [['fs.read', 'package-lock.json'], ['bash', 'npm ls']]],
    ['复现失败用例', [['fs.read', 'test/e2e.spec.ts'], ['bash', 'node --test']]],
    ['核对翻译键缺失', [['fs.glob', 'locale/*.json'], ['fs.read', 'locale/zh.json']]],
    ['检索历史提交', [['bash', 'git log -n 10'], ['fs.read', 'CHANGELOG.md']]],
  ];

  const sessions = new Map();
  let seq = 0, topNum = 0, colorIdx = 0, speed = 1, paused = false, simOn = true;
  let onLog = () => {}, onChange = () => {};
  const flags = { abort: new Set(), compact: new Set(), subagent: new Set(), retry: new Set() };

  function getSession(id, parent) {
    let s = sessions.get(id);
    if (!s) {
      const par = parent && sessions.get(parent);
      const startStage = par ? 4 : 7;
      const st = STAGES[startStage];
      const ci = par ? par.colorIdx : (colorIdx++);
      let label;
      if (par) { par.subCount = (par.subCount || 0) + 1; label = `${par.label}·子${par.subCount}`; }
      else { label = `#${++topNum}`; }
      s = {
        id, parent: parent || null, label,
        colorIdx: ci, color: par ? par.color : COLORS[ci % COLORS.length],
        style: ci % 6,
        stage: startStage, logical: startStage,
        x: par ? STAGES[4].x + 50 : st.ax, y: st.ay,
        dir: 1, mode: 'walk', walking: false,
        wp: [], // 精确路径点 [{x, y, mode, stage?}]
        status: par ? 'running' : 'idle',
        turn: 0, step: 0, tokens: 0,
        task: par ? '执行子任务' : '等待任务',
        activity: par ? '🤖 启动中' : '☕ 待机',
        tool: '', toolTarget: '',
        toolsUsed: {}, history: [], trail: [],
        alert: 0, done: false, fade: 1, born: performance.now(),
      };
      sessions.set(id, s);
      onChange();
    }
    return s;
  }

  // 把房间跳转转成沿走廊 + 木梯/光柱的真实路点（绝不斜穿墙壁）
  function buildWaypoints(fromStage, toStage, targetX) {
    if (fromStage === toStage) {
      return [{ x: targetX, y: STAGES[toStage].ay, mode: 'walk', stage: toStage }];
    }
    const fw = (toStage - fromStage + 8) % 8, bw = (fromStage - toStage + 8) % 8;
    const stepDir = fw <= bw ? 1 : -1;
    const hops = Math.min(fw, bw);
    const pts = [];
    let cur = fromStage;
    for (let i = 0; i < hops; i++) {
      const nxt = (cur + stepDir + 8) % 8;
      if (cur === 3 && nxt === 4) {
        pts.push({ x: X_TUBE, y: WALK_TOP, mode: 'walk' });
        pts.push({ x: X_TUBE, y: WALK_BOT, mode: 'tube', stage: 4 });
      } else if (cur === 4 && nxt === 3) {
        pts.push({ x: X_TUBE, y: WALK_BOT, mode: 'walk' });
        pts.push({ x: X_TUBE, y: WALK_TOP, mode: 'tube', stage: 3 });
      } else if (cur === 7 && nxt === 0) {
        pts.push({ x: X_LADDER, y: WALK_BOT, mode: 'walk' });
        pts.push({ x: X_LADDER, y: WALK_TOP, mode: 'climb', stage: 0 });
      } else if (cur === 0 && nxt === 7) {
        pts.push({ x: X_LADDER, y: WALK_TOP, mode: 'walk' });
        pts.push({ x: X_LADDER, y: WALK_BOT, mode: 'climb', stage: 7 });
      } else {
        const isLast = i === hops - 1;
        pts.push({ x: isLast ? targetX : STAGES[nxt].ax, y: STAGES[nxt].ay, mode: 'walk', stage: nxt });
      }
      cur = nxt;
    }
    const last = pts[pts.length - 1];
    if (!last || Math.abs(last.x - targetX) > 2) {
      pts.push({ x: targetX, y: STAGES[toStage].ay, mode: 'walk', stage: toStage });
    }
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
    // 同房多小人左右错开（右列房间避开能量电梯）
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
    const add = buildWaypoints(from, stage, tx);
    // 事件非常密时压缩中间队列，直接从当前位置转向新目标
    if (s.wp.length > 4) s.wp = buildWaypoints(s.stage, stage, tx);
    else s.wp.push(...add);
  }

  function pushHist(s, text, stage) {
    const tm = new Date().toTimeString().slice(0, 8);
    s.history.unshift({ tm, text, stage });
    if (s.history.length > 10) s.history.pop();
  }

  // ==================== DSH 原始事件 → 阶段 & 活态文案 ====================
  function stageFor(ev) {
    const k = ev.kind, d = ev.data || {};
    switch (k) {
      case 'agent/inbox/spliced': return 0;
      case 'agent/inbox/claimed': case 'turn/start': return 1;
      case 'agent/pre-step': case 'request/header': case 'compaction/start': case 'compaction/end': return 2;
      case 'agent/request': case 'llm/stream': case 'llm/retry': return 3;
      case 'assistant/message': return d.toolCalls > 0 ? 3 : 5;
      case 'tool/call': case 'tool/result': case 'subagent/start': case 'subagent/end': return 4;
      case 'turn/end': case 'session/flush': return 6;
      case 'agent/status': return d.status === 'idle' ? 7 : null;
      default: return null;
    }
  }

  function ingest(ev) {
    const s = getSession(ev.sid, ev.parent), d = ev.data || {}, k = ev.kind;
    if (k === 'agent/inbox/spliced') {
      if (d.task) s.task = d.task;
      else if (d.summary) s.task = d.summary;
      s.status = 'running'; s.tool = '';
      s.activity = `💬 ${s.task}`;
      pushHist(s, `收到：${s.task}`, 0);
    } else if (k === 'turn/start' || k === 'agent/inbox/claimed') {
      s.turn = d.turn ?? s.turn; s.step = 0; s.status = 'running';
      s.activity = `🛂 预处理 · 第${s.turn}轮`;
      if (k === 'turn/start') pushHist(s, `开启第 ${s.turn} 轮`, 1);
    } else if (k === 'agent/pre-step') {
      s.activity = '📚 拼装上下文';
    } else if (k === 'compaction/start') {
      STAGES[2].flag.compact = (STAGES[2].flag.compact || 0) + 1;
      s.activity = '🗜 压缩上下文!'; sfx.play('compact');
      pushHist(s, d.summary || '上下文超限，启动压缩', 2);
    } else if (k === 'compaction/end') {
      STAGES[2].flag.compact = Math.max(0, (STAGES[2].flag.compact || 0) - 1);
      s.activity = '✨ 压缩完成';
    } else if (k === 'agent/request') {
      s.step = d.step ?? s.step; s.tool = '';
      s.activity = `🧠 推理 · 步${s.step}`;
    } else if (k === 'llm/stream') {
      const add = d.tokens || 0; s.tokens += add;
      s.activity = `🧠 生成中 +${add || 90}tok`;
    } else if (k === 'llm/retry') {
      STAGES[3].flag.retry = performance.now() + 1800;
      s.alert = 1.6; s.activity = '⚡ 限流重试中'; sfx.play('alert');
      pushHist(s, d.summary || '模型限流，退避重试', 3);
    } else if (k === 'assistant/message') {
      s.activity = d.toolCalls > 0 ? `💡 决定调 ${d.toolCalls} 个工具` : '🖨 排版最终回复';
    } else if (k === 'tool/call') {
      s.tool = d.name || 'bash'; s.toolTarget = d.target || d.summary || s.tool;
      s.toolsUsed[s.tool] = (s.toolsUsed[s.tool] || 0) + 1;
      const meta = TOOL_SPOTS[s.tool] || { icon: '🔧', verb: s.tool };
      s.activity = `${meta.icon} ${meta.verb} ${d.target || ''}`.trim();
      sfx.play(s.tool === 'subagent' ? 'portal' : 'tool');
      pushHist(s, `${meta.icon} ${s.tool}: ${d.target || ''}`.trim(), 4);
    } else if (k === 'tool/result') {
      s.activity = `✓ ${d.target || d.name || '工具'} 完成`;
    } else if (k === 'subagent/start') {
      s.tool = 'subagent'; s.activity = '🤖 派子代理出动';
      sfx.play('portal');
      spawn(STAGES[4].x + 58, WALK_BOT - 24, 0, -25, P.cy, 0.8, 3);
    } else if (k === 'subagent/end') {
      s.activity = '📦 回收子代理结果';
      if (d.child) { const c = sessions.get(d.child); if (c) c.done = true; }
    } else if (k === 'turn/end') {
      const ok = !d.reason || d.reason.kind === 'completed';
      if (!ok) { s.alert = 3; s.activity = '✋ 已中断'; sfx.play('alert'); pushHist(s, `轮次中断 (${d.reason.kind})`, 6); }
      else { s.activity = '💾 写入档案'; sfx.play('done'); pushHist(s, `第 ${s.turn} 轮完成`, 6); }
    } else if (k === 'session/flush') {
      s.activity = `💾 落盘 · ${(s.tokens / 1000).toFixed(1)}k`;
    } else if (k === 'agent/status') {
      s.status = d.status;
      if (d.status === 'idle') { s.tool = ''; s.activity = '☕ 待机 · 等追问'; }
    } else if (k === 'agent/request-error') {
      s.alert = 3; s.activity = '❌ 请求失败'; sfx.play('alert');
      pushHist(s, d.summary || '请求异常', 3);
    }

    const st = stageFor(ev);
    if (st !== null) moveTo(s, st);
    onLog(ev, s);
    onChange();
  }

  function tick(dt, now) {
    if (STAGES[3].flag.retry && now > STAGES[3].flag.retry) STAGES[3].flag.retry = 0;
    if (paused) return;
    sessions.forEach(s => {
      if (s.alert > 0) s.alert = Math.max(0, s.alert - dt * speed);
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
      if (s.done && !s.wp.length && s.stage === 7) {
        s.fade -= dt * 0.9;
        if (s.fade <= 0) { sessions.delete(s.id); onChange(); }
      }
    });
  }

  // ==================== 剧本式模拟器 ====================
  const sleep = ms => new Promise(res => {
    let left = ms;
    const step = () => { if (!simOn) return res(); if (!paused) left -= 50 * speed; left <= 0 ? res() : setTimeout(step, 50); };
    step();
  });
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const emit = (sid, kind, data = {}, parent) => ingest({ sid, parent, kind, data, t: Date.now() });

  async function simTurn(sid, turn, parent, customScen) {
    const scen = customScen || pick(SCENARIOS);
    emit(sid, 'agent/inbox/spliced', { task: scen.task, summary: scen.task }, parent); await sleep(1500);
    emit(sid, 'agent/inbox/claimed', { turn }, parent);
    emit(sid, 'turn/start', { turn }, parent); await sleep(1300);

    emit(sid, 'agent/pre-step', { turn, summary: '系统提示 + 历史 + 工具定义' }, parent); await sleep(900);
    if (flags.compact.delete(sid) || (!parent && Math.random() < 0.22)) {
      emit(sid, 'compaction/start', { turn, summary: '历史 78k → 16k tokens' }, parent); await sleep(2400);
      emit(sid, 'compaction/end', { turn, summary: '压缩完成' }, parent);
    }
    emit(sid, 'request/header', { summary: 'reason: step' }, parent); await sleep(700);

    const steps = scen.steps.slice();
    for (let i = 0; i <= steps.length; i++) {
      if (flags.abort.has(sid)) break;
      const stepNo = i + 1;
      emit(sid, 'agent/request', { turn, step: stepNo, summary: `第 ${stepNo} 步推理` }, parent); await sleep(800);
      for (let k = 0; k < 2; k++) {
        emit(sid, 'llm/stream', { tokens: 60 + Math.floor(Math.random() * 190), summary: '流式输出 tokens' }, parent);
        await sleep(600);
      }
      if (flags.retry.delete(sid) || Math.random() < 0.08) {
        emit(sid, 'llm/retry', { summary: 'HTTP 429 限流，退避 1.5s 重试' }, parent); await sleep(1700);
      }

      // 支持用户随时手动给选中会话塞入「压缩」或「派子代理」体验
      if (!parent && flags.compact.delete(sid)) {
        emit(sid, 'compaction/start', { turn, summary: '手动触发上下文压缩' }, parent); await sleep(2200);
        emit(sid, 'compaction/end', { turn }, parent);
      }
      if (!parent && flags.subagent.delete(sid)) steps.splice(i, 0, ['subagent', '并行调研子任务']);

      const isFinal = i === steps.length;
      emit(sid, 'assistant/message', { turn, step: stepNo, toolCalls: isFinal ? 0 : 1,
        summary: isFinal ? '输出最终答复' : `调用 ${steps[i][0]}` }, parent);
      await sleep(700);
      if (isFinal) break;

      const [tool, target] = steps[i];
      emit(sid, 'tool/call', { turn, step: stepNo, name: tool, target, summary: `${tool} ${target}` }, parent);
      if (tool === 'subagent') {
        await sleep(700);
        const childId = `${sid}.sub${++seq}`;
        const [subTask, subSteps] = pick(SUB_TASKS);
        emit(sid, 'subagent/start', { child: childId, summary: `派出子代理：${subTask}` }, parent);
        await simTurn(childId, 1, sid, { task: subTask, steps: subSteps });
        emit(sid, 'subagent/end', { child: childId, summary: '子代理带回结果' }, parent);
      } else {
        await sleep(1700);
      }
      if (flags.abort.has(sid)) break;
      emit(sid, 'tool/result', { turn, step: stepNo, name: tool, target, summary: `${target} ✓` }, parent);
      await sleep(700);
    }

    if (flags.abort.delete(sid)) {
      emit(sid, 'turn/end', { turn, reason: { kind: 'aborted' }, summary: '用户中断' }, parent);
    } else {
      await sleep(1400);
      emit(sid, 'turn/end', { turn, reason: { kind: 'completed' }, summary: '本轮完成' }, parent);
    }
    await sleep(900);
    emit(sid, 'session/flush', { summary: '会话日志 & 记忆落盘' }, parent); await sleep(1000);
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
    es.onopen = () => onLog({ kind: 'sse/open', sid: '—', data: { summary: `已连接 ${url}` } }, null);
    es.onerror = () => onLog({ kind: 'sse/error', sid: '—', data: { summary: '连接中断，自动重连中…' } }, null, true);
  }
  function closeSSE() { if (es) { es.close(); es = null; } }

  return {
    sessions, sfx,
    setHandlers(logFn, changeFn) { onLog = logFn; onChange = changeFn; },
    setSpeed(v) { speed = v; },
    setPaused(v) { paused = v; },
    isPaused: () => paused,
    setSimMode(on) { simOn = on; if (on) closeSSE(); sessions.clear(); seq = 0; topNum = 0; onChange(); },
    startDemo() { simOn = true; spawnSimSession(0); setTimeout(() => simOn && spawnSimSession(2), 1800); setTimeout(() => simOn && spawnSimSession(4), 4200); },
    addSession: () => simOn && spawnSimSession(),
    trigger(type, sid) {
      const target = sid && sessions.has(sid) ? sid : [...sessions.values()].find(s => !s.parent && s.status === 'running')?.id;
      if (!target) return null;
      flags[type]?.add(target);
      const s = sessions.get(target);
      if (type === 'abort' && s) s.alert = 1.5;
      return target;
    },
    connectSSE, ingest, tick,
  };
})();
