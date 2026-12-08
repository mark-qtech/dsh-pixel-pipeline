'use strict';
// 界面交互：主题切换、点/双击小人、等审批/等提问/卡死处理、死循环预警、一键跳转、迷你提醒条、今日战报
(() => {
  const Art = window.PixelArt, Sim = window.PixelSim;
  const I18n = window.PixelI18n, L = (zh, en) => (I18n ? I18n.L(zh, en) : zh);
  const tMeta = th => (I18n ? I18n.themeMeta(th) : { label: th?.label || '', places: th?.places || [], descs: th?.descs || [], mascotName: th?.mascot?.name || '' });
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

  // 8 个房间顶部铭牌（随主题与语言动态刷新场景名）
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
    const sep = L('、', ', ');
    const who = workers.length ? workers.map(s => `${s.label}(${s.quip || s.activity})`).join(sep) : L('暂无会话', 'Empty');
    hintEl.innerHTML = `<b>${idx + 1}. ${st.name} (${st.place})</b>${esc(st.desc)} <span class="who">${L('当前：', 'Here: ')}${esc(who)}</span>`;
  }

  // 像素世界主题切换（动态分组：经典重构 / 影视致敬 / 我的自制；联动外壳色 + 房间名 + 本地记忆）
  const themeSel = document.getElementById('themeSel');
  const btnDelTheme = document.getElementById('btnDelTheme');
  const Kit = window.PixelThemeKit, Studio = window.PixelStudio;
  let armedDelId = '', armedDelTimer = 0;

  function isPreviewTheme(th) {
    return !th || !th.id || th.id === 'u___preview' || th.id === '__preview';
  }
  function isDeletableCustom(th) {
    if (isPreviewTheme(th) || !th.id.startsWith('u_')) return false;
    return Boolean(Kit && (Kit.userPacks?.[th.id] || Art.THEMES[th.id]));
  }
  function resetDelArm() {
    clearTimeout(armedDelTimer);
    armedDelTimer = 0;
    armedDelId = '';
    if (btnDelTheme) {
      btnDelTheme.classList.remove('armed');
      btnDelTheme.textContent = '🗑';
    }
  }
  function syncDelBtn() {
    if (!btnDelTheme) return;
    const th = Art.getTheme();
    if (isPreviewTheme(th)) {
      btnDelTheme.hidden = true;
      btnDelTheme.disabled = false;
      resetDelArm();
      return;
    }
    const deletable = isDeletableCustom(th);
    btnDelTheme.hidden = false;
    btnDelTheme.disabled = !deletable;
    if (!deletable || armedDelId !== th.id) resetDelArm();
    if (!deletable) {
      btnDelTheme.title = L('系统初始化主题不可删除（仅自定义/社区安装的主题可移入回收站）', 'Built-in worlds are protected (only custom/community themes can be moved to Recycle Bin)');
    } else if (armedDelId !== th.id) {
      btnDelTheme.title = L('删除当前自定义主题（移入回收站，可随时恢复）', 'Delete custom theme (move to Recycle Bin, restorable anytime)');
    }
  }
  function refreshThemeList() {
    const cur = Art.getTheme()?.id;
    const jsBuiltins = [], showPacks = [], userOwn = [];
    Object.values(Art.THEMES).forEach(th => {
      if (isPreviewTheme(th)) return;
      if (th.id.startsWith('u_')) userOwn.push(th);
      else if (th.isPack) showPacks.push(th);
      else jsBuiltins.push(th);
    });
    const grp = (lbl, arr) => arr.length ? `<optgroup label="${lbl}">${arr.map(t => `<option value="${esc(t.id)}">${esc(tMeta(t).label)}</option>`).join('')}</optgroup>` : '';
    themeSel.innerHTML = grp(L('✨ 独立手绘世界', '✨ Handcrafted Worlds'), jsBuiltins)
      + grp(L('🎬 影视/动画致敬', '🎬 Show Tributes'), showPacks)
      + grp(L('🎨 我的自制主题', '🎨 Custom Themes'), userOwn);
    if (cur && themeSel.querySelector(`option[value="${cur}"]`)) themeSel.value = cur;
    syncDelBtn();
  }
  function applyTheme(id, isPreview) {
    const th = Art.setTheme(id);
    document.body.dataset.theme = th.id;
    if (Kit) Kit.applyUI(th);
    if (!isPreview && themeSel.querySelector(`option[value="${th.id}"]`)) themeSel.value = th.id;
    syncDelBtn();
    refreshRoomTags();
    showRoomHint(lastRoomIdx);
    renderPanels();
    if (!isPreview) {
      try { localStorage.setItem('dsh_pixel_world_theme', th.id); } catch (_) {}
      window.PixelFun && window.PixelFun.track('theme', th.id);
    }
  }
  themeSel.onchange = e => applyTheme(e.target.value);
  if (btnDelTheme) {
    btnDelTheme.onclick = () => {
      const th = Art.getTheme();
      if (!isDeletableCustom(th)) return;
      if (armedDelId !== th.id) {
        clearTimeout(armedDelTimer);
        armedDelId = th.id;
        btnDelTheme.classList.add('armed');
        btnDelTheme.textContent = L('确认删除?', 'Confirm?');
        btnDelTheme.title = L('再点一次将该主题移入回收站（可随时恢复）', 'Click again to move this theme to Recycle Bin');
        hintEl.innerHTML = L(
          `<b>🗑 再点一次「确认删除?」</b>将把自定义主题「${esc(th.label)}」移入回收站（随时可恢复，4 秒内有效）`,
          `<b>🗑 Click "Confirm?" again</b> to move "${esc(th.label)}" to Recycle Bin (4s)`
        );
        armedDelTimer = setTimeout(() => { resetDelArm(); syncDelBtn(); }, 4000);
        return;
      }
      const deletedId = th.id, deletedLabel = th.label;
      resetDelArm();
      const trashed = Kit ? Kit.removeUser(deletedId) : null;
      refreshThemeList();
      applyTheme('workshop');
      if (Studio && typeof Studio.onThemeDeleted === 'function') Studio.onThemeDeleted(deletedId);
      if (trashed) {
        hintEl.innerHTML = `<b>${L('🗑 已移入回收站：', '🗑 Moved to Recycle Bin: ')}</b>"${esc(deletedLabel)}"<button type="button" id="undoTrashTheme" style="padding:1px 6px;margin-left:6px">${L('↩ 立即恢复', '↩ Undo')}</button><button type="button" id="openTrashBtn" style="padding:1px 6px;margin-left:4px">${L('打开回收站', 'Open Trash')}</button>`;
        const undoBtn = document.getElementById('undoTrashTheme');
        if (undoBtn) {
          undoBtn.onclick = () => {
            const r = Kit && typeof Kit.restoreTrash === 'function' ? Kit.restoreTrash(deletedId) : null;
            if (r && r.ok) {
              refreshThemeList();
              applyTheme(r.id);
              if (Studio && typeof Studio.refresh === 'function') Studio.refresh();
              hintEl.innerHTML = `<b>${L('↩ 已从回收站恢复：', '↩ Restored: ')}</b>"${esc(r.pack.label)}"`;
            }
          };
        }
        const openTrashBtn = document.getElementById('openTrashBtn');
        if (openTrashBtn) {
          openTrashBtn.onclick = () => { if (Studio && typeof Studio.open === 'function') Studio.open(Art.getTheme()?.id || 'workshop', 'trash'); };
        }
      } else {
        hintEl.innerHTML = L(
          `<b>🗑 已关闭试玩主题：</b>「${esc(deletedLabel)}」，已切回「🌙 深夜工坊」。`,
          `<b>🗑 Closed preview theme:</b> "${esc(deletedLabel)}", switched back to Midnight Workshop.`
        );
      }
    };
  }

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

  // 头顶气泡层（零强制回流：ResizeObserver 缓存画布宽度 + 批量读写分离 + 坐标差值阈值更新）
  const bubbleEls = new Map(), bubListBuf = [], dirtyBubEls = [];
  let catBub = null, cachedStageW = cv.clientWidth || Art.W, lastInteractAt = 0;
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => { cachedStageW = cv.clientWidth || Art.W; bubbleEls.forEach(el => { el._pxW = 0; }); }).observe(cv);
  }
  cv.addEventListener('pointermove', () => { lastInteractAt = performance.now(); }, { passive: true });
  cv.addEventListener('pointerdown', () => { lastInteractAt = performance.now(); }, { passive: true });

  function syncBubbles() {
    const stageW = cachedStageW || cv.clientWidth || Art.W;
    bubListBuf.length = 0;
    dirtyBubEls.length = 0;
    Sim.sessions.forEach(s => {
      const urgent = !!(s.waitingFor || s.stalled);
      if (showAllBubbles || urgent || s.quip || s.id === selectedId || s.id === hoveredId || s.parent === selectedId) bubListBuf.push(s);
    });
    bubListBuf.sort((a, b) => (b.id === selectedId) - (a.id === selectedId));

    const alive = new Set();
    for (let i = 0; i < bubListBuf.length; i++) {
      const s = bubListBuf[i];
      alive.add(s.id);
      let el = bubbleEls.get(s.id);
      if (!el) {
        el = document.createElement('button');
        el.type = 'button'; el.className = 'bub';
        el.onclick = () => { selectedId = s.id; renderPanels(); };
        el.ondblclick = ev => { ev.stopPropagation(); Sim.pokeSprite(s.id); renderPanels(); };
        bubLayer.appendChild(el); bubbleEls.set(s.id, el);
      }
      const cls = 'bub' + ((s.id === selectedId || s.id === hoveredId) ? ' focus' : '')
        + (s.waitingFor === 'approval' ? ' wait' : '')
        + (s.waitingFor === 'question' ? ' ask' : '')
        + ((s.stalled || s.alert > 0) ? ' err' : ((s.ctxPct || 0) >= 80 ? ' ctx-hot' : ''))
        + (s.parent ? ' sub' : '');
      if (el._cls !== cls) { el._cls = cls; el.className = cls; }
      const shown = s.quip || s.activity, ws = !s.parent && s.workspace ? s.workspace : '';
      const key = s.label + '|' + ws + '|' + shown + '|' + s.color;
      if (el._key !== key) {
        el._key = key;
        el.innerHTML = `<i style="background:${s.color}"></i><b>${esc(s.label)}</b>${ws ? `<em>${esc(ws)}</em>` : ''}<span>${esc(shown)}</span>`;
        dirtyBubEls.push(el);
      } else if (!el._pxW) {
        dirtyBubEls.push(el);
      }
    }
    bubbleEls.forEach((el, id) => { if (!alive.has(id)) { el.remove(); bubbleEls.delete(id); } });

    for (let i = 0; i < dirtyBubEls.length; i++) dirtyBubEls[i]._pxW = dirtyBubEls[i].offsetWidth || 84;

    const placed = [];
    for (let i = 0; i < bubListBuf.length; i++) {
      const s = bubListBuf[i], el = bubbleEls.get(s.id);
      const halfW = ((el._pxW || 84) / stageW * Art.W) / 2 + 6;
      let bx = Math.max(halfW, Math.min(Art.W - halfW, s.x));
      let by = s.y - (s.parent ? 28 : 34);
      for (let j = 0; j < placed.length; j++) {
        const o = placed[j];
        if (Math.abs(o.x - bx) < (o.hw + halfW - 6) && Math.abs(o.y - by) < 18) by = o.y - 19;
      }
      by = Math.max(22, by);
      placed.push({ x: bx, y: by, hw: halfW });
      if (el._bx === undefined || Math.abs(el._bx - bx) >= 0.25) { el._bx = bx; el.style.left = (bx / Art.W * 100) + '%'; }
      if (el._by === undefined || Math.abs(el._by - by) >= 0.25) { el._by = by; el.style.top = (by / Art.H * 100) + '%'; }
    }

    if (Sim.cat.msg) {
      if (!catBub) { catBub = document.createElement('div'); catBub.className = 'bub cat'; bubLayer.appendChild(catBub); }
      if (catBub._txt !== Sim.cat.msg) { catBub._txt = Sim.cat.msg; catBub.textContent = Sim.cat.msg; }
      const cx = Math.max(55, Math.min(Art.W - 55, Sim.cat.x)), cy = Sim.cat.y - 18;
      if (catBub._bx !== cx) { catBub._bx = cx; catBub.style.left = (cx / Art.W * 100) + '%'; }
      if (catBub._by !== cy) { catBub._by = cy; catBub.style.top = (cy / Art.H * 100) + '%'; }
    } else if (catBub) { catBub.remove(); catBub = null; }
  }

  function timeBarHTML(tb) {
    const tot = Math.max(1, tb.infer + tb.tools + tb.compact + tb.wait + tb.other);
    const p = k => Math.round(tb[k] / tot * 100);
    const pI = p('infer'), pT = p('tools'), pC = p('compact'), pW = p('wait');
    return {
      label: L(
        `推理${pI}% · 工具${pT}% · 压缩${pC}% · 等待${pW}%`,
        `Think ${pI}% · Tools ${pT}% · Compact ${pC}% · Wait ${pW}%`
      ),
      bar: `<div class="tbar">
        <i style="width:${pI}%;background:#29adff" title="${L('推理', 'Inference')} ${pI}%"></i>
        <i style="width:${pT}%;background:#ffa300" title="${L('工具', 'Tools')} ${pT}%"></i>
        <i style="width:${pC}%;background:#ff77a8" title="${L('压缩', 'Compaction')} ${pC}%"></i>
        <i style="width:${pW}%;background:#ffec27" title="${L('等待/卡死', 'Wait / Stalled')} ${pW}%"></i>
      </div>`,
    };
  }

  const steerInput = document.getElementById('steerInput');
  const steerBtn = document.getElementById('btnSteer');
  const miniSessSel = document.getElementById('miniSessSel');
  const miniSteerInput = document.getElementById('miniSteerInput');
  const miniSteerBtn = document.getElementById('btnMiniSteer');

  function syncSteerBar(s) {
    const isIdle = !s || s.status !== 'running';
    if (steerInput && steerBtn) {
      steerInput.placeholder = isIdle
        ? L('💬 追加任务 (agent.followup)：给空闲会话发下一轮任务… (快捷键 S)', '💬 Follow-up (agent.followup): send next task to idle session… (Key S)')
        : L('💬 插话纠偏 (agent.steer)：给正在跑的会话塞一句话… (快捷键 S)', '💬 Steer (agent.steer): guide running session mid-turn… (Key S)');
      steerBtn.textContent = isIdle ? L('续问', 'Follow-up') : L('纠偏', 'Steer');
    }
    if (miniSteerInput && miniSteerBtn) {
      miniSteerInput.placeholder = isIdle ? L('💬 追加下一轮任务…', '💬 Send next task…') : L('💬 插话纠偏…', '💬 Steer live session…');
      miniSteerBtn.textContent = isIdle ? L('续问', 'Send') : L('纠偏', 'Steer');
    }
  }

  function runSessionAction(s, act, val) {
    if (!s) return;
    if (act === 'approve') Sim.resolveWait(s.id);
    else if (act === 'reject') Sim.isLive() ? Sim.resolveWait(s.id, 'abort') : Sim.trigger('abort', s.id);
    else if (act === 'answer') Sim.resolveWait(s.id, val);
    else if (act === 'unstick') Sim.resolveWait(s.id, 'retry');
    else if (act === 'abort') Sim.isLive() ? Sim.cancelSession(s.id) : Sim.trigger('abort', s.id);
    else if (act === 'jump') {
      Sim.jumpToSession(s.id);
      hintEl.innerHTML = Sim.isLive()
        ? L(`<b>↗ 跳转会话</b>已定位并请求切换到 ${esc(s.label)}（${esc(s.task)}）。`, `<b>↗ Jump to Session</b> Switching host workspace to ${esc(s.label)} (${esc(s.task)}).`)
        : L(`<b>↗ 跳转会话</b>已定位到 ${esc(s.label)}（${esc(s.task)}）——接入 DSH 插件后将直接切到该会话页签。`, `<b>↗ Jump to Session</b> Focused ${esc(s.label)} (${esc(s.task)}) — switches directly to the session tab inside DSH.`);
    }
    renderPanels();
  }

  function getOrderedSessions() {
    const all = [...Sim.sessions.values()], ordered = [];
    all.filter(s => !s.parent).forEach(p => { ordered.push(p); all.filter(c => c.parent === p.id).forEach(c => ordered.push(c)); });
    return ordered;
  }

  function buildSubTreeHTML(s) {
    if (s.parent) {
      const par = Sim.sessions.get(s.parent);
      const sibs = [...Sim.sessions.values()].filter(x => x.parent === s.parent && x.id !== s.id);
      return `<div class="sub-tree">
        <div class="sub-tree-hd"><span>${L('🤖 子代理协作链路', '🤖 Subagent Lineage')}</span><span>${L('点击切换聚焦', 'Click to focus')}</span></div>
        ${par ? `<div class="sub-node" data-focus="${esc(par.id)}"><span>👑 <b>${esc(par.label)}</b> · ${esc(par.task)}</span><span class="badge run">${L('父会话', 'Parent')}</span></div>` : ''}
        ${sibs.map(c => `<div class="sub-node" data-focus="${esc(c.id)}"><span>🤖 <b>${esc(c.label)}</b> · ${esc(c.tool ? `[${c.tool}] ` : '')}${esc(c.task)}</span><span class="badge ${c.stalled ? 'err' : c.waitingFor ? 'wait' : 'run'}">${c.returning ? L('归队', 'Return') : L('同行', 'Peer')}</span></div>`).join('')}
      </div>`;
    }
    const liveKids = [...Sim.sessions.values()].filter(x => x.parent === s.id);
    const histKids = (s.subHistory || []).filter(h => !liveKids.some(c => c.id === h.id)).slice(0, 4);
    if (!liveKids.length && !histKids.length) return '';
    const liveRows = liveKids.map(c => {
      const b = (c.stalled || c.alert > 0) ? ['err', L('🔴 卡死', '🔴 Stalled')]
        : c.waitingFor === 'approval' ? ['wait', L('🟡 待批', '🟡 Approval')]
        : c.waitingFor === 'question' ? ['ask', L('🟡 待答', '🟡 Question')]
        : c.returning ? ['run', L('🟢 归队中', '🟢 Returning')]
        : ['run', L('🔵 运行中', '🔵 Running')];
      return `<div class="sub-node" data-focus="${esc(c.id)}"><span>🤖 <b>${esc(c.label)}</b> ${c.tool ? `<code>${esc(c.tool)}</code> ` : ''}${esc(c.task)}</span><span class="badge ${b[0]}">${b[1]}</span></div>`;
    }).join('');
    const histRows = histKids.map(h => {
      const isErr = h.status === 'err';
      return `<div class="sub-node" style="opacity:.72;cursor:default"><span>📦 <b>${esc(h.label)}</b> ${h.tool ? `<code>${esc(h.tool)}</code> ` : ''}${esc(h.task || '')}</span><span class="badge ${isErr ? 'err' : 'idle'}">${isErr ? L('异常', 'Error') : L('✓ 已归队', '✓ Done')}</span></div>`;
    }).join('');
    return `<div class="sub-tree">
      <div class="sub-tree-hd"><span>${L(`🤖 子代理协作树（${liveKids.length} 活跃 / ${liveKids.length + histKids.length} 累计）`, `🤖 Subagent Tree (${liveKids.length} live / ${liveKids.length + histKids.length} total)`)}</span><span>${liveKids.length ? L('点击定位子代理', 'Click to focus') : ''}</span></div>
      ${liveRows}${histRows}
    </div>`;
  }

  // 右侧：聚焦会话检查器（等审批/等提问/卡死快捷处理 + 一键跳转 + 子代理协作树 + 死循环/上下文红线预警 + 水位 + 耗时条）
  function renderInspector() {
    ensureSelected();
    const s = selectedId && Sim.sessions.get(selectedId);
    syncSteerBar(s);
    if (!s) {
      inspEl.innerHTML = `<div class="empty">${L('点击任意小人查看实时状态（双击可戳它/处理待办 · 快捷键 [ ] 切换）', 'Click any sprite to inspect live telemetry (double-click to poke/resolve · [ ] to cycle)')}</div>`;
      return;
    }
    const st = Art.STAGES[s.logical ?? s.stage];
    const dots = Art.STAGES.map((x, i) => `<span class="dot ${i === (s.logical ?? s.stage) ? 'now' : ''}" title="${i + 1}.${x.name}">${i + 1}</span>`).join('');
    const tools = Object.entries(s.toolsUsed).map(([k, v]) => `<code>${esc(k)} ×${v}</code>`).join(' ') || `<span class="mute">${L('尚未调用工具', 'No tools called yet')}</span>`;
    const hist = s.history.slice(0, 4).map(h => `<li><span class="t">${h.tm}</span><span class="st">${Art.STAGES[h.stage].name}</span><span>${esc(h.text)}</span></li>`).join('');
    const badge = s.stalled ? ['err', L('超时卡死', 'Stalled')]
      : s.waitingFor === 'approval' ? ['wait', L('等你批准', 'Approval')]
      : s.waitingFor === 'question' ? ['ask', L('等你回答', 'Question')]
      : s.alert > 0 ? ['err', L('异常/重试', 'Retrying')]
      : s.status === 'running' ? ['run', L('执行中', 'Running')] : ['idle', L('待机', 'Idle')];

    let actions = '';
    if (s.waitingFor === 'approval') {
      actions = `<div class="act-row"><button class="btn-ok" data-act="approve" title="Key Y">${L('✅ 批准放行 (Y)', '✅ Approve (Y)')}</button><button class="btn-bad" data-act="reject" title="Key N">${L('✋ 拒绝并中断 (N)', '✋ Reject & Abort (N)')}</button></div>`;
    } else if (s.waitingFor === 'question') {
      const opts = (s.questionOpts || [L('继续', 'Continue'), L('跳过', 'Skip')]).map((o, idx) => `<button class="btn-ask" data-act="answer" data-val="${esc(o)}">💬 ${esc(o)}${idx === 0 ? ' (Y)' : ''}</button>`).join('');
      actions = `<div class="act-row">${opts}</div>`;
    } else if (s.stalled) {
      actions = `<div class="act-row"><button class="btn-ok" data-act="unstick" title="Key Y">${L('🔄 跳过并继续 (Y)', '🔄 Retry / Continue (Y)')}</button><button class="btn-bad" data-act="abort" title="Key N">${L('🔪 终止卡死 (N)', '🔪 Kill Stalled (N)')}</button></div>`;
    }

    const loopBanner = (s.loopSteps >= 3 && s.status === 'running')
      ? `<div class="warn-loop"><span>${L(`🌀 死循环预警：推理 ⇄ 工具已连续往返 <b>${s.loopSteps}</b> 步`, `🌀 Loop warning: Think ⇄ Tools bounced <b>${s.loopSteps}</b> steps`)}</span><button class="btn-bad" data-act="abort">${L('🛑 介入', '🛑 Stop')}</button></div>` : '';
    const ctxBanner = (s.ctxPct >= 80)
      ? `<div class="warn-ctx"><span>${L(`🔴 上下文红线预警（<b>${s.ctxPct}%</b> ≥ 80%）：接近窗口上限，建议尽快压缩或新开会话`, `🔴 Context Redline (<b>${s.ctxPct}%</b> ≥ 80%): nearing limit — compact or start a fresh session`)}</span></div>` : '';

    const ctxCol = s.ctxPct >= 80 ? 'var(--bad)' : s.ctxPct > 60 ? 'var(--hi)' : 'var(--cool)';
    const tb = timeBarHTML(s.timeBy);
    const cancelBtn = s.status === 'running'
      ? `<button class="jump btn-bad" data-act="abort" title="agent.cancel / Key N">${L('🛑 中断', '🛑 Stop')}</button>` : '';
    const wsHtml = s.workspace ? `<code class="ws-tag" title="${L('工作区目录', 'Workspace')}">📁 ${esc(s.workspace)}</code>` : '';
    const subTreeHtml = buildSubTreeHTML(s);

    inspEl.innerHTML = `
      <div class="insp-head">
        <span class="chip" style="background:${s.color}"></span>
        <div class="insp-title">
          <div><b>${esc(s.label)}</b> ${wsHtml}${esc(s.task)}</div>
          <div class="mute">${esc(st.name)} (${esc(st.place)}) · ${L(`第${s.turn || 1}轮${s.step ? ` 步${s.step}` : ''}`, `Turn ${s.turn || 1}${s.step ? ` Step ${s.step}` : ''}`)} · ${(s.tokens / 1000).toFixed(1)}k tok</div>
        </div>
        <div class="insp-r">
          <span class="badge ${badge[0]}">${badge[1]}</span>
          ${cancelBtn}
          <button class="jump" data-act="jump" title="${L('切到该 DSH 会话窗口', 'Switch to this session in DSH')}">${L('↗ 跳转', '↗ Open')}</button>
        </div>
      </div>
      <div class="insp-now">${esc(s.quip || s.activity)}</div>
      ${actions}${loopBanner}${ctxBanner}${subTreeHtml}
      <div class="pipe">${dots}</div>
      <div class="meters">
        <div class="mrow"><span>${L('上下文水位', 'Context Window')}</span><b>${s.ctxPct}%${s.ctxPct >= 80 ? ' 🔴' : s.ctxPct > 75 ? ' ⚠' : ''}</b></div>
        <div class="bar-bg"><i style="width:${s.ctxPct}%;background:${ctxCol}"></i></div>
        <div class="mrow" style="margin-top:5px"><span>${L('耗时分布', 'Time Breakdown')}</span><span class="mute">${tb.label}</span></div>
        ${tb.bar}
      </div>
      <div class="insp-tools">${tools}</div>
      <ul class="hist">${hist || `<li class="mute">${L('等待事件…', 'Waiting for events…')}</li>`}</ul>`;

    inspEl.querySelectorAll('[data-act]').forEach(btn => {
      btn.onclick = () => runSessionAction(s, btn.dataset.act, btn.dataset.val);
    });
    inspEl.querySelectorAll('[data-focus]').forEach(node => {
      node.onclick = () => {
        const tid = node.dataset.focus;
        if (tid && Sim.sessions.has(tid)) { selectedId = tid; renderPanels(); }
      };
    });
  }

  // 迷你置顶视图阻塞提醒条（支持迷你窗内直接批准/拒绝/回答/处理卡死）
  function renderMiniAlert() {
    const blockers = [...Sim.sessions.values()].filter(s => s.waitingFor || s.stalled);
    if (!blockers.length) { miniAlertEl.hidden = true; return; }
    const b = blockers[0];
    const kind = b.stalled
      ? L(`⏱ 卡住 ${Math.floor(b.stallSec)}s`, `⏱ Stalled ${Math.floor(b.stallSec)}s`)
      : b.waitingFor === 'question' ? L('❓ 等你回答', '❓ Question') : L('✋ 等你批准', '✋ Approval');
    let quickBtns = '';
    if (b.waitingFor === 'approval') {
      quickBtns = `<button type="button" class="ma-ok" data-ma="approve">${L('✅ 批准', '✅ Yes')}</button><button type="button" class="ma-bad" data-ma="reject">${L('✋ 拒绝', '✋ No')}</button>`;
    } else if (b.waitingFor === 'question') {
      quickBtns = (b.questionOpts || [L('继续', 'Continue'), L('跳过', 'Skip')]).slice(0, 2).map(o => `<button type="button" class="ma-ask" data-ma="answer" data-val="${esc(o)}">💬 ${esc(o)}</button>`).join('');
    } else if (b.stalled) {
      quickBtns = `<button type="button" class="ma-ok" data-ma="unstick">${L('🔄 继续', '🔄 Retry')}</button><button type="button" class="ma-bad" data-ma="abort">${L('🔪 终止', '🔪 Kill')}</button>`;
    }
    miniAlertEl.hidden = false;
    miniAlertEl.innerHTML = `<span>⚠ <b>${esc(b.label)}</b>${b.workspace ? ` <code class="ws-tag">${esc(b.workspace)}</code>` : ''} ${kind}${blockers.length > 1 ? ` (+${blockers.length - 1})` : ''}</span>` +
      `<span class="ma-btns">${quickBtns}<button type="button" data-ma="jump">${L('↗ 跳转', '↗ Open')}</button><button type="button" data-ma="expand">${L('🗖 展开', '🗖 Full')}</button></span>`;
    miniAlertEl.querySelectorAll('[data-ma]').forEach(btn => {
      btn.onclick = () => {
        const ma = btn.dataset.ma;
        selectedId = b.id;
        if (ma === 'expand') {
          if (isPinnedWindow) setPinnedViewMode(false, true);
          else document.body.classList.remove('mini');
          renderPanels();
        } else {
          runSessionAction(b, ma, btn.dataset.val);
        }
      };
    });
  }

  function renderSessions() {
    ensureSelected();
    const ordered = getOrderedSessions();
    const mainCount = ordered.filter(s => !s.parent).length, subCount = ordered.length - mainCount;
    document.getElementById('sessCount').textContent = L(
      `${mainCount} 主会话${subCount ? ` + ${subCount} 子代理` : ''}（1:1）`,
      `${mainCount} main${subCount ? ` + ${subCount} sub` : ''} (1:1)`
    );
    sessEl.innerHTML = ordered.map(s => {
      const b = s.stalled ? ['err', L('卡死', 'Stalled')]
        : s.waitingFor === 'approval' ? ['wait', L('待批', 'Approve')]
        : s.waitingFor === 'question' ? ['ask', L('待答', 'Question')]
        : s.alert > 0 ? ['err', L('异常', 'Alert')]
        : s.status === 'running' ? ['run', L('运行', 'Run')] : ['idle', L('待机', 'Idle')];
      const wsTag = !s.parent && s.workspace ? `<code class="ws-tag">${esc(s.workspace)}</code>` : '';
      return `<div class="sess ${s.parent ? 'child' : ''} ${selectedId === s.id ? 'sel' : ''}" data-id="${s.id}">
        <span class="chip" style="background:${s.color}"></span>
        <div class="sinfo">
          <div class="srow"><b>${esc(s.label)}</b> ${wsTag}<span class="stask">${esc(s.task)}</span></div>
          <div class="sact">${esc(s.quip || s.activity)}</div>
        </div>
        <span class="badge ${b[0]}">${b[1]}</span>
      </div>`;
    }).join('');
    if (miniSessSel) {
      const optKey = ordered.map(s => `${s.id}:${s.label}:${s.workspace || ''}`).join('|');
      if (miniSessSel._optKey !== optKey) {
        miniSessSel._optKey = optKey;
        miniSessSel.innerHTML = ordered.map(s => `<option value="${esc(s.id)}">${esc(s.label)}${s.workspace && !s.parent ? ` · ${esc(s.workspace)}` : ''}</option>`).join('');
      }
      if (selectedId && miniSessSel.value !== selectedId) miniSessSel.value = selectedId;
    }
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

  function computeCyberTitle(st, cleanId) {
    if (cleanId === 'imperial-study') return L('👑 九五至尊·朱批大总管', '👑 Imperial Scroll Approver');
    if (cleanId === 'haidilao-kitchen') return L('🕺 丝滑扯面·气氛组总监', '🕺 Noodle Dance Vibe Master');
    if ((st.retries || 0) >= 3) return L('⚡ 扛过天劫·渡劫期赛博包工头', '⚡ 429 Thunderstorm Survivor');
    if ((st.subagents || 0) >= 5) return L('🤖 八百里加急·多代理舰队总司令', '🤖 Multi-Agent Fleet Admiral');
    if ((st.compactions || 0) >= 2) return L('🧪 记忆蒸馏·九转炼丹宗师', '🧪 Context Alchemy Grandmaster');
    if ((st.turns || 0) >= 15) return L('🔥 火力全开·16-bit 夜班总厂长', '🔥 16-Bit Night-Shift Director');
    return L('✨ 摸鱼界·首席像素世界主理人', '✨ Chief Pixel World Architect');
  }

  function buildDailyPosterCanvas() {
    const pw = 720, ph = 568;
    const pcv = document.createElement('canvas');
    pcv.width = pw; pcv.height = ph;
    const g = pcv.getContext('2d');
    g.imageSmoothingEnabled = false;
    const st = Sim.stats, th = Art.getTheme(), meta = tMeta(th);
    const cleanId = String(th?.id || 'workshop').replace(/^u_/, '');
    const ac = (th?.pack?.accent) || getComputedStyle(document.body).getPropertyValue('--hi').trim() || '#ffcc4d';
    const achUnlocked = window.PixelFun ? Object.keys(window.PixelFun.unlocked).length : 0;
    const achTotal = window.PixelFun ? window.PixelFun.ACH.length : 21;
    const mvp = [...Sim.sessions.values()].filter(s => !s.parent).sort((a, b) => b.tokens - a.tokens)[0];
    const cyberTitle = computeCyberTitle(st, cleanId);

    g.fillStyle = '#0b0f1a'; g.fillRect(0, 0, pw, ph);
    g.fillStyle = '#151c2e'; g.fillRect(10, 10, pw - 20, ph - 20);
    g.strokeStyle = ac; g.lineWidth = 2; g.strokeRect(11, 11, pw - 22, ph - 22);
    g.strokeStyle = '#2b3552'; g.strokeRect(15, 15, pw - 30, ph - 30);
    [[14, 14], [pw - 18, 14], [14, ph - 18], [pw - 18, ph - 18]].forEach(([rx, ry]) => { g.fillStyle = ac; g.fillRect(rx, ry, 4, 4); });

    g.font = 'bold 16px ui-monospace, Menlo, "PingFang SC", "Microsoft YaHei", monospace';
    g.textBaseline = 'top';
    g.fillStyle = ac;
    g.fillText(L('🎮 今日像素打工日报 · PIXEL WORK DAILY', '🎮 PIXEL WORK DAILY REPORT'), 28, 23);
    const today = new Date().toISOString().slice(0, 10);
    const worldTag = `${meta.label || th.label}${cleanId && cleanId !== '__preview' ? ' #' + cleanId : ''} · ${today}`;
    g.font = '12px ui-monospace, Menlo, "PingFang SC", "Microsoft YaHei", monospace';
    g.textAlign = 'right'; g.fillStyle = '#9fb0cc';
    g.fillText(worldTag, pw - 28, 26);
    g.textAlign = 'left';

    const sx = 40, sy = 50;
    g.fillStyle = '#000'; g.fillRect(sx - 2, sy - 2, Art.W + 4, Art.H + 4);
    g.drawImage(cv, sx, sy, Art.W, Art.H);
    g.font = '10px ui-monospace, Menlo, "PingFang SC", monospace';
    Sim.sessions.forEach(s => {
      const txt = s.parent ? s.label : `${s.label}${s.workspace ? ' [' + s.workspace + ']' : ''} ${(s.quip || s.activity || '').slice(0, 10)}`;
      const tw = Math.ceil(g.measureText(txt).width) + 8;
      const lx = sx + Math.round(Math.max(3, Math.min(Art.W - tw - 3, s.x - tw / 2)));
      const ly = sy + Math.round(Math.max(18, s.y - (s.parent ? 38 : 44)));
      g.fillStyle = '#0c1120dd'; g.fillRect(lx, ly, tw, 13);
      g.fillStyle = s.color; g.fillRect(lx, ly, 2, 13);
      g.fillStyle = '#ece7da'; g.fillText(txt, lx + 4, ly + 1);
    });

    const cards = [
      [L('已完成轮次', 'Turns Done'), String(st.turns)],
      [L('生成 Token', 'Tokens'), `${(st.tokens / 1000).toFixed(1)}k`],
      [L('派出子代理', 'Subagents'), String(st.subagents)],
      [L('扛过 429 限流', '429 Retries'), String(st.retries || 0)],
      [L('上下文浓缩', 'Compactions'), `${st.compactions} (-${(st.savedTokens / 1000).toFixed(0)}k)`],
      [L('成就解锁', 'Achievements'), `${achUnlocked}/${achTotal}`],
    ];
    const cw = 102, cgGap = 6, cy = 420;
    cards.forEach(([lbl, val], idx) => {
      const cx = sx + idx * (cw + cgGap);
      g.fillStyle = '#0e1424'; g.fillRect(cx, cy, cw, 54);
      g.strokeStyle = '#2b3552'; g.lineWidth = 1; g.strokeRect(cx + 0.5, cy + 0.5, cw - 1, 53);
      g.fillStyle = ac; g.fillRect(cx, cy, cw, 2);
      g.textAlign = 'center';
      g.font = 'bold 14px ui-monospace, Menlo, "PingFang SC", monospace';
      g.fillStyle = '#ece7da'; g.fillText(val, cx + cw / 2, cy + 11);
      g.font = '10px ui-monospace, Menlo, "PingFang SC", monospace';
      g.fillStyle = '#8e97ad'; g.fillText(lbl, cx + cw / 2, cy + 34);
    });
    g.textAlign = 'left';

    g.fillStyle = '#0e1424'; g.fillRect(sx, 482, Art.W, 28);
    g.fillStyle = ac; g.fillRect(sx, 482, 3, 28);
    g.font = 'bold 12px ui-monospace, Menlo, "PingFang SC", monospace';
    g.fillStyle = ac;
    g.fillText(L(`🏅 今日称号：${cyberTitle}`, `🏅 Title: ${cyberTitle}`), sx + 10, 490);
    const mvpShort = mvp
      ? L(`最卷 ${mvp.label}${mvp.workspace ? '[' + mvp.workspace + ']' : ''} ${(mvp.tokens / 1000).toFixed(1)}k tok`, `MVP ${mvp.label} ${(mvp.tokens / 1000).toFixed(1)}k tok`)
      : L(`吉祥物 ${meta.mascotName || '橘猫'} 互动 ${st.meets || 0}×`, `Mascot ${meta.mascotName || 'Cat'} ${st.meets || 0}×`);
    g.font = '11px ui-monospace, Menlo, "PingFang SC", monospace';
    g.textAlign = 'right'; g.fillStyle = '#cbd5e1';
    g.fillText(mvpShort, sx + Art.W - 10, 491);
    g.textAlign = 'left';

    g.font = '11px ui-monospace, Menlo, "PingFang SC", monospace';
    g.fillStyle = '#8e97ad';
    g.fillText(L('📦 DSH 插件市场搜「像素世界」或 dsh-pixel-world 一键安装', '📦 Search "Pixel World" or dsh-pixel-world in DSH Plugin Market'), sx, 522);
    g.textAlign = 'right'; g.fillStyle = ac;
    g.fillText('github.com/mark-qtech/dsh-pixel-world', sx + Art.W, 522);
    g.textAlign = 'left';
    return pcv;
  }

  // 今日像素战报弹窗（含全局耗时分布 + 今日赛博称号 + 一键导出今日像素打工日报 PNG）
  function openReport() {
    const st = Sim.stats, tb = timeBarHTML(st.timeBy);
    const topTools = Object.entries(st.tools).sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([k, v]) => `<div><code>${esc(k)}</code><span>${v}×</span></div>`).join('') || `<div class="mute">${L('还没有调用记录', 'No tool calls recorded yet')}</div>`;
    const th = Art.getTheme(), meta = tMeta(th);
    const cleanId = String(th?.id || 'workshop').replace(/^u_/, '');
    const achUnlocked = window.PixelFun ? Object.keys(window.PixelFun.unlocked).length : 0;
    const achTotal = window.PixelFun ? window.PixelFun.ACH.length : 0;
    const mvp = [...Sim.sessions.values()].filter(s => !s.parent).sort((a, b) => b.tokens - a.tokens)[0];
    const cyberTitle = computeCyberTitle(st, cleanId);
    reportBody.innerHTML = `
      <p class="rmvp" style="margin:0 0 8px"><b>${L('🏅 今日赛博称号：', '🏅 Today\'s Title: ')}${esc(cyberTitle)}</b></p>
      <div class="rgrid r4">
        <div class="rcard"><b>${st.turns}</b><span>${L('已完成轮次', 'Turns Completed')}</span></div>
        <div class="rcard"><b>${(st.tokens / 1000).toFixed(1)}k</b><span>${L('累计生成 Token', 'Total Tokens')}</span></div>
        <div class="rcard"><b>${st.subagents}</b><span>${L('派出子代理', 'Subagents')}</span></div>
        <div class="rcard"><b>${st.compactions}</b><span>${L(`压缩（省 ${(st.savedTokens / 1000).toFixed(0)}k）`, `Compacted (-${(st.savedTokens / 1000).toFixed(0)}k)`)}</span></div>
        <div class="rcard"><b>${st.approvals} / ${st.questions}</b><span>${L('审批 / 提问', 'Approvals / Q&A')}</span></div>
        <div class="rcard"><b>${st.stalls} / ${st.catPets}</b><span>${L('卡死', 'Stalls')} / ${esc(meta.mascotName)}</span></div>
        <div class="rcard"><b>${st.meets || 0}</b><span>${L('小人互动', 'Social Meets')}</span></div>
        <div class="rcard"><b>${achUnlocked}/${achTotal}</b><span>${L('成就解锁', 'Achievements')}</span></div>
      </div>
      <h3>${L(`全局耗时分布（${tb.label}）`, `Global Time Breakdown (${tb.label})`)}</h3>
      ${tb.bar}
      <h3>${L('最忙工具榜', 'Top Tools')}</h3>
      <div class="rlist">${topTools}</div>
      ${mvp ? `<p class="rmvp">${L('🏆 当前最卷会话：', '🏆 Top Session: ')}<b>${esc(mvp.label)} ${esc(mvp.task)}</b> (${(mvp.tokens / 1000).toFixed(1)}k tok)</p>` : ''}
      <div class="rp-row" style="justify-content:space-between;margin-top:10px;padding-top:8px;border-top:1px solid var(--line);font-size:11px">
        <span class="mute">dsh-pixel-world · ${esc(meta.label || th.label)}${cleanId !== '__preview' ? ` · <code>#${esc(cleanId)}</code>` : ''}</span>
        <span class="rp-row">
          <button id="exportReportPng" class="btn-ask">${L('🖼 导出打工日报 PNG', '🖼 Export Daily PNG')}</button>
          <button id="copyReportBtn" class="btn-ok">${L('📋 复制晒图战报', '📋 Copy Summary')}</button>
        </span>
      </div>`;
    const pngBtn = document.getElementById('exportReportPng');
    if (pngBtn) pngBtn.onclick = () => {
      const pcv = buildDailyPosterCanvas();
      const fname = `pixel-world-daily-${new Date().toISOString().slice(0, 10)}.png`;
      const triggerDl = href => {
        const a = document.createElement('a');
        a.href = href; a.download = fname;
        document.body.appendChild(a); a.click(); a.remove();
        pngBtn.textContent = L('✅ 已导出日报 PNG！', '✅ Exported PNG!');
      };
      if (typeof pcv.toBlob === 'function') {
        pcv.toBlob(blob => {
          if (!blob) return triggerDl(pcv.toDataURL('image/png'));
          const u = URL.createObjectURL(blob);
          triggerDl(u);
          setTimeout(() => URL.revokeObjectURL(u), 8000);
        }, 'image/png');
      } else {
        triggerDl(pcv.toDataURL('image/png'));
      }
    };
    const copyBtn = document.getElementById('copyReportBtn');
    if (copyBtn) copyBtn.onclick = async () => {
      const shareUrl = `https://mark-qtech.github.io/dsh-pixel-world/${cleanId && cleanId !== '__preview' ? `?theme=${encodeURIComponent(cleanId)}` : ''}`;
      const text = L(
        `🎮 今日 DeepSeek 像素世界战报（${meta.label || th.label}${cleanId !== '__preview' ? ` · #${cleanId}` : ''}）：完成 ${st.turns} 轮 · 生成 ${(st.tokens / 1000).toFixed(1)}k tok · 派出 ${st.subagents} 个子代理 · 互动 ${st.meets || 0} 次 · 解锁 ${achUnlocked}/${achTotal} 成就！\n在线试玩：${shareUrl}`,
        `🎮 Today in DeepSeek Pixel World (${meta.label || th.label}${cleanId !== '__preview' ? ` · #${cleanId}` : ''}): ${st.turns} turns · ${(st.tokens / 1000).toFixed(1)}k tok · ${st.subagents} subagents · ${st.meets || 0} social meets · ${achUnlocked}/${achTotal} achievements!\nLive preview: ${shareUrl}`
      );
      try { await navigator.clipboard.writeText(text); copyBtn.textContent = L('✅ 已复制，去晒图吧！', '✅ Copied!'); }
      catch (_) { copyBtn.textContent = L('⚠ 请手动截图分享', '⚠ Please copy manually'); }
    };
    modal.hidden = false;
  }
  document.getElementById('btnReport').onclick = openReport;
  document.getElementById('closeReport').onclick = () => { modal.hidden = true; };
  modal.onclick = e => { if (e.target === modal) modal.hidden = true; };

  // 插话纠偏 / 续问 (agent.steer / agent.followup) — 同时支持完整视图与迷你置顶窗
  function submitSteerFrom(inputEl, targetSid) {
    if (!inputEl) return;
    const txt = inputEl.value.trim(), sid = targetSid || selectedId;
    if (!txt || !sid) return;
    selectedId = sid;
    const s = Sim.sessions.get(sid);
    const isIdle = !s || s.status !== 'running';
    Sim.steerSession(sid, txt);
    inputEl.value = '';
    hintEl.innerHTML = isIdle
      ? L(`<b>📢 已向 ${esc(s ? s.label : sid)} 追加任务（agent.followup）</b>「${esc(txt)}」——已入队开启下一轮。`, `<b>📢 Queued follow-up for ${esc(s ? s.label : sid)}</b> "${esc(txt)}"`)
      : L(`<b>📢 已向 ${esc(s ? s.label : sid)} 插话纠偏（agent.steer）</b>「${esc(txt)}」——将在下一步生效。`, `<b>📢 Sent steer to ${esc(s ? s.label : sid)}</b> "${esc(txt)}" (applies at next step)`);
    renderPanels();
  }
  if (steerBtn) steerBtn.onclick = () => submitSteerFrom(steerInput, selectedId);
  if (steerInput) steerInput.onkeydown = e => { if (e.key === 'Enter') submitSteerFrom(steerInput, selectedId); };
  if (miniSessSel) miniSessSel.onchange = e => { selectedId = e.target.value; renderPanels(); };
  if (miniSteerBtn) miniSteerBtn.onclick = () => submitSteerFrom(miniSteerInput, miniSessSel?.value || selectedId);
  if (miniSteerInput) miniSteerInput.onkeydown = e => { if (e.key === 'Enter') submitSteerFrom(miniSteerInput, miniSessSel?.value || selectedId); };

  // 外部始终置顶窗口（📌 置顶）与双视图切换（迷你视图 / 完整视图）
  const $ = id => document.getElementById(id);
  const urlParams = new URLSearchParams(location.search);
  const isPinnedWindow = urlParams.get('pinned') === '1';
  const isExternalServerPin = urlParams.get('ext') === '1';
  const isPipChild = urlParams.get('pip') === '1';
  const isPopoutChild = urlParams.get('popout') === '1';
  const inSameOriginParent = (() => {
    try { return !!(window.parent && window.parent !== window && window.parent.location.origin === location.origin); }
    catch { return false; }
  })();

  const PIN_VIEW_KEY = 'dsh_pixel_world_pin_view';
  const MINI_SIZE = { w: 520, h: 380 };
  const FULL_SIZE = { w: 980, h: 640 };
  const btnViewMode = $('btnViewMode'), btnPin = $('btnPin');

  function postPin(path, payload) {
    return fetch(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-dsh-pixel-world': '1' },
      body: JSON.stringify(payload || {}),
    }).then(r => r.json().catch(() => null)).catch(() => null);
  }

  function setPinnedViewMode(mini, resizeHost = true) {
    const isMini = !!mini;
    document.body.classList.toggle('mini', isMini);
    if (btnViewMode) {
      btnViewMode.textContent = isMini ? L('🗖 完整视图', '🗖 Full View') : L('🗕 迷你视图', '🗕 Mini View');
      btnViewMode.classList.toggle('on', !isMini);
    }
    try { localStorage.setItem(PIN_VIEW_KEY, isMini ? 'mini' : 'full'); } catch (_) {}
    if (resizeHost) {
      const sz = isMini ? MINI_SIZE : FULL_SIZE;
      if (isExternalServerPin) {
        void postPin('/pixel-world/pin-ctl', { action: 'resize', mini: isMini, width: sz.w, height: sz.h });
        try { window.resizeTo(sz.w, sz.h); } catch (_) {}
      } else if (isPipChild && inSameOriginParent) {
        try { window.parent.postMessage({ type: 'pixel-world/mini-changed', mini: isMini, width: sz.w, height: sz.h }, location.origin); } catch (_) {}
      } else {
        try { window.resizeTo(sz.w, sz.h); } catch (_) {}
      }
    }
  }

  if (isPinnedWindow) {
    document.body.classList.add('is-pinned');
    if (btnViewMode) btnViewMode.hidden = false;
    if (btnPin) {
      btnPin.textContent = L('📌 取消置顶', '📌 Unpin');
      btnPin.classList.add('on');
    }
    const origJump = Sim.jumpToSession;
    Sim.jumpToSession = sid => {
      origJump(sid);
      const s = Sim.sessions.get(sid);
      const parent = s ? (s.parent || null) : null;
      if (isExternalServerPin) {
        void postPin('/pixel-world/pin-ctl', { action: 'focus-session', sid, parent });
      } else if (isPopoutChild && window.opener && !window.opener.closed) {
        try {
          window.opener.postMessage({ type: 'pixel-world/focus-session', sid, parent, fromChild: true }, location.origin);
          window.opener.focus?.();
        } catch (_) {}
      }
    };
  }

  let activePipWin = null, activePopWin = null, dockedPinBusy = false;
  function setDockedPinBusy(on) {
    dockedPinBusy = !!on;
    if (isPinnedWindow || !btnPin) return;
    btnPin.classList.toggle('on', dockedPinBusy);
    btnPin.textContent = dockedPinBusy ? L('📌 已在外部置顶', '📌 Pinned') : L('📌 置顶', '📌 Pin');
  }

  async function openExternalPinnedWindow() {
    if (isPinnedWindow) {
      if (isExternalServerPin) {
        void postPin('/pixel-world/pin-ctl', { action: 'close' }).finally(() => {
          try { window.close(); } catch (_) {}
        });
      } else {
        window.close();
      }
      return;
    }

    if (activePipWin && !activePipWin.closed) {
      activePipWin.close();
      activePipWin = null;
      setDockedPinBusy(false);
      return;
    }
    if (activePopWin && !activePopWin.closed) {
      activePopWin.close();
      activePopWin = null;
      setDockedPinBusy(false);
      return;
    }

    const initMini = (() => {
      try { return (localStorage.getItem(PIN_VIEW_KEY) || 'mini') !== 'full'; }
      catch { return true; }
    })();
    const sz = initMini ? MINI_SIZE : FULL_SIZE;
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
      u.searchParams.delete('pinned');
      u.searchParams.delete('ext');
      u.searchParams.set('pinned', '1');
      if (modeParam) u.searchParams.set(modeParam, '1');
      u.searchParams.set('mini', initMini ? '1' : '0');
      const curTheme = Art.getTheme()?.id;
      if (curTheme && !curTheme.startsWith('u_')) u.searchParams.set('theme', curTheme);
      return u.toString();
    };

    if (!isElectron && topWin.documentPictureInPicture && typeof topWin.documentPictureInPicture.requestWindow === 'function') {
      try {
        const pipWin = await topWin.documentPictureInPicture.requestWindow({ width: sz.w, height: sz.h });
        activePipWin = pipWin;
        try { topWin.__DSH_PIXEL_WORLD_PIP__ = pipWin; } catch (_) {}
        setDockedPinBusy(true);
        pipWin.document.title = L('像素世界 · 置顶', 'Pixel World · Pinned');
        pipWin.document.documentElement.style.cssText = 'margin:0;width:100%;height:100%;overflow:hidden;background:#0d111c';
        pipWin.document.body.style.cssText = 'margin:0;width:100%;height:100%;overflow:hidden;background:#0d111c';
        const iframe = pipWin.document.createElement('iframe');
        iframe.src = buildChildUrl('pip');
        iframe.title = L('像素世界外部置顶窗口', 'Pixel World Pinned Window');
        iframe.style.cssText = 'border:0;width:100%;height:100%;display:block;background:#0d111c';
        pipWin.document.body.appendChild(iframe);
        if (inSameOriginParent) {
          try { topWin.postMessage({ type: 'pixel-world/pin-local', open: true }, topWin.location.origin); } catch (_) {}
        } else {
          pipWin.addEventListener('message', ev => {
            if (ev.origin !== location.origin || !ev.data || typeof ev.data !== 'object') return;
            if (ev.data.type === 'pixel-world/mini-changed') {
              const w = Number(ev.data.width) || (ev.data.mini ? MINI_SIZE.w : FULL_SIZE.w);
              const h = Number(ev.data.height) || (ev.data.mini ? MINI_SIZE.h : FULL_SIZE.h);
              try { pipWin.resizeTo(w, h); } catch (_) {}
            } else if (ev.data.type === 'pixel-world/focus-session' || ev.data.type === 'pixel-world/steer-session') {
              try { topWin.postMessage({ ...ev.data, fromChild: true }, topWin.location.origin); } catch (_) {}
              if (ev.data.type === 'pixel-world/focus-session') {
                try { topWin.focus(); } catch (_) {}
              }
            }
          });
          pipWin.addEventListener('pagehide', () => {
            if (activePipWin === pipWin) activePipWin = null;
            try { if (topWin.__DSH_PIXEL_WORLD_PIP__ === pipWin) topWin.__DSH_PIXEL_WORLD_PIP__ = null; } catch (_) {}
            setDockedPinBusy(false);
          });
        }
        return;
      } catch (_) {}
    }

    if (Sim.isLive()) {
      const res = await postPin('/pixel-world/pin', {
        action: 'open',
        mini: initMini,
        theme: Art.getTheme()?.id || '',
      });
      if (res && res.ok) {
        setDockedPinBusy(true);
        try { if (inSameOriginParent) topWin.postMessage({ type: 'pixel-world/pin-local', open: true }, topWin.location.origin); } catch (_) {}
        return;
      }
      if (isElectron) {
        hintEl.innerHTML = `<b>${L('📌 置顶窗口启动失败', '📌 Failed to open pinned window')}</b>${esc(res?.error || 'driver unavailable')}`;
        return;
      }
    }

    if (!isElectron) {
      try {
        const pop = window.open(
          buildChildUrl('popout'),
          'dsh_pixel_world_pin',
          `popup=yes,width=${sz.w},height=${sz.h},left=80,top=80`,
        );
        if (pop) {
          activePopWin = pop;
          try { topWin.__DSH_PIXEL_WORLD_PIP__ = pop; } catch (_) {}
          setDockedPinBusy(true);
          if (inSameOriginParent) {
            try { topWin.postMessage({ type: 'pixel-world/pin-local', open: true }, topWin.location.origin); } catch (_) {}
          } else {
            const poll = setInterval(() => {
              if (!pop || pop.closed) {
                clearInterval(poll);
                if (activePopWin === pop) activePopWin = null;
                try { if (topWin.__DSH_PIXEL_WORLD_PIP__ === pop) topWin.__DSH_PIXEL_WORLD_PIP__ = null; } catch (_) {}
                setDockedPinBusy(false);
              }
            }, 800);
          }
          return;
        }
      } catch (_) {}
    }

    hintEl.innerHTML = L('<b>📌 外部置顶提示</b>浏览器拦截了外部弹出窗口，请允许本页弹窗或在 Chrome / Edge 中打开。', '<b>📌 Popup Blocked</b> Allow popups for this page or open in Chrome / Edge for Picture-in-Picture.');
  }

  $('btnPause').onclick = e => { const p = !Sim.isPaused(); Sim.setPaused(p); e.target.textContent = p ? L('▶ 继续', '▶ Resume') : L('⏸ 暂停', '⏸ Pause'); e.target.classList.toggle('on', p); };
  $('speed').onchange = e => Sim.setSpeed(+e.target.value);
  $('btnBubbles').onclick = e => { showAllBubbles = !showAllBubbles; e.target.classList.toggle('on', showAllBubbles); e.target.textContent = showAllBubbles ? L('💬 全部气泡', '💬 All Bubbles') : L('💬 仅焦点气泡', '💬 Focus Only'); };
  if (btnViewMode) btnViewMode.onclick = () => setPinnedViewMode(!document.body.classList.contains('mini'), true);
  if (btnPin) btnPin.onclick = () => { void openExternalPinnedWindow(); };

  window.addEventListener('message', ev => {
    if (location.origin && location.origin !== 'null' && ev.origin !== location.origin) return;
    const d = ev.data;
    if (!d || typeof d !== 'object') return;
    if ((d.type === 'pixel-world/focus-session' || d.type === 'pixel-world/steer-session') && d.fromChild === true && inSameOriginParent) {
      try { window.parent.postMessage(d, location.origin); } catch (_) {}
    }
  });

  // 智能自动切景引擎（严格默认关闭 🎭，不劫持用户手动选择；开启后支持白班/夜班时段与 429/异常紧急切景及 20s 自动恢复）
  const AUTOWORLD_KEY = 'dsh_pixel_world_autoworld';
  const BUNDLED_COMMUNITY_CHOICES = [
    ['imperial-study', '👑 御书房批折子（社区爆款）', '👑 Imperial Study (Community)'],
    ['haidilao-kitchen', '🕺 深夜海底捞甩面局（社区爆款）', '🕺 Noodle Dance Hotpot (Community)'],
    ['cyber-village', '🛵 赛博城中村修车铺（社区爆款）', '🛵 Cyber Urban Village (Community)'],
    ['cat-cafe', '🐱 温暖街角猫咖（社区）', '🐱 Cozy Cat Cafe (Community)'],
    ['cyber-hotpot', '🍲 赛博重庆火锅夜市（社区）', '🍲 Cyber Hotpot Alley (Community)'],
    ['code-icu', '🏥 代码急诊室 ICU（社区）', '🏥 Code ICU ER (Community)'],
    ['midnight-office', '🏢 深夜大厂格子间（社区）', '🏢 Midnight Office (Community)'],
    ['boba-shop', '🧋 爆单手打柠檬奶茶铺（社区）', '🧋 Boba Tea Shop (Community)'],
    ['bamboo-teahouse', '🍵 竹林烟雨茶馆（社区）', '🍵 Bamboo Tea House (Community)'],
    ['arcade-90s', '🕹️ 90年代霓虹街机厅（社区）', '🕹️ 90s Neon Arcade (Community)'],
    ['snow-onsen', '♨️ 雪山温泉木屋（社区）', '♨️ Snowy Onsen Inn (Community)'],
  ];
  const btnRandWorld = $('btnRandWorld');
  if (btnRandWorld) {
    btnRandWorld.onclick = async () => {
      const curKey = String(Art.getTheme()?.id || '').replace(/^u_/, '').replace(/_/g, '-');
      const pool = [];
      const seen = new Set();
      Object.values(Art.THEMES).forEach(th => {
        if (isPreviewTheme(th)) return;
        const k = String(th.id).replace(/^u_/, '').replace(/_/g, '-');
        if (!seen.has(k)) { seen.add(k); pool.push({ kind: 'reg', id: th.id, key: k }); }
      });
      BUNDLED_COMMUNITY_CHOICES.forEach(([slug]) => {
        const k = slug.replace(/_/g, '-');
        if (!seen.has(k)) { seen.add(k); pool.push({ kind: 'com', slug, key: k }); }
      });
      const choices = pool.filter(x => x.key !== curKey);
      if (!choices.length) return;
      const pick = choices[Math.floor(Math.random() * choices.length)];
      if (pick.kind === 'reg') {
        applyTheme(pick.id);
      } else if (Studio && typeof Studio.fetchCommunityPackBySlug === 'function' && Kit) {
        try {
          const pk = await Studio.fetchCommunityPackBySlug(pick.slug, 'local');
          const reg = Kit.register(pk, { persist: false });
          if (reg && reg.ok) { refreshThemeList(); applyTheme(reg.id); }
        } catch (_) {}
      }
      if (Sim.sfx.on) Sim.sfx.play('poke');
    };
  }
  const autoModal = $('autoWorldModal'), autoBody = $('autoWorldBody'), btnAutoWorld = $('btnAutoWorld');
  let autoWorld = { enabled: false, day: 'cat-cafe', night: 'cyber-hotpot', alert: 'code-icu' };
  try {
    const savedAw = JSON.parse(localStorage.getItem(AUTOWORLD_KEY) || 'null');
    if (savedAw && typeof savedAw === 'object') {
      autoWorld = {
        enabled: savedAw.enabled === true,
        day: String(savedAw.day || 'cat-cafe'),
        night: String(savedAw.night || 'cyber-hotpot'),
        alert: String(savedAw.alert || 'code-icu'),
      };
    }
  } catch (_) {}
  let autoAlertUntil = 0, autoRecoverTimer = 0, autoAppliedSlug = '';
  const saveAutoWorld = () => { try { localStorage.setItem(AUTOWORLD_KEY, JSON.stringify(autoWorld)); } catch (_) {} };

  function syncAutoWorldBtn() {
    if (!btnAutoWorld) return;
    const isEmerg = autoWorld.enabled && Date.now() < autoAlertUntil;
    btnAutoWorld.classList.toggle('on', autoWorld.enabled);
    btnAutoWorld.textContent = !autoWorld.enabled
      ? L('🎭 自动切景', '🎭 Auto-World')
      : (isEmerg ? L('🚨 紧急切景中', '🚨 Alert World') : L('🎭 自动切景开', '🎭 Auto-World On'));
  }

  async function applyAutoSlot(targetSlug, fallbackBuiltin, reasonHtml) {
    if (!autoWorld.enabled || (Studio && Studio.isOpen && Studio.isOpen())) return;
    const alt = String(targetSlug || '').replace(/-/g, '_');
    let resolvedId = '';
    if (Art.THEMES[targetSlug]) resolvedId = targetSlug;
    else if (Art.THEMES['u_' + targetSlug]) resolvedId = 'u_' + targetSlug;
    else if (Art.THEMES['u_' + alt]) resolvedId = 'u_' + alt;
    else if (Studio && typeof Studio.fetchCommunityPackBySlug === 'function' && Kit) {
      try {
        const pk = await Studio.fetchCommunityPackBySlug(targetSlug, 'local');
        const reg = Kit.register(pk, { persist: false });
        if (reg && reg.ok) { refreshThemeList(); resolvedId = reg.id; }
      } catch (_) {}
    }
    if (!resolvedId) resolvedId = Art.THEMES[fallbackBuiltin] ? fallbackBuiltin : 'workshop';
    if (Art.getTheme()?.id === resolvedId && autoAppliedSlug === targetSlug) { syncAutoWorldBtn(); return; }
    autoAppliedSlug = targetSlug;
    applyTheme(resolvedId, true);
    if (themeSel.querySelector(`option[value="${resolvedId}"]`)) themeSel.value = resolvedId;
    syncAutoWorldBtn();
    if (reasonHtml) hintEl.innerHTML = reasonHtml;
  }

  function evaluateAutoWorld({ hourOverride, announce = false } = {}) {
    syncAutoWorldBtn();
    if (!autoWorld.enabled) return Promise.resolve();
    if (Date.now() < autoAlertUntil) {
      return applyAutoSlot(autoWorld.alert, 'xianxia', announce ? L('<b>🚨 紧急切景生效中</b>恢复平稳 20 秒后将自动切回当前时段世界。', '<b>🚨 Emergency World Active</b> Will auto-recover 20s after stability returns.') : '');
    }
    const h = Number.isFinite(hourOverride) ? hourOverride : new Date().getHours();
    const isDay = h >= 7 && h < 22;
    const slot = isDay ? autoWorld.day : autoWorld.night;
    const fb = isDay ? 'kitchen' : 'workshop';
    return applyAutoSlot(slot, fb, announce
      ? L(`<b>🎭 自动切景已生效</b>当前按${isDay ? '白班（07:00–21:59）' : '夜班（22:00–06:59）'}规则切换世界。`, `<b>🎭 Auto-World Active</b> Switched to ${isDay ? 'Daytime (07:00–21:59)' : 'Night (22:00–06:59)'} slot.`)
      : '');
  }

  function triggerEmergencyAutoWorld(reasonText, recoverMs = 20000) {
    if (!autoWorld.enabled) return;
    autoAlertUntil = Date.now() + Math.max(1000, recoverMs);
    clearTimeout(autoRecoverTimer);
    void applyAutoSlot(
      autoWorld.alert,
      'xianxia',
      L(
        `<b>🚨 自动切景：紧急切入抢修世界</b>${esc(reasonText)}（平稳 ${Math.round(recoverMs / 1000)} 秒后自动恢复）`,
        `<b>🚨 Auto-World Alert</b> ${esc(reasonText)} (recovers after ${Math.round(recoverMs / 1000)}s calm)`
      )
    );
    autoRecoverTimer = setTimeout(() => {
      if (!autoWorld.enabled) return;
      const hasStall = [...Sim.sessions.values()].some(x => x.stalled);
      if (hasStall) { triggerEmergencyAutoWorld(L('仍有会话超时阻塞中', 'Session still stalled'), recoverMs); return; }
      autoAlertUntil = 0;
      void evaluateAutoWorld({ announce: true });
    }, recoverMs + 80);
  }

  function buildAutoWorldOptions(selectedVal) {
    const normKey = s => String(s || '').replace(/^u_/, '').replace(/_/g, '-');
    const seen = new Set();
    const opts = [];
    Object.values(Art.THEMES).forEach(th => {
      if (isPreviewTheme(th)) return;
      seen.add(normKey(th.id));
      opts.push([th.id, tMeta(th).label]);
    });
    BUNDLED_COMMUNITY_CHOICES.forEach(([slug, lblZh, lblEn]) => {
      if (!seen.has(normKey(slug))) { seen.add(normKey(slug)); opts.push([slug, L(lblZh, lblEn)]); }
    });
    return opts.map(([val, lbl]) => {
      const sel = normKey(val) === normKey(selectedVal) ? 'selected' : '';
      return `<option value="${esc(val)}" ${sel}>${esc(lbl)}</option>`;
    }).join('');
  }

  function openAutoWorldModal() {
    if (!autoModal || !autoBody) return;
    autoBody.innerHTML = `
      <div class="rp-row" style="justify-content:space-between;padding:8px 10px;background:var(--sub);border-left:3px solid ${autoWorld.enabled ? 'var(--ok)' : 'var(--mute)'};margin-bottom:10px">
        <span><b>${autoWorld.enabled ? L('🟢 自动切景已开启', '🟢 Auto-World Enabled') : L('⚪ 自动切景默认关闭', '⚪ Auto-World Disabled (Default)')}</b><br><span class="mute" style="font-size:11px">${L('关闭时绝不改动你手动选择的主题', 'Never overrides your manual theme selection when off')}</span></span>
        <button type="button" id="awToggle" class="${autoWorld.enabled ? 'on' : 'btn-ok'}">${autoWorld.enabled ? L('关闭自动切景', 'Turn Off') : L('🎭 开启自动切景', '🎭 Turn On')}</button>
      </div>
      <div class="rlist" style="gap:8px">
        <div><span>${L('☀️ 白班时段（07:00 – 21:59）', '☀️ Daytime (07:00 – 21:59)')}</span><select id="awDay">${buildAutoWorldOptions(autoWorld.day)}</select></div>
        <div><span>${L('🌙 深夜时段（22:00 – 06:59）', '🌙 Late Night (22:00 – 06:59)')}</span><select id="awNight">${buildAutoWorldOptions(autoWorld.night)}</select></div>
        <div><span>${L('🚨 连续 429 限流 / 报错 / 卡死', '🚨 Repeated 429 / Error / Stalled')}</span><select id="awAlert">${buildAutoWorldOptions(autoWorld.alert)}</select></div>
      </div>
      <p class="mute" style="font-size:11px;margin:10px 0 8px">${L('遇到连续 429 限流、请求报错或工具卡死时自动切入紧急场景；恢复平稳 20 秒后自动切回昼夜世界。', 'Automatically enters Emergency World on repeated 429 retries, errors, or tool stalls, then recovers after 20s calm.')}</p>
      <div class="rp-row" style="justify-content:flex-end">
        <button type="button" id="awTestAlert" class="btn-ask">${L('⚡ 预览紧急切景 (5s)', '⚡ Test Emergency Slot (5s)')}</button>
      </div>`;
    autoBody.querySelector('#awToggle').onclick = async () => {
      autoWorld.enabled = !autoWorld.enabled;
      saveAutoWorld();
      if (autoWorld.enabled) {
        await evaluateAutoWorld({ announce: true });
      } else {
        clearTimeout(autoRecoverTimer); autoAlertUntil = 0; autoAppliedSlug = '';
        syncAutoWorldBtn();
        let manual = 'workshop';
        try { manual = localStorage.getItem('dsh_pixel_world_theme') || 'workshop'; } catch (_) {}
        if (Art.THEMES[manual]) applyTheme(manual);
        hintEl.innerHTML = L('<b>🎭 已关闭自动切景</b>已恢复你手动选择的像素世界。', '<b>🎭 Auto-World Disabled</b> Restored your manual theme.');
      }
      openAutoWorldModal();
    };
    ['Day', 'Night', 'Alert'].forEach(k => {
      const selEl = autoBody.querySelector('#aw' + k);
      if (selEl) selEl.onchange = () => {
        autoWorld[k.toLowerCase()] = selEl.value;
        saveAutoWorld();
        if (autoWorld.enabled) void evaluateAutoWorld({ announce: true });
      };
    });
    autoBody.querySelector('#awTestAlert').onclick = () => {
      if (!autoWorld.enabled) { autoWorld.enabled = true; saveAutoWorld(); }
      triggerEmergencyAutoWorld(L('手动预览紧急切景', 'Manual emergency preview'), 5000);
      openAutoWorldModal();
    };
    autoModal.hidden = false;
  }
  syncAutoWorldBtn();
  if (btnAutoWorld) btnAutoWorld.onclick = openAutoWorldModal;
  if ($('closeAutoWorld')) $('closeAutoWorld').onclick = () => { autoModal.hidden = true; };
  if (autoModal) autoModal.onclick = e => { if (e.target === autoModal) autoModal.hidden = true; };
  setInterval(() => { if (autoWorld.enabled && Date.now() >= autoAlertUntil) void evaluateAutoWorld(); }, 30000);
  Sim.onEvent((ev, s) => {
    if (!autoWorld.enabled) return;
    if ((ev.kind === 'llm/retry' && ((s?.retriesInTurn || 0) >= 2 || Sim.weather.level === 'storm'))
      || ev.kind === 'agent/request-error' || ev.kind === 'agent/stalled') {
      triggerEmergencyAutoWorld(ev.data?.summary || L('检测到 429 限流或异常', '429 rate-limit or error detected'));
    }
  });

  window.PixelWorldApp = {
    setPinnedViewMode,
    openExternalPinnedWindow,
    buildDailyPosterCanvas,
    evaluateAutoWorld,
    triggerEmergencyAutoWorld,
    getAutoWorld: () => ({ ...autoWorld, activeEmergency: Date.now() < autoAlertUntil }),
  };

  // 系统桌面通知（严格默认关闭 🔕，用户手动点击开启并授权后才推送）
  const NOTIF_KEY = 'dsh_pixel_world_notif';
  const btnNotif = $('btnNotif');
  const notifCool = new Map();
  let notifOn = false;
  try {
    notifOn = localStorage.getItem(NOTIF_KEY) === '1' && typeof Notification !== 'undefined' && Notification.permission === 'granted';
  } catch (_) {}
  function syncNotifBtn() {
    if (!btnNotif) return;
    btnNotif.classList.toggle('on', notifOn);
    btnNotif.textContent = notifOn ? L('🔔 通知开', '🔔 Alerts On') : L('🔕 通知关', '🔕 Alerts Off');
  }
  syncNotifBtn();
  if (btnNotif) {
    btnNotif.onclick = async () => {
      if (notifOn) {
        notifOn = false;
        try { localStorage.setItem(NOTIF_KEY, '0'); } catch (_) {}
        syncNotifBtn();
        hintEl.innerHTML = L('<b>🔕 已关闭系统桌面通知</b>', '<b>🔕 Desktop Notifications Disabled</b>');
        return;
      }
      if (typeof Notification === 'undefined') {
        hintEl.innerHTML = L('<b>🔕 无法开启桌面通知</b>当前运行环境不支持 Notification API。', '<b>🔕 Notifications Unavailable</b> Notification API is not supported here.');
        return;
      }
      let perm = Notification.permission;
      if (perm === 'default') {
        try { perm = await Notification.requestPermission(); } catch (_) {}
      }
      if (perm !== 'granted') {
        hintEl.innerHTML = L('<b>🔕 桌面通知未获授权</b>请在浏览器或系统通知设置中允许通知后再试。', '<b>🔕 Permission Denied</b> Please allow notifications in browser/OS settings.');
        return;
      }
      notifOn = true;
      try { localStorage.setItem(NOTIF_KEY, '1'); } catch (_) {}
      syncNotifBtn();
      hintEl.innerHTML = L('<b>🔔 已开启系统桌面通知</b>待批准、待提问、工具卡死、连续 429 限流或主会话完成时将推送提醒。', '<b>🔔 Desktop Notifications Enabled</b> Alerts on approval, question, stall, repeated 429, or turn completion.');
    };
  }
  Sim.onEvent((ev, s) => {
    if (!notifOn || typeof Notification === 'undefined' || Notification.permission !== 'granted' || !s) return;
    const k = ev.kind, d = ev.data || {};
    let title = '', body = '';
    const tagRepo = s.workspace ? `[${s.workspace}] ` : '';
    if (k === 'approval/wait') { title = L(`✋ ${s.label} ${tagRepo}等待你批准`, `✋ ${s.label} ${tagRepo}awaiting approval`); body = d.target || s.task; }
    else if (k === 'question/wait') { title = L(`❓ ${s.label} ${tagRepo}等你回答`, `❓ ${s.label} ${tagRepo}has a question`); body = d.question || s.task; }
    else if (k === 'agent/stalled') { title = L(`⏱ ${s.label} ${tagRepo}工具超时卡住`, `⏱ ${s.label} ${tagRepo}stalled`); body = `${d.target || s.tool || 'tool'} (${Math.round(d.sec || s.stallSec || 15)}s)`; }
    else if (k === 'llm/retry' && (s.retriesInTurn >= 2 || Sim.weather.level === 'storm')) { title = L(`⚡ ${s.label} ${tagRepo}连续限流重试`, `⚡ ${s.label} ${tagRepo}HTTP 429 retries`); body = d.summary || 'HTTP 429 backoff'; }
    else if (k === 'turn/end' && !s.parent) {
      const ok = !d.reason || d.reason.kind === 'completed';
      title = `${ok ? '✅' : '🛑'} ${s.label} ${tagRepo}${ok ? L('本轮已完成', 'turn completed') : L('本轮中断', 'turn ended')}`;
      body = s.task;
    }
    if (!title) return;
    const coolKey = `${s.id}:${k}`, now = Date.now();
    if ((notifCool.get(coolKey) || 0) > now) return;
    notifCool.set(coolKey, now + 8000);
    try {
      const n = new Notification(title, { body, tag: coolKey });
      n.onclick = () => {
        try { window.focus(); } catch (_) {}
        selectedId = s.id;
        Sim.jumpToSession(s.id);
        renderPanels();
        try { n.close(); } catch (_) {}
      };
    } catch (_) {}
  });

  // 全局键盘快捷键：Y 批准/首项放行 · N 拒绝/中断 · S 聚焦纠偏输入 · [ / ] 切换会话
  window.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    const ae = document.activeElement, tag = ae ? ae.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || ae?.isContentEditable) return;
    if (document.querySelector('.modal:not([hidden])')) return;
    const key = e.key;
    if (key === 's' || key === 'S') {
      const box = document.body.classList.contains('mini') ? miniSteerInput : steerInput;
      if (box) { e.preventDefault(); box.focus(); }
      return;
    }
    if (key === '[' || key === ']') {
      const ordered = getOrderedSessions();
      if (!ordered.length) return;
      e.preventDefault();
      const idx = Math.max(0, ordered.findIndex(x => x.id === selectedId));
      const next = ordered[(idx + (key === ']' ? 1 : -1) + ordered.length) % ordered.length];
      selectedId = next.id;
      renderPanels();
      return;
    }
    if (key === 'y' || key === 'Y' || key === 'n' || key === 'N') {
      const sel = selectedId && Sim.sessions.get(selectedId);
      const t = (sel && (sel.waitingFor || sel.stalled)) ? sel : ([...Sim.sessions.values()].find(x => x.waitingFor || x.stalled) || sel);
      if (!t) return;
      if (key === 'y' || key === 'Y') {
        if (t.waitingFor === 'approval') { e.preventDefault(); selectedId = t.id; runSessionAction(t, 'approve'); }
        else if (t.waitingFor === 'question') { e.preventDefault(); selectedId = t.id; runSessionAction(t, 'answer', (t.questionOpts || [L('继续', 'Continue')])[0]); }
        else if (t.stalled) { e.preventDefault(); selectedId = t.id; runSessionAction(t, 'unstick'); }
      } else {
        if (t.waitingFor === 'approval') { e.preventDefault(); selectedId = t.id; runSessionAction(t, 'reject'); }
        else if (t.stalled || t.status === 'running') { e.preventDefault(); selectedId = t.id; runSessionAction(t, 'abort'); }
      }
    }
  });

  $('btnSfx').onclick = e => { Sim.sfx.on = !Sim.sfx.on; e.target.classList.toggle('on', Sim.sfx.on); e.target.textContent = Sim.sfx.on ? L('🔊 音效', '🔊 SFX') : L('🔇 音效', '🔇 SFX'); if (Sim.sfx.on) Sim.sfx.play('done'); };
  $('btnAdd').onclick = () => Sim.addSession();
  if ($('btnClimax')) {
    $('btnClimax').onclick = () => {
      const mainCnt = [...Sim.sessions.values()].filter(s => !s.parent).length;
      if (mainCnt < 4) Sim.addSession();
      Sim.trigger('subagent', selectedId);
      Sim.trigger('retry', selectedId);
      if (Art.firework) Art.firework(320, 96, '#ffcc4d');
      hintEl.innerHTML = L(
        '<b>🔥 名场面拉满！</b>已并发追加会话 + 派出子代理飞包 + 触发 429 渡劫/爆单特效！',
        '<b>🔥 Climax Triggered!</b> Spawned extra session + flying subagent packet + 429 storm!'
      );
    };
  }

  const installModal = $('installModal'), installBody = $('installBody'), btnInstallCta = $('btnInstallCta');
  function openInstallModal() {
    if (!installModal || !installBody) return;
    const cmdDesktop = 'dsh plugin --profile desktop add github:mark-qtech/dsh-pixel-world';
    const cmdWeb = 'dsh plugin --profile web add github:mark-qtech/dsh-pixel-world';
    installBody.innerHTML = `
      <p class="rmvp" style="margin:0 0 10px">${L('<b>方法一（最省心）：直接在 DSH 插件市场一键装</b><br>打开 DeepSeek Harness → <b>插件 → 插件市场</b>，搜索 <code>像素世界</code> 或 <code>dsh-pixel-world</code> 点安装！', '<b>Option 1 (Recommended): One-Click in DSH Plugin Market</b><br>Open DeepSeek Harness → <b>Plugins → Plugin Market</b>, search <code>Pixel World</code> or <code>dsh-pixel-world</code> and click Install!')}</p>
      <div class="rp-row" style="margin-bottom:10px">
        <input id="instMktName" type="text" readonly value="dsh-pixel-world" style="flex:1">
        <button id="copyMktName" class="btn-ok">${L('📋 复制市场搜索名', '📋 Copy Name')}</button>
      </div>
      <h3>${L('方法二：终端命令行一键安装（DSH 桌面端 / Web 端）', 'Option 2: Command-Line Install (DSH Desktop / Web)')}</h3>
      <div class="rp-row" style="margin-bottom:6px">
        <input id="instCmdDesk" type="text" readonly value="${cmdDesktop}" style="flex:1;font-size:11px">
        <button id="copyCmdDesk" class="btn-ask">${L('复制桌面端命令', 'Copy Desktop CLI')}</button>
      </div>
      <div class="rp-row">
        <input id="instCmdWeb" type="text" readonly value="${cmdWeb}" style="flex:1;font-size:11px">
        <button id="copyCmdWeb" class="btn-ask">${L('复制 Web 端命令', 'Copy Web CLI')}</button>
      </div>`;
    [['copyMktName', 'instMktName'], ['copyCmdDesk', 'instCmdDesk'], ['copyCmdWeb', 'instCmdWeb']].forEach(([bId, iId]) => {
      const b = $(bId), inp = $(iId);
      if (b && inp) b.onclick = () => {
        navigator.clipboard?.writeText(inp.value).catch(() => {});
        b.textContent = L('✅ 已复制！', '✅ Copied!');
      };
    });
    installModal.hidden = false;
  }
  if (btnInstallCta) btnInstallCta.onclick = openInstallModal;
  if ($('closeInstall')) $('closeInstall').onclick = () => { installModal.hidden = true; };
  if (installModal) installModal.onclick = e => { if (e.target === installModal) installModal.hidden = true; };

  const bindTrigger = (id, type, msgZh, msgEn) => {
    $(id).onclick = () => {
      const target = Sim.trigger(type, selectedId);
      if (target) {
        const s = Sim.sessions.get(target);
        hintEl.innerHTML = L(
          `<b>已对 ${esc(s ? s.label : target)} 下发：</b>${msgZh}（将在下一步生效）`,
          `<b>Queued on ${esc(s ? s.label : target)}:</b> ${msgEn} (next step)`
        );
      }
    };
  };
  bindTrigger('btnApproval', 'approval', '✋ 触发等审批（点右侧批准或双击小人）', '✋ Trigger approval wait');
  bindTrigger('btnQuestion', 'question', '❓ 触发等提问（右侧可直接点选项回复）', '❓ Trigger question prompt');
  bindTrigger('btnStall', 'stall', '⏱ 模拟工具超时卡死（沙漏出现后可重试或终止）', '⏱ Simulate tool stall');
  bindTrigger('btnSub', 'subagent', '🤖 派出子代理', '🤖 Dispatch subagent');
  bindTrigger('btnCompact', 'compact', '🗜 触发上下文压缩', '🗜 Trigger context compaction');
  bindTrigger('btnRetry', 'retry', '⚡ 模拟限流（看小人拿扳手敲反应堆！）', '⚡ Simulate HTTP 429 retry');
  bindTrigger('btnAbort', 'abort', '🛑 紧急中断本轮', '🛑 Abort current turn');

  const modeEl = $('mode'), urlEl = $('sseUrl'), connEl = $('btnConnect');
  const simBtns = ['btnClimax', 'btnAdd', 'btnApproval', 'btnQuestion', 'btnStall', 'btnSub', 'btnCompact', 'btnRetry', 'btnAbort'];
  function enterLiveMode() {
    document.body.classList.add('dsh-live');
    const badge = $('liveBadge');
    if (badge) badge.hidden = false;
    modeEl.value = 'sse';
    simBtns.forEach(id => { if ($(id)) $(id).disabled = true; });
  }

  modeEl.onchange = () => {
    const live = modeEl.value === 'sse';
    urlEl.hidden = connEl.hidden = !live;
    simBtns.forEach(id => { if ($(id)) $(id).disabled = live; });
    logEl.innerHTML = ''; selectedId = null;
    Sim.setSimMode(!live);
    if (live) urlEl.value = urlEl.value || new URLSearchParams(location.search).get('sse') || '/pixel-world/events';
    else Sim.startDemo();
  };
  connEl.onclick = () => Sim.connectSSE(urlEl.value);
  Sim.onEvent(ev => { if (ev.kind === 'dsh/hello') { enterLiveMode(); renderPanels(); } });

  // 双语界面同步（自动同步顶部栏、弹窗标题、检查器、8 房间标签与 24 套世界名称）
  const btnLang = $('btnLang');
  function applyDomLang() {
    const en = !!(I18n && I18n.isEn());
    document.documentElement.lang = en ? 'en' : 'zh-CN';
    document.title = L('像素世界（Pixel World） · DSH 会话实时动画', 'Pixel World · Live DeepSeek Harness Session World');
    const h1 = document.querySelector('header h1');
    if (h1) h1.innerHTML = en
      ? 'Pixel World<small>24 Worlds · AI Theme Studio & Gallery · Live Multi-Agent Desktop Pet</small>'
      : '像素世界<small>Pixel World · 24 套世界 + AI 造世界与社区广场 · DSH 会话实时动画</small>';
    if (btnLang) btnLang.textContent = en ? '🌐 中文' : '🌐 EN';
    if (btnRandWorld) btnRandWorld.textContent = L('🎲 随机', '🎲 Random');
    if (btnInstallCta) btnInstallCta.textContent = L('📦 装进 DSH', '📦 Get Plugin');
    if ($('btnStudio')) $('btnStudio').textContent = L('🎨 主题工坊', '🎨 Studio');
    if ($('btnGallery')) $('btnGallery').textContent = L('🌐 广场', '🌐 Gallery');
    const lb = $('liveBadge');
    if (lb) lb.innerHTML = `<span class="rec" style="background:#4ade80"></span>${L('DSH 实时', 'DSH Live')}`;
    if (modeEl && modeEl.options.length >= 2) {
      modeEl.options[0].textContent = L('数据源：模拟剧本', 'Source: Demo Sim');
      modeEl.options[1].textContent = L('数据源：实时 SSE', 'Source: Live SSE');
    }
    if ($('btnConnect')) $('btnConnect').textContent = L('连接', 'Connect');
    if ($('btnPause')) $('btnPause').textContent = Sim.isPaused() ? L('▶ 继续', '▶ Resume') : L('⏸ 暂停', '⏸ Pause');
    if ($('btnBubbles')) $('btnBubbles').textContent = showAllBubbles ? L('💬 全部气泡', '💬 All Bubbles') : L('💬 仅焦点气泡', '💬 Focus Only');
    if ($('btnReplay')) $('btnReplay').innerHTML = `<span id="recDot" class="rec"></span>${L('⏪ 回放', '⏪ Replay')}`;
    if ($('btnReport')) $('btnReport').textContent = L('📊 战报', '📊 Report');
    if ($('btnSfx')) $('btnSfx').textContent = Sim.sfx.on ? L('🔊 音效', '🔊 SFX') : L('🔇 音效', '🔇 SFX');
    if (isPinnedWindow) {
      if (btnPin) btnPin.textContent = L('📌 取消置顶', '📌 Unpin');
      if (btnViewMode) btnViewMode.textContent = document.body.classList.contains('mini') ? L('🗖 完整视图', '🗖 Full View') : L('🗕 迷你视图', '🗕 Mini View');
    } else {
      setDockedPinBusy(dockedPinBusy);
    }
    const barLbl = document.querySelector('.bar .lbl');
    if (barLbl) barLbl.textContent = L('原型演戏开关（仅模拟测试用，接真实 DSH 后自动隐藏）：', 'Demo triggers (hidden automatically in live DSH):');
    const barLabels = [
      ['btnClimax', '🔥 名场面', '🔥 Climax'],
      ['btnAdd', '＋ 新会话', '＋ Session'],
      ['btnApproval', '✋ 等审批', '✋ Approval'],
      ['btnQuestion', '❓ 等提问', '❓ Question'],
      ['btnStall', '⏱ 模拟卡死', '⏱ Stall'],
      ['btnSub', '🤖 派子代理', '🤖 Subagent'],
      ['btnCompact', '🗜 触发压缩', '🗜 Compact'],
      ['btnRetry', '⚡ 限流', '⚡ 429'],
      ['btnAbort', '🛑 中断', '🛑 Abort'],
    ];
    barLabels.forEach(([id, zh, eTxt]) => { if ($(id)) $(id).textContent = L(zh, eTxt); });
    const boxes = document.querySelectorAll('aside .box h2');
    if (boxes[0]) boxes[0].innerHTML = `${L('当前聚焦会话', 'FOCUSED SESSION')}<span>${L('双击小人戳它/放行', 'Double-click sprite to poke/resolve')}</span>`;
    if (boxes[1]) boxes[1].innerHTML = `${L('全部会话 SESSIONS', 'SESSIONS')}<span id="sessCount"></span>`;
    if (boxes[2]) boxes[2].textContent = L('原始事件流 EVENTS', 'LIVE EVENTS');
    if ($('closeStudio')) $('closeStudio').textContent = L('✕ 返回面板', '✕ Back');
    if ($('stSubmit')) $('stSubmit').textContent = L('📤 投稿', '📤 Submit');
    if ($('stShare')) $('stShare').textContent = L('🔗 分享', '🔗 Share');
    if ($('stSave')) $('stSave').textContent = L('💾 保存', '💾 Save');
    const mTitles = [
      ['#reportModal .mhead h2', '📊 今日像素战报', '📊 Pixel Work Daily Report'],
      ['#autoWorldModal .mhead h2', '🎭 智能自动切景（昼夜 / 429 紧急状态）', '🎭 Smart Auto-World (Day / Night / 429 Alert)'],
      ['#achModal .mhead h2', '🏆 像素成就图鉴', '🏆 Pixel Achievements & Mascot Gear'],
      ['#replayModal .mhead h2', '⏪ 回放最近一轮', '⏪ Turn Replay & GIF Export'],
      ['#installModal .mhead h2', '📦 10 秒装进你的 DeepSeek Harness', '📦 10-Second Install into DeepSeek Harness'],
    ];
    mTitles.forEach(([sel, zh, eTxt]) => { const n = document.querySelector(sel); if (n) n.textContent = L(zh, eTxt); });
    ['closeReport', 'closeAutoWorld', 'closeAch', 'closeReplay', 'closeInstall'].forEach(id => { if ($(id)) $(id).textContent = L('✕ 关闭', '✕ Close'); });
    if (installModal && !installModal.hidden) openInstallModal();
    const rpNote = document.querySelector('#replayModal p.mute');
    if (rpNote) rpNote.textContent = L(
      '自动录制最近 90 秒（8 帧/秒，只存在本机内存里）。每一轮从「开始」录到「回到待机」，导出的 GIF 会带上会话标签和水印。',
      'Buffers the last 90s locally in memory (8 fps). Each turn is bookmarked automatically and exported GIFs include sprite tags & watermark.'
    );
    syncAutoWorldBtn();
    syncNotifBtn();
    refreshThemeList();
    refreshRoomTags();
    showRoomHint(lastRoomIdx);
    renderPanels();
    if (!modal.hidden) openReport();
    if (autoModal && !autoModal.hidden) openAutoWorldModal();
  }
  if (btnLang && I18n) {
    btnLang.onclick = () => I18n.toggle();
    I18n.onChange(applyDomLang);
  }

  // 加载用户自制主题 & 初始化主题下拉框 & 检查 URL 分享链接 / 社区短链
  if (Kit) Kit.loadUser();
  refreshThemeList();
  if (Studio) Studio.init(refreshThemeList, applyTheme);
  const queryTheme = urlParams.get('theme');
  const queryRemix = urlParams.get('remix');
  let initTheme = queryTheme;
  if (!initTheme) { try { initTheme = localStorage.getItem('dsh_pixel_world_theme') || localStorage.getItem('dsh_pixel_theme'); } catch (_) {} }
  applyTheme(Art.THEMES[initTheme] ? initTheme : 'workshop');
  applyDomLang();
  if (Studio && queryRemix && /^[a-z0-9_-]{1,64}$/i.test(queryRemix)) {
    Studio.loadCommunityPack(queryRemix, { remix: true }).catch(() => {});
  } else if (Studio && queryTheme && !Art.THEMES[queryTheme] && /^[a-z0-9_-]{1,64}$/i.test(queryTheme)) {
    Studio.loadCommunityPack(queryTheme, { remix: false }).catch(() => {});
  } else if (autoWorld.enabled && !location.hash.includes('pack=')) {
    void evaluateAutoWorld();
  }
  if (Studio) Studio.checkShareHash().then(id => { if (id) { refreshThemeList(); applyTheme(id, true); } });

  let lastT = performance.now(), uiTick = 0, lastDrawAt = 0;
  const world = { meets: Sim.meets, weather: Sim.weather, packets: Sim.packets, mascotAcc: 'none' };
  function frame(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    if (document.hidden) { requestAnimationFrame(frame); return; }
    const paused = Sim.isPaused();
    Sim.tick(dt, now);
    if (!paused || now - lastInteractAt < 400 || now - lastDrawAt >= 90) {
      lastDrawAt = now;
      world.mascotAcc = (window.PixelFun && window.PixelFun.getMascotAcc) ? window.PixelFun.getMascotAcc() : 'none';
      Art.render(ctx, now / 1000, dt, Sim.sessions, Sim.cat, selectedId, hoveredId, paused, world);
      for (let i = 0; i < 8; i++) {
        const live = Art.STAGES[i].act > 0, el = roomTags[i];
        if (el._live !== live) { el._live = live; el.classList.toggle('live', live); }
      }
      syncBubbles();
    }
    uiTick += dt; if (uiTick > 0.75) { uiTick = 0; renderInspector(); renderMiniAlert(); }
    requestAnimationFrame(frame);
  }

  const params = new URLSearchParams(location.search);
  const sseParam = params.get('sse');
  const liveParam = params.get('live') === '1';
  if (isPinnedWindow) {
    setPinnedViewMode(urlParams.get('mini') !== '0', false);
  }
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
