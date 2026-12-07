'use strict';
// ✨ 极简 AI 像素主题工坊（零手动配置 · 零额外 Key · 直接交给用户自己的 DS 生成与多轮改造 + 社区广场）
window.PixelStudio = (() => {
  const Art = window.PixelArt, Kit = window.PixelThemeKit, Sim = window.PixelSim;
  const I18n = window.PixelI18n, L = (zh, en) => (I18n ? I18n.L(zh, en) : zh);
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clone = o => JSON.parse(JSON.stringify(o));

  const DRAFT_KEY = 'dsh_pixel_world_studio_draft';
  const REPO_URL = 'https://github.com/mark-qtech/dsh-pixel-world';
  const PAGES_BASE = 'https://mark-qtech.github.io/dsh-pixel-world';

  const IDEA_POOL = [
    { id: 'midnight_dev_office', label: '🏢 深夜大厂格子间', enLabel: '🏢 Midnight Tech Office', summary: '茶水间冰美式、白板需求评审、会议室与楼顶天台吹风', enSummary: 'Pantry iced coffee, whiteboard reviews & rooftop breeze', tags: ['职场', '深夜', '治愈'], accent: '#4cc9f0', idea: '深夜大厂程序员格子间：茶水间冰美式、白板需求评审、会议室与楼顶天台吹风', enIdea: 'Midnight tech office cubicles: pantry espresso bar, whiteboard sprint room, server rack & rooftop terrace' },
    { id: 'boba_lemon_shop', label: '🧋 爆单手打奶茶店', enLabel: '🧋 Bustling Boba Tea Shop', summary: '点单台、摇茶吧台、煮珍珠大锅、外卖架与露天卡座', enSummary: 'Order counter, shaker bar, tapioca cauldron & patio', tags: ['美食', '日常', '治愈'], accent: '#ff9f43', idea: '手打柠檬茶与波霸奶茶店：点单台、摇茶吧台、煮珍珠大锅、外卖架与露天卡座', enIdea: 'Bustling boba & lemon tea shop: order counter, shaker bar, bubbling tapioca pot, pickup rack & patio seats' },
    { id: 'corner_cat_cafe', label: '🐱 温暖街角猫咖', enLabel: '🐱 Cozy Corner Cat Cafe', summary: '猫爬架、毛线球仓库、手冲咖啡吧台与晒太阳飘窗', enSummary: 'Cat trees, yarn storage, pour-over bar & sunny bay window', tags: ['萌宠', '治愈', '咖啡'], accent: '#ffb703', idea: '温暖治愈街角猫咖：猫爬架、毛线球仓库、手冲咖啡吧台与晒太阳飘窗', enIdea: 'Cozy corner cat cafe: wooden cat trees, yarn pantry, pour-over espresso counter & sunny bay window' },
    { id: 'cyber_chongqing', label: '🍲 赛博重庆夜市', enLabel: '🍲 Cyberpunk Hotpot Alley', summary: '暴雨夜轻轨穿楼、九宫格火锅摊、义体修理铺与江边天台', enSummary: 'Rainy neon monorail, spicy hotpot stall & riverside roof', tags: ['赛博', '国风', '夜景'], accent: '#ff2e88', idea: '暴雨夜的赛博重庆夜市：轻轨穿楼、九宫格火锅摊、义体修理铺与江边天台', enIdea: 'Rainy cyberpunk Chongqing night market: neon monorail, 9-grid hotpot stall, cyber-mod bench & river deck' },
    { id: 'pixel_er_hospital', label: '🏥 复古像素急诊科', enLabel: '🏥 Retro Pixel Code ER', summary: '分诊台、化验室、CT 扫描核、手术工具间与楼顶花园', enSummary: 'Triage desk, lab, CT reactor core, OR bay & roof garden', tags: ['医疗', '复古', '日常'], accent: '#38d9a9', idea: '复古像素医院急诊科：分诊台、化验室、CT 扫描核、手术工具间与楼顶花园', enIdea: 'Retro pixel hospital ER: triage counter, assay lab, glowing CT scanner core, surgical bay & roof garden' },
    { id: 'finals_library', label: '📚 期末通宵图书馆', enLabel: '📚 All-Nighter Library', summary: '刷卡闸机、占座书山、咖啡续命角、打印店与清晨林荫道', enSummary: 'Turnstiles, towering book stacks, coffee nook & dawn quad', tags: ['校园', '深夜', '青春'], accent: '#74c0fc', idea: '大学期末周通宵图书馆：刷卡闸机、占座书山、咖啡续命角、打印店与清晨林荫道', enIdea: 'Campus finals all-nighter library: badge gate, towering book stacks, coffee machine, print shop & dawn lawn' },
    { id: 'deep_sub_lab', label: '🤿 深海复古潜艇站', enLabel: '🤿 Deep-Sea Submarine Lab', summary: '声呐舱、深海样本库、推进核心、机械臂维修室与观鲸甲板', enSummary: 'Sonar cabin, specimen vault, reactor core & whale viewport', tags: ['科幻', '深海', '复古'], accent: '#00d2d3', idea: '深海复古潜艇科研站：声呐舱、深海样本库、推进核心、机械臂维修室与观鲸甲板', enIdea: 'Deep-sea retro submarine lab: sonar bridge, specimen bank, propulsion core, claw bay & whale observation dome' },
    { id: 'cloud_balloon_post', label: '🎈 云端热气球邮局', enLabel: '🎈 Sky Airship Post Office', summary: '挂号信收发台、分拣风箱、蒸汽导航仪与日落云海甲板', enSummary: 'Air-mail desk, sorting bellows, brass compass & sunset deck', tags: ['奇幻', '蒸汽', '治愈'], accent: '#ff7b54', idea: '云端热气球空中邮局：挂号信收发台、分拣风箱、蒸汽导航仪与日落云海甲板', enIdea: 'Floating airship post office: airmail counter, sorting chutes, brass navigation core & sunset cloud deck' },
    { id: 'showa_ramen_alley', label: '🍜 昭和深夜拉面屋', enLabel: '🍜 Showa Late-Night Ramen', summary: '木质拉门、熬汤大锅、红灯笼吧台、霓虹小巷与海边月台', enSummary: 'Sliding wood doors, broth pot, red lanterns & seaside station', tags: ['复古', '美食', '深夜'], accent: '#ff6b6b', idea: '昭和深夜电车拉面屋：木质拉门、熬汤大锅、红灯笼吧台、霓虹小巷与海边月台', enIdea: 'Showa midnight ramen stall: sliding wood door, simmering broth pot, red lantern counter & seaside train platform' },
    { id: 'snow_onsen_inn', label: '♨️ 雪山温泉木屋', enLabel: '♨️ Snowy Mountain Onsen', summary: '暖炉大堂、竹筒汤泉、清酒冰柜、榻榻米茶室与飘雪风吕', enSummary: 'Hearth lobby, bamboo spring, tatami tea room & outdoor bath', tags: ['冬雪', '温泉', '治愈'], accent: '#a5d8ff', idea: '雪山温泉木屋旅馆：暖炉大堂、竹筒汤泉、清酒冰柜、榻榻米茶室与飘雪露天风吕', enIdea: 'Snowy mountain onsen ryokan: hearth lobby, bamboo hot spring, tatami study & snowy open-air bath' },
    { id: 'arcade_game_hall', label: '🕹️ 霓虹街机游戏厅', enLabel: '🕹️ 90s Neon Arcade Hall', summary: '换币前台、格斗机台区、娃娃机矩阵、修理桌与夜市门口', enSummary: 'Token booth, arcade cabinets, claw machines & neon entrance', tags: ['复古', '游戏', '赛博'], accent: '#ffd43b', idea: '90 年代霓虹街机游戏厅：换币前台、格斗机台区、娃娃机矩阵、主板修理桌与夜市门口', enIdea: '90s neon arcade hall: token booth, CRT fighting cabinets, claw machine row, PCB bench & neon street' },
    { id: 'midnight_bakery', label: '🥐 凌晨四点面包房', enLabel: '🥐 4AM Artisan Bakery', summary: '揉面发酵间、石窑烤炉、奶油裱花台、香气橱窗与晨雾街角', enSummary: 'Dough room, brick oven, pastry counter & misty morning patio', tags: ['美食', '温暖', '日常'], accent: '#ffc078', idea: '凌晨四点欧包甜品面包房：揉面发酵间、红砖石窑烤炉、奶油裱花台、暖光橱窗与晨雾街角', enIdea: '4AM artisan bakery: dough proofing pantry, glowing brick oven, pastry bench, warm display & misty street patio' },
  ];

  const modeLabel = m => ({
    full: L('造新世界', 'Create World'),
    refine: L('修改当前世界', 'Refine World'),
    palette: L('换一套配色', 'New Palette'),
    quips: L('换有梗台词', 'New Quips'),
    character: L('换穿搭与吉祥物', 'New Outfit & Mascot'),
  }[m] || L('绘制', 'Designing'));

  let cur = null;
  let prevId = null;
  let saved = false;
  let opened = false;
  let tab = 'ai';
  let inputText = '';
  let pasteText = '';
  let rules = { mood: '', shape: '', bgm: '' };
  let undoStack = [];
  let lastIdeaIdx = -1;
  let aiStatus = { state: '', text: '' };
  let activeAbort = null;
  let onRefresh = () => {};
  let onApply = () => {};

  let dsSessionId = '';
  let dsPendingSid = '';
  let dsPendingMode = 'full';
  let dsGotThemeForTurn = false;
  const pendingHostReqs = new Map();

  let galleryState = {
    loading: false,
    error: '',
    source: 'local',
    themes: [],
    tag: '',
    query: '',
  };
  const galleryPackCache = new Map();

  function isLiveHost() {
    return document.body.classList.contains('dsh-live') || !!(Sim && Sim.isLive && Sim.isLive());
  }
  function hasSameOriginParent() {
    try { return !!(window.parent && window.parent !== window && window.parent.location.origin === location.origin); }
    catch { return false; }
  }
  function isBusy() {
    return Boolean(activeAbort || dsPendingSid);
  }

  function setStatus(msg, isErr) {
    const el = $('stErr');
    if (el) {
      el.textContent = msg || '';
      el.style.color = isErr ? 'var(--bad)' : '';
    }
  }

  function setAiBanner(state, text) {
    aiStatus = { state: state || '', text: text || '' };
    const el = $('aiStatus');
    if (!el) return;
    if (!text) { el.hidden = true; return; }
    el.hidden = false;
    el.className = 'st-status' + (state ? ' ' + state : '');
    el.innerHTML = `<div>${esc(text)}</div>${state === 'busy' ? '<div class="st-bar"><i></i></div>' : ''}`;
  }

  function pushUndo() {
    if (!cur) return;
    undoStack.push(clone(cur));
    if (undoStack.length > 8) undoStack.shift();
  }

  function undoLast() {
    if (!undoStack.length) return;
    cur = undoStack.pop();
    preview(true);
    saveDraft();
    aiStatus = { state: 'ok', text: L(`⏪ 已撤回到上一版「${cur.label}」`, `⏪ Reverted to "${cur.label}"`) };
    renderBody();
  }

  function activeRules() {
    const out = {};
    if (rules.mood) out.mood = rules.mood;
    if (rules.shape) out.shape = rules.shape;
    if (rules.bgm) out.bgm = rules.bgm;
    return Object.keys(out).length ? out : null;
  }

  let draftTimer = 0;
  function saveDraft() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      if (!cur || !opened) return;
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ savedAt: Date.now(), pack: Kit.exportable(cur) })); } catch (_) {}
    }, 350);
  }
  function loadDraft() {
    try {
      const parsed = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      return parsed && parsed.pack ? parsed : null;
    } catch { return null; }
  }
  function clearDraft() {
    clearTimeout(draftTimer);
    try { localStorage.removeItem(DRAFT_KEY); } catch (_) {}
    if ($('stDraftBar')) $('stDraftBar').hidden = true;
  }
  function renderDraftBar() {
    const bar = $('stDraftBar');
    if (!bar) return;
    const draft = loadDraft();
    if (!draft || !draft.pack || (cur && draft.pack.id === cur.id && draft.pack.label === cur.label)) {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    bar.innerHTML = `<span>${L('📝 未保存草稿：', '📝 Unsaved draft: ')}<b>${esc(draft.pack.label || draft.pack.id)}</b></span>
      <span class="rp-row"><button id="stDraftRestore" class="btn-ok">${L('恢复', 'Restore')}</button><button id="stDraftDrop">${L('丢弃', 'Discard')}</button></span>`;
    bar.querySelector('#stDraftRestore').onclick = () => {
      const r = Kit.normalize(draft.pack);
      if (r.ok) {
        pushUndo();
        cur = r.pack; cur.id = cur.id.replace(/^u_/, '');
        bar.hidden = true; renderBody(); preview(true);
        setStatus(L(`✅ 已恢复草稿「${cur.label}」`, `✅ Restored draft "${cur.label}"`));
      }
    };
    bar.querySelector('#stDraftDrop').onclick = () => { clearDraft(); setStatus(L('已丢弃草稿', 'Draft discarded')); };
  }

  let armedDelUid = '';
  let armedDelTimer = 0;

  function findInstalledKey(t) {
    if (!t) return '';
    const candidates = [t.id, t.slug]
      .filter(Boolean)
      .map(v => String(v).toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32))
      .map(v => (v.startsWith('u_') ? v : 'u_' + v));
    return candidates.find(k => Boolean(Kit.userPacks[k])) || '';
  }

  function currentSavedUid() {
    if (!cur || !cur.id) return '';
    const clean = String(cur.id).toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32);
    const uid = clean.startsWith('u_') ? clean : 'u_' + clean;
    return Kit.userPacks[uid] ? uid : '';
  }

  function resetStudioDelArm() {
    clearTimeout(armedDelTimer);
    armedDelTimer = 0;
    armedDelUid = '';
    const delBtn = $('stDelete');
    if (delBtn) delBtn.textContent = L('🗑 删除', '🗑 Delete');
  }

  function syncFootButtons() {
    const delBtn = $('stDelete');
    if (!delBtn) return;
    const uid = opened && tab === 'ai' ? currentSavedUid() : '';
    delBtn.hidden = !uid;
    if (!uid && armedDelUid.startsWith('foot:')) resetStudioDelArm();
    delBtn.textContent = (uid && armedDelUid === `foot:${uid}`) ? L('确认删除?', 'Confirm?') : L('🗑 删除', '🗑 Delete');
  }

  function armConfirm(key, warnText, onChange, action) {
    if (armedDelUid !== key) {
      clearTimeout(armedDelTimer);
      armedDelUid = key;
      setStatus(warnText);
      onChange();
      armedDelTimer = setTimeout(() => { resetStudioDelArm(); onChange(); }, 4000);
      return;
    }
    action();
  }

  function syncDockVisuals() {
    const dock = $('studioDock');
    if (dock) dock.hidden = !opened;
    document.body.classList.toggle('studio-open', opened);
    if ($('btnStudio')) $('btnStudio').classList.toggle('on', opened && tab !== 'gallery');
    if ($('btnGallery')) $('btnGallery').classList.toggle('on', opened && tab === 'gallery');
    if ($('stTitle')) $('stTitle').textContent = tab === 'gallery' ? L('🌐 社区广场', '🌐 Theme Gallery') : tab === 'trash' ? L('🗑 主题回收站', '🗑 Recycle Bin') : L('✨ AI 造世界', '✨ AI Theme Studio');
    syncFootButtons();
  }

  function onThemeDeleted(uid) {
    if (!uid) return;
    if (prevId === uid) prevId = 'workshop';
    if (cur && ('u_' + cur.id.replace(/^u_/, '')) === uid) saved = false;
    resetStudioDelArm();
    if (opened) { syncFootButtons(); renderTabs(); renderBody(); }
  }

  let previewTimer = 0;

  function deleteUserTheme(uid, { verb = L('删除', 'Deleted') } = {}) {
    if (!uid) return;
    clearTimeout(previewTimer);
    const pk = Kit.userPacks[uid] || Art.THEMES[uid];
    const label = pk?.label || uid.replace(/^u_/, '');
    const wasActive = Art.getTheme()?.id === uid;
    resetStudioDelArm();
    const trashed = Kit.removeUser(uid);
    if (prevId === uid) prevId = 'workshop';
    if (cur && ('u_' + cur.id.replace(/^u_/, '')) === uid) saved = false;
    try {
      if (localStorage.getItem('dsh_pixel_world_theme') === uid) {
        localStorage.setItem('dsh_pixel_world_theme', 'workshop');
      }
    } catch (_) {}
    onRefresh();
    if (wasActive) onApply('workshop');
    syncFootButtons();
    if (opened) { renderTabs(); renderBody(); }
    setStatus(trashed
      ? L(`🗑 已${verb}「${label}」（已移入回收站，可随时恢复）`, `🗑 Moved "${label}" to Recycle Bin (restorable anytime)`)
      : L(`🗑 已${verb}「${label}」`, `🗑 Removed "${label}"`));
  }

  const GENERIC_IDS = new Set(['', 'mytheme', 'my-theme', 'theme', 'custom', 'preview', '__preview', 'untitled']);
  function needsFreshId(id) {
    const s = String(id || '').replace(/^u_/, '').toLowerCase();
    if (!s || GENERIC_IDS.has(s) || /[_-](copy|remix)$/.test(s)) return true;
    if (galleryState.themes.some(t => t.slug === s)) return true;
    return false;
  }
  function ensureUniqueId(id) {
    const clean = String(id || '').replace(/^u_/, '').replace(/_/g, '-').replace(/[^a-z0-9-]/gi, '').toLowerCase().slice(0, 32);
    if (Kit.isShortId && Kit.isShortId(clean)) return clean;
    if (!needsFreshId(clean) && clean.length >= 2) return clean;
    return Kit.genId();
  }

  function loadBasePack(baseId) {
    const src = Kit.userPacks[baseId] || Kit.builtinPacks[baseId];
    if (src) {
      cur = clone(src);
      if (Kit.builtinPacks[baseId]) {
        cur.id = Kit.genId();
        cur.label = cur.label + L(' 改', ' Remix');
      }
    } else {
      cur = clone(Kit.normalize(Kit.example).pack);
      cur.id = Kit.genId();
    }
    cur.id = cur.id.replace(/^u_/, '');
  }

  function normalizeTab(t) {
    return t === 'gallery' ? 'gallery' : t === 'trash' ? 'trash' : 'ai';
  }

  function open(baseId, initTab, { keepCur = false } = {}) {
    if (opened && initTab) {
      tab = normalizeTab(initTab);
      resetStudioDelArm();
      syncDockVisuals(); renderTabs(); renderBody();
      if (tab === 'gallery' && !galleryState.themes.length && !galleryState.loading) void fetchGallery('local');
      return;
    }
    prevId = baseId || Art.getTheme()?.id || 'workshop';
    saved = false;
    tab = normalizeTab(initTab);
    if (!keepCur && (!cur || !opened)) { loadBasePack(prevId); undoStack = []; }
    opened = true;
    syncDockVisuals(); renderDraftBar(); renderTabs(); renderBody();
    if (tab === 'gallery') {
      if (!galleryState.themes.length && !galleryState.loading) void fetchGallery('local');
    } else if (tab === 'ai') {
      preview(true);
    }
  }

  function close() {
    clearTimeout(previewTimer);
    cancelActiveWork();
    resetStudioDelArm();
    opened = false;
    syncDockVisuals();
    if (!saved && prevId && Art.THEMES[prevId]) onApply(prevId);
    else if (!saved && (!prevId || !Art.THEMES[prevId])) onApply('workshop');
  }

  function cancelActiveWork() {
    if (activeAbort) {
      try { activeAbort.abort(); } catch (_) {}
      activeAbort = null;
    }
    if (dsPendingSid) {
      const sid = dsPendingSid;
      dsPendingSid = '';
      try { Sim?.cancelSession?.(sid); } catch (_) {}
    }
  }

  function preview(immediate) {
    clearTimeout(previewTimer);
    if (!cur) return;
    const run = () => {
      if (!opened || !cur) return;
      const tmp = clone(cur); tmp.id = '__preview';
      const r = Kit.register(tmp, { persist: false });
      if (!r.ok) setStatus('❌ ' + r.errors.join('；'), true);
      else {
        if (r.errors.length) setStatus('⚠ ' + r.errors.join('；'));
        onApply(r.id, true);
      }
    };
    if (immediate) run(); else previewTimer = setTimeout(run, 140);
  }

  function saveCurrent() {
    if (!cur) return;
    clearTimeout(previewTimer);
    const r = Kit.register(cur, { persist: true });
    if (!r.ok) { setStatus('❌ ' + r.errors.join('；'), true); return; }
    saved = true; prevId = r.id; clearDraft();
    setStatus(L(`✅ 已保存「${r.pack.label}」`, `✅ Saved "${r.pack.label}"`));
    onRefresh(); onApply(r.id);
    syncFootButtons();
    if (opened) { renderTabs(); if (tab === 'ai') renderBody(); }
  }

  const MAX_SUBMIT_URL_LEN = 7500;

  function pruneEmptyForShare(pk) {
    const o = clone(pk);
    for (const k of ['author', 'authorUrl', 'summary', 'basedOn', 'inspiredBy']) {
      if (o[k] === '') delete o[k];
    }
    for (const k of ['palette', 'held', 'meet']) {
      if (o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) && !Object.keys(o[k]).length) delete o[k];
    }
    if (Array.isArray(o.hotspots) && !o.hotspots.length) delete o.hotspots;
    if (Array.isArray(o.tags) && !o.tags.length) delete o.tags;
    return o;
  }

  async function buildSubmitUrl(pack) {
    const clean = Kit.exportable(pack);
    const slug = ensureUniqueId(clean.id);
    clean.id = slug;
    const fallbackSummary = Array.isArray(clean.places) && clean.places.length
      ? `${clean.label || slug}：${clean.places.slice(0, 4).join(' / ')}`.slice(0, 60)
      : `${clean.label || slug} 像素世界主题`;
    const summary = (clean.summary && clean.summary.trim()) ? clean.summary.trim().slice(0, 120) : fallbackSummary;
    const tags = Array.isArray(clean.tags) && clean.tags.length ? clean.tags.join(', ') : '像素世界, 社区共创';
    const baseFields = {
      template: 'theme-submission.yml',
      title: `[主题投稿] ${clean.label || slug}`,
      slug,
      summary,
      tags,
      author: clean.author || '',
    };
    let prefilledPayload = false;
    let payload = '';
    try {
      const code = await Kit.encode(pruneEmptyForShare(clean));
      payload = `${PAGES_BASE}/#pack=${code}`;
    } catch (_) {}

    const fullParams = new URLSearchParams(payload ? { ...baseFields, json: payload } : baseFields);
    const fullUrl = `${REPO_URL}/issues/new?${fullParams.toString()}`;
    if (payload && fullUrl.length <= MAX_SUBMIT_URL_LEN) {
      prefilledPayload = true;
      return { url: fullUrl, prefilledPayload, clean, slug };
    }
    const shortParams = new URLSearchParams(baseFields);
    return { url: `${REPO_URL}/issues/new?${shortParams.toString()}`, prefilledPayload: false, clean, slug };
  }

  async function openSubmitToCommunity() {
    if (!cur) return;
    const { url, prefilledPayload, clean } = await buildSubmitUrl(cur);
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(JSON.stringify(clean, null, 2)).catch(() => {});
    }
    setStatus(prefilledPayload
      ? L('✅ 全部内容（含试玩主题包）已自动填好，在 GitHub 直接点「Create」即可投稿！', '✅ All fields & live #pack pre-filled! Click "Create" on GitHub to submit.')
      : L('⚠ 该主题体积较大，标题简介已自动填好，JSON 已复制，请在 GitHub 表单最下方粘贴', '⚠ Large theme: JSON copied to clipboard — paste it at the bottom of the GitHub Issue form.'));
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function requestHostDsSession({ prompt, title, sessionId }) {
    return new Promise((resolve, reject) => {
      if (!hasSameOriginParent()) {
        reject(new Error('no-host-parent'));
        return;
      }
      const reqId = 'ds_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
      const timer = setTimeout(() => {
        pendingHostReqs.delete(reqId);
        reject(new Error('host-timeout'));
      }, 15000);
      pendingHostReqs.set(reqId, {
        resolve: sid => { clearTimeout(timer); resolve(sid); },
        reject: err => { clearTimeout(timer); reject(err); },
      });
      try {
        window.parent.postMessage({
          type: 'pixel-world/ds-theme-prompt',
          reqId,
          prompt,
          title,
          sessionId: sessionId || '',
          openChat: false,
        }, location.origin);
      } catch (err) {
        clearTimeout(timer);
        pendingHostReqs.delete(reqId);
        reject(err);
      }
    });
  }

  async function runServerStreamFallback({ idea, mode, signal }) {
    setAiBanner('busy', L('🚀 正在连接 DSH 模型服务…', '🚀 Connecting to DSH model service…'));
    const resp = await fetch('/pixel-world/theme-gen?stream=1', {
      method: 'POST',
      signal,
      headers: {
        'content-type': 'application/json',
        'accept': 'application/x-ndjson',
        'x-dsh-pixel-world': '1',
      },
      body: JSON.stringify({
        idea,
        mode,
        currentPack: mode === 'full' ? undefined : Kit.exportable(cur),
        rules: activeRules() || undefined,
        lang: I18n ? I18n.lang : 'zh',
      }),
    });

    const ct = String(resp.headers.get('content-type') || '');
    if (!ct.includes('ndjson')) {
      const data = await resp.json().catch(() => null);
      if (!resp.ok || !data?.ok || !data.pack) throw new Error(data?.error || L(`生成失败 (HTTP ${resp.status})`, `Generation failed (HTTP ${resp.status})`));
      const r = Kit.normalize(data.pack);
      if (!r.ok) throw new Error(r.errors.join('；'));
      return { pack: r.pack, model: data.model || 'DSH' };
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finalResult = null;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let nl;
      while ((nl = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!line) continue;
        let ev;
        try { ev = JSON.parse(line); } catch { continue; }
        if (ev.type === 'start') {
          setAiBanner('busy', L(`⚡ ${ev.model || 'DSH'} 开始${modeLabel(mode)}…`, `⚡ ${ev.model || 'DSH'} started ${modeLabel(mode)}…`));
        } else if (ev.type === 'progress') {
          setAiBanner('busy', ev.phase === 'thinking'
            ? L(`🧠 构思布局中（已思考 ${ev.chars || 0} 字）…`, `🧠 Planning 8-room layout (${ev.chars || 0} chars)…`)
            : L(`🏗 绘制像素世界中（已生成 ${ev.chars || 0} 字）…`, `🏗 Painting pixel world (${ev.chars || 0} chars)…`));
        } else if (ev.type === 'error') {
          throw new Error(ev.error || `HTTP ${ev.status || 500}`);
        } else if (ev.type === 'done') {
          if (!ev.ok || !ev.pack) throw new Error(ev.error || L('未返回有效主题包', 'No valid theme pack returned'));
          const r = Kit.normalize(ev.pack);
          if (!r.ok) throw new Error(r.errors.join('；'));
          finalResult = { pack: r.pack, model: ev.model || 'DSH' };
        }
      }
    }
    if (!finalResult) throw new Error(L('流式响应中断，请重试', 'Stream interrupted, please retry'));
    return finalResult;
  }

  function applyGeneratedPack(nextPack, sourceLabel, mode) {
    pushUndo();
    const prevIdVal = cur?.id || '';
    const prevAuthor = cur?.author || '';
    const prevBasedOn = cur?.basedOn || '';
    cur = nextPack;
    cur.id = cur.id.replace(/^u_/, '');
    if (mode === 'full') {
      if (!Kit.isShortId || !Kit.isShortId(cur.id)) cur.id = Kit.genId();
    } else if (prevIdVal) {
      cur.id = prevIdVal;
    }
    if (prevAuthor && (!cur.author || cur.author === 'DSH AI')) cur.author = prevAuthor;
    if (mode !== 'full' && prevBasedOn && !cur.basedOn) cur.basedOn = prevBasedOn;
    if (mode === 'refine') inputText = '';
    preview(true);
    saveDraft();
    aiStatus = {
      state: 'ok',
      text: L(`✅ ${sourceLabel}已完成「${cur.label}」，左侧画布已实时换装！`, `✅ ${sourceLabel} built "${cur.label}" — live on canvas!`),
    };
    setStatus(L(`✅ 「${cur.label}」就绪（编号 ${cur.id}）`, `✅ "${cur.label}" ready (#${cur.id})`));
    if (opened && tab === 'ai') renderBody();
  }

  function pickRandomIdea() {
    let idx = Math.floor(Math.random() * IDEA_POOL.length);
    if (IDEA_POOL.length > 1 && idx === lastIdeaIdx) {
      idx = (idx + 1 + Math.floor(Math.random() * (IDEA_POOL.length - 1))) % IDEA_POOL.length;
    }
    lastIdeaIdx = idx;
    return IDEA_POOL[idx];
  }

  function resolveIdeaText(mode, ideaOverride = '') {
    const typed = (ideaOverride || $('aiInput')?.value || inputText || '').trim();
    if (mode === 'full') {
      const label = (cur?.label || '').trim();
      const plainLabel = label.replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+/, '').trim();
      const isDefaultLabel = !plainLabel || plainLabel === '我的主题' || /(?: 改| Remix)$/.test(plainLabel);
      if (typed) {
        if (!isDefaultLabel && !typed.includes(plainLabel)) return `${label}: ${typed}`;
        return typed;
      }
      if (!isDefaultLabel) return cur?.summary ? `${label}: ${cur.summary}` : label;
      return '';
    }
    return typed || (mode !== 'refine' ? (cur?.label || L('换一种氛围', 'Fresh vibe')) : '');
  }

  async function executeAi(mode = 'full') {
    const idea = resolveIdeaText(mode);
    if (!idea && (mode === 'full' || mode === 'refine')) {
      setAiBanner('err', mode === 'refine'
        ? L('⚠ 请先输入想怎么改（例如：配色更暗、把猫换成柴犬）', '⚠ Describe what to change (e.g. darker neon palette, swap cat for Shiba)')
        : L('⚠ 请先写一句世界创意，或点「🎲 换个灵感」', '⚠ Enter a world idea first, or click "🎲 Inspire Me"'));
      return;
    }
    if (!isLiveHost()) {
      await copyPromptToClipboard(mode, idea);
      return;
    }

    cancelActiveWork();
    const prompt = Kit.promptFor(idea, {
      mode,
      currentPack: mode === 'full' ? null : cur,
      rules: activeRules(),
      lang: I18n ? I18n.lang : 'zh',
    });

    if (hasSameOriginParent()) {
      dsPendingMode = mode;
      dsGotThemeForTurn = false;
      setAiBanner('busy', L('🤖 正在派发给你的 DS…', '🤖 Dispatching to your DS session…'));
      try {
        const reuseSid = mode === 'full' ? '' : dsSessionId;
        const sid = await requestHostDsSession({
          prompt,
          title: L(`🎨 像素世界：${idea.slice(0, 18)}`, `🎨 Pixel World: ${idea.slice(0, 22)}`),
          sessionId: reuseSid,
        });
        dsSessionId = sid;
        if (!dsGotThemeForTurn) {
          dsPendingSid = sid;
          aiStatus = {
            state: 'busy',
            text: L(
              `🤖 你的 DS 已接单正在${modeLabel(mode)}…（左侧画布可看它跑动，完成后自动换装）`,
              `🤖 Your DS is working on ${modeLabel(mode)}… (watch its sprite on the canvas!)`
            ),
          };
          renderBody();
        }
        return;
      } catch (_) {}
    }

    const controller = new AbortController();
    activeAbort = controller;
    renderBody();
    try {
      const result = await runServerStreamFallback({ idea, mode, signal: controller.signal });
      activeAbort = null;
      applyGeneratedPack(result.pack, result.model, mode);
    } catch (err) {
      activeAbort = null;
      if (err && err.name === 'AbortError') setAiBanner('', L('🛑 已取消', '🛑 Canceled'));
      else { setAiBanner('err', '❌ ' + (err?.message || String(err))); setStatus(L('❌ 生成失败', '❌ Generation failed'), true); }
      renderBody();
    }
  }

  async function copyPromptToClipboard(mode = 'full', ideaOverride = '') {
    const idea = resolveIdeaText(mode, ideaOverride);
    if (mode === 'refine' && !idea) {
      setAiBanner('err', L('先在上面写一句想怎么改（例如：把小狐狸换成柴犬，整体更赛博一点）', 'Describe what you want to refine above first!'));
      $('aiInput')?.focus();
      return;
    }
    const text = Kit.promptFor(idea, {
      mode,
      currentPack: mode === 'full' ? null : cur,
      rules: activeRules(),
      lang: I18n ? I18n.lang : 'zh',
    });
    try {
      await navigator.clipboard.writeText(text);
      setAiBanner('ok', mode === 'refine'
        ? L('✅ 修改提示词已复制！发给 DeepSeek / 任意 AI，把返回的 JSON 补丁粘到下方即可应用', '✅ Refine prompt copied! Send it to DeepSeek / any LLM and paste the JSON patch below.')
        : L('✅ 造新世界提示词已复制！发给 DeepSeek / 任意 AI，把返回的 JSON 粘到下方即可实时预览', '✅ Theme prompt copied! Send it to DeepSeek / any LLM and paste the JSON below to preview.'));
    } catch (_) {
      setAiBanner('err', L('⚠ 复制受限，请手动复制或检查浏览器剪贴板权限', '⚠ Clipboard blocked — please check browser clipboard permissions.'));
    }
  }

  function handleDsThemeReadyEvent(ev) {
    const d = ev?.data || {};
    let nextPack = null;
    if (d.isPatch && d.patch && cur) {
      const m = Kit.mergePartial(d.mode || dsPendingMode || 'refine', cur, d.patch, d.patch.roomIndex || 0);
      if (m.ok) nextPack = m.pack;
    } else if (d.pack) {
      const r = Kit.normalize(d.pack);
      if (r.ok) nextPack = r.pack;
    }
    if (!nextPack) return;

    const fromOurRun = Boolean(dsPendingSid && ev.sid === dsPendingSid);
    if (fromOurRun) {
      dsGotThemeForTurn = true;
      dsPendingSid = '';
    }
    if (opened || fromOurRun) {
      applyGeneratedPack(nextPack, L('你的 DS ', 'Your DS '), fromOurRun ? dsPendingMode : 'full');
      return;
    }
    const reg = Kit.register(nextPack, { persist: false });
    if (reg.ok && $('shareBar')) {
      const bar = $('shareBar');
      bar.hidden = false;
      bar.innerHTML = `<span>${L('🤖 你的 DS 刚做好了新主题：', '🤖 Your DS just crafted a new world: ')}<b>${esc(reg.pack.label)}</b></span>
        <div class="rp-row">
          <button id="dsTry" class="btn-ok">${L('▶ 立即预览', '▶ Preview')}</button>
          <button id="dsSave">${L('💾 保存到本地', '💾 Save')}</button>
          <button id="dsClose">${L('关闭', 'Close')}</button>
        </div>`;
      bar.querySelector('#dsTry').onclick = () => {
        cur = clone(reg.pack); cur.id = cur.id.replace(/^u_/, '');
        onApply(reg.id, true);
        bar.hidden = true;
      };
      bar.querySelector('#dsSave').onclick = () => {
        const s = Kit.register(reg.pack, { persist: true });
        if (s.ok) {
          saved = true; prevId = s.id;
          onRefresh(); onApply(s.id); bar.hidden = true;
          if (opened) { syncFootButtons(); renderBody(); }
        }
      };
      bar.querySelector('#dsClose').onclick = () => { bar.hidden = true; };
    }
  }

  // ==================================================================
  // 社区主题广场（本地内置社区库 + 按需增量同步云端广场 + 离线缓存）
  // ==================================================================
  const CLOUD_INDEX_KEY = 'dsh_pixel_world_cloud_gallery';
  const CLOUD_PACKS_KEY = 'dsh_pixel_world_cloud_packs';
  const bundledSlugs = new Set();
  let bundledThemes = [];

  function readCachedCloudIndex() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CLOUD_INDEX_KEY) || 'null');
      return Array.isArray(parsed?.themes) ? parsed.themes : [];
    } catch { return []; }
  }
  function writeCachedCloudIndex(themes) {
    try { localStorage.setItem(CLOUD_INDEX_KEY, JSON.stringify({ syncedAt: Date.now(), themes })); } catch (_) {}
  }
  function readCachedCloudPack(slug) {
    try {
      const map = JSON.parse(localStorage.getItem(CLOUD_PACKS_KEY) || '{}');
      return map && typeof map === 'object' ? map[slug] || null : null;
    } catch { return null; }
  }
  function writeCachedCloudPack(slug, pack) {
    try {
      const map = JSON.parse(localStorage.getItem(CLOUD_PACKS_KEY) || '{}') || {};
      delete map[slug];
      map[slug] = pack;
      const keys = Object.keys(map);
      while (keys.length > 25) delete map[keys.shift()];
      localStorage.setItem(CLOUD_PACKS_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function mergeGalleryLists(localList, remoteList) {
    const bySlug = new Map();
    for (const t of localList) {
      if (t && t.slug) bySlug.set(t.slug, { ...t, _isCloudNew: false });
    }
    for (const t of remoteList) {
      if (!t || !t.slug) continue;
      const isNew = bundledSlugs.size > 0 && !bundledSlugs.has(t.slug);
      bySlug.set(t.slug, { ...(bySlug.get(t.slug) || {}), ...t, _isCloudNew: isNew });
    }
    return [...bySlug.values()].sort((a, b) => Number(b._isCloudNew) - Number(a._isCloudNew));
  }

  async function ensureBundledGalleryLoaded() {
    if (bundledThemes.length || location.protocol === 'file:') return bundledThemes;
    try {
      const resp = await fetch('./community/index.json');
      if (resp.ok) {
        const data = await resp.json();
        bundledThemes = Array.isArray(data?.themes) ? data.themes : [];
        bundledThemes.forEach(t => { if (t?.slug) bundledSlugs.add(t.slug); });
      }
    } catch (_) {}
    return bundledThemes;
  }

  async function fetchRemoteIndex() {
    if (isLiveHost()) {
      const resp = await fetch('/pixel-world/community-sync', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-dsh-pixel-world': '1' },
        body: JSON.stringify({ action: 'index' }),
      });
      const data = await resp.json().catch(() => null);
      if (!resp.ok || !data?.ok || !Array.isArray(data.themes)) {
        throw new Error(data?.error || `HTTP ${resp.status}`);
      }
      return data.themes;
    }
    const resp = await fetch(`${PAGES_BASE}/community/index.json`, { cache: 'no-cache' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    return Array.isArray(data?.themes) ? data.themes : [];
  }

  async function fetchGallery(source = 'local') {
    galleryState.loading = true;
    galleryState.error = '';
    galleryState.source = source;
    if (tab === 'gallery') renderBody();
    try {
      await ensureBundledGalleryLoaded();
      if (source === 'online') {
        const remote = await fetchRemoteIndex();
        writeCachedCloudIndex(remote);
        galleryState.themes = mergeGalleryLists(bundledThemes, remote);
        const newCount = galleryState.themes.filter(t => t._isCloudNew).length;
        setStatus(L(
          `✅ 已同步云端广场（共 ${galleryState.themes.length} 款${newCount ? `，新增 ${newCount} 款 🆕` : ''}）`,
          `✅ Synced cloud gallery (${galleryState.themes.length} themes${newCount ? `, ${newCount} new 🆕` : ''})`
        ));
      } else {
        const cached = readCachedCloudIndex();
        galleryState.themes = mergeGalleryLists(bundledThemes, cached);
        if (!galleryState.themes.length && location.protocol === 'file:') {
          galleryState.error = L(
            '当前为本地 file:// 打开，可点「🔄 更新广场」拉取云端主题并自动离线缓存。',
            'Opened via file:// — click "🔄 Sync Cloud" to fetch & cache community themes.'
          );
        }
      }
    } catch (err) {
      const fallback = mergeGalleryLists(bundledThemes, readCachedCloudIndex());
      if (fallback.length) galleryState.themes = fallback;
      galleryState.error = fallback.length
        ? L(`云端同步暂不可用（${err?.message || '离线'}），已展示本地与离线缓存的 ${fallback.length} 款主题`, `Cloud sync offline (${err?.message || 'offline'}); showing ${fallback.length} cached/bundled themes`)
        : L(`加载失败：${err?.message || String(err)}`, `Failed to load: ${err?.message || String(err)}`);
    } finally {
      galleryState.loading = false;
      if (tab === 'gallery') renderBody();
    }
  }

  async function fetchCommunityPackBySlug(slug, source = galleryState.source) {
    const cleanSlug = String(slug || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (!cleanSlug) throw new Error('invalid slug');
    if (galleryPackCache.has(cleanSlug)) return clone(galleryPackCache.get(cleanSlug));

    if (source !== 'online' || bundledSlugs.has(cleanSlug)) {
      try {
        const localResp = await fetch(`./community/themes/${cleanSlug}.json`);
        if (localResp.ok) {
          const r = Kit.normalize(await localResp.json());
          if (r.ok) { galleryPackCache.set(cleanSlug, r.pack); return clone(r.pack); }
        }
      } catch (_) {}
    }

    const cached = readCachedCloudPack(cleanSlug);
    if (cached && source !== 'online') {
      const r = Kit.normalize(cached);
      if (r.ok) { galleryPackCache.set(cleanSlug, r.pack); return clone(r.pack); }
    }

    let rawPack = null;
    if (isLiveHost()) {
      const resp = await fetch('/pixel-world/community-sync', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-dsh-pixel-world': '1' },
        body: JSON.stringify({ action: 'pack', slug: cleanSlug }),
      });
      const data = await resp.json().catch(() => null);
      if (!resp.ok || !data?.ok || !data.pack) {
        if (cached) rawPack = cached;
        else throw new Error(data?.error || `Theme not found: ${cleanSlug}`);
      } else {
        rawPack = data.pack;
      }
    } else {
      const resp = await fetch(`${PAGES_BASE}/community/themes/${cleanSlug}.json`, { cache: 'no-cache' });
      if (!resp.ok) {
        if (cached) rawPack = cached;
        else throw new Error(`Theme not found: ${cleanSlug}`);
      } else {
        rawPack = await resp.json();
      }
    }
    const r = Kit.normalize(rawPack);
    if (!r.ok) throw new Error(r.errors.join('；'));
    galleryPackCache.set(cleanSlug, r.pack);
    if (!bundledSlugs.has(cleanSlug)) writeCachedCloudPack(cleanSlug, r.pack);
    return clone(r.pack);
  }

  async function loadCommunityPack(slug, { remix = false, install = false, source } = {}) {
    const pk = await fetchCommunityPackBySlug(slug, source || galleryState.source || 'local');
    if (install) {
      clearTimeout(previewTimer);
      const r = Kit.register(pk, { persist: true });
      if (r.ok) {
        saved = true; prevId = r.id;
        onRefresh(); onApply(r.id); setStatus(L(`✅ 已安装「${r.pack.label}」`, `✅ Installed "${r.pack.label}"`));
        if (opened) { syncFootButtons(); renderTabs(); renderBody(); }
      }
      return r;
    }
    if (remix) {
      pushUndo();
      cur = clone(pk);
      cur.id = Kit.genId();
      cur.label = (cur.label + L(' 改', ' Remix')).slice(0, 40);
      cur.basedOn = slug;
      cur.author = '';
      delete cur.authorUrl;
      dsSessionId = '';
      aiStatus = { state: 'ok', text: L(`🧬 已载入「${pk.label}」，直接输入想法让 DS 改造！`, `🧬 Loaded "${pk.label}" — describe your remix idea!`) };
      if (!opened) open(Art.getTheme()?.id, 'ai', { keepCur: true });
      else { tab = 'ai'; syncDockVisuals(); renderTabs(); renderBody(); }
      preview(true); saveDraft();
      return { ok: true, id: cur.id, pack: cur };
    }
    const r = Kit.register(pk, { persist: false });
    if (r.ok) {
      onRefresh(); onApply(r.id, true);
      const bar = $('shareBar');
      if (bar) {
        bar.hidden = false;
        bar.innerHTML = `<span>${L('🌐 试玩社区主题：', '🌐 Trying community theme: ')}<b>${esc(r.pack.label)}</b>${r.pack.author ? ` (${esc(r.pack.author)})` : ''}</span>
          <div class="rp-row"><button id="shInstall" class="btn-ok">${L('💾 安装', '💾 Install')}</button><button id="shRemix">${L('🧬 二创', '🧬 Remix')}</button><button id="shClose">${L('关闭', 'Close')}</button></div>`;
        bar.querySelector('#shInstall').onclick = () => {
          const s = Kit.register(r.pack, { persist: true });
          if (s.ok) {
            saved = true; prevId = s.id;
            onRefresh(); onApply(s.id); bar.hidden = true;
            if (opened) { syncFootButtons(); renderTabs(); renderBody(); }
          }
        };
        bar.querySelector('#shRemix').onclick = () => { bar.hidden = true; void loadCommunityPack(slug, { remix: true }); };
        bar.querySelector('#shClose').onclick = () => { bar.hidden = true; };
      }
    }
    return r;
  }

  function fmtTrashTime(ts) {
    const diff = Math.max(0, Math.floor((Date.now() - (Number(ts) || 0)) / 1000));
    if (diff < 60) return L('刚刚删除', 'Deleted just now');
    if (diff < 3600) return L(`${Math.floor(diff / 60)} 分钟前删除`, `Deleted ${Math.floor(diff / 60)}m ago`);
    if (diff < 86400) return L(`${Math.floor(diff / 3600)} 小时前删除`, `Deleted ${Math.floor(diff / 3600)}h ago`);
    const d = new Date(Number(ts) || Date.now());
    const pad = n => String(n).padStart(2, '0');
    return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function renderTabs() {
    const trashCount = Kit.getTrash ? Kit.getTrash().length : 0;
    const trashLabel = trashCount ? L(`🗑 回收站 (${trashCount})`, `🗑 Trash (${trashCount})`) : L('🗑 回收站', '🗑 Trash');
    $('stTabs').innerHTML = [['ai', L('🎨 AI 造世界', '🎨 AI Studio')], ['gallery', L('🌐 社区广场', '🌐 Gallery')], ['trash', trashLabel]]
      .map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-t="${k}">${l}</button>`).join('');
    $('stTabs').querySelectorAll('button').forEach(b => b.onclick = () => {
      tab = b.dataset.t;
      resetStudioDelArm();
      syncDockVisuals(); renderTabs(); renderBody();
      if (tab === 'gallery' && !galleryState.themes.length && !galleryState.loading) void fetchGallery('local');
    });
  }

  const sel = (opts, val, id) => `<select id="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === val ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;

  function renderBody() {
    const el = $('stBody');
    if (!el || !cur) return;
    syncFootButtons();

    if (tab === 'ai') {
      const live = isLiveHost();
      const busy = isBusy();
      const own = Object.values(Kit.userPacks);
      const trashCount = Kit.getTrash ? Kit.getTrash().length : 0;
      const mascotHint = cur.mascot?.name ? L(`当前吉祥物：${cur.mascot.name}`, `Mascot: ${cur.mascot.name}`) : L('左侧实时预览', 'Live preview on left');

      el.innerHTML = `
        <div class="st-cur" style="border-left-color:${esc(cur.accent || '#ffcc4d')}">
          <div class="st-cur-info">
            <input id="fLabel" class="st-inline title" value="${esc(cur.label || '')}" placeholder="${L('点击直接改主题名（如：🌙 深夜咖啡馆）', 'Click to edit theme title (e.g. 🌙 Midnight Cafe)')}" title="${L('点击直接编辑主题名', 'Edit theme title')}">
            <input id="fSummary" class="st-inline sub" value="${esc(cur.summary || '')}" placeholder="${L(`点这里写一句话简介（${mascotHint}）`, `One-line summary (${mascotHint})`)}" title="${L('点击直接编辑简介', 'Edit summary')}">
            <button type="button" id="aiCopyId" class="st-id" title="${L('自动生成的全局唯一分享编号（点此复制）', 'Unique shareable ID (click to copy)')}">${L('编号', 'ID')} #${esc(cur.id)}</button>
          </div>
          <div class="rp-row" style="flex:none">
            <button type="button" id="aiRename" class="st-chip" title="${L('直接改主题名与简介', 'Rename theme')}">✏️</button>
            ${dsSessionId ? `<button type="button" id="aiOpenDs" class="st-chip" title="${L('切到正在为你造世界的 DS 对话', 'Open the DS session crafting this theme')}">${L('↗ 看 DS 对话', '↗ View DS')}</button>` : ''}
            ${undoStack.length ? `<button type="button" id="aiUndo" class="st-chip">${L('⏪ 撤销', '⏪ Undo')}</button>` : ''}
          </div>
        </div>

        <div class="st-label-row">
          <span>${live ? L('直接交给你的 DS 生成与改造（免配 Key）', 'Crafted directly by your DSH model (zero API key setup)') : L('输入创意，复制提示词发给 AI 再粘回', 'Enter an idea, copy prompt to any AI & paste JSON back')}</span>
          <button type="button" id="aiRandom" class="st-chip">${L('🎲 换个灵感', '🎲 Inspire Me')}</button>
        </div>
        <textarea id="aiInput" rows="3" placeholder="${L('描述你想住进去的世界，或直接说想怎么改…&#10;例如：暴雨夜的赛博重庆火锅店 / 把小狐狸换成柴犬，再暗一点', 'Describe the pixel world you want to build or refine…&#10;e.g. Rainy cyberpunk ramen alley / swap mascot to Shiba Inu')} ">${esc(inputText)}</textarea>

        ${live ? `
          <div class="st-actions">
            <button id="aiGenBtn" class="btn-ok" ${busy ? 'disabled' : ''}>${busy ? L('⏳ DS 创作中…', '⏳ Crafting…') : L('✨ 让 DS 造新世界', '✨ Create New World')}</button>
            ${busy
              ? `<button id="aiCancelBtn" class="btn-bad">${L('🛑 取消', '🛑 Cancel')}</button>`
              : `<button id="aiRefineBtn" class="btn-ask">${L('🔧 让 DS 接着改', '🔧 Refine Current')}</button>`}
          </div>
          <div id="aiStatus" class="st-status" hidden></div>
          <div class="st-chips">
            <button type="button" class="st-chip" data-quick="palette" ${busy ? 'disabled' : ''}>${L('🎨 换配色', '🎨 Palette')}</button>
            <button type="button" class="st-chip" data-quick="quips" ${busy ? 'disabled' : ''}>${L('💬 换台词', '💬 Quips')}</button>
            <button type="button" class="st-chip" data-quick="character" ${busy ? 'disabled' : ''}>${L('🐾 换角色/吉祥物', '🐾 Outfit/Mascot')}</button>
          </div>
        ` : `
          <div class="st-actions">
            <button id="aiCopyBtn" class="btn-ok">${L('📋 复制造新世界提示词', '📋 Copy New-World Prompt')}</button>
            <button id="aiCopyRefineBtn" class="btn-ask">${L('🔧 复制修改提示词', '🔧 Copy Refine Prompt')}</button>
          </div>
          <div id="aiStatus" class="st-status" hidden></div>
          <div id="webPasteBox" style="margin-top:6px">
            <textarea id="aiPaste" rows="4" placeholder='${L('把 DeepSeek / 任意大模型返回的 JSON（完整主题或增量补丁，也支持 #pack= 链接）粘贴到这里…', 'Paste JSON (full theme pack, patch, or #pack= share link) from DeepSeek / any LLM here…')}'>${esc(pasteText)}</textarea>
            <div class="rp-row" style="margin-top:5px">
              <button id="aiImport" class="btn-ok" style="flex:1">${L('✨ 导入并实时预览', '✨ Import & Live Preview')}</button>
              ${pasteText ? `<button type="button" id="aiPasteClear">${L('清空', 'Clear')}</button>` : ''}
            </div>
          </div>
        `}

        <details class="st-more">
          <summary>${L(`更多（风格偏好 · 署名 · 导入导出${live ? ' · 粘贴 JSON' : ''}）`, `More (Style Rules · Author · JSON Import/Export${live ? ' · Paste' : ''})`)}</summary>
          <div class="st-grid">
            <label>${L('氛围', 'Mood')} ${sel([['', L('AI 自动', 'Auto')], ['cozy', L('🌙 暖灯', '🌙 Cozy')], ['bright', L('☀️ 明亮', '☀️ Bright')], ['cyber', L('⚡ 赛博', '⚡ Cyber')], ['guofeng', L('🏮 国风', '🏮 Eastern')], ['winter', L('❄️ 冬雪', '❄️ Winter')]], rules.mood, 'rMood')}</label>
            <label>${L('画风', 'Sprite')} ${sel([['', L('AI 自动', 'Auto')], ['normal', L('👾 像素人', '👾 16-bit')], ['cutout', L('✂️ 剪纸', '✂️ Cutout')]], rules.shape, 'rShape')}</label>
            <label>BGM ${sel([['', L('AI 自动', 'Auto')], ['lofi', 'Lo-Fi'], ['chiptune', '8-bit'], ['jazz', L('爵士', 'Jazz')], ['pentatonic', L('五声', 'Pentatonic')], ['synth', L('合成器', 'Synth')]], rules.bgm, 'rBgm')}</label>
          </div>
          <div class="rp-row" style="margin-top:6px">
            <input id="fAuthor" value="${esc(cur.author || '')}" placeholder="${L('创作者署名（可选）', 'Author handle (optional)')}" style="flex:1;min-width:110px">
            <button type="button" id="jDl">${L('⬇ 导出', '⬇ Export')}</button>
            <label class="btn-file">${L('⬆ 导入', '⬆ Import')}<input id="jUp" type="file" accept=".json,application/json" hidden></label>
          </div>
          ${live ? `
            <div class="rp-row" style="margin-top:6px">
              <button type="button" id="aiCopyLive" style="flex:1">${L('📋 复制提示词', '📋 Copy Prompt')}</button>
              <button type="button" id="aiImportLive" class="btn-ok">${L('✨ 粘贴 JSON 导入', '✨ Import JSON')}</button>
              ${pasteText ? `<button type="button" id="aiPasteClearLive">${L('清空', 'Clear')}</button>` : ''}
            </div>
            <textarea id="aiPasteLive" rows="3" style="margin-top:5px" placeholder="${L('如需手动粘贴外部大模型 JSON 放这里…', 'Paste external LLM JSON here…')}">${esc(pasteText)}</textarea>
          ` : ''}
        </details>

        ${own.length ? `<div class="st-saved">
          <div class="st-saved-head"><span>${L(`已保存的自定义主题（${own.length}）`, `Saved Custom Themes (${own.length})`)}</span><span>${L('点名称载入 · 点 🗑 删除', 'Click to load · 🗑 to delete')}</span></div>
          <div class="st-list">${own.map(p => {
            const armed = armedDelUid === `list:${p.id}`;
            return `<span><button type="button" data-ed="${esc(p.id)}" style="padding:2px 5px">${esc(p.label)}</button><button type="button" class="btn-bad" data-del="${esc(p.id)}" title="${armed ? L('再点一次确认删除', 'Click again to confirm') : L('删除该自定义主题', 'Move to Recycle Bin')}" style="padding:2px 5px">${armed ? L('确认?', 'OK?') : '🗑'}</button></span>`;
          }).join('')}</div>
        </div>` : ''}

        ${trashCount ? `<div class="st-saved">
          <div class="st-saved-head"><span>${L(`🗑 回收站中有 ${trashCount} 个已删主题可恢复`, `🗑 ${trashCount} theme(s) in Recycle Bin`)}</span><button type="button" id="stOpenTrash" class="st-chip">${L('打开回收站', 'Open Trash')}</button></div>
        </div>` : ''}`;

      const labelEl = el.querySelector('#fLabel');
      const summaryEl = el.querySelector('#fSummary');
      const idEl = el.querySelector('#aiCopyId');
      labelEl.oninput = () => { cur.label = labelEl.value.slice(0, 40); preview(); saveDraft(); };
      summaryEl.oninput = () => { cur.summary = summaryEl.value.slice(0, 120); saveDraft(); };
      el.querySelector('#aiRename').onclick = () => { labelEl.focus(); labelEl.select(); };
      idEl.onclick = async () => {
        try { await navigator.clipboard.writeText(cur.id); } catch (_) {}
        setStatus(L(`📋 已复制主题编号：${cur.id}`, `📋 Copied theme ID: ${cur.id}`));
      };

      const inputEl = el.querySelector('#aiInput');
      inputEl.value = inputText;
      inputEl.oninput = () => { inputText = inputEl.value; };
      inputEl.onkeydown = e => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && live) {
          e.preventDefault();
          void executeAi(dsSessionId ? 'refine' : 'full');
        }
      };
      if (aiStatus.text) setAiBanner(aiStatus.state, aiStatus.text);

      el.querySelector('#aiRandom').onclick = () => {
        const pick = pickRandomIdea();
        const en = I18n && I18n.isEn();
        cur.id = Kit.genId();
        cur.label = en ? (pick.enLabel || pick.label) : pick.label;
        cur.summary = en ? (pick.enSummary || pick.summary) : pick.summary;
        cur.tags = [...pick.tags];
        cur.accent = pick.accent;
        inputText = en ? (pick.enIdea || pick.idea) : pick.idea;
        labelEl.value = cur.label;
        summaryEl.value = cur.summary;
        idEl.textContent = `${L('编号', 'ID')} #${cur.id}`;
        inputEl.value = inputText;
        const cardEl = el.querySelector('.st-cur');
        if (cardEl) cardEl.style.borderLeftColor = cur.accent;
        syncFootButtons();
        preview();
        saveDraft();
        inputEl.focus();
      };
      const undoBtn = el.querySelector('#aiUndo');
      if (undoBtn) undoBtn.onclick = undoLast;
      const openDsBtn = el.querySelector('#aiOpenDs');
      if (openDsBtn) openDsBtn.onclick = () => Sim?.jumpToSession?.(dsSessionId);

      if (live) {
        el.querySelector('#aiGenBtn').onclick = () => void executeAi('full');
        const refineBtn = el.querySelector('#aiRefineBtn');
        if (refineBtn) refineBtn.onclick = () => void executeAi('refine');
        const cancelBtn = el.querySelector('#aiCancelBtn');
        if (cancelBtn) cancelBtn.onclick = () => {
          cancelActiveWork();
          aiStatus = { state: '', text: L('🛑 已取消本次生成', '🛑 Generation canceled') };
          renderBody();
        };
        el.querySelectorAll('[data-quick]').forEach(b => b.onclick = () => void executeAi(b.dataset.quick));
        el.querySelector('#aiCopyLive').onclick = () => void copyPromptToClipboard('full');
        const pasteLiveEl = el.querySelector('#aiPasteLive');
        pasteLiveEl.oninput = () => { pasteText = pasteLiveEl.value; };
        el.querySelector('#aiImportLive').onclick = () => void importPastedJson(pasteLiveEl.value);
        const clearLiveBtn = el.querySelector('#aiPasteClearLive');
        if (clearLiveBtn) clearLiveBtn.onclick = () => { pasteText = ''; renderBody(); };
      } else {
        el.querySelector('#aiCopyBtn').onclick = () => void copyPromptToClipboard('full');
        el.querySelector('#aiCopyRefineBtn').onclick = () => void copyPromptToClipboard('refine');
        const pasteEl = el.querySelector('#aiPaste');
        pasteEl.oninput = () => { pasteText = pasteEl.value; };
        el.querySelector('#aiImport').onclick = () => void importPastedJson(pasteEl.value);
        const clearBtn = el.querySelector('#aiPasteClear');
        if (clearBtn) clearBtn.onclick = () => { pasteText = ''; renderBody(); };
      }

      el.querySelector('#rMood').onchange = e => { rules.mood = e.target.value; };
      el.querySelector('#rShape').onchange = e => { rules.shape = e.target.value; };
      el.querySelector('#rBgm').onchange = e => { rules.bgm = e.target.value; };
      el.querySelector('#fAuthor').oninput = e => { cur.author = e.target.value.slice(0, 40); saveDraft(); };
      el.querySelector('#jDl').onclick = () => {
        const blob = new Blob([JSON.stringify(Kit.exportable(cur), null, 2)], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
        a.download = `pixel-world-theme-${cur.id || 'custom'}.json`; a.click();
      };
      el.querySelector('#jUp').onchange = async e => {
        const f = e.target.files[0]; if (!f) return;
        await importPastedJson(await f.text());
      };
      el.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => {
        pushUndo();
        cur = clone(Kit.userPacks[b.dataset.ed]); cur.id = cur.id.replace(/^u_/, '');
        dsSessionId = '';
        aiStatus = { state: 'ok', text: L(`📂 已载入「${cur.label}」，可直接让 DS 继续改造`, `📂 Loaded "${cur.label}" for editing`) };
        preview(true); renderBody();
      });
      el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
        const uid = b.dataset.del, lbl = Kit.userPacks[uid]?.label || uid.replace(/^u_/, '');
        armConfirm(`list:${uid}`, L(`⚠ 再点一次「确认?」将把「${lbl}」移入回收站（4 秒内有效）`, `⚠ Click again within 4s to move "${lbl}" to Recycle Bin`),
          () => { if (opened && tab === 'ai') renderBody(); },
          () => deleteUserTheme(uid, { verb: L('删除', 'Deleted') }));
      });
      const openTrashBtn = el.querySelector('#stOpenTrash');
      if (openTrashBtn) openTrashBtn.onclick = () => {
        tab = 'trash';
        resetStudioDelArm();
        syncDockVisuals(); renderTabs(); renderBody();
      };
    } else if (tab === 'gallery') {
      const live = isLiveHost();
      const allTags = [...new Set(galleryState.themes.flatMap(t => Array.isArray(t.tags) ? t.tags : []))];
      const q = galleryState.query.trim().toLowerCase().replace(/^#/, '');
      const filtered = galleryState.themes.filter(t => {
        if (galleryState.tag && !(t.tags || []).includes(galleryState.tag)) return false;
        if (!q) return true;
        return [t.slug, t.id, t.label, t.summary, t.author, ...(t.tags || [])].some(x => String(x || '').toLowerCase().includes(q));
      });
      el.innerHTML = `
        <div class="rp-row" style="margin-bottom:6px">
          <input id="galSearch" value="${esc(galleryState.query)}" placeholder="${L('搜索主题 / 编号 / 标签 / 作者…', 'Search themes / ID / tags / author…')}" style="flex:1;min-width:130px">
          <button id="galSync" title="${L('按需增量同步线上社区最新主题并自动缓存到本地', 'Incrementally sync latest cloud community themes & cache offline')}">${L('🔄 更新广场', '🔄 Sync Cloud')}</button>
        </div>
        <div class="st-chips">
          <button type="button" class="st-chip ${!galleryState.tag ? 'on' : ''}" data-gtag="">${L('全部', 'All')} (${galleryState.themes.length})</button>
          ${allTags.map(tg => `<button type="button" class="st-chip ${galleryState.tag === tg ? 'on' : ''}" data-gtag="${esc(tg)}">#${esc(tg)}</button>`).join('')}
        </div>
        ${galleryState.loading ? `<div class="st-status busy">${L('⏳ 加载社区广场…', '⏳ Loading community gallery…')}<div class="st-bar"><i></i></div></div>` : ''}
        ${galleryState.error ? `<div class="st-status err">${esc(galleryState.error)}</div>` : ''}
        <div class="st-gallery">
          ${filtered.map(t => {
            const instKey = findInstalledKey(t);
            return `
            <div class="st-card" style="border-top-color:${esc(t.accent || '#ffcc4d')}">
              <div class="st-card-top">
                <b>${esc(t.label)}${t._isCloudNew ? ` <span class="badge run" title="${L('云端广场新增主题（已离线缓存）', 'New cloud community theme (cached offline)')}">🆕</span>` : ''}</b>
                <button type="button" class="st-id" data-glink="${esc(t.slug)}" title="${L('点击复制短链', 'Copy ?theme= link')}">#${esc(t.slug)}</button>
              </div>
              <div class="st-card-meta">
                ${t.authorUrl ? `<a href="${esc(t.authorUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--cool)">${esc(t.author || L('匿名', 'Anonymous'))}</a>` : esc(t.author || L('社区共创', 'Community'))}
                ${t.basedOn ? ` · 🧬 ${L('二创自', 'Remix of')} <code>${esc(t.basedOn)}</code>` : ''}
              </div>
              ${t.summary ? `<p class="st-card-sum">${esc(t.summary)}</p>` : ''}
              ${t.tags?.length ? `<div class="st-tags">${t.tags.map(x => `<span>#${esc(x)}</span>`).join('')}</div>` : ''}
              <div class="rp-row">
                <button class="btn-ok" data-gtry="${esc(t.slug)}">${L('▶ 试玩', '▶ Try')}</button>
                <button data-gremix="${esc(t.slug)}">${L('🧬 AI 二创', '🧬 Remix')}</button>
                ${instKey
                  ? `<button class="btn-bad" data-guninst="${esc(instKey)}" title="${L('卸载并移入回收站（可随时恢复）', 'Uninstall to Recycle Bin')}">${L('🗑 卸载', '🗑 Uninstall')}</button>`
                  : `<button data-ginst="${esc(t.slug)}">${L('💾 安装', '💾 Install')}</button>`}
                <button data-glink="${esc(t.slug)}">🔗</button>
              </div>
            </div>`;
          }).join('') || (!galleryState.loading ? `<p class="mute">${L('暂无匹配主题，点底部「📤 投稿」分享你的作品！', 'No matching themes — click "📤 Submit" below to share yours!')}</p>` : '')}
        </div>`;

      el.querySelector('#galSearch').oninput = e => { galleryState.query = e.target.value; renderBody(); };
      el.querySelector('#galSync').onclick = () => void fetchGallery('online');
      el.querySelectorAll('[data-gtag]').forEach(b => b.onclick = () => { galleryState.tag = b.dataset.gtag; renderBody(); });
      el.querySelectorAll('[data-gtry]').forEach(b => b.onclick = async () => {
        try { await loadCommunityPack(b.dataset.gtry, { remix: false }); setStatus(L(`▶ 试玩「${b.dataset.gtry}」`, `▶ Trying "${b.dataset.gtry}"`)); }
        catch (err) { setStatus('❌ ' + (err?.message || String(err)), true); }
      });
      el.querySelectorAll('[data-gremix]').forEach(b => b.onclick = async () => {
        try { await loadCommunityPack(b.dataset.gremix, { remix: true }); }
        catch (err) { setStatus('❌ ' + (err?.message || String(err)), true); }
      });
      el.querySelectorAll('[data-ginst]').forEach(b => b.onclick = async () => {
        try { await loadCommunityPack(b.dataset.ginst, { install: true }); }
        catch (err) { setStatus('❌ ' + (err?.message || String(err)), true); }
      });
      el.querySelectorAll('[data-guninst]').forEach(b => b.onclick = () => {
        deleteUserTheme(b.dataset.guninst, { verb: L('卸载', 'Uninstalled') });
      });
      el.querySelectorAll('[data-glink]').forEach(b => b.onclick = async () => {
        const slug = b.dataset.glink;
        const base = live || location.protocol === 'file:' ? `${PAGES_BASE}/` : location.href.split('#')[0].split('?')[0];
        const link = `${base}?theme=${encodeURIComponent(slug)}`;
        try { await navigator.clipboard.writeText(link); } catch (_) {}
        setStatus(L(`🔗 已复制短链：${link}`, `🔗 Copied link: ${link}`));
      });
    } else if (tab === 'trash') {
      const items = Kit.getTrash ? Kit.getTrash() : [];
      const armedEmpty = armedDelUid === 'trash:empty';
      el.innerHTML = `
        <div class="st-saved-head" style="margin-bottom:8px">
          <span>${L(`已删除的自定义 / 社区主题（${items.length}）`, `Deleted Custom / Community Themes (${items.length})`)}</span>
          ${items.length ? `<span class="rp-row">
            <button type="button" id="trRestoreAll" class="btn-ok" style="padding:3px 7px">${L('↩ 全部恢复', '↩ Restore All')}</button>
            <button type="button" id="trEmpty" class="btn-bad" style="padding:3px 7px">${armedEmpty ? L('确认清空?', 'Confirm?') : L('🔥 清空', '🔥 Empty')}</button>
          </span>` : ''}
        </div>
        ${items.length ? `<div class="st-gallery">
          ${items.map(it => {
            const pk = it.pack || {};
            const shortId = String(it.id || '').replace(/^u_/, '');
            const armedPurge = armedDelUid === `purge:${it.id}`;
            return `
            <div class="st-card" style="border-top-color:${esc(pk.accent || '#ffcc4d')}">
              <div class="st-card-top">
                <b>${esc(pk.label || shortId)}</b>
                <span class="st-id">#${esc(shortId)}</span>
              </div>
              <div class="st-card-meta">${esc(fmtTrashTime(it.deletedAt))}${pk.author ? ` · ${esc(pk.author)}` : ''}</div>
              ${pk.summary ? `<p class="st-card-sum">${esc(pk.summary)}</p>` : ''}
              ${pk.tags?.length ? `<div class="st-tags">${pk.tags.map(x => `<span>#${esc(x)}</span>`).join('')}</div>` : ''}
              <div class="rp-row">
                <button type="button" class="btn-ok" data-tr-restore="${esc(it.id)}">${L('↩ 恢复并使用', '↩ Restore & Use')}</button>
                <button type="button" class="btn-bad" data-tr-purge="${esc(it.id)}">${armedPurge ? L('确认彻底删除?', 'Confirm Purge?') : L('✕ 彻底删除', '✕ Purge')}</button>
              </div>
            </div>`;
          }).join('')}
        </div>` : `<div class="st-status">
          <div><b>${L('🗑 回收站为空', '🗑 Recycle Bin is Empty')}</b></div>
          <div class="mute" style="margin-top:4px">${L('删除的自制或社区主题会暂存在这里（最多保留 30 个），随时可一键恢复或彻底清空。<br>系统初始化自带的 13 套像素世界受保护，不可删除。', 'Deleted custom/community themes stay here (up to 30) so you can restore them anytime.<br>All 13 built-in pixel worlds are protected and cannot be deleted.')}</div>
        </div>`}`;

      const restoreAllBtn = el.querySelector('#trRestoreAll');
      if (restoreAllBtn) restoreAllBtn.onclick = () => {
        resetStudioDelArm();
        const restored = Kit.restoreAllTrash ? Kit.restoreAllTrash() : [];
        onRefresh();
        if (restored.length) {
          saved = true; prevId = restored[0].id;
          onApply(restored[0].id);
        }
        renderTabs(); renderBody();
        setStatus(L(`↩ 已恢复全部 ${restored.length} 个主题`, `↩ Restored all ${restored.length} theme(s)`));
      };
      const emptyBtn = el.querySelector('#trEmpty');
      if (emptyBtn) emptyBtn.onclick = () => armConfirm(
        'trash:empty', L('⚠ 再点一次「确认清空?」将永久清空回收站（无法恢复，4 秒内有效）', '⚠ Click again within 4s to permanently empty Recycle Bin'),
        () => { if (opened && tab === 'trash') renderBody(); },
        () => { resetStudioDelArm(); const n = Kit.emptyTrash ? Kit.emptyTrash() : 0; renderTabs(); renderBody(); setStatus(L(`🔥 已彻底清空回收站（共 ${n} 个主题）`, `🔥 Emptied Recycle Bin (${n} themes)`)); },
      );
      el.querySelectorAll('[data-tr-restore]').forEach(b => b.onclick = () => {
        resetStudioDelArm();
        const r = Kit.restoreTrash ? Kit.restoreTrash(b.dataset.trRestore) : null;
        if (r && r.ok) { saved = true; prevId = r.id; onRefresh(); onApply(r.id); renderTabs(); renderBody(); setStatus(L(`↩ 已从回收站恢复「${r.pack.label}」`, `↩ Restored "${r.pack.label}"`)); }
      });
      el.querySelectorAll('[data-tr-purge]').forEach(b => b.onclick = () => {
        const uid = b.dataset.trPurge;
        armConfirm(`purge:${uid}`, L('⚠ 再点一次「确认彻底删除?」将永久移除该主题（无法恢复，4 秒内有效）', '⚠ Click again within 4s to permanently delete this theme'),
          () => { if (opened && tab === 'trash') renderBody(); },
          () => { resetStudioDelArm(); if (Kit.purgeTrash) Kit.purgeTrash(uid); renderTabs(); renderBody(); setStatus(L('🔥 已彻底删除该主题', '🔥 Theme permanently deleted')); });
      });
    }
  }

  async function importPastedJson(raw) {
    pasteText = String(raw ?? '');
    const text = pasteText.trim();
    const packMatch = text.match(/(?:^|[#?&])pack=([A-Za-z0-9_-]{16,})/);
    let source = text;
    if (packMatch && !text.startsWith('{')) {
      try { source = await Kit.decode(packMatch[1]); }
      catch (e) { setAiBanner('err', L('❌ 分享包解析失败：', '❌ Share pack decode failed: ') + (e?.message || String(e))); return; }
    }
    const parsedObj = typeof source === 'string' ? Kit.extractJsonObject(source) : source;
    if (parsedObj && cur && parsedObj.pixelWorldPatch === true) {
      const m = typeof parsedObj.mode === 'string' ? parsedObj.mode : 'refine';
      const merged = Kit.mergePartial(m, cur, parsedObj, parsedObj.roomIndex);
      if (!merged.ok) { setAiBanner('err', '❌ ' + merged.errors.join('；')); return; }
      applyGeneratedPack(merged.pack, L('AI 补丁', 'AI Patch'), m);
      return;
    }
    const r = Kit.normalize(parsedObj || source);
    if (!r.ok) { setAiBanner('err', '❌ ' + r.errors.join('；')); return; }
    applyGeneratedPack(r.pack, L('导入', 'Imported '), 'full');
  }

  async function checkShareHash() {
    const m = location.hash.match(/pack=([A-Za-z0-9_-]+)/);
    if (!m) return null;
    try {
      const pk = await Kit.decode(m[1]);
      const r = Kit.register(pk, { persist: false });
      if (r.ok) {
        $('shareBar').hidden = false;
        $('shareBar').innerHTML = `<span>${L('🎁 预览分享主题：', '🎁 Previewing shared theme: ')}<b>${esc(r.pack.label)}</b>${r.pack.author ? ` (${esc(r.pack.author)})` : ''}</span>
          <div class="rp-row"><button id="shSave" class="btn-ok">${L('保存', 'Save')}</button><button id="shEdit">${L('🧬 AI 二创', '🧬 Remix')}</button><button id="shClose">${L('关闭', 'Close')}</button></div>`;
        $('shSave').onclick = () => {
          const s = Kit.register(pk, { persist: true });
          if (s.ok) { saved = true; prevId = s.id; onRefresh(); onApply(s.id); $('shareBar').hidden = true; if (opened) { syncFootButtons(); renderTabs(); renderBody(); } }
        };
        $('shEdit').onclick = () => {
          $('shareBar').hidden = true; pushUndo();
          cur = clone(r.pack); cur.basedOn = cur.id.replace(/^u_/, ''); cur.id = Kit.genId(); cur.author = ''; delete cur.authorUrl;
          aiStatus = { state: 'ok', text: L(`🧬 已载入「${r.pack.label}」，直接输入想法让 DS 改造！`, `🧬 Loaded "${r.pack.label}" — describe your remix idea!`) };
          open(r.id, 'ai', { keepCur: true });
        };
        $('shClose').onclick = () => { $('shareBar').hidden = true; };
        return r.id;
      }
    } catch (e) { console.warn('share decode failed:', e); }
    return null;
  }

  function init(refreshFn, applyFn) {
    onRefresh = refreshFn; onApply = applyFn;

    window.addEventListener('message', ev => {
      if (location.origin && location.origin !== 'null' && ev.origin !== location.origin) return;
      const d = ev.data;
      if (!d || typeof d !== 'object' || typeof d.type !== 'string') return;
      if (d.type === 'pixel-world/ds-theme-sid' && typeof d.sid === 'string' && d.sid) {
        if (pendingHostReqs.has(d.reqId)) { dsSessionId = d.sid; dsPendingSid = d.sid; }
      } else if (d.type === 'pixel-world/ds-theme-started') {
        const pending = pendingHostReqs.get(d.reqId);
        if (pending) { pendingHostReqs.delete(d.reqId); pending.resolve(d.sid); }
      } else if (d.type === 'pixel-world/ds-theme-error') {
        const pending = pendingHostReqs.get(d.reqId);
        if (pending) { pendingHostReqs.delete(d.reqId); pending.reject(new Error(d.error || 'ds-dispatch-failed')); }
      }
    });

    if (Sim && typeof Sim.onEvent === 'function') {
      Sim.onEvent(ev => {
        if (ev.kind === 'dsh/theme-ready') handleDsThemeReadyEvent(ev);
        else if (ev.kind === 'turn/end' && dsPendingSid && ev.sid === dsPendingSid && !dsGotThemeForTurn) {
          dsPendingSid = '';
          aiStatus = { state: 'err', text: L('⚠ 你的 DS 本轮回复未输出合法主题 JSON，点「↗ 看 DS 对话」查看或点「🔧 让 DS 接着改」让它补全', '⚠ Your DS reply did not include valid theme JSON — click "↗ View DS" or "🔧 Refine Current"') };
          if (opened && tab === 'ai') renderBody();
        }
      });
    }

    if ($('btnStudio')) $('btnStudio').onclick = () => (opened && tab !== 'gallery') ? close() : open(Art.getTheme().id, 'ai');
    if ($('btnGallery')) $('btnGallery').onclick = () => (opened && tab === 'gallery') ? close() : open(Art.getTheme().id, 'gallery');
    if ($('closeStudio')) $('closeStudio').onclick = close;
    if ($('stDelete')) $('stDelete').onclick = () => {
      const uid = currentSavedUid();
      if (uid) armConfirm(`foot:${uid}`, L(`⚠ 再点一次「确认删除?」将把「${cur?.label || uid}」移入回收站（4 秒内有效）`, `⚠ Click again within 4s to move "${cur?.label || uid}" to Recycle Bin`),
        syncFootButtons, () => deleteUserTheme(uid, { verb: L('删除', 'Deleted') }));
    };
    if ($('stSubmit')) $('stSubmit').onclick = () => void openSubmitToCommunity();
    if ($('stSave')) $('stSave').onclick = saveCurrent;
    if ($('stShare')) $('stShare').onclick = async () => {
      if (!cur) return;
      const code = await Kit.encode(pruneEmptyForShare(Kit.exportable(cur)));
      const base = isLiveHost() || location.protocol === 'file:' ? `${PAGES_BASE}/` : location.href.split('#')[0].split('?')[0];
      const url = `${base}#pack=${code}`;
      try { await navigator.clipboard.writeText(url); } catch (_) {}
      setStatus(L(`🔗 分享链接已复制（${url.length} 字符）`, `🔗 Share URL copied (${url.length} chars)`));
    };
    if (I18n && I18n.onChange) {
      I18n.onChange(() => {
        if (opened) { syncDockVisuals(); renderDraftBar(); renderTabs(); renderBody(); }
      });
    }
  }

  return {
    init,
    open,
    close,
    isOpen: () => opened,
    onThemeDeleted,
    refresh: () => { if (opened) { syncFootButtons(); renderTabs(); renderBody(); } },
    checkShareHash,
    fetchGallery,
    fetchCommunityPackBySlug,
    loadCommunityPack,
    buildSubmitUrl,
  };
})();
