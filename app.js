'use strict';
// 界面交互：主题切换、点/双击小人、等审批/等提问/卡死处理、死循环预警、一键跳转、迷你提醒条、今日战报
(() => {
  const Art = window.PixelArt, Sim = window.PixelSim;
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const stageEl = document.getElementById('stage');
  const bubLayer = document.getElementById('bubbles');
  const hintEl = document.getElementById('roomHint');
  const miniAlertEl = document.getElementById('miniAlert');
  const inspEl = document.getElementById('inspector');
  const sessEl = document.getElementById('sessions');
  const logEl = document.getElementById('log');
  const modal = document.getElementById('reportModal');
  const reportBody = document.getElementById('reportBody');

  let selectedId = null, hoveredId = null, showAllBubbles = true, lastRoomIdx = 4;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
  const inBox = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

  // 8 个房间顶部铭牌（随主题动态刷新场景名）
  const roomTags = Art.STAGES.map((st, i) => {
    const el = document.createElement('button');
    el.type = 'button'; el.className = 'tag';
    el.style.left = ((st.x + st.w / 2) / Art.W * 100) + '%';
    el.style.top = ((st.y + 4) / Art.H * 100) + '%';
    el.onclick = () => showRoomHint(i);
    el.onmouseenter = () => showRoomHint(i);
    stageEl.appendChild(el);
    return el;
  });
  function refreshRoomTags() {
    Art.STAGES.forEach((st, i) => { roomTags[i].innerHTML = `<b>${i + 1}</b>${st.name}<span>·${st.place}</span>`; });
  }

  function showRoomHint(idx) {
    lastRoomIdx = idx;
    const st = Art.STAGES[idx];
    const workers = [...Sim.sessions.values()].filter(s => s.stage === idx);
    const who = workers.length ? workers.map(s => `${s.label}(${s.quip || s.activity})`).join('、') : '暂无会话';
    hintEl.innerHTML = `<b>${idx + 1}. ${st.name}（${st.place}）</b>${esc(st.desc)} <span class="who">当前：${esc(who)}</span>`;
  }

  // 像素世界主题切换（动态分组：经典重构 / 影视致敬 / 我的自制；联动外壳色 + 房间名 + 本地记忆）
  const themeSel = document.getElementById('themeSel');
  const Kit = window.PixelThemeKit, Studio = window.PixelStudio;
  function refreshThemeList() {
    const cur = Art.getTheme()?.id;
    const jsBuiltins = [], showPacks = [], userOwn = [];
    Object.values(Art.THEMES).forEach(th => {
      if (th.id === 'u___preview' || th.id === '__preview') return;
      if (th.id.startsWith('u_')) userOwn.push(th);
      else if (th.isPack) showPacks.push(th);
      else jsBuiltins.push(th);
    });
    const grp = (lbl, arr) => arr.length ? `<optgroup label="${lbl}">${arr.map(t => `<option value="${esc(t.id)}">${esc(t.label)}</option>`).join('')}</optgroup>` : '';
    themeSel.innerHTML = grp('✨ 独立手绘世界', jsBuiltins) + grp('🎬 影视/动画致敬', showPacks) + grp('🎨 我的自制主题', userOwn);
    if (cur && themeSel.querySelector(`option[value="${cur}"]`)) themeSel.value = cur;
  }
  function applyTheme(id, isPreview) {
    const th = Art.setTheme(id);
    document.body.dataset.theme = th.id;
    if (Kit) Kit.applyUI(th);
    if (!isPreview && themeSel.querySelector(`option[value="${th.id}"]`)) themeSel.value = th.id;
    refreshRoomTags();
    showRoomHint(lastRoomIdx);
    renderPanels();
    if (!isPreview) {
      try { localStorage.setItem('dsh_pixel_world_theme', th.id); } catch (_) {}
      window.PixelFun && window.PixelFun.track('theme', th.id);
    }
  }
  themeSel.onchange = e => applyTheme(e.target.value);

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

  function hitHotspot(p) {
    return (Art.getTheme().hotspots || []).find(h => inBox(p, h)) || null;
  }

  cv.addEventListener('mousemove', e => {
    const p = toCanvasPos(e), hit = hitSprite(p.x, p.y);
    hoveredId = hit ? hit.id : null;
    const hs = hitHotspot(p);
    cv.style.cursor = (hit || hitCat(p) || (hs && hs.id !== 'sky')) ? 'pointer' : 'default';
  });
  cv.addEventListener('mouseleave', () => { hoveredId = null; });

  cv.addEventListener('click', e => {
    const p = toCanvasPos(e);
    if (hitCat(p)) { hintEl.innerHTML = Sim.petCat(); return; }
    const hit = hitSprite(p.x, p.y);
    if (hit) { selectedId = hit.id; renderPanels(); return; }
    const hs = hitHotspot(p);
    if (hs) {
      if (hs.report) { openReport(); return; }
      if (hs.sound) Sim.sfx.play(hs.sound);
      if (hs.hit) { window.PixelFun && window.PixelFun.track('egg', Art.getTheme().id + ':' + hs.id); hintEl.innerHTML = hs.hit(p); return; }
    }
    const roomIdx = Art.STAGES.findIndex(st => p.x >= st.x && p.x <= st.x + st.w && p.y >= st.y && p.y <= st.y + st.h);
    if (roomIdx >= 0) showRoomHint(roomIdx);
  });

  cv.addEventListener('dblclick', e => {
    const p = toCanvasPos(e), hit = hitSprite(p.x, p.y);
    if (hit) { selectedId = hit.id; Sim.pokeSprite(hit.id); renderPanels(); }
  });

  // 头顶气泡层（含橘猫、等审批/等提问/卡死醒目高亮）
  const bubbleEls = new Map();
  let catBub = null;
  function syncBubbles() {
    const alive = new Set(), placed = [], stageW = cv.clientWidth || Art.W;
    const list = [...Sim.sessions.values()].sort((a, b) => (b.id === selectedId) - (a.id === selectedId));
    list.forEach(s => {
      const urgent = !!(s.waitingFor || s.stalled);
      const show = showAllBubbles || urgent || s.quip || s.id === selectedId || s.id === hoveredId || s.parent === selectedId;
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
      el.className = 'bub' + (isFocus ? ' focus' : '')
        + (s.waitingFor === 'approval' ? ' wait' : '')
        + (s.waitingFor === 'question' ? ' ask' : '')
        + ((s.stalled || s.alert > 0) ? ' err' : '')
        + (s.parent ? ' sub' : '');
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

    if (Sim.cat.msg) {
      if (!catBub) { catBub = document.createElement('div'); catBub.className = 'bub cat'; bubLayer.appendChild(catBub); }
      if (catBub._txt !== Sim.cat.msg) { catBub._txt = Sim.cat.msg; catBub.textContent = Sim.cat.msg; }
      catBub.style.left = (Math.max(55, Math.min(Art.W - 55, Sim.cat.x)) / Art.W * 100) + '%';
      catBub.style.top = ((Sim.cat.y - 18) / Art.H * 100) + '%';
    } else if (catBub) { catBub.remove(); catBub = null; }
  }

  function timeBarHTML(tb) {
    const tot = Math.max(1, tb.infer + tb.tools + tb.compact + tb.wait + tb.other);
    const p = k => Math.round(tb[k] / tot * 100);
    const pI = p('infer'), pT = p('tools'), pC = p('compact'), pW = p('wait');
    return {
      label: `推理${pI}% · 工具${pT}% · 压缩${pC}% · 等待${pW}%`,
      bar: `<div class="tbar">
        <i style="width:${pI}%;background:#29adff" title="推理 ${pI}%"></i>
        <i style="width:${pT}%;background:#ffa300" title="工具 ${pT}%"></i>
        <i style="width:${pC}%;background:#ff77a8" title="压缩 ${pC}%"></i>
        <i style="width:${pW}%;background:#ffec27" title="等待/卡死 ${pW}%"></i>
      </div>`,
    };
  }

  const steerInput = document.getElementById('steerInput');
  const steerBtn = document.getElementById('btnSteer');

  function syncSteerBar(s) {
    if (!steerInput || !steerBtn) return;
    const isIdle = !s || s.status !== 'running';
    steerInput.placeholder = isIdle
      ? '💬 追加任务 (agent.followup)：给空闲会话发下一轮任务…'
      : '💬 插话纠偏 (agent.steer)：给正在跑的会话塞一句话…';
    steerBtn.textContent = isIdle ? '续问' : '纠偏';
  }

  // 右侧：聚焦会话检查器（等审批/等提问/卡死快捷处理 + 一键跳转 + 死循环预警 + 水位 + 耗时条）
  function renderInspector() {
    ensureSelected();
    const s = selectedId && Sim.sessions.get(selectedId);
    syncSteerBar(s);
    if (!s) { inspEl.innerHTML = '<div class="empty">点击任意小人查看实时状态（双击可戳它/处理待办）</div>'; return; }
    const st = Art.STAGES[s.logical ?? s.stage];
    const dots = Art.STAGES.map((x, i) => `<span class="dot ${i === (s.logical ?? s.stage) ? 'now' : ''}" title="${i + 1}.${x.name}">${i + 1}</span>`).join('');
    const tools = Object.entries(s.toolsUsed).map(([k, v]) => `<code>${esc(k)} ×${v}</code>`).join(' ') || '<span class="mute">尚未调用工具</span>';
    const hist = s.history.slice(0, 4).map(h => `<li><span class="t">${h.tm}</span><span class="st">${Art.STAGES[h.stage].name}</span><span>${esc(h.text)}</span></li>`).join('');
    const badge = s.stalled ? ['err', '超时卡死']
      : s.waitingFor === 'approval' ? ['wait', '等你批准']
      : s.waitingFor === 'question' ? ['ask', '等你回答']
      : s.alert > 0 ? ['err', '异常/重试']
      : s.status === 'running' ? ['run', '执行中'] : ['idle', '待机'];

    // 快捷处理入口按钮组
    let actions = '';
    if (s.waitingFor === 'approval') {
      actions = `<div class="act-row"><button class="btn-ok" data-act="approve">✅ 批准放行</button><button class="btn-bad" data-act="reject">✋ 拒绝并中断</button></div>`;
    } else if (s.waitingFor === 'question') {
      const opts = (s.questionOpts || ['继续', '跳过']).map(o => `<button class="btn-ask" data-act="answer" data-val="${esc(o)}">💬 ${esc(o)}</button>`).join('');
      actions = `<div class="act-row">${opts}</div>`;
    } else if (s.stalled) {
      actions = `<div class="act-row"><button class="btn-ok" data-act="unstick">🔄 跳过并继续</button><button class="btn-bad" data-act="abort">🔪 终止卡死</button></div>`;
    }

    // 死循环预警条
    const loopBanner = (s.loopSteps >= 3 && s.status === 'running')
      ? `<div class="warn-loop"><span>🌀 死循环预警：推理 ⇄ 工具已连续往返 <b>${s.loopSteps}</b> 步</span><button class="btn-bad" data-act="abort">🛑 介入</button></div>` : '';

    const ctxCol = s.ctxPct > 80 ? 'var(--bad)' : s.ctxPct > 60 ? 'var(--hi)' : 'var(--cool)';
    const tb = timeBarHTML(s.timeBy);
    const cancelBtn = s.status === 'running'
      ? `<button class="jump btn-bad" data-act="abort" title="立即中断本轮 (agent.cancel)">🛑 中断</button>` : '';

    inspEl.innerHTML = `
      <div class="insp-head">
        <span class="chip" style="background:${s.color}"></span>
        <div class="insp-title">
          <div><b>${esc(s.label)}</b> ${esc(s.task)}</div>
          <div class="mute">${esc(st.name)}（${esc(st.place)}） · 第${s.turn || 1}轮${s.step ? ` 步${s.step}` : ''} · ${(s.tokens / 1000).toFixed(1)}k tok</div>
        </div>
        <div class="insp-r">
          <span class="badge ${badge[0]}">${badge[1]}</span>
          ${cancelBtn}
          <button class="jump" data-act="jump" title="切到该 DSH 会话窗口">↗ 跳转</button>
        </div>
      </div>
      <div class="insp-now">${esc(s.quip || s.activity)}</div>
      ${actions}${loopBanner}
      <div class="pipe">${dots}</div>
      <div class="meters">
        <div class="mrow"><span>上下文水位</span><b>${s.ctxPct}%${s.ctxPct > 75 ? ' ⚠' : ''}</b></div>
        <div class="bar-bg"><i style="width:${s.ctxPct}%;background:${ctxCol}"></i></div>
        <div class="mrow" style="margin-top:5px"><span>耗时分布</span><span class="mute">${tb.label}</span></div>
        ${tb.bar}
      </div>
      <div class="insp-tools">${tools}</div>
      <ul class="hist">${hist || '<li class="mute">等待事件…</li>'}</ul>`;

    inspEl.querySelectorAll('[data-act]').forEach(btn => {
      btn.onclick = () => {
        const a = btn.dataset.act;
        if (a === 'approve') Sim.resolveWait(s.id);
        else if (a === 'reject') Sim.isLive() ? Sim.resolveWait(s.id, 'abort') : Sim.trigger('abort', s.id);
        else if (a === 'answer') Sim.resolveWait(s.id, btn.dataset.val);
        else if (a === 'unstick') Sim.resolveWait(s.id, 'retry');
        else if (a === 'abort') Sim.isLive() ? Sim.cancelSession(s.id) : Sim.trigger('abort', s.id);
        else if (a === 'jump') {
          Sim.jumpToSession(s.id);
          hintEl.innerHTML = Sim.isLive()
            ? `<b>↗ 跳转会话</b>已定位并请求切换到 ${esc(s.label)}（${esc(s.task)}）。`
            : `<b>↗ 跳转会话</b>已定位到 ${esc(s.label)}（${esc(s.task)}）——接入 DSH 插件后将直接切到该会话页签。`;
        }
        renderPanels();
      };
    });
  }

  // 迷你模式阻塞提醒条（保留悬浮态，不强制退出悬浮）
  function renderMiniAlert() {
    const blockers = [...Sim.sessions.values()].filter(s => s.waitingFor || s.stalled);
    if (!blockers.length) { miniAlertEl.hidden = true; return; }
    const b = blockers[0];
    const kind = b.stalled ? `⏱ 卡住 ${Math.floor(b.stallSec)}s` : b.waitingFor === 'question' ? '❓ 等你回答' : '✋ 等你批准';
    miniAlertEl.hidden = false;
    miniAlertEl.innerHTML = `<span>⚠ <b>${esc(b.label)}</b> ${kind}（共 ${blockers.length} 项待处理）</span>` +
      `<span class="ma-btns"><button type="button" data-ma="expand">🗖 展开处理</button><button type="button" data-ma="jump">↗ 跳转会话</button></span>`;
    miniAlertEl.querySelector('[data-ma="expand"]').onclick = () => {
      selectedId = b.id;
      if (document.body.classList.contains('mini')) setMiniMode(false, true);
      renderPanels();
    };
    miniAlertEl.querySelector('[data-ma="jump"]').onclick = () => {
      selectedId = b.id;
      Sim.jumpToSession(b.id);
      renderPanels();
    };
  }

  function renderSessions() {
    ensureSelected();
    const all = [...Sim.sessions.values()];
    const mainCount = all.filter(s => !s.parent).length, subCount = all.length - mainCount;
    document.getElementById('sessCount').textContent = `${mainCount} 主会话${subCount ? ` + ${subCount} 子代理` : ''}（1:1）`;
    const ordered = [];
    all.filter(s => !s.parent).forEach(p => { ordered.push(p); all.filter(c => c.parent === p.id).forEach(c => ordered.push(c)); });
    sessEl.innerHTML = ordered.map(s => {
      const b = s.stalled ? ['err', '卡死']
        : s.waitingFor === 'approval' ? ['wait', '待批']
        : s.waitingFor === 'question' ? ['ask', '待答']
        : s.alert > 0 ? ['err', '异常']
        : s.status === 'running' ? ['run', '运行'] : ['idle', '待机'];
      return `<div class="sess ${s.parent ? 'child' : ''} ${selectedId === s.id ? 'sel' : ''}" data-id="${s.id}">
        <span class="chip" style="background:${s.color}"></span>
        <div class="sinfo">
          <div class="srow"><b>${esc(s.label)}</b> <span class="stask">${esc(s.task)}</span></div>
          <div class="sact">${esc(s.quip || s.activity)}</div>
        </div>
        <span class="badge ${b[0]}">${b[1]}</span>
      </div>`;
    }).join('');
    renderMiniAlert();
  }

  function renderPanels() { renderInspector(); renderSessions(); }
  sessEl.addEventListener('click', e => { const r = e.target.closest('.sess'); if (r) { selectedId = r.dataset.id; renderPanels(); } });

  function appendLog(ev, s, bad) {
    const row = document.createElement('div');
    const isBad = bad || ev.kind === 'llm/retry' || ev.kind === 'agent/request-error' || ev.kind === 'approval/wait' || ev.kind === 'question/wait' || ev.kind === 'agent/stalled' ||
      (ev.kind === 'turn/end' && ev.data?.reason?.kind && ev.data.reason.kind !== 'completed');
    row.className = 'ev' + (isBad ? ' bad' : '');
    const tm = new Date(ev.t || Date.now()).toTimeString().slice(0, 8);
    row.innerHTML = `<span class="t">${tm}</span><span style="color:${s ? s.color : '#888'}">${esc(s ? s.label : '—')}</span><span class="k">${esc(ev.kind)}</span>` +
      (ev.data?.summary ? `<span class="d">${esc(ev.data.summary)}</span>` : '');
    logEl.prepend(row);
    while (logEl.children.length > 150) logEl.lastChild.remove();
  }
  Sim.setHandlers(appendLog, renderPanels);

  // 今日像素战报弹窗（含全局耗时分布）
  function openReport() {
    const st = Sim.stats, tb = timeBarHTML(st.timeBy);
    const topTools = Object.entries(st.tools).sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([k, v]) => `<div><code>${esc(k)}</code><span>${v} 次</span></div>`).join('') || '<div class="mute">还没有调用记录</div>';
    const mvp = [...Sim.sessions.values()].filter(s => !s.parent).sort((a, b) => b.tokens - a.tokens)[0];
    reportBody.innerHTML = `
      <div class="rgrid r4">
        <div class="rcard"><b>${st.turns}</b><span>已完成轮次</span></div>
        <div class="rcard"><b>${(st.tokens / 1000).toFixed(1)}k</b><span>累计生成 Token</span></div>
        <div class="rcard"><b>${st.subagents}</b><span>派出子代理</span></div>
        <div class="rcard"><b>${st.compactions}</b><span>压缩（省 ${(st.savedTokens / 1000).toFixed(0)}k）</span></div>
        <div class="rcard"><b>${st.approvals} / ${st.questions}</b><span>审批 / 提问</span></div>
        <div class="rcard"><b>${st.stalls} / ${st.catPets}</b><span>卡死 / ${esc(Art.getTheme().mascot.name)}</span></div>
        <div class="rcard"><b>${st.meets || 0}</b><span>小人互动</span></div>
        <div class="rcard"><b>${window.PixelFun ? Object.keys(window.PixelFun.unlocked).length : 0}/${window.PixelFun ? window.PixelFun.ACH.length : 0}</b><span>成就解锁</span></div>
      </div>
      <h3>全局耗时分布（${tb.label}）</h3>
      ${tb.bar}
      <h3>最忙工具榜</h3>
      <div class="rlist">${topTools}</div>
      ${mvp ? `<p class="rmvp">🏆 当前最卷会话：<b>${esc(mvp.label)} ${esc(mvp.task)}</b>（${(mvp.tokens / 1000).toFixed(1)}k tok）</p>` : ''}`;
    modal.hidden = false;
  }
  document.getElementById('btnReport').onclick = openReport;
  document.getElementById('closeReport').onclick = () => { modal.hidden = true; };
  modal.onclick = e => { if (e.target === modal) modal.hidden = true; };

  // 插话纠偏 / 续问 (agent.steer / agent.followup)
  function submitSteer() {
    const txt = steerInput.value.trim();
    if (!txt || !selectedId) return;
    const s = Sim.sessions.get(selectedId);
    const isIdle = !s || s.status !== 'running';
    Sim.steerSession(selectedId, txt);
    steerInput.value = '';
    hintEl.innerHTML = isIdle
      ? `<b>📢 已向 ${esc(s ? s.label : selectedId)} 追加任务（agent.followup）</b>「${esc(txt)}」——已入队开启下一轮。`
      : `<b>📢 已向 ${esc(s ? s.label : selectedId)} 插话纠偏（agent.steer）</b>「${esc(txt)}」——将在下一步生效。`;
  }
  steerBtn.onclick = submitSteer;
  steerInput.onkeydown = e => { if (e.key === 'Enter') submitSteer(); };

  // 宿主环境识别：DSH shell.overlay 悬浮窗 / Document-PiP 置顶窗 / 独立弹窗 / 独立页面
  const $ = id => document.getElementById(id);
  const urlParams = new URLSearchParams(location.search);
  const isDshOverlay = urlParams.get('floating') === '1';
  const isPipWindow = urlParams.get('pip') === '1';
  const isPopoutWindow = urlParams.get('popout') === '1';
  const inSameOriginParent = (() => {
    try { return !!(window.parent && window.parent !== window && window.parent.location.origin === location.origin); }
    catch { return false; }
  })();
  if (isDshOverlay || isPipWindow || isPopoutWindow) {
    document.body.classList.add('is-floating');
  }

  if (isPopoutWindow && window.opener) {
    const origJump = Sim.jumpToSession;
    Sim.jumpToSession = sid => {
      origJump(sid);
      const s = Sim.sessions.get(sid);
      try {
        if (!window.opener.closed) {
          window.opener.postMessage({ type: 'pixel-world/focus-session', sid, parent: s ? (s.parent || null) : null, fromChild: true }, location.origin);
          window.opener.focus?.();
        }
      } catch (_) {}
    };
  }

  const btnFloat = $('btnFloat'), btnMini = $('btnMini'), btnPip = $('btnPip');
  const floatWrap = $('floatWrap'), floatBar = $('floatBar'), floatGrip = $('floatGrip'), sbBackdrop = $('standaloneBackdrop');
  const fbSize = $('fbSize'), fbPip = $('fbPip'), fbDock = $('fbDock'), sbRestore = $('sbRestore');

  // 独立打开页面（GitHub Pages / file://）时支持可自由拖放/缩放的悬浮窗（迷你与展开双态皆可拖）
  const SA_KEY = 'dsh_pixel_world_sa_float';
  const saFloat = (() => {
    const def = { on: false, x: null, y: null, miniW: 480, miniH: 320, expW: 920, expH: 580 };
    try {
      const raw = JSON.parse(localStorage.getItem(SA_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        if (typeof raw.x === 'number' && Number.isFinite(raw.x)) def.x = raw.x;
        if (typeof raw.y === 'number' && Number.isFinite(raw.y)) def.y = raw.y;
        if (typeof raw.miniW === 'number' && Number.isFinite(raw.miniW)) def.miniW = Math.max(320, Math.min(1600, raw.miniW));
        if (typeof raw.miniH === 'number' && Number.isFinite(raw.miniH)) def.miniH = Math.max(220, Math.min(1200, raw.miniH));
        if (typeof raw.expW === 'number' && Number.isFinite(raw.expW)) def.expW = Math.max(480, Math.min(2400, raw.expW));
        if (typeof raw.expH === 'number' && Number.isFinite(raw.expH)) def.expH = Math.max(320, Math.min(1600, raw.expH));
      }
    } catch (_) {}
    return def;
  })();
  function saveSaFloat() {
    try {
      localStorage.setItem(SA_KEY, JSON.stringify({
        x: saFloat.x, y: saFloat.y,
        miniW: saFloat.miniW, miniH: saFloat.miniH,
        expW: saFloat.expW, expH: saFloat.expH,
      }));
    } catch (_) {}
  }

  function applyStandaloneBox() {
    if (!floatWrap) return null;
    if (!saFloat.on) {
      document.body.classList.remove('float-card', 'dragging');
      if (floatBar) floatBar.hidden = true;
      if (floatGrip) floatGrip.hidden = true;
      if (sbBackdrop) sbBackdrop.hidden = true;
      floatWrap.style.left = floatWrap.style.top = floatWrap.style.width = floatWrap.style.height = '';
      return null;
    }
    const isMini = document.body.classList.contains('mini');
    const vw = window.innerWidth || 1280, vh = window.innerHeight || 800;
    const rawW = isMini ? saFloat.miniW : saFloat.expW;
    const rawH = isMini ? saFloat.miniH : saFloat.expH;
    const w = Math.round(Math.max(320, Math.min(Math.max(320, vw - 16), rawW)));
    const h = Math.round(Math.max(220, Math.min(Math.max(220, vh - 16), rawH)));
    const defX = Math.max(12, Math.round((vw - w) / 2));
    const defY = isMini ? 52 : Math.max(16, Math.round((vh - h) / 2));
    const x = Math.round(Math.max(8, Math.min(Math.max(8, vw - w - 8), saFloat.x ?? defX)));
    const y = Math.round(Math.max(8, Math.min(Math.max(8, vh - 38), saFloat.y ?? defY)));
    document.body.classList.add('float-card');
    if (floatBar) floatBar.hidden = false;
    if (floatGrip) floatGrip.hidden = false;
    if (sbBackdrop) sbBackdrop.hidden = false;
    floatWrap.style.left = x + 'px';
    floatWrap.style.top = y + 'px';
    floatWrap.style.width = w + 'px';
    floatWrap.style.height = h + 'px';
    return { x, y, w, h, vw, vh };
  }

  function syncFloatButtons() {
    if (isPipWindow || isPopoutWindow) {
      if (btnFloat) btnFloat.hidden = true;
      if (btnPip) { btnPip.textContent = '✅ 独立置顶中'; btnPip.classList.add('on'); }
    } else if (isDshOverlay) {
      if (btnFloat) { btnFloat.textContent = '⤢ 停靠面板'; btnFloat.classList.add('on'); }
    } else if (btnFloat) {
      btnFloat.textContent = saFloat.on ? '⤢ 还原页面' : '🪟 悬浮窗';
      btnFloat.classList.toggle('on', saFloat.on);
    }
  }

  function setStandaloneFloat(on) {
    saFloat.on = !!on;
    applyStandaloneBox();
    syncFloatButtons();
  }

  if (floatBar && floatGrip) {
    let dragCtx = null;
    const startSaDrag = (kind, e) => {
      if (!saFloat.on || (e.button != null && e.button !== 0)) return;
      e.preventDefault();
      e.stopPropagation();
      try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch (_) {}
      const box = applyStandaloneBox();
      if (!box) return;
      dragCtx = {
        kind,
        mini: document.body.classList.contains('mini'),
        startX: e.clientX, startY: e.clientY,
        origX: box.x, origY: box.y, origW: box.w, origH: box.h,
      };
      document.body.classList.add('dragging');
    };
    floatBar.addEventListener('pointerdown', e => { if (!e.target.closest('button')) startSaDrag('move', e); });
    floatBar.addEventListener('dblclick', e => { if (!e.target.closest('button')) setMiniMode(!document.body.classList.contains('mini'), true); });
    floatGrip.addEventListener('pointerdown', e => startSaDrag('resize', e));
    window.addEventListener('pointermove', e => {
      if (!dragCtx) return;
      const vw = window.innerWidth || 1280, vh = window.innerHeight || 800;
      if (dragCtx.kind === 'move') {
        saFloat.x = Math.round(Math.max(8, Math.min(Math.max(8, vw - dragCtx.origW - 8), dragCtx.origX + (e.clientX - dragCtx.startX))));
        saFloat.y = Math.round(Math.max(8, Math.min(Math.max(8, vh - 38), dragCtx.origY + (e.clientY - dragCtx.startY))));
      } else {
        const minW = dragCtx.mini ? 320 : 520, minH = dragCtx.mini ? 220 : 340;
        const w = Math.round(Math.max(minW, Math.min(Math.max(minW, vw - dragCtx.origX - 8), dragCtx.origW + (e.clientX - dragCtx.startX))));
        const h = Math.round(Math.max(minH, Math.min(Math.max(minH, vh - dragCtx.origY - 8), dragCtx.origH + (e.clientY - dragCtx.startY))));
        if (dragCtx.mini) { saFloat.miniW = w; saFloat.miniH = h; }
        else { saFloat.expW = w; saFloat.expH = h; }
      }
      applyStandaloneBox();
    });
    const endSaDrag = () => {
      if (!dragCtx) return;
      dragCtx = null;
      document.body.classList.remove('dragging');
      saveSaFloat();
    };
    window.addEventListener('pointerup', endSaDrag);
    window.addEventListener('pointercancel', endSaDrag);
    window.addEventListener('resize', () => { if (saFloat.on) applyStandaloneBox(); });
  }

  function setMiniMode(mini, notifyParent = true) {
    const isMini = !!mini;
    document.body.classList.toggle('mini', isMini);
    if (btnMini) {
      btnMini.classList.toggle('on', isMini);
      btnMini.textContent = isMini ? '🗖 展开' : '🗕 迷你视图';
    }
    if (fbSize) fbSize.textContent = isMini ? '🗖 展开' : '🗕 迷你';
    if (saFloat.on) applyStandaloneBox();
    if (isPopoutWindow) {
      try { window.resizeTo(isMini ? 500 : 960, isMini ? 350 : 620); } catch (_) {}
    }
    if (notifyParent && inSameOriginParent) {
      try { window.parent.postMessage({ type: 'pixel-world/mini-changed', mini: isMini }, location.origin); } catch (_) {}
    }
  }

  // 跨应用 / 多显示器 OS 级桌面置顶窗口（Document PiP -> Popup -> Canvas Stream Video PiP）
  let activePipWin = null, activePopWin = null;
  let pipCv = null, pipCtx = null, pipVideo = null;

  function updatePipBtn(on) {
    if (!btnPip || isPipWindow || isPopoutWindow) return;
    btnPip.classList.toggle('on', !!on);
    btnPip.textContent = on ? '📌 置顶中' : '📌 桌面置顶';
    if (fbPip) { fbPip.classList.toggle('on', !!on); fbPip.textContent = on ? '📌 置顶中' : '📌 桌面置顶'; }
  }

  function renderPipFrame() {
    if (!pipCtx) return;
    pipCtx.drawImage(cv, 0, 0, Art.W, Art.H);
    const list = [...Sim.sessions.values()];
    const running = list.filter(s => s.status === 'running').length;
    const blockers = list.filter(s => s.waitingFor || s.stalled);

    // 顶部 HUD 信息条
    pipCtx.fillStyle = 'rgba(9, 12, 22, 0.82)';
    pipCtx.fillRect(0, 0, Art.W, 22);
    pipCtx.font = 'bold 11px ui-monospace, Menlo, monospace';
    pipCtx.textBaseline = 'middle';
    pipCtx.fillStyle = '#ffcc4d';
    const thLabel = (Art.getTheme()?.label || '像素世界').slice(0, 14);
    pipCtx.fillText(thLabel, 8, 11);
    pipCtx.font = '10px ui-monospace, Menlo, monospace';
    pipCtx.fillStyle = '#cfd8e8';
    pipCtx.fillText(`活跃 ${running}/${list.length} · ${Sim.weather?.k?.storm ? '⛈ 风暴' : Sim.weather?.k?.busy ? '⚡ 忙碌' : '✨ 晴朗'}`, 148, 11);
    if (blockers.length) {
      pipCtx.fillStyle = '#ffec27';
      pipCtx.fillText(`⚠ ${blockers.length} 项待处理`, Art.W - 108, 11);
    }

    // 精灵紧凑气泡提示
    pipCtx.font = '10px ui-monospace, Menlo, monospace';
    for (const s of list) {
      const txt = `${s.label}:${(s.waitingFor === 'approval' ? '待批' : s.waitingFor === 'question' ? '待答' : s.stalled ? '卡死' : (s.quip || s.activity || '')).slice(0, 10)}`;
      const tw = Math.min(116, Math.max(36, pipCtx.measureText(txt).width + 8));
      const bx = Math.max(4, Math.min(Art.W - tw - 4, Math.round(s.x - tw / 2)));
      const by = Math.max(25, Math.round(s.y - (s.parent ? 38 : 44)));
      pipCtx.fillStyle = (s.waitingFor || s.stalled) ? '#3a2b05ee' : '#0c1120d8';
      pipCtx.fillRect(bx, by, tw, 13);
      pipCtx.strokeStyle = (s.waitingFor || s.stalled) ? '#ffec27' : s.color;
      pipCtx.lineWidth = 1;
      pipCtx.strokeRect(bx + 0.5, by + 0.5, tw - 1, 12);
      pipCtx.fillStyle = (s.waitingFor || s.stalled) ? '#fff7cc' : '#ece7da';
      pipCtx.fillText(txt, bx + 4, by + 7);
    }

    // 底部阻塞强提醒条
    if (blockers.length) {
      const b = blockers[0];
      const kind = b.stalled ? '⏱ 超时卡死' : b.waitingFor === 'question' ? '❓ 等你回答' : '✋ 等你批准';
      pipCtx.fillStyle = '#332608f0';
      pipCtx.fillRect(0, Art.H - 24, Art.W, 24);
      pipCtx.fillStyle = '#ffec27';
      pipCtx.fillRect(0, Art.H - 24, Art.W, 2);
      pipCtx.font = 'bold 11px ui-monospace, Menlo, monospace';
      pipCtx.fillStyle = '#fff7cc';
      pipCtx.fillText(`⚠ ${b.label} ${kind}（${b.task}）`, 8, Art.H - 11);
    }
  }

  async function toggleDesktopPip() {
    if (isPipWindow || isPopoutWindow) { window.close(); return; }
    if (activePipWin && !activePipWin.closed) { activePipWin.close(); activePipWin = null; updatePipBtn(false); return; }
    if (activePopWin && !activePopWin.closed) { activePopWin.close(); activePopWin = null; updatePipBtn(false); return; }
    if (document.pictureInPictureElement) {
      try { await document.exitPictureInPicture(); } catch (_) {}
      updatePipBtn(false);
      return;
    }

    const isMini = document.body.classList.contains('mini');
    const isElectron = /\bElectron\//i.test(navigator.userAgent || '');
    const topWin = (() => {
      try { return window.top && window.top.location.origin === location.origin ? window.top : window; }
      catch { return window; }
    })();

    const buildChildUrl = modeParam => {
      const u = new URL(location.href);
      u.searchParams.delete('floating');
      u.searchParams.delete('pip');
      u.searchParams.delete('popout');
      u.searchParams.set(modeParam, '1');
      u.searchParams.set('mini', isMini ? '1' : '0');
      const curTheme = Art.getTheme()?.id;
      if (curTheme && !curTheme.startsWith('u_')) u.searchParams.set('theme', curTheme);
      return u.toString();
    };

    // 1) Chrome / Edge Web 优先使用 Document Picture-in-Picture：完整可交互 OS 置顶窗，支持迷你/展开自由拖拽与缩放
    if (!isElectron && topWin.documentPictureInPicture && typeof topWin.documentPictureInPicture.requestWindow === 'function') {
      try {
        const pipWin = await topWin.documentPictureInPicture.requestWindow({
          width: isMini ? 500 : 960,
          height: isMini ? 350 : 620,
        });
        activePipWin = pipWin;
        updatePipBtn(true);
        pipWin.document.title = '像素世界（桌面置顶）';
        pipWin.document.documentElement.style.cssText = 'margin:0;width:100%;height:100%;overflow:hidden;background:#0d111c';
        pipWin.document.body.style.cssText = 'margin:0;width:100%;height:100%;overflow:hidden;background:#0d111c';
        const iframe = pipWin.document.createElement('iframe');
        iframe.src = buildChildUrl('pip');
        iframe.title = '像素世界桌面置顶窗口';
        iframe.style.cssText = 'border:0;width:100%;height:100%;display:block;background:#0d111c';
        pipWin.document.body.appendChild(iframe);
        pipWin.addEventListener('message', ev => {
          if (ev.origin !== location.origin || !ev.data || typeof ev.data !== 'object') return;
          if (ev.data.type === 'pixel-world/mini-changed') {
            try { pipWin.resizeTo(ev.data.mini ? 500 : 960, ev.data.mini ? 350 : 620); } catch (_) {}
          } else if (ev.data.type === 'pixel-world/focus-session' || ev.data.type === 'pixel-world/steer-session') {
            try { topWin.postMessage({ ...ev.data, fromChild: true }, location.origin); } catch (_) {}
            if (ev.data.type === 'pixel-world/focus-session') {
              try { topWin.focus(); } catch (_) {}
            }
          }
        });
        pipWin.addEventListener('pagehide', () => {
          if (activePipWin === pipWin) activePipWin = null;
          updatePipBtn(false);
        });
        return;
      } catch (_) {}
    }

    // 2) Firefox / Safari Web 使用独立弹窗（Electron 下跳过以避免被 shell.openExternal 抛到外部浏览器）
    if (!isElectron && (location.protocol === 'http:' || location.protocol === 'https:')) {
      try {
        const pop = window.open(
          buildChildUrl('popout'),
          'dsh_pixel_world_popout',
          `popup=yes,width=${isMini ? 500 : 960},height=${isMini ? 350 : 620},left=80,top=80`,
        );
        if (pop) {
          activePopWin = pop;
          updatePipBtn(true);
          const poll = setInterval(() => {
            if (!pop || pop.closed) {
              clearInterval(poll);
              if (activePopWin === pop) activePopWin = null;
              updatePipBtn(false);
            }
          }, 800);
          return;
        }
      } catch (_) {}
    }

    // 3) Electron 桌面端或本地 file:// 回退到带实时 HUD 叠加的硬件 Video PiP（不受 setWindowOpenHandler 拦截）
    if (document.pictureInPictureEnabled !== false && typeof cv.captureStream === 'function') {
      try {
        if (!pipCv) {
          pipCv = document.createElement('canvas');
          pipCv.width = Art.W; pipCv.height = Art.H;
          pipCtx = pipCv.getContext('2d');
          pipCtx.imageSmoothingEnabled = false;
        }
        if (!pipVideo) {
          pipVideo = document.createElement('video');
          pipVideo.muted = true;
          pipVideo.playsInline = true;
          pipVideo.autoplay = true;
          pipVideo.style.cssText = 'position:fixed;left:-9999px;bottom:0;width:2px;height:2px;opacity:0.01;pointer-events:none';
          document.body.appendChild(pipVideo);
          pipVideo.addEventListener('enterpictureinpicture', () => updatePipBtn(true));
          pipVideo.addEventListener('leavepictureinpicture', () => updatePipBtn(false));
        }
        renderPipFrame();
        if (!pipVideo.srcObject) pipVideo.srcObject = pipCv.captureStream(30);
        await pipVideo.play();
        await pipVideo.requestPictureInPicture();
        updatePipBtn(true);
        return;
      } catch (_) {}
    }

    hintEl.innerHTML = '<b>📌 桌面置顶提示</b>当前环境不支持系统级置顶小窗，可使用「🪟 悬浮窗」（迷你与展开态均可自由拖放）；或在 Chrome / Edge 中打开。';
  }

  $('btnPause').onclick = e => { const p = !Sim.isPaused(); Sim.setPaused(p); e.target.textContent = p ? '▶ 继续' : '⏸ 暂停'; e.target.classList.toggle('on', p); };
  $('speed').onchange = e => Sim.setSpeed(+e.target.value);
  $('btnBubbles').onclick = e => { showAllBubbles = !showAllBubbles; e.target.classList.toggle('on', showAllBubbles); e.target.textContent = showAllBubbles ? '💬 全部气泡' : '💬 仅焦点气泡'; };

  if (btnFloat) {
    btnFloat.onclick = () => {
      if (isDshOverlay && inSameOriginParent) {
        try { window.parent.postMessage({ type: 'pixel-world/float-request', open: false }, location.origin); } catch (_) {}
      } else if (inSameOriginParent && !isPipWindow) {
        const curMini = document.body.classList.contains('mini');
        try { window.parent.postMessage({ type: 'pixel-world/float-request', open: true, mini: curMini }, location.origin); } catch (_) {}
      } else {
        setStandaloneFloat(!saFloat.on);
      }
    };
  }
  if (btnMini) {
    btnMini.onclick = () => {
      const curMini = document.body.classList.contains('mini');
      // 在 DSH 停靠面板点击「迷你视图」直接弹出全局可拖拽迷你悬浮窗；在悬浮窗内切换迷你/展开保持可拖动
      if (!curMini && inSameOriginParent && !isDshOverlay && !isPipWindow) {
        setMiniMode(true, false);
        try { window.parent.postMessage({ type: 'pixel-world/float-request', open: true, mini: true }, location.origin); } catch (_) {}
      } else {
        setMiniMode(!curMini, true);
      }
    };
  }
  if (btnPip) btnPip.onclick = () => toggleDesktopPip();
  if (fbSize) fbSize.onclick = () => setMiniMode(!document.body.classList.contains('mini'), true);
  if (fbPip) fbPip.onclick = () => toggleDesktopPip();
  if (fbDock) fbDock.onclick = () => setStandaloneFloat(false);
  if (sbRestore) sbRestore.onclick = () => setStandaloneFloat(false);

  window.addEventListener('message', ev => {
    if (location.origin && location.origin !== 'null' && ev.origin !== location.origin) return;
    const d = ev.data;
    if (!d || typeof d !== 'object') return;
    if (d.type === 'pixel-world/set-mini' && typeof d.mini === 'boolean') {
      setMiniMode(d.mini, false);
    } else if (d.type === 'pixel-world/pip-request') {
      toggleDesktopPip();
    } else if ((d.type === 'pixel-world/focus-session' || d.type === 'pixel-world/steer-session') && d.fromChild === true && inSameOriginParent) {
      try { window.parent.postMessage(d, location.origin); } catch (_) {}
    }
  });
  window.PixelWorldApp = { setMini: setMiniMode, toggleDesktopPip };

  $('btnSfx').onclick = e => { Sim.sfx.on = !Sim.sfx.on; e.target.classList.toggle('on', Sim.sfx.on); e.target.textContent = Sim.sfx.on ? '🔊 音效' : '🔇 音效'; if (Sim.sfx.on) Sim.sfx.play('done'); };
  $('btnAdd').onclick = () => Sim.addSession();

  const bindTrigger = (id, type, msg) => {
    $(id).onclick = () => {
      const target = Sim.trigger(type, selectedId);
      if (target) { const s = Sim.sessions.get(target); hintEl.innerHTML = `<b>已对 ${esc(s ? s.label : target)} 下发：</b>${msg}（将在下一步生效）`; }
    };
  };
  bindTrigger('btnApproval', 'approval', '✋ 触发等审批（点右侧批准或双击小人）');
  bindTrigger('btnQuestion', 'question', '❓ 触发等提问（右侧可直接点选项回复）');
  bindTrigger('btnStall', 'stall', '⏱ 模拟工具超时卡死（沙漏出现后可重试或终止）');
  bindTrigger('btnSub', 'subagent', '🤖 派出子代理');
  bindTrigger('btnCompact', 'compact', '🗜 触发上下文压缩');
  bindTrigger('btnRetry', 'retry', '⚡ 模拟限流（看小人拿扳手敲反应堆！）');
  bindTrigger('btnAbort', 'abort', '🛑 紧急中断本轮');

  const modeEl = $('mode'), urlEl = $('sseUrl'), connEl = $('btnConnect');
  const simBtns = ['btnAdd', 'btnApproval', 'btnQuestion', 'btnStall', 'btnSub', 'btnCompact', 'btnRetry', 'btnAbort'];
  function enterLiveMode() {
    document.body.classList.add('dsh-live');
    const badge = $('liveBadge');
    if (badge) badge.hidden = false;
    modeEl.value = 'sse';
    simBtns.forEach(id => $(id).disabled = true);
  }

  modeEl.onchange = () => {
    const live = modeEl.value === 'sse';
    urlEl.hidden = connEl.hidden = !live;
    simBtns.forEach(id => $(id).disabled = live);
    logEl.innerHTML = ''; selectedId = null;
    Sim.setSimMode(!live);
    if (live) urlEl.value = urlEl.value || new URLSearchParams(location.search).get('sse') || '/pixel-world/events';
    else Sim.startDemo();
  };
  connEl.onclick = () => Sim.connectSSE(urlEl.value);
  Sim.onEvent(ev => { if (ev.kind === 'dsh/hello') { enterLiveMode(); renderPanels(); } });

  // 加载用户自制主题 & 初始化主题下拉框 & 检查 URL 分享链接
  if (Kit) Kit.loadUser();
  refreshThemeList();
  if (Studio) Studio.init(refreshThemeList, applyTheme);
  let initTheme = new URLSearchParams(location.search).get('theme');
  if (!initTheme) { try { initTheme = localStorage.getItem('dsh_pixel_world_theme') || localStorage.getItem('dsh_pixel_theme'); } catch (_) {} }
  applyTheme(Art.THEMES[initTheme] ? initTheme : 'workshop');
  if (Studio) Studio.checkShareHash().then(id => { if (id) { refreshThemeList(); applyTheme(id, true); } });

  let lastT = performance.now(), uiTick = 0;
  const world = { meets: Sim.meets, weather: Sim.weather };
  function frame(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    Sim.tick(dt, now);
    Art.render(ctx, now / 1000, dt, Sim.sessions, Sim.cat, selectedId, hoveredId, Sim.isPaused(), world);
    roomTags.forEach((el, i) => el.classList.toggle('live', Art.STAGES[i].act > 0));
    syncBubbles();
    if (pipVideo && document.pictureInPictureElement === pipVideo) renderPipFrame();
    uiTick += dt; if (uiTick > 0.75) { uiTick = 0; renderInspector(); renderMiniAlert(); }
    requestAnimationFrame(frame);
  }

  const params = new URLSearchParams(location.search);
  const sseParam = params.get('sse');
  const liveParam = params.get('live') === '1';
  if (urlParams.get('mini') === '1') setMiniMode(true, false);
  syncFloatButtons();
  if (liveParam) {
    enterLiveMode();
    Sim.setSimMode(false);
    Sim.setLiveMode(true);
    Sim.connectSSE(sseParam || '/pixel-world/events');
  } else if (sseParam) {
    modeEl.value = 'sse'; modeEl.onchange(); Sim.connectSSE(sseParam);
  } else {
    Sim.startDemo();
  }
  if (window.PixelFun) window.PixelFun.init(cv);
  requestAnimationFrame(frame);
})();
