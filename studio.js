'use strict';
// ✨ 极简 AI 像素主题工坊（零手动配置 · 零额外 Key · 直接交给用户自己的 DS 生成与多轮改造 + 社区广场）
window.PixelStudio = (() => {
  const Art = window.PixelArt, Kit = window.PixelThemeKit, Sim = window.PixelSim;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clone = o => JSON.parse(JSON.stringify(o));

  const DRAFT_KEY = 'dsh_pixel_world_studio_draft';
  const REPO_URL = 'https://github.com/mark-qtech/dsh-pixel-world';
  const PAGES_BASE = 'https://mark-qtech.github.io/dsh-pixel-world';

  const IDEA_POOL = [
    { id: 'midnight_dev_office', label: '🏢 深夜大厂格子间', summary: '茶水间冰美式、白板需求评审、会议室与楼顶天台吹风', tags: ['职场', '深夜', '治愈'], accent: '#4cc9f0', idea: '深夜大厂程序员格子间：茶水间冰美式、白板需求评审、会议室与楼顶天台吹风' },
    { id: 'boba_lemon_shop', label: '🧋 爆单手打奶茶店', summary: '点单台、摇茶吧台、煮珍珠大锅、外卖架与露天卡座', tags: ['美食', '日常', '治愈'], accent: '#ff9f43', idea: '手打柠檬茶与波霸奶茶店：点单台、摇茶吧台、煮珍珠大锅、外卖架与露天卡座' },
    { id: 'corner_cat_cafe', label: '🐱 温暖街角猫咖', summary: '猫爬架、毛线球仓库、手冲咖啡吧台与晒太阳飘窗', tags: ['萌宠', '治愈', '咖啡'], accent: '#ffb703', idea: '温暖治愈街角猫咖：猫爬架、毛线球仓库、手冲咖啡吧台与晒太阳飘窗' },
    { id: 'cyber_chongqing', label: '🍲 赛博重庆夜市', summary: '暴雨夜轻轨穿楼、九宫格火锅摊、义体修理铺与江边天台', tags: ['赛博', '国风', '夜景'], accent: '#ff2e88', idea: '暴雨夜的赛博重庆夜市：轻轨穿楼、九宫格火锅摊、义体修理铺与江边天台' },
    { id: 'pixel_er_hospital', label: '🏥 复古像素急诊科', summary: '分诊台、化验室、CT 扫描核、手术工具间与楼顶花园', tags: ['医疗', '复古', '日常'], accent: '#38d9a9', idea: '复古像素医院急诊科：分诊台、化验室、CT 扫描核、手术工具间与楼顶花园' },
    { id: 'finals_library', label: '📚 期末通宵图书馆', summary: '刷卡闸机、占座书山、咖啡续命角、打印店与清晨林荫道', tags: ['校园', '深夜', '青春'], accent: '#74c0fc', idea: '大学期末周通宵图书馆：刷卡闸机、占座书山、咖啡续命角、打印店与清晨林荫道' },
    { id: 'deep_sub_lab', label: '🤿 深海复古潜艇站', summary: '声呐舱、深海样本库、推进核心、机械臂维修室与观鲸甲板', tags: ['科幻', '深海', '复古'], accent: '#00d2d3', idea: '深海复古潜艇科研站：声呐舱、深海样本库、推进核心、机械臂维修室与观鲸甲板' },
    { id: 'cloud_balloon_post', label: '🎈 云端热气球邮局', summary: '挂号信收发台、分拣风箱、蒸汽导航仪与日落云海甲板', tags: ['奇幻', '蒸汽', '治愈'], accent: '#ff7b54', idea: '云端热气球空中邮局：挂号信收发台、分拣风箱、蒸汽导航仪与日落云海甲板' },
    { id: 'showa_ramen_alley', label: '🍜 昭和深夜拉面屋', summary: '木质拉门、熬汤大锅、红灯笼吧台、霓虹小巷与海边月台', tags: ['复古', '美食', '深夜'], accent: '#ff6b6b', idea: '昭和深夜电车拉面屋：木质拉门、熬汤大锅、红灯笼吧台、霓虹小巷与海边月台' },
    { id: 'snow_onsen_inn', label: '♨️ 雪山温泉木屋', summary: '暖炉大堂、竹筒汤泉、清酒冰柜、榻榻米茶室与飘雪风吕', tags: ['冬雪', '温泉', '治愈'], accent: '#a5d8ff', idea: '雪山温泉木屋旅馆：暖炉大堂、竹筒汤泉、清酒冰柜、榻榻米茶室与飘雪露天风吕' },
    { id: 'retro_tape_store', label: '📼 90年代胶片音像店', summary: '霓虹橱窗、磁带墙、黑胶试听核与顶楼露天电影', tags: ['复古', '音乐', '霓虹'], accent: '#da77f2', idea: '90 年代复古胶片音像店：霓虹橱窗、磁带墙、黑胶试听核与顶楼露天电影' },
    { id: 'mars_greenhouse', label: '🌱 火星红色温室农场', summary: '气闸舱、水培植物架、太阳能核心与星空穹顶露台', tags: ['科幻', '太空', '治愈'], accent: '#ff8787', idea: '火星红色温室生态农场：气闸舱、水培植物架、太阳能核心与星空穹顶露台' },
    { id: 'bamboo_tea_house', label: '🍵 竹林烟雨茶馆', summary: '青石山门、炭炉煮茶台、藏茶阁、听雨亭与云雾竹径', tags: ['国风', '治愈', '禅意'], accent: '#69db7c', idea: '江南竹林烟雨茶馆：青石山门、炭炉煮茶台、藏茶阁、听雨亭与云雾竹径' },
    { id: 'arcade_game_hall', label: '🕹️ 霓虹街机游戏厅', summary: '换币前台、格斗机台区、娃娃机矩阵、修理桌与夜市门口', tags: ['复古', '游戏', '赛博'], accent: '#ffd43b', idea: '90 年代霓虹街机游戏厅：换币前台、格斗机台区、娃娃机矩阵、主板修理桌与夜市门口' },
    { id: 'polar_observatory', label: '🌌 极光观测木屋站', summary: '防风雪闸门、气象雷达室、天文穹顶、热可可炉与极光雪原', tags: ['冬雪', '星空', '治愈'], accent: '#63e6be', idea: '北极极光天文观测站：防风雪闸门、气象雷达室、天文望远镜穹顶、热可可壁炉与极光雪原' },
    { id: 'midnight_bakery', label: '🥐 凌晨四点面包房', summary: '揉面发酵间、石窑烤炉、奶油裱花台、香气橱窗与晨雾街角', tags: ['美食', '温暖', '日常'], accent: '#ffc078', idea: '凌晨四点欧包甜品面包房：揉面发酵间、红砖石窑烤炉、奶油裱花台、暖光橱窗与晨雾街角' },
  ];

  const MODE_LABELS = {
    full: '造新世界',
    refine: '修改当前世界',
    palette: '换一套配色',
    quips: '换有梗台词',
    character: '换穿搭与吉祥物',
  };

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

  // 用户自己的 DS 会话状态
  let dsSessionId = '';
  let dsPendingSid = '';
  let dsPendingMode = 'full';
  let dsGotThemeForTurn = false;
  const pendingHostReqs = new Map();

  // 社区广场缓存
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
    aiStatus = { state: 'ok', text: `⏪ 已撤回到上一版「${cur.label}」` };
    renderBody();
  }

  function activeRules() {
    const out = {};
    if (rules.mood) out.mood = rules.mood;
    if (rules.shape) out.shape = rules.shape;
    if (rules.bgm) out.bgm = rules.bgm;
    return Object.keys(out).length ? out : null;
  }

  // 自动草稿保存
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
    bar.innerHTML = `<span>📝 未保存草稿：<b>${esc(draft.pack.label || draft.pack.id)}</b></span>
      <span class="rp-row"><button id="stDraftRestore" class="btn-ok">恢复</button><button id="stDraftDrop">丢弃</button></span>`;
    bar.querySelector('#stDraftRestore').onclick = () => {
      const r = Kit.normalize(draft.pack);
      if (r.ok) {
        pushUndo();
        cur = r.pack; cur.id = cur.id.replace(/^u_/, '');
        bar.hidden = true; renderBody(); preview(true);
        setStatus(`✅ 已恢复草稿「${cur.label}」`);
      }
    };
    bar.querySelector('#stDraftDrop').onclick = () => { clearDraft(); setStatus('已丢弃草稿'); };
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
    if (delBtn) delBtn.textContent = '🗑 删除';
  }

  function syncFootButtons() {
    const delBtn = $('stDelete');
    if (!delBtn) return;
    const uid = opened && tab === 'ai' ? currentSavedUid() : '';
    delBtn.hidden = !uid;
    if (!uid && armedDelUid.startsWith('foot:')) resetStudioDelArm();
    delBtn.textContent = (uid && armedDelUid === `foot:${uid}`) ? '确认删除?' : '🗑 删除';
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
    if ($('stTitle')) $('stTitle').textContent = tab === 'gallery' ? '🌐 社区广场' : tab === 'trash' ? '🗑 主题回收站' : '✨ AI 造世界';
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

  function deleteUserTheme(uid, { verb = '删除' } = {}) {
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
    setStatus(trashed ? `🗑 已${verb}「${label}」（已移入回收站，可随时恢复）` : `🗑 已${verb}「${label}」`);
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
        cur.label = cur.label + ' 改';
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
    setStatus(`✅ 已保存「${r.pack.label}」`);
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
      ? '✅ 全部内容（含试玩主题包）已自动填好，在 GitHub 直接点「Create」即可投稿！'
      : '⚠ 该主题体积较大，标题简介已自动填好，JSON 已复制，请在 GitHub 表单最下方粘贴');
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  // ==================================================================
  // 核心：直接交给用户自己的 DS 生成（并监听 SSE 自动热更新画布）
  // 不可用时无缝回退到 /pixel-world/theme-gen?stream=1
  // ==================================================================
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
    setAiBanner('busy', '🚀 正在连接 DSH 模型服务…');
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
      }),
    });

    const ct = String(resp.headers.get('content-type') || '');
    if (!ct.includes('ndjson')) {
      const data = await resp.json().catch(() => null);
      if (!resp.ok || !data?.ok || !data.pack) throw new Error(data?.error || `生成失败 (HTTP ${resp.status})`);
      const r = Kit.normalize(data.pack);
      if (!r.ok) throw new Error(r.errors.join('；'));
      return { pack: r.pack, model: data.model || 'DSH 模型' };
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
          setAiBanner('busy', `⚡ ${ev.model || 'DSH'} 开始${MODE_LABELS[mode] || '绘制'}…`);
        } else if (ev.type === 'progress') {
          setAiBanner('busy', ev.phase === 'thinking'
            ? `🧠 构思布局中（已思考 ${ev.chars || 0} 字）…`
            : `🏗 绘制像素世界中（已生成 ${ev.chars || 0} 字）…`);
        } else if (ev.type === 'error') {
          throw new Error(ev.error || `生成失败 (HTTP ${ev.status || 500})`);
        } else if (ev.type === 'done') {
          if (!ev.ok || !ev.pack) throw new Error(ev.error || '未返回有效主题包');
          const r = Kit.normalize(ev.pack);
          if (!r.ok) throw new Error(r.errors.join('；'));
          finalResult = { pack: r.pack, model: ev.model || 'DSH 模型' };
        }
      }
    }
    if (!finalResult) throw new Error('流式响应中断，请重试');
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
    aiStatus = { state: 'ok', text: `✅ ${sourceLabel}已完成「${cur.label}」，左侧画布已实时换装！` };
    setStatus(`✅ 「${cur.label}」就绪（编号 ${cur.id}）`);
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
      const isDefaultLabel = !plainLabel || plainLabel === '我的主题' || / 改$/.test(plainLabel);
      if (typed) {
        if (!isDefaultLabel && !typed.includes(plainLabel)) return `${label}：${typed}`;
        return typed;
      }
      if (!isDefaultLabel) return cur?.summary ? `${label}：${cur.summary}` : label;
      return '';
    }
    return typed || (mode !== 'refine' ? (cur?.label || '换一种氛围') : '');
  }

  async function executeAi(mode = 'full') {
    const idea = resolveIdeaText(mode);
    if (!idea && (mode === 'full' || mode === 'refine')) {
      setAiBanner('err', mode === 'refine' ? '⚠ 请先输入想怎么改（例如：配色更暗、把猫换成柴犬）' : '⚠ 请先写一句世界创意，或点「🎲 换个灵感」');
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
    });

    // 优先交给用户自己的 DS 会话来生成（左侧画布还能看到自己的 DS 小人亲自干活！）
    if (hasSameOriginParent()) {
      dsPendingMode = mode;
      dsGotThemeForTurn = false;
      setAiBanner('busy', '🤖 正在派发给你的 DS…');
      try {
        const reuseSid = mode === 'full' ? '' : dsSessionId;
        const sid = await requestHostDsSession({
          prompt,
          title: `🎨 像素世界：${idea.slice(0, 18)}`,
          sessionId: reuseSid,
        });
        dsSessionId = sid;
        if (!dsGotThemeForTurn) {
          dsPendingSid = sid;
          aiStatus = { state: 'busy', text: `🤖 你的 DS 已接单正在${MODE_LABELS[mode] || '创作'}…（左侧画布可看它跑动，完成后自动换装）` };
          renderBody();
        }
        return;
      } catch (_) {
        // 宿主不支持会话直发时静默无缝回退到 /pixel-world/theme-gen 流式接口
      }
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
      if (err && err.name === 'AbortError') setAiBanner('', '🛑 已取消');
      else { setAiBanner('err', '❌ ' + (err?.message || String(err))); setStatus('❌ 生成失败', true); }
      renderBody();
    }
  }

  async function copyPromptToClipboard(mode = 'full', ideaOverride = '') {
    const idea = resolveIdeaText(mode, ideaOverride);
    if (mode === 'refine' && !idea) {
      setAiBanner('err', '先在上面写一句想怎么改（例如：把小狐狸换成柴犬，整体更赛博一点）');
      $('aiInput')?.focus();
      return;
    }
    const text = Kit.promptFor(idea, { mode, currentPack: mode === 'full' ? null : cur, rules: activeRules() });
    try {
      await navigator.clipboard.writeText(text);
      setAiBanner('ok', mode === 'refine'
        ? '✅ 修改提示词已复制！发给 DeepSeek / 任意 AI，把返回的 JSON 补丁粘到下方即可应用'
        : '✅ 造新世界提示词已复制！发给 DeepSeek / 任意 AI，把返回的 JSON 粘到下方即可实时预览');
    } catch (_) {
      setAiBanner('err', '⚠ 复制受限，请手动复制或检查浏览器剪贴板权限');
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
      applyGeneratedPack(nextPack, '你的 DS ', fromOurRun ? dsPendingMode : 'full');
      return;
    }
    // 用户在普通 DS 对话里让 DS 生成了主题：自动弹出顶部通知条一键预览保存！
    const reg = Kit.register(nextPack, { persist: false });
    if (reg.ok && $('shareBar')) {
      const bar = $('shareBar');
      bar.hidden = false;
      bar.innerHTML = `<span>🤖 你的 DS 刚做好了新主题：<b>${esc(reg.pack.label)}</b></span>
        <div class="rp-row">
          <button id="dsTry" class="btn-ok">▶ 立即预览</button>
          <button id="dsSave">💾 保存到本地</button>
          <button id="dsClose">关闭</button>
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
        setStatus(`✅ 已同步云端广场（共 ${galleryState.themes.length} 款${newCount ? `，新增 ${newCount} 款 🆕` : ''}）`);
      } else {
        const cached = readCachedCloudIndex();
        galleryState.themes = mergeGalleryLists(bundledThemes, cached);
        if (!galleryState.themes.length && location.protocol === 'file:') {
          galleryState.error = '当前为本地 file:// 打开，可点「🔄 更新广场」拉取云端主题并自动离线缓存。';
        }
      }
    } catch (err) {
      const fallback = mergeGalleryLists(bundledThemes, readCachedCloudIndex());
      if (fallback.length) galleryState.themes = fallback;
      galleryState.error = fallback.length
        ? `云端同步暂不可用（${err?.message || '离线'}），已展示本地与离线缓存的 ${fallback.length} 款主题`
        : `加载失败：${err?.message || String(err)}`;
    } finally {
      galleryState.loading = false;
      if (tab === 'gallery') renderBody();
    }
  }

  async function fetchCommunityPackBySlug(slug, source = galleryState.source) {
    const cleanSlug = String(slug || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (!cleanSlug) throw new Error('无效的主题标识');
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
        else throw new Error(data?.error || `未找到社区主题 ${cleanSlug}`);
      } else {
        rawPack = data.pack;
      }
    } else {
      const resp = await fetch(`${PAGES_BASE}/community/themes/${cleanSlug}.json`, { cache: 'no-cache' });
      if (!resp.ok) {
        if (cached) rawPack = cached;
        else throw new Error(`未找到社区主题 ${cleanSlug}`);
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
        onRefresh(); onApply(r.id); setStatus(`✅ 已安装「${r.pack.label}」`);
        if (opened) { syncFootButtons(); renderTabs(); renderBody(); }
      }
      return r;
    }
    if (remix) {
      pushUndo();
      cur = clone(pk);
      cur.id = Kit.genId();
      cur.label = (cur.label + ' 改').slice(0, 40);
      cur.basedOn = slug;
      cur.author = '';
      delete cur.authorUrl;
      dsSessionId = '';
      aiStatus = { state: 'ok', text: `🧬 已载入「${pk.label}」，直接输入想法让 DS 改造！` };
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
        bar.innerHTML = `<span>🌐 试玩社区主题：<b>${esc(r.pack.label)}</b>${r.pack.author ? `（${esc(r.pack.author)}）` : ''}</span>
          <div class="rp-row"><button id="shInstall" class="btn-ok">💾 安装</button><button id="shRemix">🧬 二创</button><button id="shClose">关闭</button></div>`;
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

  // ==================================================================
  // 渲染极简 3 页工作台（AI 造世界 · 社区广场 · 回收站）
  // ==================================================================
  function fmtTrashTime(ts) {
    const diff = Math.max(0, Math.floor((Date.now() - (Number(ts) || 0)) / 1000));
    if (diff < 60) return '刚刚删除';
    if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前删除`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前删除`;
    const d = new Date(Number(ts) || Date.now());
    const pad = n => String(n).padStart(2, '0');
    return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())} 删除`;
  }

  function renderTabs() {
    const trashCount = Kit.getTrash ? Kit.getTrash().length : 0;
    const trashLabel = trashCount ? `🗑 回收站 (${trashCount})` : '🗑 回收站';
    $('stTabs').innerHTML = [['ai', '🎨 AI 造世界'], ['gallery', '🌐 社区广场'], ['trash', trashLabel]]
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
      const mascotHint = cur.mascot?.name ? `当前吉祥物：${cur.mascot.name}` : '左侧实时预览';

      el.innerHTML = `
        <div class="st-cur" style="border-left-color:${esc(cur.accent || '#ffcc4d')}">
          <div class="st-cur-info">
            <input id="fLabel" class="st-inline title" value="${esc(cur.label || '')}" placeholder="点击直接改主题名（如：🌙 深夜咖啡馆）" title="点击直接编辑主题名">
            <input id="fSummary" class="st-inline sub" value="${esc(cur.summary || '')}" placeholder="点这里写一句话简介（${esc(mascotHint)}）" title="点击直接编辑简介（投稿卡片展示用）">
            <button type="button" id="aiCopyId" class="st-id" title="自动生成的全局唯一分享编号（投稿后可直接用 ?theme= 分享，点此复制）">编号 #${esc(cur.id)}</button>
          </div>
          <div class="rp-row" style="flex:none">
            <button type="button" id="aiRename" class="st-chip" title="直接改主题名与简介">✏️</button>
            ${dsSessionId ? `<button type="button" id="aiOpenDs" class="st-chip" title="切到正在为你造世界的 DS 对话">↗ 看 DS 对话</button>` : ''}
            ${undoStack.length ? `<button type="button" id="aiUndo" class="st-chip">⏪ 撤销</button>` : ''}
          </div>
        </div>

        <div class="st-label-row">
          <span>${live ? '直接交给你的 DS 生成与改造（免配 Key）' : '输入创意，复制提示词发给 AI 再粘回'}</span>
          <button type="button" id="aiRandom" class="st-chip">🎲 换个灵感</button>
        </div>
        <textarea id="aiInput" rows="3" placeholder="描述你想住进去的世界，或直接说想怎么改…&#10;例如：暴雨夜的赛博重庆火锅店 / 把小狐狸换成柴犬，再暗一点">${esc(inputText)}</textarea>

        ${live ? `
          <div class="st-actions">
            <button id="aiGenBtn" class="btn-ok" ${busy ? 'disabled' : ''}>${busy ? '⏳ DS 创作中…' : '✨ 让 DS 造新世界'}</button>
            ${busy
              ? `<button id="aiCancelBtn" class="btn-bad">🛑 取消</button>`
              : `<button id="aiRefineBtn" class="btn-ask">🔧 让 DS 接着改</button>`}
          </div>
          <div id="aiStatus" class="st-status" hidden></div>
          <div class="st-chips">
            <button type="button" class="st-chip" data-quick="palette" ${busy ? 'disabled' : ''}>🎨 换配色</button>
            <button type="button" class="st-chip" data-quick="quips" ${busy ? 'disabled' : ''}>💬 换台词</button>
            <button type="button" class="st-chip" data-quick="character" ${busy ? 'disabled' : ''}>🐾 换角色/吉祥物</button>
          </div>
        ` : `
          <div class="st-actions">
            <button id="aiCopyBtn" class="btn-ok">📋 复制造新世界提示词</button>
            <button id="aiCopyRefineBtn" class="btn-ask">🔧 复制修改提示词</button>
          </div>
          <div id="aiStatus" class="st-status" hidden></div>
          <div id="webPasteBox" style="margin-top:6px">
            <textarea id="aiPaste" rows="4" placeholder='把 DeepSeek / 任意大模型返回的 JSON（完整主题或增量补丁，也支持 #pack= 链接）粘贴到这里…'>${esc(pasteText)}</textarea>
            <div class="rp-row" style="margin-top:5px">
              <button id="aiImport" class="btn-ok" style="flex:1">✨ 导入并实时预览</button>
              ${pasteText ? '<button type="button" id="aiPasteClear">清空</button>' : ''}
            </div>
          </div>
        `}

        <details class="st-more">
          <summary>更多（风格偏好 · 署名 · 导入导出${live ? ' · 粘贴 JSON' : ''}）</summary>
          <div class="st-grid">
            <label>氛围 ${sel([['', 'AI 自动'], ['cozy', '🌙 暖灯'], ['bright', '☀️ 明亮'], ['cyber', '⚡ 赛博'], ['guofeng', '🏮 国风'], ['winter', '❄️ 冬雪']], rules.mood, 'rMood')}</label>
            <label>画风 ${sel([['', 'AI 自动'], ['normal', '👾 像素人'], ['cutout', '✂️ 剪纸']], rules.shape, 'rShape')}</label>
            <label>BGM ${sel([['', 'AI 自动'], ['lofi', 'Lo-Fi'], ['chiptune', '8-bit'], ['jazz', '爵士'], ['pentatonic', '五声'], ['synth', '合成器']], rules.bgm, 'rBgm')}</label>
          </div>
          <div class="rp-row" style="margin-top:6px">
            <input id="fAuthor" value="${esc(cur.author || '')}" placeholder="创作者署名（可选）" style="flex:1;min-width:110px">
            <button type="button" id="jDl">⬇ 导出</button>
            <label class="btn-file">⬆ 导入<input id="jUp" type="file" accept=".json,application/json" hidden></label>
          </div>
          ${live ? `
            <div class="rp-row" style="margin-top:6px">
              <button type="button" id="aiCopyLive" style="flex:1">📋 复制提示词</button>
              <button type="button" id="aiImportLive" class="btn-ok">✨ 粘贴 JSON 导入</button>
              ${pasteText ? '<button type="button" id="aiPasteClearLive">清空</button>' : ''}
            </div>
            <textarea id="aiPasteLive" rows="3" style="margin-top:5px" placeholder="如需手动粘贴外部大模型 JSON 放这里…">${esc(pasteText)}</textarea>
          ` : ''}
        </details>

        ${own.length ? `<div class="st-saved">
          <div class="st-saved-head"><span>已保存的自定义主题（${own.length}）</span><span>点名称载入 · 点 🗑 删除</span></div>
          <div class="st-list">${own.map(p => {
            const armed = armedDelUid === `list:${p.id}`;
            return `<span><button type="button" data-ed="${esc(p.id)}" style="padding:2px 5px">${esc(p.label)}</button><button type="button" class="btn-bad" data-del="${esc(p.id)}" title="${armed ? '再点一次确认删除' : '删除该自定义主题'}" style="padding:2px 5px">${armed ? '确认?' : '🗑'}</button></span>`;
          }).join('')}</div>
        </div>` : ''}

        ${trashCount ? `<div class="st-saved">
          <div class="st-saved-head"><span>🗑 回收站中有 ${trashCount} 个已删主题可恢复</span><button type="button" id="stOpenTrash" class="st-chip">打开回收站</button></div>
        </div>` : ''}`;

      const labelEl = el.querySelector('#fLabel');
      const summaryEl = el.querySelector('#fSummary');
      const idEl = el.querySelector('#aiCopyId');
      labelEl.oninput = () => { cur.label = labelEl.value.slice(0, 40); preview(); saveDraft(); };
      summaryEl.oninput = () => { cur.summary = summaryEl.value.slice(0, 120); saveDraft(); };
      el.querySelector('#aiRename').onclick = () => { labelEl.focus(); labelEl.select(); };
      idEl.onclick = async () => {
        try { await navigator.clipboard.writeText(cur.id); } catch (_) {}
        setStatus(`📋 已复制主题编号：${cur.id}`);
      };

      const inputEl = el.querySelector('#aiInput');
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
        cur.id = Kit.genId();
        cur.label = pick.label;
        cur.summary = pick.summary;
        cur.tags = [...pick.tags];
        cur.accent = pick.accent;
        inputText = pick.idea;
        labelEl.value = cur.label;
        summaryEl.value = cur.summary;
        idEl.textContent = `编号 #${cur.id}`;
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
          aiStatus = { state: '', text: '🛑 已取消本次生成' };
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
        aiStatus = { state: 'ok', text: `📂 已载入「${cur.label}」，可直接让 DS 继续改造` };
        preview(true); renderBody();
      });
      el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
        const uid = b.dataset.del, lbl = Kit.userPacks[uid]?.label || uid.replace(/^u_/, '');
        armConfirm(`list:${uid}`, `⚠ 再点一次「确认?」将把「${lbl}」移入回收站（4 秒内有效）`,
          () => { if (opened && tab === 'ai') renderBody(); },
          () => deleteUserTheme(uid, { verb: '删除' }));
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
          <input id="galSearch" value="${esc(galleryState.query)}" placeholder="搜索主题 / 编号 / 标签 / 作者…" style="flex:1;min-width:130px">
          <button id="galSync" title="按需增量同步线上社区最新主题并自动缓存到本地">🔄 更新广场</button>
        </div>
        <div class="st-chips">
          <button type="button" class="st-chip ${!galleryState.tag ? 'on' : ''}" data-gtag="">全部 (${galleryState.themes.length})</button>
          ${allTags.map(tg => `<button type="button" class="st-chip ${galleryState.tag === tg ? 'on' : ''}" data-gtag="${esc(tg)}">#${esc(tg)}</button>`).join('')}
        </div>
        ${galleryState.loading ? '<div class="st-status busy">⏳ 加载社区广场…<div class="st-bar"><i></i></div></div>' : ''}
        ${galleryState.error ? `<div class="st-status err">${esc(galleryState.error)}</div>` : ''}
        <div class="st-gallery">
          ${filtered.map(t => {
            const instKey = findInstalledKey(t);
            return `
            <div class="st-card" style="border-top-color:${esc(t.accent || '#ffcc4d')}">
              <div class="st-card-top">
                <b>${esc(t.label)}${t._isCloudNew ? ' <span class="badge run" title="云端广场新增主题（已离线缓存）">🆕</span>' : ''}</b>
                <button type="button" class="st-id" data-glink="${esc(t.slug)}" title="点击复制短链 ?theme=${esc(t.slug)}">#${esc(t.slug)}</button>
              </div>
              <div class="st-card-meta">
                ${t.authorUrl ? `<a href="${esc(t.authorUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--cool)">${esc(t.author || '匿名')}</a>` : esc(t.author || '社区共创')}
                ${t.basedOn ? ` · 🧬 二创自 <code>${esc(t.basedOn)}</code>` : ''}
              </div>
              ${t.summary ? `<p class="st-card-sum">${esc(t.summary)}</p>` : ''}
              ${t.tags?.length ? `<div class="st-tags">${t.tags.map(x => `<span>#${esc(x)}</span>`).join('')}</div>` : ''}
              <div class="rp-row">
                <button class="btn-ok" data-gtry="${esc(t.slug)}">▶ 试玩</button>
                <button data-gremix="${esc(t.slug)}">🧬 AI 二创</button>
                ${instKey
                  ? `<button class="btn-bad" data-guninst="${esc(instKey)}" title="卸载并移入回收站（可随时恢复）">🗑 卸载</button>`
                  : `<button data-ginst="${esc(t.slug)}">💾 安装</button>`}
                <button data-glink="${esc(t.slug)}">🔗</button>
              </div>
            </div>`;
          }).join('') || (!galleryState.loading ? '<p class="mute">暂无匹配主题，点底部「📤 投稿」分享你的作品！</p>' : '')}
        </div>`;

      el.querySelector('#galSearch').oninput = e => { galleryState.query = e.target.value; renderBody(); };
      el.querySelector('#galSync').onclick = () => void fetchGallery('online');
      el.querySelectorAll('[data-gtag]').forEach(b => b.onclick = () => { galleryState.tag = b.dataset.gtag; renderBody(); });
      el.querySelectorAll('[data-gtry]').forEach(b => b.onclick = async () => {
        try { await loadCommunityPack(b.dataset.gtry, { remix: false }); setStatus(`▶ 试玩「${b.dataset.gtry}」`); }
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
        deleteUserTheme(b.dataset.guninst, { verb: '卸载' });
      });
      el.querySelectorAll('[data-glink]').forEach(b => b.onclick = async () => {
        const slug = b.dataset.glink;
        const base = live || location.protocol === 'file:' ? `${PAGES_BASE}/` : location.href.split('#')[0].split('?')[0];
        const link = `${base}?theme=${encodeURIComponent(slug)}`;
        try { await navigator.clipboard.writeText(link); } catch (_) {}
        setStatus(`🔗 已复制短链：${link}`);
      });
    } else if (tab === 'trash') {
      const items = Kit.getTrash ? Kit.getTrash() : [];
      const armedEmpty = armedDelUid === 'trash:empty';
      el.innerHTML = `
        <div class="st-saved-head" style="margin-bottom:8px">
          <span>已删除的自定义 / 社区主题（${items.length}）</span>
          ${items.length ? `<span class="rp-row">
            <button type="button" id="trRestoreAll" class="btn-ok" style="padding:3px 7px">↩ 全部恢复</button>
            <button type="button" id="trEmpty" class="btn-bad" style="padding:3px 7px">${armedEmpty ? '确认清空?' : '🔥 清空'}</button>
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
                <button type="button" class="btn-ok" data-tr-restore="${esc(it.id)}">↩ 恢复并使用</button>
                <button type="button" class="btn-bad" data-tr-purge="${esc(it.id)}">${armedPurge ? '确认彻底删除?' : '✕ 彻底删除'}</button>
              </div>
            </div>`;
          }).join('')}
        </div>` : `<div class="st-status">
          <div><b>🗑 回收站为空</b></div>
          <div class="mute" style="margin-top:4px">删除的自制或社区主题会暂存在这里（最多保留 30 个），随时可一键恢复或彻底清空。<br>系统初始化自带的 13 套像素世界受保护，不可删除。</div>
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
        setStatus(`↩ 已恢复全部 ${restored.length} 个主题`);
      };
      const emptyBtn = el.querySelector('#trEmpty');
      if (emptyBtn) emptyBtn.onclick = () => armConfirm(
        'trash:empty', '⚠ 再点一次「确认清空?」将永久清空回收站（无法恢复，4 秒内有效）',
        () => { if (opened && tab === 'trash') renderBody(); },
        () => { resetStudioDelArm(); const n = Kit.emptyTrash ? Kit.emptyTrash() : 0; renderTabs(); renderBody(); setStatus(`🔥 已彻底清空回收站（共 ${n} 个主题）`); },
      );
      el.querySelectorAll('[data-tr-restore]').forEach(b => b.onclick = () => {
        resetStudioDelArm();
        const r = Kit.restoreTrash ? Kit.restoreTrash(b.dataset.trRestore) : null;
        if (r && r.ok) { saved = true; prevId = r.id; onRefresh(); onApply(r.id); renderTabs(); renderBody(); setStatus(`↩ 已从回收站恢复「${r.pack.label}」`); }
      });
      el.querySelectorAll('[data-tr-purge]').forEach(b => b.onclick = () => {
        const uid = b.dataset.trPurge;
        armConfirm(`purge:${uid}`, '⚠ 再点一次「确认彻底删除?」将永久移除该主题（无法恢复，4 秒内有效）',
          () => { if (opened && tab === 'trash') renderBody(); },
          () => { resetStudioDelArm(); if (Kit.purgeTrash) Kit.purgeTrash(uid); renderTabs(); renderBody(); setStatus('🔥 已彻底删除该主题'); });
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
      catch (e) { setAiBanner('err', '❌ 分享包解析失败：' + (e?.message || String(e))); return; }
    }
    const parsedObj = typeof source === 'string' ? Kit.extractJsonObject(source) : source;
    if (parsedObj && cur && parsedObj.pixelWorldPatch === true) {
      const m = typeof parsedObj.mode === 'string' ? parsedObj.mode : 'refine';
      const merged = Kit.mergePartial(m, cur, parsedObj, parsedObj.roomIndex);
      if (!merged.ok) { setAiBanner('err', '❌ ' + merged.errors.join('；')); return; }
      applyGeneratedPack(merged.pack, 'AI 补丁', m);
      return;
    }
    const r = Kit.normalize(parsedObj || source);
    if (!r.ok) { setAiBanner('err', '❌ ' + r.errors.join('；')); return; }
    applyGeneratedPack(r.pack, '导入', 'full');
  }

  async function checkShareHash() {
    const m = location.hash.match(/pack=([A-Za-z0-9_-]+)/);
    if (!m) return null;
    try {
      const pk = await Kit.decode(m[1]);
      const r = Kit.register(pk, { persist: false });
      if (r.ok) {
        $('shareBar').hidden = false;
        $('shareBar').innerHTML = `<span>🎁 预览分享主题：<b>${esc(r.pack.label)}</b>${r.pack.author ? `（${esc(r.pack.author)}）` : ''}</span>
          <div class="rp-row"><button id="shSave" class="btn-ok">保存</button><button id="shEdit">🧬 AI 二创</button><button id="shClose">关闭</button></div>`;
        $('shSave').onclick = () => {
          const s = Kit.register(pk, { persist: true });
          if (s.ok) { saved = true; prevId = s.id; onRefresh(); onApply(s.id); $('shareBar').hidden = true; if (opened) { syncFootButtons(); renderTabs(); renderBody(); } }
        };
        $('shEdit').onclick = () => {
          $('shareBar').hidden = true; pushUndo();
          cur = clone(r.pack); cur.basedOn = cur.id.replace(/^u_/, ''); cur.id = Kit.genId(); cur.author = ''; delete cur.authorUrl;
          aiStatus = { state: 'ok', text: `🧬 已载入「${r.pack.label}」，直接输入想法让 DS 改造！` };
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
          aiStatus = { state: 'err', text: '⚠ 你的 DS 本轮回复未输出合法主题 JSON，点「↗ 看 DS 对话」查看或点「🔧 让 DS 接着改」让它补全' };
          if (opened && tab === 'ai') renderBody();
        }
      });
    }

    if ($('btnStudio')) $('btnStudio').onclick = () => (opened && tab !== 'gallery') ? close() : open(Art.getTheme().id, 'ai');
    if ($('btnGallery')) $('btnGallery').onclick = () => (opened && tab === 'gallery') ? close() : open(Art.getTheme().id, 'gallery');
    if ($('closeStudio')) $('closeStudio').onclick = close;
    if ($('stDelete')) $('stDelete').onclick = () => {
      const uid = currentSavedUid();
      if (uid) armConfirm(`foot:${uid}`, `⚠ 再点一次「确认删除?」将把「${cur?.label || uid}」移入回收站（4 秒内有效）`,
        syncFootButtons, () => deleteUserTheme(uid, { verb: '删除' }));
    };
    if ($('stSubmit')) $('stSubmit').onclick = () => void openSubmitToCommunity();
    if ($('stSave')) $('stSave').onclick = saveCurrent;
    if ($('stShare')) $('stShare').onclick = async () => {
      if (!cur) return;
      const code = await Kit.encode(pruneEmptyForShare(Kit.exportable(cur)));
      const base = isLiveHost() || location.protocol === 'file:' ? `${PAGES_BASE}/` : location.href.split('#')[0].split('?')[0];
      const url = `${base}#pack=${code}`;
      try { await navigator.clipboard.writeText(url); } catch (_) {}
      setStatus(`🔗 分享链接已复制（${url.length} 字符）`);
    };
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
