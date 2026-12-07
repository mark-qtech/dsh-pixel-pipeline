'use strict';
// 🎨 AI 像素主题工坊（零手动配置：一句话 AI 造世界 + 规则预设 + 对话式精修/撤销 + 免费开源社区广场）
window.PixelStudio = (() => {
  const Art = window.PixelArt, Kit = window.PixelThemeKit;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clone = o => JSON.parse(JSON.stringify(o));

  const DRAFT_KEY = 'dsh_pixel_world_studio_draft';
  const BYOK_KEY = 'dsh_pixel_world_byok_session';
  const REPO_URL = 'https://github.com/mark-qtech/dsh-pixel-world';
  const PAGES_BASE = 'https://mark-qtech.github.io/dsh-pixel-world';

  const INSPIRATIONS = [
    ['🏢 深夜大厂工位', '深夜大厂程序员格子间：格子间工位、茶水间冰美式、白板评审、会议室与楼顶天台吹风'],
    ['🧋 爆单奶茶店', '手打柠檬茶与波霸奶茶店：点单收银台、摇茶吧台、煮珍珠大锅、外卖取餐架与露天卡座'],
    ['🐱 街角治愈猫咖', '温暖治愈街角猫咖：玄关消毒区、猫爬架、毛线球仓库、手冲咖啡吧台与晒太阳飘窗'],
    ['🌃 赛博重庆夜市', '霓虹立体山城赛博夜市：轻轨穿楼、九宫格火锅摊、义体修理铺、全息灯牌与江边天台'],
    ['🏥 深夜急诊室', '复古像素医院急诊科：分诊台、化验室、CT 扫描核、手术工具间、病历档案与楼顶花园'],
    ['📚 期末通宵图书馆', '大学期末周通宵自习室：刷卡闸机、占座书山、咖啡续命角、打印店与清晨林荫道'],
  ];

  const RANDOM_POOL = [
    ...INSPIRATIONS.map(x => x[1]),
    '深海复古潜艇科研站：声呐舱、深海样本库、核反应推进芯、机械臂维修室与玻璃观鲸甲板',
    '云端热气球空中邮局：挂号信收发台、分拣风箱、蒸汽导航仪、飞鸽驿站与日落云海甲板',
    '昭和深夜电车拉面屋：木质拉门、熬汤大锅、红灯笼吧台、霓虹招牌小巷与海边月台',
    '雪山温泉木屋旅馆：暖炉大堂、竹筒汤泉、清酒冰柜、榻榻米茶室与飘雪露天风吕',
    '90 年代复古胶片音像店：霓虹橱窗、磁带墙、黑胶试听核、修机工作台与顶楼露天电影',
    '火星红色温室生态农场：气闸舱、水培植物架、太阳能核心、探测车工坊与星空穹顶露台',
  ];

  const RULE_MOODS = [
    ['cozy', '🌙 暖灯'],
    ['bright', '☀️ 明亮'],
    ['cyber', '⚡ 赛博'],
    ['guofeng', '🏮 国风'],
    ['winter', '❄️ 冬雪'],
  ];
  const RULE_SHAPES = [
    ['normal', '👾 像素人'],
    ['cutout', '✂️ 剪纸圆头'],
  ];
  const RULE_BGMS = [
    ['lofi', '☕ Lo-Fi'],
    ['chiptune', '🎮 8-bit'],
    ['jazz', '🎷 爵士'],
    ['pentatonic', '🎋 五声'],
    ['synth', '🚀 合成器'],
  ];

  let cur = null;
  let prevId = null;
  let saved = false;
  let opened = false;
  let tab = 'ai';
  let roomIdx = 3;
  let aiIdeaText = '';
  let aiRefineText = '';
  let rules = { mood: '', shape: '', bgm: '' };
  let undoStack = [];
  let randomCursor = 0;
  let aiStatus = { state: '', text: '' };
  let activeAbort = null;
  let onRefresh = () => {};
  let onApply = () => {};

  // 社区广场状态与缓存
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
    return document.body.classList.contains('dsh-live') || !!(window.PixelSim && window.PixelSim.isLive && window.PixelSim.isLive());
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

  function pushUndoSnapshot() {
    if (!cur) return;
    undoStack.push(clone(cur));
    if (undoStack.length > 8) undoStack.shift();
  }

  function undoLastChange() {
    if (!undoStack.length) return;
    cur = undoStack.pop();
    preview(true);
    saveDraft();
    renderBody();
    setAiBanner('ok', `⏪ 已撤回到上一版「${cur.label}」`);
  }

  function activeRulesPayload() {
    const out = {};
    if (rules.mood) out.mood = rules.mood;
    if (rules.shape) out.shape = rules.shape;
    if (rules.bgm) out.bgm = rules.bgm;
    return Object.keys(out).length ? out : null;
  }

  // 自动草稿持久化
  let draftTimer = 0;
  function saveDraft() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      if (!cur || !opened) return;
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({
          savedAt: Date.now(),
          pack: Kit.exportable(cur),
        }));
      } catch (_) {}
    }, 350);
  }
  function loadDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.pack ? parsed : null;
    } catch (_) {
      return null;
    }
  }
  function clearDraft() {
    clearTimeout(draftTimer);
    try { localStorage.removeItem(DRAFT_KEY); } catch (_) {}
    const bar = $('stDraftBar');
    if (bar) bar.hidden = true;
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
        pushUndoSnapshot();
        cur = r.pack;
        cur.id = cur.id.replace(/^u_/, '');
        bar.hidden = true;
        renderBody();
        preview(true);
        setStatus(`✅ 已恢复草稿「${cur.label}」`);
      }
    };
    bar.querySelector('#stDraftDrop').onclick = () => {
      clearDraft();
      setStatus('已丢弃草稿');
    };
  }

  function syncDockVisuals() {
    const dock = $('studioDock');
    if (dock) dock.hidden = !opened;
    document.body.classList.toggle('studio-open', opened);
    const btnStudio = $('btnStudio');
    const btnGallery = $('btnGallery');
    if (btnStudio) btnStudio.classList.toggle('on', opened && tab !== 'gallery');
    if (btnGallery) btnGallery.classList.toggle('on', opened && tab === 'gallery');
    const title = $('stTitle');
    if (title) {
      title.textContent = tab === 'gallery'
        ? '🌐 像素世界社区广场 · 试玩 / AI 二创'
        : '✨ AI 像素主题工坊 · 实时分屏';
    }
  }

  function loadBasePack(baseId) {
    const src = Kit.userPacks[baseId] || Kit.builtinPacks[baseId];
    if (src) {
      cur = clone(src);
      if (Kit.builtinPacks[baseId]) {
        cur.id = baseId + '_copy';
        cur.label = cur.label + ' 改';
      }
    } else {
      cur = clone(Kit.normalize(Kit.example).pack);
    }
    cur.id = cur.id.replace(/^u_/, '');
  }

  function open(baseId, initTab) {
    if (opened && initTab) {
      tab = initTab === 'gallery' ? 'gallery' : 'ai';
      syncDockVisuals();
      renderTabs();
      renderBody();
      if (tab === 'gallery' && !galleryState.themes.length && !galleryState.loading) void fetchGallery('local');
      return;
    }
    prevId = baseId || Art.getTheme()?.id || 'workshop';
    saved = false;
    tab = initTab === 'gallery' ? 'gallery' : 'ai';
    if (!cur || !opened) {
      loadBasePack(prevId);
      undoStack = [];
    }
    opened = true;
    syncDockVisuals();
    renderDraftBar();
    renderTabs();
    renderBody();
    if (tab === 'gallery') {
      if (!galleryState.themes.length && !galleryState.loading) void fetchGallery('local');
    } else {
      preview(true);
    }
  }

  function close() {
    if (activeAbort) {
      try { activeAbort.abort(); } catch (_) {}
      activeAbort = null;
    }
    opened = false;
    syncDockVisuals();
    if (!saved && prevId && Art.THEMES[prevId]) onApply(prevId);
  }

  let previewTimer = 0;
  function preview(immediate) {
    clearTimeout(previewTimer);
    if (!cur) return;
    const run = () => {
      const tmp = clone(cur);
      tmp.id = '__preview';
      const r = Kit.register(tmp, { persist: false });
      if (!r.ok) {
        setStatus('❌ ' + r.errors.join('；'), true);
      } else {
        if (r.errors.length) setStatus('⚠ ' + r.errors.join('；'));
        onApply(r.id, true);
      }
    };
    if (immediate) run(); else previewTimer = setTimeout(run, 140);
  }

  function saveCurrent() {
    if (!cur) return;
    const r = Kit.register(cur, { persist: true });
    if (!r.ok) { setStatus('❌ ' + r.errors.join('；'), true); return; }
    saved = true;
    prevId = r.id;
    clearDraft();
    setStatus(`✅ 已保存「${r.pack.label}」到本机主题菜单`);
    onRefresh();
    onApply(r.id);
    if (tab === 'ai') renderBody();
  }

  async function openSubmitToCommunity() {
    if (!cur) return;
    const clean = Kit.exportable(cur);
    const jsonText = JSON.stringify(clean, null, 2);
    try { await navigator.clipboard.writeText(jsonText); } catch (_) {}
    const title = `[主题投稿] ${clean.label || clean.id}`;
    const slug = (clean.id || 'my_theme').replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'my_theme';
    const tags = Array.isArray(clean.tags) ? clean.tags.join(', ') : '';
    const params = new URLSearchParams({
      template: 'theme-submission.yml',
      title,
      slug,
      summary: clean.summary || '',
      tags,
      author: clean.author || '',
    });
    const issueUrl = `${REPO_URL}/issues/new?${params.toString()}`;
    setStatus('✅ 主题 JSON 已复制到剪贴板！正在打开 GitHub 投稿表单，粘贴提交即可');
    window.open(issueUrl, '_blank', 'noopener,noreferrer');
  }

  // ==================================================================
  // AI 生成与精修：DSH 流式 NDJSON + Web BYOK 直连
  // ==================================================================
  function readByokConfig() {
    try {
      const parsed = JSON.parse(sessionStorage.getItem(BYOK_KEY) || '{}');
      return {
        endpoint: parsed.endpoint || 'https://api.deepseek.com/chat/completions',
        model: parsed.model || 'deepseek-chat',
        apiKey: parsed.apiKey || '',
      };
    } catch (_) {
      return { endpoint: 'https://api.deepseek.com/chat/completions', model: 'deepseek-chat', apiKey: '' };
    }
  }
  function saveByokConfig(cfg) {
    try { sessionStorage.setItem(BYOK_KEY, JSON.stringify(cfg)); } catch (_) {}
  }

  async function runByokGeneration({ idea, mode, currentPack, roomIndex, rulesPayload, signal }) {
    const cfg = readByokConfig();
    if (!cfg.apiKey) {
      throw new Error('请先展开下方「🔑 网页版自带 API Key」填写 Key，或使用「📋 复制规则提示词」粘贴给任意大模型');
    }
    if (!/^https:\/\//i.test(cfg.endpoint)) {
      throw new Error('自定义 API 地址必须以 https:// 开头');
    }
    const prompt = Kit.promptFor(idea, { mode, currentPack, roomIndex, rules: rulesPayload });
    setAiBanner('busy', `🚀 正在直连 ${cfg.model} 生成中…`);
    const resp = await fetch(cfg.endpoint, {
      method: 'POST',
      signal,
      headers: {
        'content-type': 'application/json',
        'authorization': `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.7,
        max_tokens: mode === 'full' ? 8192 : 4096,
        messages: [
          { role: 'system', content: 'You output strictly one compact valid JSON object matching dsh-pixel-world-theme@1 with no markdown or commentary.' },
          { role: 'user', content: prompt },
        ],
      }),
    });
    const data = await resp.json().catch(() => null);
    if (!resp.ok) {
      throw new Error(data?.error?.message || `API 返回错误 HTTP ${resp.status}`);
    }
    const content = data?.choices?.[0]?.message?.content || '';
    const res = mode === 'full'
      ? Kit.normalize(content)
      : Kit.mergePartial(mode, currentPack, content, roomIndex);
    if (!res.ok) throw new Error(res.errors.join('；'));
    return { pack: res.pack, model: cfg.model, warnings: res.errors || [] };
  }

  const MODE_LABELS = {
    full: '绘制 8 房间像素世界',
    refine: '按你的要求微调世界',
    palette: '重绘全屋配色',
    quips: '重写有梗台词',
    character: '重设计角色与吉祥物',
    room: '重做指定房间',
  };

  async function runDshStreamGeneration({ idea, mode, currentPack, roomIndex, rulesPayload, signal }) {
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
        currentPack: mode === 'full' ? undefined : Kit.exportable(currentPack),
        roomIndex,
        rules: rulesPayload || undefined,
      }),
    });

    const ct = String(resp.headers.get('content-type') || '');
    if (!ct.includes('ndjson')) {
      const data = await resp.json().catch(() => null);
      if (!resp.ok || !data?.ok || !data.pack) {
        throw new Error(data?.error || `生成失败 (HTTP ${resp.status})`);
      }
      const r = Kit.normalize(data.pack);
      if (!r.ok) throw new Error(r.errors.join('；'));
      return { pack: r.pack, model: data.model || 'DSH 模型', warnings: data.warnings || [] };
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
        try { ev = JSON.parse(line); } catch (_) { continue; }
        if (ev.type === 'start') {
          const modeLabel = mode === 'room' ? `重做第 ${roomIndex + 1} 间房` : (MODE_LABELS[mode] || '绘制像素世界');
          setAiBanner('busy', `⚡ 模型 ${ev.model || 'DSH'} 已接单，开始${modeLabel}…`);
        } else if (ev.type === 'progress') {
          const text = ev.phase === 'thinking'
            ? `🧠 ${ev.model || '模型'} 构思布局中（已思考 ${ev.chars || 0} 字）…`
            : `🏗 ${ev.model || '模型'} 正在绘制像素世界（已生成 ${ev.chars || 0} 字）…`;
          setAiBanner('busy', text);
        } else if (ev.type === 'error') {
          throw new Error(ev.error || `生成失败 (HTTP ${ev.status || 500})`);
        } else if (ev.type === 'done') {
          if (!ev.ok || !ev.pack) throw new Error(ev.error || '模型未返回有效主题包');
          const r = Kit.normalize(ev.pack);
          if (!r.ok) throw new Error(r.errors.join('；'));
          finalResult = { pack: r.pack, model: ev.model || 'DSH 模型', warnings: ev.warnings || [] };
        }
      }
    }
    if (!finalResult) throw new Error('流式响应提前中断，请重试');
    return finalResult;
  }

  function setBusyUi(busy) {
    document.querySelectorAll('#aiGenBtn, #aiRefineBtn, [data-partial]').forEach(b => { b.disabled = busy; });
    const genBtn = $('aiGenBtn');
    if (genBtn) genBtn.textContent = busy ? '⏳ AI 绘制中…' : '✨ AI 一键造世界';
    const cancelBtn = $('aiCancelBtn');
    if (cancelBtn) cancelBtn.hidden = !busy;
  }

  async function executeAiGen(mode = 'full', customPrompt = '') {
    let idea = customPrompt.trim();
    if (!idea) {
      if (mode === 'refine') {
        idea = ($('aiRefine')?.value || aiRefineText).trim();
      } else if (mode === 'full') {
        idea = ($('aiIdea')?.value || aiIdeaText).trim();
      } else {
        idea = ($('aiRefine')?.value || $('aiIdea')?.value || cur?.label || '换一种氛围').trim();
      }
    }
    if (!idea && (mode === 'full' || mode === 'refine')) {
      setAiBanner('err', mode === 'refine' ? '⚠ 请先输入你想让 AI 怎么改（例如：配色更暗、吉祥物换柯基）' : '⚠ 请先写一句世界创意，或直接点「🎲 随机脑洞」');
      return;
    }

    if (activeAbort) {
      try { activeAbort.abort(); } catch (_) {}
    }
    const controller = new AbortController();
    activeAbort = controller;
    setBusyUi(true);

    try {
      const live = isLiveHost();
      const rulesPayload = activeRulesPayload();
      const result = live
        ? await runDshStreamGeneration({ idea, mode, currentPack: cur, roomIndex: roomIdx, rulesPayload, signal: controller.signal })
        : await runByokGeneration({ idea, mode, currentPack: cur, roomIndex: roomIdx, rulesPayload, signal: controller.signal });

      pushUndoSnapshot();
      const prevAuthor = cur?.author || '';
      const prevBasedOn = cur?.basedOn || '';
      cur = result.pack;
      cur.id = cur.id.replace(/^u_/, '');
      if (prevAuthor && (!cur.author || cur.author === 'DSH AI')) cur.author = prevAuthor;
      if (mode !== 'full' && prevBasedOn && !cur.basedOn) cur.basedOn = prevBasedOn;
      if (mode === 'refine') aiRefineText = '';

      preview(true);
      saveDraft();
      const actionWord = mode === 'room' ? `重做第 ${roomIdx + 1} 间房` : (MODE_LABELS[mode] || '生成');
      const warnSuffix = result.warnings?.length ? `（${result.warnings[0]}）` : '';
      aiStatus = { state: 'ok', text: `✅ 已由 ${result.model} 完成「${actionWord}」→「${cur.label}」，左侧已实时渲染！${warnSuffix}` };
      setStatus(`✅ 「${cur.label}」就绪，满意点「💾 保存到本地」`);
      renderBody();
    } catch (err) {
      if (err && err.name === 'AbortError') {
        setAiBanner('', '🛑 已取消本次生成');
      } else {
        setAiBanner('err', '❌ ' + (err?.message || String(err)));
        setStatus('❌ 生成失败', true);
      }
    } finally {
      if (activeAbort === controller) activeAbort = null;
      setBusyUi(false);
    }
  }

  // ==================================================================
  // 社区主题广场（本地内置社区库 + 可选手动刷新线上最新广场）
  // ==================================================================
  function galleryBaseFor(source) {
    return source === 'online' ? PAGES_BASE : '.';
  }

  async function fetchGallery(source = 'local') {
    galleryState.loading = true;
    galleryState.error = '';
    galleryState.source = source;
    if (tab === 'gallery') renderBody();
    const base = galleryBaseFor(source);
    try {
      const resp = await fetch(`${base}/community/index.json`, { cache: source === 'online' ? 'no-cache' : 'default' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      galleryState.themes = Array.isArray(data?.themes) ? data.themes : [];
      galleryState.error = '';
    } catch (err) {
      if (location.protocol === 'file:' && source === 'local') {
        galleryState.error = '当前以本地 file:// 直接打开，浏览器限制读取本地 JSON；可点上方「🔄 检查线上广场」或通过网页版 / DSH 插件打开。';
      } else {
        galleryState.error = `加载社区广场失败：${err?.message || String(err)}`;
      }
    } finally {
      galleryState.loading = false;
      if (tab === 'gallery') renderBody();
    }
  }

  async function fetchCommunityPackBySlug(slug, source = galleryState.source) {
    const cleanSlug = String(slug || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (!cleanSlug) throw new Error('无效的主题标识');
    const cacheKey = `${source}:${cleanSlug}`;
    if (galleryPackCache.has(cacheKey)) return clone(galleryPackCache.get(cacheKey));
    const base = galleryBaseFor(source);
    const resp = await fetch(`${base}/community/themes/${cleanSlug}.json`, { cache: source === 'online' ? 'no-cache' : 'default' });
    if (!resp.ok) throw new Error(`未找到社区主题 ${cleanSlug} (HTTP ${resp.status})`);
    const raw = await resp.json();
    const r = Kit.normalize(raw);
    if (!r.ok) throw new Error(r.errors.join('；'));
    galleryPackCache.set(cacheKey, r.pack);
    return clone(r.pack);
  }

  async function loadCommunityPack(slug, { remix = false, install = false, source } = {}) {
    const src = source || galleryState.source || 'local';
    const pk = await fetchCommunityPackBySlug(slug, src);
    if (install) {
      const r = Kit.register(pk, { persist: true });
      if (r.ok) {
        onRefresh();
        onApply(r.id);
        setStatus(`✅ 已安装社区主题「${r.pack.label}」到本地`);
      }
      return r;
    }
    if (remix) {
      pushUndoSnapshot();
      cur = clone(pk);
      cur.id = (slug + '_remix').slice(0, 32);
      cur.label = (cur.label + ' 改').slice(0, 40);
      cur.basedOn = slug;
      aiStatus = { state: 'ok', text: `🧬 已载入「${pk.label}」作为二创基底！直接在下方告诉 AI 想怎么改造。` };
      if (!opened) open(Art.getTheme()?.id, 'ai');
      else { tab = 'ai'; syncDockVisuals(); renderTabs(); renderBody(); }
      preview(true);
      saveDraft();
      return { ok: true, id: cur.id, pack: cur };
    }
    const r = Kit.register(pk, { persist: false });
    if (r.ok) {
      onRefresh();
      onApply(r.id, true);
      showCommunityPreviewBar(r.pack, slug);
    }
    return r;
  }

  function showCommunityPreviewBar(pack, slug) {
    const bar = $('shareBar');
    if (!bar) return;
    bar.hidden = false;
    bar.innerHTML = `<span>🌐 正在试玩社区主题：<b>${esc(pack.label)}</b>${pack.author ? `（作者 ${esc(pack.author)}）` : ''}</span>
      <div class="rp-row">
        <button id="shInstall" class="btn-ok">💾 安装到本地</button>
        <button id="shRemix">🧬 AI 二创</button>
        <button id="shClose">关闭</button>
      </div>`;
    bar.querySelector('#shInstall').onclick = () => {
      const r = Kit.register(pack, { persist: true });
      if (r.ok) { onRefresh(); onApply(r.id); bar.hidden = true; setStatus(`✅ 已安装「${r.pack.label}」`); }
    };
    bar.querySelector('#shRemix').onclick = () => {
      bar.hidden = true;
      void loadCommunityPack(slug, { remix: true });
    };
    bar.querySelector('#shClose').onclick = () => { bar.hidden = true; };
  }

  // ==================================================================
  // 标签页渲染（极简 2 页：✨ AI 造世界 + 🌐 社区广场）
  // ==================================================================
  function renderTabs() {
    const tabs = [
      ['ai', '✨ AI 造世界'],
      ['gallery', '🌐 社区广场'],
    ];
    $('stTabs').innerHTML = tabs.map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-t="${k}">${l}</button>`).join('');
    $('stTabs').querySelectorAll('button').forEach(b => b.onclick = () => {
      tab = b.dataset.t;
      syncDockVisuals();
      renderTabs();
      renderBody();
      if (tab === 'gallery' && !galleryState.themes.length && !galleryState.loading) void fetchGallery('local');
    });
  }

  function renderBody() {
    const el = $('stBody');
    if (!el || !cur) return;

    if (tab === 'ai') {
      const live = isLiveHost();
      const byok = readByokConfig();
      const own = Object.values(Kit.userPacks);
      const roomOpts = Art.STAGES.map((s, i) => `<option value="${i}" ${i === roomIdx ? 'selected' : ''}>${i + 1}. ${esc(cur.places?.[i] || s.name)}</option>`).join('');
      const metaLine = [
        cur.mascot?.name ? `吉祥物 ${cur.mascot.name}` : '',
        typeof cur.bgm === 'string' ? `BGM ${cur.bgm}` : '',
        cur.basedOn ? `二创自 ${cur.basedOn}` : '',
      ].filter(Boolean).join(' · ');

      el.innerHTML = `
        <div class="st-sec">
          <div class="st-sec-head">
            <b>1. 一句话造新世界</b>
            <button type="button" id="aiRandom" class="st-chip">🎲 随机脑洞</button>
          </div>
          <textarea id="aiIdea" rows="2" placeholder="描述你想住进去的像素世界… 例如：暴雨夜的赛博重庆九宫格火锅店">${esc(aiIdeaText)}</textarea>
          <div class="st-chips">${INSPIRATIONS.map(([lbl], i) => `<button type="button" class="st-chip" data-insp="${i}">${esc(lbl)}</button>`).join('')}</div>
          <div class="st-rules">
            <div class="st-rule-row">
              <span>氛围</span>
              ${RULE_MOODS.map(([k, l]) => `<button type="button" class="st-chip ${rules.mood === k ? 'on' : ''}" data-rmood="${k}">${l}</button>`).join('')}
            </div>
            <div class="st-rule-row">
              <span>画风</span>
              ${RULE_SHAPES.map(([k, l]) => `<button type="button" class="st-chip ${rules.shape === k ? 'on' : ''}" data-rshape="${k}">${l}</button>`).join('')}
            </div>
            <div class="st-rule-row">
              <span>BGM</span>
              ${RULE_BGMS.map(([k, l]) => `<button type="button" class="st-chip ${rules.bgm === k ? 'on' : ''}" data-rbgm="${k}">${l}</button>`).join('')}
            </div>
          </div>
          <div class="rp-row">
            <button id="aiGenBtn" class="btn-ok" style="flex:1;padding:6px 10px;font-size:12px">✨ AI 一键造世界</button>
            <button id="aiCancelBtn" class="btn-bad" hidden>🛑 取消</button>
          </div>
          <div id="aiStatus" class="st-status" hidden></div>
        </div>

        <div class="st-sec">
          <div class="st-sec-head">
            <b>2. 对话式微调（不满意直接让 AI 改）</b>
            <button type="button" id="aiUndo" class="st-chip" ${undoStack.length ? '' : 'disabled'}>⏪ 撤销${undoStack.length ? ` (${undoStack.length})` : ''}</button>
          </div>
          <div class="st-cur" style="border-left-color:${esc(cur.accent || '#ffcc4d')}">
            <div class="st-cur-info">
              <b>${esc(cur.label)}</b>
              <span>${esc(cur.summary || metaLine || '左侧画布实时预览中')}</span>
            </div>
            <span class="mute" style="font-size:10px;flex:none">${esc(cur.mascot?.name || '')}</span>
          </div>
          <div class="rp-row" style="margin-bottom:6px">
            <input id="aiRefine" value="${esc(aiRefineText)}" placeholder="直接告诉 AI 怎么改：配色变暖 / 换柴犬吉祥物 / 改第4间房…" style="flex:1;min-width:150px">
            <button id="aiRefineBtn" class="btn-ask">✨ 让 AI 改</button>
          </div>
          <div class="st-chips">
            <button type="button" class="st-chip" data-partial="palette">🎨 换一套配色</button>
            <button type="button" class="st-chip" data-partial="quips">💬 换有梗台词</button>
            <button type="button" class="st-chip" data-partial="character">🐾 换穿搭/吉祥物</button>
          </div>
          <div class="rp-row" style="margin-top:4px">
            <select id="aiRoomSel" style="flex:1;min-width:120px">${roomOpts}</select>
            <button type="button" class="st-chip" data-partial="room">🏠 AI 重做此房</button>
          </div>
        </div>

        <div class="st-sec">
          <div class="st-sec-head">
            <b>3. 便捷工具（署名 / 导入导出 / 我的主题）</b>
          </div>
          <div class="rp-row" style="margin-bottom:6px">
            <input id="fAuthor" value="${esc(cur.author || '')}" placeholder="创作者署名（可选，分享与投稿时展示）" style="flex:1;min-width:130px">
            <button type="button" id="jDl">⬇ 导出</button>
            <label class="btn-file">⬆ 导入<input id="jUp" type="file" accept=".json,application/json" hidden></label>
          </div>
          ${own.length ? `<div class="mute" style="font-size:10px;margin:4px 0">已保存的自制主题（点名字载入继续 AI 改造）：</div>
            <div class="st-list">${own.map(p => `<span><button data-ed="${esc(p.id)}" style="padding:2px 5px">${esc(p.label)}</button><button data-del="${esc(p.id)}" title="删除" style="padding:2px 5px">✕</button></span>`).join('')}</div>` : ''}
        </div>

        ${!live ? `
        <details class="st-byok" ${byok.apiKey ? '' : 'open'}>
          <summary>🔑 网页版自带 API Key 直连（可选，仅存当前标签页内存）</summary>
          <div class="st-grid" style="margin-top:6px">
            <label>兼容 OpenAI 接口 <input id="byokEp" value="${esc(byok.endpoint)}" placeholder="https://api.deepseek.com/chat/completions"></label>
            <label>模型名 <input id="byokModel" value="${esc(byok.model)}" placeholder="deepseek-chat"></label>
          </div>
          <label style="display:flex;flex-direction:column;gap:2px;font-size:11px;color:var(--mute)">
            API Key（不落盘、不经中转）
            <input id="byokKey" type="password" value="${esc(byok.apiKey)}" placeholder="sk-...">
          </label>
        </details>` : ''}

        <details class="st-byok">
          <summary>📋 外部大模型通道（复制规则提示词 / 粘贴 JSON 导入）</summary>
          <div class="rp-row" style="margin:6px 0">
            <button type="button" id="aiCopy">📋 复制完整规则提示词</button>
            <button type="button" id="aiImport" class="btn-ok">✨ 导入下方 JSON</button>
          </div>
          <textarea id="aiPrompt" rows="4" readonly></textarea>
          <textarea id="aiPaste" rows="5" style="margin-top:6px" placeholder='把外部大模型返回的 JSON（含 \`\`\`json 或 <think> 均可自动清洗）粘贴到这里…'></textarea>
        </details>`;

      const ideaEl = el.querySelector('#aiIdea');
      const refineEl = el.querySelector('#aiRefine');
      const promptEl = el.querySelector('#aiPrompt');
      const updatePromptBox = () => {
        if (promptEl) promptEl.value = Kit.promptFor(aiIdeaText.trim(), { rules: activeRulesPayload() });
      };
      updatePromptBox();

      ideaEl.oninput = () => { aiIdeaText = ideaEl.value; updatePromptBox(); };
      ideaEl.onkeydown = e => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); void executeAiGen('full'); }
      };
      refineEl.oninput = () => { aiRefineText = refineEl.value; };
      refineEl.onkeydown = e => {
        if (e.key === 'Enter') { e.preventDefault(); void executeAiGen('refine'); }
      };

      if (aiStatus.text) setAiBanner(aiStatus.state, aiStatus.text);
      if (activeAbort) setBusyUi(true);

      el.querySelector('#aiRandom').onclick = () => {
        const pick = RANDOM_POOL[randomCursor % RANDOM_POOL.length];
        randomCursor++;
        aiIdeaText = pick;
        ideaEl.value = pick;
        updatePromptBox();
        ideaEl.focus();
      };
      el.querySelectorAll('[data-insp]').forEach(b => b.onclick = () => {
        aiIdeaText = INSPIRATIONS[+b.dataset.insp][1];
        ideaEl.value = aiIdeaText;
        updatePromptBox();
        ideaEl.focus();
      });

      const bindRuleToggle = (attr, key) => {
        el.querySelectorAll(`[${attr}]`).forEach(b => b.onclick = () => {
          const val = b.getAttribute(attr);
          rules[key] = rules[key] === val ? '' : val;
          renderBody();
        });
      };
      bindRuleToggle('data-rmood', 'mood');
      bindRuleToggle('data-rshape', 'shape');
      bindRuleToggle('data-rbgm', 'bgm');

      el.querySelector('#aiGenBtn').onclick = () => void executeAiGen('full');
      el.querySelector('#aiCancelBtn').onclick = () => { if (activeAbort) activeAbort.abort(); };
      el.querySelector('#aiUndo').onclick = undoLastChange;
      el.querySelector('#aiRefineBtn').onclick = () => void executeAiGen('refine');
      el.querySelector('#aiRoomSel').onchange = e => { roomIdx = +e.target.value; };
      el.querySelectorAll('[data-partial]').forEach(b => b.onclick = () => void executeAiGen(b.dataset.partial));

      el.querySelector('#fAuthor').oninput = e => { cur.author = e.target.value.slice(0, 40); saveDraft(); };
      el.querySelector('#jDl').onclick = () => {
        const blob = new Blob([JSON.stringify(Kit.exportable(cur), null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `pixel-world-theme-${cur.id || 'custom'}.json`;
        a.click();
      };
      el.querySelector('#jUp').onchange = async e => {
        const f = e.target.files[0]; if (!f) return;
        const r = Kit.normalize(await f.text());
        if (!r.ok) { setAiBanner('err', '❌ ' + r.errors.join('；')); return; }
        pushUndoSnapshot();
        cur = r.pack; cur.id = cur.id.replace(/^u_/, '');
        preview(true); saveDraft();
        aiStatus = { state: 'ok', text: `✅ 已导入主题「${cur.label}」，左侧已实时预览！` };
        renderBody();
      };
      el.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => {
        pushUndoSnapshot();
        cur = clone(Kit.userPacks[b.dataset.ed]);
        cur.id = cur.id.replace(/^u_/, '');
        aiStatus = { state: 'ok', text: `📂 已载入「${cur.label}」，可以直接让 AI 继续改造！` };
        preview(true); renderBody();
      });
      el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
        Kit.removeUser(b.dataset.del);
        onRefresh();
        renderBody();
      });

      if (!live) {
        const syncByok = () => saveByokConfig({
          endpoint: el.querySelector('#byokEp').value.trim() || 'https://api.deepseek.com/chat/completions',
          model: el.querySelector('#byokModel').value.trim() || 'deepseek-chat',
          apiKey: el.querySelector('#byokKey').value.trim(),
        });
        el.querySelector('#byokEp').oninput = syncByok;
        el.querySelector('#byokModel').oninput = syncByok;
        el.querySelector('#byokKey').oninput = syncByok;
      }

      el.querySelector('#aiCopy').onclick = async () => {
        try { await navigator.clipboard.writeText(promptEl.value); setAiBanner('ok', '✅ 规则提示词已复制，粘贴给任意大模型再把返回的 JSON 粘回下方即可'); }
        catch (_) { promptEl.select(); document.execCommand('copy'); setAiBanner('ok', '✅ 规则提示词已复制'); }
      };
      el.querySelector('#aiImport').onclick = () => {
        const raw = el.querySelector('#aiPaste').value.trim();
        const r = Kit.normalize(raw);
        if (!r.ok) { setAiBanner('err', '❌ ' + r.errors.join('；')); return; }
        pushUndoSnapshot();
        cur = r.pack; cur.id = cur.id.replace(/^u_/, '');
        preview(true); saveDraft();
        aiStatus = { state: 'ok', text: `✅ 已导入「${cur.label}」，左侧画布已实时预览！` };
        renderBody();
      };
    } else if (tab === 'gallery') {
      const live = isLiveHost();
      const allTags = [...new Set(galleryState.themes.flatMap(t => Array.isArray(t.tags) ? t.tags : []))];
      const q = galleryState.query.trim().toLowerCase();
      const filtered = galleryState.themes.filter(t => {
        if (galleryState.tag && !(t.tags || []).includes(galleryState.tag)) return false;
        if (!q) return true;
        return [t.label, t.summary, t.author, ...(t.tags || [])].some(x => String(x || '').toLowerCase().includes(q));
      });
      el.innerHTML = `
        <div class="rp-row" style="margin-bottom:6px">
          <input id="galSearch" value="${esc(galleryState.query)}" placeholder="搜索社区主题 / 标签 / 作者…" style="flex:1;min-width:130px">
          ${live ? `<button id="galOnline" title="按需从 GitHub Pages 拉取最新社区主题列表">🔄 检查线上广场</button>` : `<button id="galRefresh">🔄 刷新</button>`}
          <button id="galSubmit" class="btn-ok">📤 投稿主题</button>
        </div>
        <div class="st-chips">
          <button type="button" class="st-chip ${!galleryState.tag ? 'on' : ''}" data-gtag="">全部 (${galleryState.themes.length})</button>
          ${allTags.map(tg => `<button type="button" class="st-chip ${galleryState.tag === tg ? 'on' : ''}" data-gtag="${esc(tg)}">#${esc(tg)}</button>`).join('')}
        </div>
        ${galleryState.loading ? '<div class="st-status busy">⏳ 正在加载社区主题广场…<div class="st-bar"><i></i></div></div>' : ''}
        ${galleryState.error ? `<div class="st-status err">${esc(galleryState.error)}</div>` : ''}
        <div class="st-gallery">
          ${filtered.map(t => `
            <div class="st-card" style="border-top-color:${esc(t.accent || '#ffcc4d')}">
              <div class="st-card-top">
                <b>${esc(t.label)}</b>
                <span class="mute" style="font-size:10px">${t.propCount || 0} 道具 · ${esc(t.bgm || 'chiptune')}</span>
              </div>
              <div class="st-card-meta">
                作者：${t.authorUrl ? `<a href="${esc(t.authorUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--cool)">${esc(t.author || '匿名')}</a>` : esc(t.author || '社区共创')}
                ${t.basedOn ? ` · 🧬 二创自 <code>${esc(t.basedOn)}</code>` : ''}
              </div>
              ${t.summary ? `<p class="st-card-sum">${esc(t.summary)}</p>` : ''}
              ${t.tags?.length ? `<div class="st-tags">${t.tags.map(x => `<span>#${esc(x)}</span>`).join('')}</div>` : ''}
              <div class="rp-row">
                <button class="btn-ok" data-gtry="${esc(t.slug)}">▶ 试玩</button>
                <button data-gremix="${esc(t.slug)}">🧬 AI 二创</button>
                <button data-ginst="${esc(t.slug)}">💾 安装</button>
                <button data-glink="${esc(t.slug)}">🔗 短链</button>
              </div>
            </div>`).join('') || (!galleryState.loading ? '<p class="mute">暂无匹配的社区主题，点右上角「📤 投稿主题」分享你的作品！</p>' : '')}
        </div>`;

      el.querySelector('#galSearch').oninput = e => { galleryState.query = e.target.value; renderBody(); };
      const onlineBtn = el.querySelector('#galOnline');
      if (onlineBtn) onlineBtn.onclick = () => void fetchGallery('online');
      const refreshBtn = el.querySelector('#galRefresh');
      if (refreshBtn) refreshBtn.onclick = () => void fetchGallery(galleryState.source);
      el.querySelector('#galSubmit').onclick = () => void openSubmitToCommunity();
      el.querySelectorAll('[data-gtag]').forEach(b => b.onclick = () => { galleryState.tag = b.dataset.gtag; renderBody(); });
      el.querySelectorAll('[data-gtry]').forEach(b => b.onclick = async () => {
        try { await loadCommunityPack(b.dataset.gtry, { remix: false }); setStatus(`▶ 正在试玩「${b.dataset.gtry}」`); }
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
      el.querySelectorAll('[data-glink]').forEach(b => b.onclick = async () => {
        const slug = b.dataset.glink;
        const base = isLiveHost() || location.protocol === 'file:' ? `${PAGES_BASE}/` : location.href.split('#')[0].split('?')[0];
        const link = `${base}?theme=${encodeURIComponent(slug)}`;
        try { await navigator.clipboard.writeText(link); } catch (_) {}
        setStatus(`🔗 社区短链已复制：${link}`);
      });
    }
  }

  // 解析 URL 分享链接（#pack=...）
  async function checkShareHash() {
    const m = location.hash.match(/pack=([A-Za-z0-9_-]+)/);
    if (!m) return null;
    try {
      const pk = await Kit.decode(m[1]);
      const r = Kit.register(pk, { persist: false });
      if (r.ok) {
        $('shareBar').hidden = false;
        $('shareBar').innerHTML = `<span>🎁 正在预览分享主题：<b>${esc(r.pack.label)}</b>${r.pack.author ? `（作者 ${esc(r.pack.author)}）` : ''}</span>
          <div class="rp-row"><button id="shSave" class="btn-ok">保存到本地</button> <button id="shEdit">🧬 AI 二创</button> <button id="shClose">关闭</button></div>`;
        $('shSave').onclick = () => { Kit.register(pk, { persist: true }); onRefresh(); $('shareBar').hidden = true; };
        $('shEdit').onclick = () => {
          $('shareBar').hidden = true;
          pushUndoSnapshot();
          cur = clone(r.pack); cur.id = cur.id.replace(/^u_/, '') + '_remix';
          aiStatus = { state: 'ok', text: `🧬 已载入「${r.pack.label}」，直接告诉 AI 你想怎么改造！` };
          open(r.id, 'ai');
        };
        $('shClose').onclick = () => { $('shareBar').hidden = true; };
        return r.id;
      }
    } catch (e) { console.warn('share decode failed:', e); }
    return null;
  }

  function init(refreshFn, applyFn) {
    onRefresh = refreshFn; onApply = applyFn;
    if ($('btnStudio')) $('btnStudio').onclick = () => {
      if (opened && tab !== 'gallery') close();
      else open(Art.getTheme().id, 'ai');
    };
    if ($('btnGallery')) $('btnGallery').onclick = () => {
      if (opened && tab === 'gallery') close();
      else open(Art.getTheme().id, 'gallery');
    };
    if ($('closeStudio')) $('closeStudio').onclick = close;
    if ($('stSubmitTop')) $('stSubmitTop').onclick = () => void openSubmitToCommunity();
    if ($('stSave')) $('stSave').onclick = saveCurrent;
    if ($('stShare')) $('stShare').onclick = async () => {
      if (!cur) return;
      const url = await Kit.shareURL(Kit.exportable(cur));
      try { await navigator.clipboard.writeText(url); } catch (_) {}
      setStatus(`🔗 分享链接已复制（${url.length} 字符，发给朋友打开即看）`);
    };
  }

  return {
    init,
    open,
    close,
    isOpen: () => opened,
    checkShareHash,
    loadCommunityPack,
  };
})();
