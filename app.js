'use strict';
// 界面交互：点/双击小人、撸猫/加柴/流星/橡皮鸭彩蛋、头顶实时气泡、聚焦检查器（水位+耗时条）、战报弹窗、迷你模式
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
  const modal = document.getElementById('reportModal');
  const reportBody = document.getElementById('reportBody');

  let selectedId = null, hoveredId = null, showAllBubbles = true;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
  const inBox = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

  // 8 个房间顶部铭牌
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
    const who = workers.length ? workers.map(s => `${s.label}(${s.quip || s.activity})`).join('、') : '暂无会话';
    hintEl.innerHTML = `<b>${idx + 1}. ${st.name}（${st.place}）</b>${esc(st.desc)} <span class="who">当前：${esc(who)}</span>`;
  }
  showRoomHint(4);

  function ensureSelected() {
    if (selectedId && Sim.sessions.has(selectedId)) return;
    const first = [...Sim.sessions.values()].find(s => !s.parent) || [...Sim.sessions.values()][0];
    selectedId = first ? first.id : null;
  }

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
  function hitCat(p) { return Math.hypot(p.x - Sim.cat.x, p.y - (Sim.cat.y - 5)) < 14; }

  cv.addEventListener('mousemove', e => {
    const p = toCanvasPos(e), hit = hitSprite(p.x, p.y);
    hoveredId = hit ? hit.id : null;
    const interactive = hit || hitCat(p) || inBox(p, Art.HOTSPOTS.board) || inBox(p, Art.HOTSPOTS.fire) || inBox(p, Art.HOTSPOTS.duck);
    cv.style.cursor = interactive ? 'pointer' : 'default';
  });
  cv.addEventListener('mouseleave', () => { hoveredId = null; });

  cv.addEventListener('click', e => {
    const p = toCanvasPos(e);
    if (hitCat(p)) { Sim.petCat(); hintEl.innerHTML = '<b>🐱 橘猫（常驻吉祥物，不占会话数）</b>呼噜呼噜~ 已撸猫 ' + Sim.stats.catPets + ' 次'; return; }
    const hit = hitSprite(p.x, p.y);
    if (hit) { selectedId = hit.id; renderPanels(); return; }
    if (inBox(p, Art.HOTSPOTS.board)) { openReport(); return; }
    if (inBox(p, Art.HOTSPOTS.duck)) { Sim.quackDuck(); hintEl.innerHTML = '<b>🦆 橡皮鸭调试法</b>嘎！把你遇到的 Bug 一行行讲给鸭子听，讲完就懂了。'; return; }
    if (inBox(p, Art.HOTSPOTS.fire)) { Art.stokeFire(); hintEl.innerHTML = '<b>🔥 星空营地篝火</b>添了根柴火！棉花糖烤得更香了。'; return; }
    if (inBox(p, Art.HOTSPOTS.sky)) { Art.addMeteor(p.x, p.y); hintEl.innerHTML = '<b>🌠 许愿流星</b>流星划过营地夜空——保佑下一轮测试一把全绿！'; return; }
    const roomIdx = Art.STAGES.findIndex(st => p.x >= st.x && p.x <= st.x + st.w && p.y >= st.y && p.y <= st.y + st.h);
    if (roomIdx >= 0) showRoomHint(roomIdx);
  });

  cv.addEventListener('dblclick', e => {
    const p = toCanvasPos(e), hit = hitSprite(p.x, p.y);
    if (hit) { selectedId = hit.id; Sim.pokeSprite(hit.id); renderPanels(); }
  });

  // 头顶气泡层（含橘猫彩蛋气泡）
  const bubbleEls = new Map();
  let catBub = null;
  function syncBubbles() {
    const alive = new Set(), placed = [], stageW = cv.clientWidth || Art.W;
    const list = [...Sim.sessions.values()].sort((a, b) => (b.id === selectedId) - (a.id === selectedId));
    list.forEach(s => {
      const show = showAllBubbles || s.waitingFor || s.quip || s.id === selectedId || s.id === hoveredId || s.parent === selectedId;
      if (!show) return;
      alive.add(s.id);
      let el = bubbleEls.get(s.id);
      if (!el) {
        el = document.createElement('button');
        el.type = 'button'; el.className = 'bub';
        el.onclick = () => { selectedId = s.id; renderPanels(); };
        el.ondblclick = ev => { ev.stopPropagation(); Sim.pokeSprite(s.id); renderPanels(); };
        bubLayer.appendChild(el); bubbleEls.set(s.id, el);
      }
      const isFocus = s.id === selectedId || s.id === hoveredId;
      el.className = 'bub' + (isFocus ? ' focus' : '') + (s.waitingFor ? ' wait' : '') + (s.alert > 0 ? ' err' : '') + (s.parent ? ' sub' : '');
      const shown = s.quip || s.activity;
      const key = s.label + '|' + shown;
      if (el._key !== key) {
        el._key = key;
        el.innerHTML = `<i style="background:${s.color}"></i><b>${esc(s.label)}</b><span>${esc(shown)}</span>`;
      }
      const halfW = (el.offsetWidth / stageW * Art.W) / 2 + 6;
      let bx = Math.max(halfW, Math.min(Art.W - halfW, s.x));
      let by = s.y - (s.parent ? 28 : 34);
      for (const o of placed) {
        if (Math.abs(o.x - bx) < (o.hw + halfW - 6) && Math.abs(o.y - by) < 18) by = o.y - 19;
      }
      by = Math.max(22, by);
      placed.push({ x: bx, y: by, hw: halfW });
      el.style.left = (bx / Art.W * 100) + '%';
      el.style.top = (by / Art.H * 100) + '%';
    });
    bubbleEls.forEach((el, id) => { if (!alive.has(id)) { el.remove(); bubbleEls.delete(id); } });

    // 橘猫气泡（仅在触发彩蛋或撸猫时短暂显示）
    if (Sim.cat.msg) {
      if (!catBub) { catBub = document.createElement('div'); catBub.className = 'bub cat'; bubLayer.appendChild(catBub); }
      if (catBub._txt !== Sim.cat.msg) { catBub._txt = Sim.cat.msg; catBub.textContent = Sim.cat.msg; }
      catBub.style.left = (Math.max(55, Math.min(Art.W - 55, Sim.cat.x)) / Art.W * 100) + '%';
      catBub.style.top = ((Sim.cat.y - 18) / Art.H * 100) + '%';
    } else if (catBub) { catBub.remove(); catBub = null; }
  }

  // 右侧：聚焦会话检查器（含上下文水位 + 耗时分布条 + 一键批准按钮）
  function renderInspector() {
    ensureSelected();
    const s = selectedId && Sim.sessions.get(selectedId);
    if (!s) { inspEl.innerHTML = '<div class="empty">点击任意小人查看实时状态（双击可戳它/批准）</div>'; return; }
    const st = Art.STAGES[s.logical ?? s.stage];
    const dots = Art.STAGES.map((x, i) => `<span class="dot ${i === (s.logical ?? s.stage) ? 'now' : ''}" title="${i + 1}.${x.name}">${i + 1}</span>`).join('');
    const tools = Object.entries(s.toolsUsed).map(([k, v]) => `<code>${esc(k)} ×${v}</code>`).join(' ') || '<span class="mute">尚未调用工具</span>';
    const hist = s.history.slice(0, 4).map(h => `<li><span class="t">${h.tm}</span><span class="st">${Art.STAGES[h.stage].name}</span><span>${esc(h.text)}</span></li>`).join('');
    const badge = s.waitingFor ? ['wait', '等你批准'] : s.alert > 0 ? ['err', '异常/重试'] : s.status === 'running' ? ['run', '执行中'] : ['idle', '待机'];

    // 上下文水位颜色
    const ctxCol = s.ctxPct > 80 ? 'var(--bad)' : s.ctxPct > 60 ? 'var(--hi)' : 'var(--cool)';
    // 耗时分布条
    const tb = s.timeBy, tot = Math.max(1, tb.infer + tb.tools + tb.compact + tb.wait + tb.other);
    const pct = k => Math.round(tb[k] / tot * 100);
    const pInf = pct('infer'), pTool = pct('tools'), pCmp = pct('compact'), pWait = pct('wait');

    inspEl.innerHTML = `
      <div class="insp-head">
        <span class="chip" style="background:${s.color}"></span>
        <div class="insp-title">
          <div><b>${esc(s.label)}</b> ${esc(s.task)}</div>
          <div class="mute">${esc(st.name)}（${esc(st.place)}） · 第${s.turn || 1}轮${s.step ? ` 步${s.step}` : ''} · ${(s.tokens / 1000).toFixed(1)}k tok</div>
        </div>
        <span class="badge ${badge[0]}">${badge[1]}</span>
      </div>
      <div class="insp-now">${esc(s.quip || s.activity)}${s.waitingFor ? ` <button class="approve" id="btnApproveNow">✅ 批准放行</button>` : ''}</div>
      <div class="pipe">${dots}</div>
      <div class="meters">
        <div class="mrow"><span>上下文水位</span><b>${s.ctxPct}%</b></div>
        <div class="bar-bg"><i style="width:${s.ctxPct}%;background:${ctxCol}"></i></div>
        <div class="mrow" style="margin-top:5px"><span>耗时分布</span><span class="mute">推理${pInf}% · 工具${pTool}% · 压缩${pCmp}% · 等人${pWait}%</span></div>
        <div class="tbar">
          <i style="width:${pInf}%;background:#29adff" title="推理"></i>
          <i style="width:${pTool}%;background:#ffa300" title="工具"></i>
          <i style="width:${pCmp}%;background:#ff77a8" title="压缩"></i>
          <i style="width:${pWait}%;background:#ffec27" title="等人"></i>
        </div>
      </div>
      <div class="insp-tools">${tools}</div>
      <ul class="hist">${hist || '<li class="mute">等待事件…</li>'}</ul>`;
    const btnApp = document.getElementById('btnApproveNow');
    if (btnApp) btnApp.onclick = () => { Sim.approveSession(s.id); renderPanels(); };
  }

  function renderSessions() {
    ensureSelected();
    const all = [...Sim.sessions.values()];
    const mainCount = all.filter(s => !s.parent).length, subCount = all.length - mainCount;
    document.getElementById('sessCount').textContent = `${mainCount} 主会话${subCount ? ` + ${subCount} 子代理` : ''}（1:1）`;
    const ordered = [];
    all.filter(s => !s.parent).forEach(p => { ordered.push(p); all.filter(c => c.parent === p.id).forEach(c => ordered.push(c)); });
    sessEl.innerHTML = ordered.map(s => {
      const b = s.waitingFor ? ['wait', '待批'] : s.alert > 0 ? ['err', '异常'] : s.status === 'running' ? ['run', '运行'] : ['idle', '待机'];
      return `<div class="sess ${s.parent ? 'child' : ''} ${selectedId === s.id ? 'sel' : ''}" data-id="${s.id}">
        <span class="chip" style="background:${s.color}"></span>
        <div class="sinfo">
          <div class="srow"><b>${esc(s.label)}</b> <span class="stask">${esc(s.task)}</span></div>
          <div class="sact">${esc(s.quip || s.activity)}</div>
        </div>
        <span class="badge ${b[0]}">${b[1]}</span>
      </div>`;
    }).join('');
  }

  function renderPanels() { renderInspector(); renderSessions(); }
  sessEl.addEventListener('click', e => { const r = e.target.closest('.sess'); if (r) { selectedId = r.dataset.id; renderPanels(); } });

  function appendLog(ev, s, bad) {
    const row = document.createElement('div');
    const isBad = bad || ev.kind === 'llm/retry' || ev.kind === 'agent/request-error' || ev.kind === 'approval/wait' ||
      (ev.kind === 'turn/end' && ev.data?.reason?.kind && ev.data.reason.kind !== 'completed');
    row.className = 'ev' + (isBad ? ' bad' : '');
    const tm = new Date(ev.t || Date.now()).toTimeString().slice(0, 8);
    row.innerHTML = `<span class="t">${tm}</span><span style="color:${s ? s.color : '#888'}">${esc(s ? s.label : '—')}</span><span class="k">${esc(ev.kind)}</span>` +
      (ev.data?.summary ? `<span class="d">${esc(ev.data.summary)}</span>` : '');
    logEl.prepend(row);
    while (logEl.children.length > 150) logEl.lastChild.remove();
  }
  Sim.setHandlers(appendLog, renderPanels);

  // 今日像素战报弹窗
  function openReport() {
    const st = Sim.stats;
    const topTools = Object.entries(st.tools).sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([k, v]) => `<div><code>${esc(k)}</code><span>${v} 次</span></div>`).join('') || '<div class="mute">还没有调用记录</div>';
    const mvp = [...Sim.sessions.values()].filter(s => !s.parent).sort((a, b) => b.tokens - a.tokens)[0];
    reportBody.innerHTML = `
      <div class="rgrid">
        <div class="rcard"><b>${st.turns}</b><span>已完成轮次</span></div>
        <div class="rcard"><b>${(st.tokens / 1000).toFixed(1)}k</b><span>累计生成 Token</span></div>
        <div class="rcard"><b>${st.subagents}</b><span>派出子代理</span></div>
        <div class="rcard"><b>${st.compactions}</b><span>上下文压缩（省 ${(st.savedTokens / 1000).toFixed(0)}k）</span></div>
        <div class="rcard"><b>${st.retries} / ${st.approvals}</b><span>限流重试 / 人工批示</span></div>
        <div class="rcard"><b>${st.catPets}</b><span>🐱 撸猫次数</span></div>
      </div>
      <h3>最忙工具榜</h3>
      <div class="rlist">${topTools}</div>
      ${mvp ? `<p class="rmvp">🏆 当前最卷会话：<b>${esc(mvp.label)} ${esc(mvp.task)}</b>（${(mvp.tokens / 1000).toFixed(1)}k tok）</p>` : ''}`;
    modal.hidden = false;
  }
  document.getElementById('btnReport').onclick = openReport;
  document.getElementById('closeReport').onclick = () => { modal.hidden = true; };
  modal.onclick = e => { if (e.target === modal) modal.hidden = true; };

  // 工具栏
  const $ = id => document.getElementById(id);
  $('btnPause').onclick = e => { const p = !Sim.isPaused(); Sim.setPaused(p); e.target.textContent = p ? '▶ 继续' : '⏸ 暂停'; e.target.classList.toggle('on', p); };
  $('speed').onchange = e => Sim.setSpeed(+e.target.value);
  $('btnBubbles').onclick = e => { showAllBubbles = !showAllBubbles; e.target.classList.toggle('on', showAllBubbles); e.target.textContent = showAllBubbles ? '💬 全部气泡' : '💬 仅焦点气泡'; };
  $('btnMini').onclick = e => { const on = document.body.classList.toggle('mini'); e.target.classList.toggle('on', on); e.target.textContent = on ? '🗖 展开全部' : '🖼 迷你挂窗'; };
  $('btnSfx').onclick = e => { Sim.sfx.on = !Sim.sfx.on; e.target.classList.toggle('on', Sim.sfx.on); e.target.textContent = Sim.sfx.on ? '🔊 音效开' : '🔇 音效关'; if (Sim.sfx.on) Sim.sfx.play('done'); };
  $('btnAdd').onclick = () => Sim.addSession();

  const bindTrigger = (id, type, msg) => {
    $(id).onclick = () => {
      const target = Sim.trigger(type, selectedId);
      if (target) { const s = Sim.sessions.get(target); hintEl.innerHTML = `<b>已对 ${esc(s ? s.label : target)} 下发：</b>${msg}（将在下一步生效）`; }
    };
  };
  bindTrigger('btnSub', 'subagent', '🤖 派出子代理');
  bindTrigger('btnCompact', 'compact', '🗜 触发上下文压缩');
  bindTrigger('btnApproval', 'approval', '✋ 触发等待人工审批（双击小人或点检查器放行）');
  bindTrigger('btnRetry', 'retry', '⚡ 模拟模型限流（看小人拿扳手敲反应堆！）');
  bindTrigger('btnAbort', 'abort', '✋ 紧急中断本轮');

  const modeEl = $('mode'), urlEl = $('sseUrl'), connEl = $('btnConnect');
  const simBtns = ['btnAdd', 'btnSub', 'btnCompact', 'btnApproval', 'btnRetry', 'btnAbort'];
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

  // 主循环（每秒刷新一次检查器耗时条）
  let lastT = performance.now(), uiTick = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    Sim.tick(dt, now);
    Art.render(ctx, now / 1000, dt, Sim.sessions, Sim.cat, selectedId, hoveredId, Sim.isPaused());
    roomTags.forEach((el, i) => el.classList.toggle('live', Art.STAGES[i].act > 0));
    syncBubbles();
    uiTick += dt; if (uiTick > 0.75) { uiTick = 0; renderInspector(); }
    requestAnimationFrame(frame);
  }

  const sseParam = new URLSearchParams(location.search).get('sse');
  if (sseParam) { modeEl.value = 'sse'; modeEl.onchange(); Sim.connectSSE(sseParam); }
  else Sim.startDemo();
  requestAnimationFrame(frame);
})();
