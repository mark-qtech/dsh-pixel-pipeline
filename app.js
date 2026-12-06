'use strict';
// 界面交互：画布点选/悬停、头顶实时气泡、会话聚焦检查器、事件流与控制栏
(() => {
  const Art = window.PixelArt, Sim = window.PixelSim;
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const stageEl = document.getElementById('stage');
  const bubLayer = document.getElementById('bubbles');
  const hintEl = document.getElementById('roomHint');
  const inspEl = document.getElementById('inspector');
  const sessEl = document.getElementById('sessions');
  const logEl = document.getElementById('log');

  let selectedId = null, hoveredId = null, showAllBubbles = true;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));

  // 8 个房间顶部铭牌（点击可查看该阶段说明）
  const roomTags = Art.STAGES.map((st, i) => {
    const el = document.createElement('button');
    el.type = 'button'; el.className = 'tag';
    el.style.left = ((st.x + st.w / 2) / Art.W * 100) + '%';
    el.style.top = ((st.y + 4) / Art.H * 100) + '%';
    el.innerHTML = `<b>${i + 1}</b>${st.name}<span>·${st.place}</span>`;
    el.onclick = () => showRoomHint(i);
    el.onmouseenter = () => showRoomHint(i);
    stageEl.appendChild(el);
    return el;
  });

  function showRoomHint(idx) {
    const st = Art.STAGES[idx];
    const workers = [...Sim.sessions.values()].filter(s => s.stage === idx);
    const who = workers.length ? workers.map(s => `${s.label}(${s.activity})`).join('、') : '暂无会话';
    hintEl.innerHTML = `<b>${idx + 1}. ${st.name}（${st.place}）</b>${esc(st.desc)} <span class="who">当前：${esc(who)}</span>`;
  }
  showRoomHint(4);

  // 自动选中第一个出现的会话，方便打开就看到详情
  function ensureSelected() {
    if (selectedId && Sim.sessions.has(selectedId)) return;
    const first = [...Sim.sessions.values()].find(s => !s.parent) || [...Sim.sessions.values()][0];
    selectedId = first ? first.id : null;
  }

  // 画布坐标换算 + 点击/悬停命中检测
  function toCanvasPos(e) {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * Art.W, y: (e.clientY - r.top) / r.height * Art.H };
  }
  function hitSprite(x, y) {
    let best = null, bestD = 22;
    Sim.sessions.forEach(s => {
      const d = Math.hypot(x - s.x, y - (s.y - 10));
      if (d < bestD) { bestD = d; best = s; }
    });
    return best;
  }
  cv.addEventListener('mousemove', e => {
    const p = toCanvasPos(e), hit = hitSprite(p.x, p.y);
    hoveredId = hit ? hit.id : null;
    cv.style.cursor = hit ? 'pointer' : 'default';
  });
  cv.addEventListener('mouseleave', () => { hoveredId = null; });
  cv.addEventListener('click', e => {
    const p = toCanvasPos(e), hit = hitSprite(p.x, p.y);
    if (hit) { selectedId = hit.id; renderPanels(); return; }
    const roomIdx = Art.STAGES.findIndex(st => p.x >= st.x && p.x <= st.x + st.w && p.y >= st.y && p.y <= st.y + st.h);
    if (roomIdx >= 0) showRoomHint(roomIdx);
  });

  // 实时头顶气泡层（清晰 HTML 字体 + 简易防重叠）
  const bubbleEls = new Map();
  function syncBubbles() {
    const alive = new Set();
    const placed = [];
    // 选中的先排，保证不被顶开
    const list = [...Sim.sessions.values()].sort((a, b) => (b.id === selectedId) - (a.id === selectedId));
    list.forEach(s => {
      const show = showAllBubbles || s.id === selectedId || s.id === hoveredId || s.parent === selectedId;
      if (!show) return;
      alive.add(s.id);
      let el = bubbleEls.get(s.id);
      if (!el) {
        el = document.createElement('button');
        el.type = 'button'; el.className = 'bub';
        el.onclick = () => { selectedId = s.id; renderPanels(); };
        bubLayer.appendChild(el); bubbleEls.set(s.id, el);
      }
      const isFocus = s.id === selectedId || s.id === hoveredId;
      el.className = 'bub' + (isFocus ? ' focus' : '') + (s.alert > 0 ? ' err' : '') + (s.parent ? ' sub' : '');
      const text = isFocus ? `${s.label} ${s.activity}` : `${s.label} ${s.activity}`;
      if (el._txt !== text) {
        el._txt = text;
        el.innerHTML = `<i style="background:${s.color}"></i><b>${esc(s.label)}</b><span>${esc(s.activity)}</span>`;
      }
      const stageW = cv.clientWidth || Art.W;
      const halfW = (el.offsetWidth / stageW * Art.W) / 2 + 6;
      let bx = Math.max(halfW, Math.min(Art.W - halfW, s.x));
      let by = s.y - (s.parent ? 28 : 34);
      // 简易防碰撞：同一附近有气泡则往上错开
      for (const o of placed) {
        if (Math.abs(o.x - bx) < (o.hw + halfW - 6) && Math.abs(o.y - by) < 18) by = o.y - 19;
      }
      by = Math.max(22, by);
      placed.push({ x: bx, y: by, hw: halfW });
      el.style.left = (bx / Art.W * 100) + '%';
      el.style.top = (by / Art.H * 100) + '%';
    });
    bubbleEls.forEach((el, id) => { if (!alive.has(id)) { el.remove(); bubbleEls.delete(id); } });
  }

  // 右侧：聚焦会话检查器 + 会话列表
  function renderInspector() {
    ensureSelected();
    const s = selectedId && Sim.sessions.get(selectedId);
    if (!s) { inspEl.innerHTML = '<div class="empty">点击任意小人查看实时状态</div>'; return; }
    const st = Art.STAGES[s.logical ?? s.stage];
    const dots = Art.STAGES.map((x, i) =>
      `<span class="dot ${i === (s.logical ?? s.stage) ? 'now' : ''}" title="${i + 1}.${x.name}">${i + 1}</span>`
    ).join('');
    const tools = Object.entries(s.toolsUsed).map(([k, v]) => `<code>${esc(k)} ×${v}</code>`).join(' ') || '<span class="mute">尚未调用工具</span>';
    const hist = s.history.slice(0, 5).map(h =>
      `<li><span class="t">${h.tm}</span><span class="st">${Art.STAGES[h.stage].name}</span><span>${esc(h.text)}</span></li>`
    ).join('');
    const badge = s.alert > 0 ? ['err', '异常/重试'] : s.status === 'running' ? ['run', '执行中'] : ['idle', '待机'];
    inspEl.innerHTML = `
      <div class="insp-head">
        <span class="chip" style="background:${s.color}"></span>
        <div class="insp-title">
          <div><b>${esc(s.label)}</b> ${esc(s.task)}</div>
          <div class="mute">当前：${esc(st.name)}（${esc(st.place)}） · 第${s.turn || 1}轮${s.step ? ` · 步${s.step}` : ''} · ${(s.tokens / 1000).toFixed(1)}k tok</div>
        </div>
        <span class="badge ${badge[0]}">${badge[1]}</span>
      </div>
      <div class="insp-now">${esc(s.activity)}</div>
      <div class="pipe">${dots}</div>
      <div class="insp-tools">${tools}</div>
      <ul class="hist">${hist || '<li class="mute">等待事件…</li>'}</ul>`;
  }

  function renderSessions() {
    ensureSelected();
    const all = [...Sim.sessions.values()];
    const ordered = [];
    all.filter(s => !s.parent).forEach(p => {
      ordered.push(p);
      all.filter(c => c.parent === p.id).forEach(c => ordered.push(c));
    });
    sessEl.innerHTML = ordered.map(s => {
      const b = s.alert > 0 ? ['err', '异常'] : s.status === 'running' ? ['run', '运行'] : ['idle', '待机'];
      return `<div class="sess ${s.parent ? 'child' : ''} ${selectedId === s.id ? 'sel' : ''}" data-id="${s.id}">
        <span class="chip" style="background:${s.color}"></span>
        <div class="sinfo">
          <div class="srow"><b>${esc(s.label)}</b> <span class="stask">${esc(s.task)}</span></div>
          <div class="sact">${esc(s.activity)}</div>
        </div>
        <span class="badge ${b[0]}">${b[1]}</span>
      </div>`;
    }).join('');
  }

  function renderPanels() { renderInspector(); renderSessions(); }

  sessEl.addEventListener('click', e => {
    const row = e.target.closest('.sess');
    if (!row) return;
    selectedId = row.dataset.id;
    renderPanels();
  });

  function appendLog(ev, s, bad) {
    const row = document.createElement('div');
    const isBad = bad || ev.kind === 'llm/retry' || ev.kind === 'agent/request-error' ||
      (ev.kind === 'turn/end' && ev.data?.reason?.kind && ev.data.reason.kind !== 'completed');
    row.className = 'ev' + (isBad ? ' bad' : '');
    const tm = new Date(ev.t || Date.now()).toTimeString().slice(0, 8);
    const lbl = s ? s.label : '—';
    row.innerHTML = `<span class="t">${tm}</span><span style="color:${s ? s.color : '#888'}">${esc(lbl)}</span><span class="k">${esc(ev.kind)}</span>` +
      (ev.data?.summary ? `<span class="d">${esc(ev.data.summary)}</span>` : '');
    logEl.prepend(row);
    while (logEl.children.length > 160) logEl.lastChild.remove();
  }

  Sim.setHandlers(appendLog, renderPanels);

  // 工具栏交互
  const $ = id => document.getElementById(id);
  $('btnPause').onclick = e => {
    const p = !Sim.isPaused(); Sim.setPaused(p);
    e.target.textContent = p ? '▶ 继续' : '⏸ 暂停'; e.target.classList.toggle('on', p);
  };
  $('speed').onchange = e => Sim.setSpeed(+e.target.value);
  $('btnBubbles').onclick = e => {
    showAllBubbles = !showAllBubbles;
    e.target.classList.toggle('on', showAllBubbles);
    e.target.textContent = showAllBubbles ? '💬 全部气泡' : '💬 仅焦点气泡';
  };
  $('btnSfx').onclick = e => {
    Sim.sfx.on = !Sim.sfx.on;
    e.target.classList.toggle('on', Sim.sfx.on);
    e.target.textContent = Sim.sfx.on ? '🔊 音效开' : '🔇 音效关';
    if (Sim.sfx.on) Sim.sfx.play('done');
  };
  $('btnAdd').onclick = () => Sim.addSession();
  const bindTrigger = (id, type, msg) => {
    $(id).onclick = () => {
      const target = Sim.trigger(type, selectedId);
      if (target) {
        const s = Sim.sessions.get(target);
        hintEl.innerHTML = `<b>已对 ${esc(s ? s.label : target)} 下发：</b>${msg}（将在下一步生效）`;
      }
    };
  };
  bindTrigger('btnSub', 'subagent', '🤖 派出子代理');
  bindTrigger('btnCompact', 'compact', '🗜 触发上下文压缩');
  bindTrigger('btnRetry', 'retry', '⚡ 模拟模型限流重试');
  bindTrigger('btnAbort', 'abort', '✋ 中断当前轮次');

  const modeEl = $('mode'), urlEl = $('sseUrl'), connEl = $('btnConnect');
  const simBtns = ['btnAdd', 'btnSub', 'btnCompact', 'btnRetry', 'btnAbort'];
  modeEl.onchange = () => {
    const live = modeEl.value === 'sse';
    urlEl.hidden = connEl.hidden = !live;
    simBtns.forEach(id => $(id).disabled = live);
    logEl.innerHTML = ''; selectedId = null;
    Sim.setSimMode(!live);
    if (live) urlEl.value = urlEl.value || new URLSearchParams(location.search).get('sse') || '/dsh-pixel/events';
    else Sim.startDemo();
  };
  connEl.onclick = () => Sim.connectSSE(urlEl.value);

  // 主动画循环
  let lastT = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    const t = now / 1000;
    Sim.tick(dt, now);
    Art.render(ctx, t, dt, Sim.sessions, selectedId, hoveredId, Sim.isPaused());
    roomTags.forEach((el, i) => el.classList.toggle('live', Art.STAGES[i].act > 0));
    syncBubbles();
    requestAnimationFrame(frame);
  }

  const sseParam = new URLSearchParams(location.search).get('sse');
  if (sseParam) { modeEl.value = 'sse'; modeEl.onchange(); Sim.connectSSE(sseParam); }
  else Sim.startDemo();
  requestAnimationFrame(frame);
})();
