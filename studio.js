'use strict';
// 🎨 像素主题工坊 2.0（分屏实时工作台 + 流式 AI 造世界/局部精修 + 社区主题广场 + 16×16 吉祥物画板 + 实时拖拽道具 + 草稿自动保存）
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
    ['🏢 深夜大厂工位', '深夜大厂程序员格子间：格子间、茶水间冰美式、白板需求评审、会议室与天台吹风'],
    ['🧋 爆单奶茶店', '手打柠檬茶与波霸奶茶店：点单收银台、摇茶吧台、煮珍珠大锅、外卖取餐架和露天卡座'],
    ['🏥 深夜急诊室', '复古像素医院急诊科：分诊台、化验室、CT 扫描核、手术工具间、病历档案与楼顶花园'],
    ['🐱 街角治愈猫咖', '温暖治愈街角猫咖：玄关消毒区、猫爬架、毛线球仓库、手冲咖啡吧台和晒太阳飘窗'],
    ['🌃 赛博重庆夜市', '霓虹立体山城赛博夜市：轻轨穿楼、九宫格火锅摊、义体修理铺、全息广告牌与江边天台'],
    ['📚 期末通宵图书馆', '大学期末周通宵自习室：刷卡闸机、占座书山、咖啡续命角、打印店和清晨林荫道'],
  ];

  const HATS = [['none','无'],['hair','短发'],['cap','鸭舌帽'],['beanie','毛线帽'],['pompom','绒球帽'],['earflap','护耳帽'],['toque','厨师帽'],['wizard','巫师帽'],['helmet','头盔'],['bun','道髻'],['crown','皇冠'],['hood','兜帽'],['tophat','高礼帽'],['porkpie','平顶礼帽'],['headband','头带'],['spiky','刺猬头'],['afro','爆炸头'],['ponytail','马尾'],['bald','光头']];
  const OUTFITS = [['shirt','衬衫'],['tee','T 恤'],['robe','长袍'],['suit','西装'],['labcoat','白大褂'],['hazmat','防护服'],['apron','围裙'],['dress','连衣裙'],['hoodie','卫衣'],['uniform','制服']];
  const SHAPES = [['normal','标准像素人'],['cutout','剪纸大圆头']];
  const EYES = [['dots','像素点眼'],['glasses','眼镜'],['shades','墨镜'],['big','大圆眼']];
  const ACCS = [['none','无'],['beard','络腮胡'],['mustache','八字胡'],['goggles','护目镜'],['respirator','防毒面具']];
  const SUBS = [['drone','无人机'],['bird','飞鸟'],['ghost','幽灵'],['clone','分身'],['cart','小推车'],['robot','机器人'],['blob','果冻怪']];
  const BUSY_W = [['rain','下雨'],['snow','下雪'],['mist','起雾'],['sand','起沙'],['leaves','落叶'],['sparkle','星光'],['ash','飘灰']];
  const STORM_W = [['thunder','雷暴闪电'],['blizzard','暴风雪'],['alarm','红色警报'],['bloodmoon','血月'],['sandstorm','沙尘暴'],['radiation','辐射绿雾']];
  const CLEAR_W = [['rainbow','彩虹'],['aurora','极光'],['confetti','彩纸庆祝'],['sunbeam','阳光束']];
  const BGM_O = [['lofi','深夜 Lo-Fi'],['chiptune','经典 8-bit'],['sitcom','欢快情景剧'],['western','西部荒野'],['rpg','RPG 冒险'],['synth','太空合成器'],['pentatonic','国风五声'],['jazz','咖啡馆爵士']];
  const PIX_PALETTE = ['#1a1c2c', '#ffffff', '#ff9a3c', '#ffec27', '#ff5d6c', '#ff77a8', '#4ade80', '#29adff', '#9c6ade', '#7e4a2b'];

  let cur = null;
  let prevId = null;
  let saved = false;
  let opened = false;
  let tab = 'ai';
  let roomIdx = 0;
  let aiIdeaText = '';
  let aiStatus = { state: '', text: '' };
  let activeAbort = null;
  let onRefresh = () => {};
  let onApply = () => {};

  // 社区广场缓存
  let galleryState = {
    loading: false,
    error: '',
    source: 'local', // 'local' | 'online'
    themes: [],
    tag: '',
    query: '',
  };
  const galleryPackCache = new Map();

  // 16×16 吉祥物画板状态
  let pixBrush = '#ff9a3c';
  let pixEraser = false;
  let pixDrawing = false;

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
        ? '🌐 像素世界社区广场 · 试玩 / 二创 / 投稿'
        : '🎨 像素主题工坊 · 实时分屏预览';
    }
    const stage = $('stage');
    if (stage) stage.classList.toggle('drag-room', opened && tab === 'rooms');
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
      tab = initTab;
      syncDockVisuals();
      renderTabs();
      renderBody();
      if (tab === 'gallery' && !galleryState.themes.length && !galleryState.loading) void fetchGallery('local');
      return;
    }
    prevId = baseId || Art.getTheme()?.id || 'workshop';
    saved = false;
    tab = initTab || 'ai';
    if (!cur || !opened) loadBasePack(prevId);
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
    setStatus('✅ 主题 JSON 已复制到剪贴板！正在打开 GitHub 投稿页面，直接粘贴提交即可');
    window.open(issueUrl, '_blank', 'noopener,noreferrer');
  }

  // ==================================================================
  // AI 生成：DSH 流式 NDJSON + Web BYOK 直连 + 局部精修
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

  async function runByokGeneration({ idea, mode, currentPack, roomIndex, signal }) {
    const cfg = readByokConfig();
    if (!cfg.apiKey) {
      throw new Error('请先在下方「网页版自带 API Key」中填写 API Key，或使用「复制提示词」手动粘贴');
    }
    if (!/^https:\/\//i.test(cfg.endpoint)) {
      throw new Error('自定义 API 地址必须以 https:// 开头');
    }
    const prompt = Kit.promptFor(idea, { mode, currentPack, roomIndex });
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

  async function runDshStreamGeneration({ idea, mode, currentPack, roomIndex, signal }) {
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
          const modeLabel = mode === 'palette' ? '重新配色' : mode === 'quips' ? '重写台词' : mode === 'room' ? `重做第 ${roomIndex + 1} 间房` : '绘制 8 房间世界';
          setAiBanner('busy', `⚡ 模型 ${ev.model || 'DSH'} 已接单，开始${modeLabel}…`);
        } else if (ev.type === 'progress') {
          const text = ev.phase === 'thinking'
            ? `🧠 ${ev.model || '模型'} 构思场景布局中（已思考 ${ev.chars || 0} 字）…`
            : `🏗 ${ev.model || '模型'} 正在输出像素蓝图（已生成 ${ev.chars || 0} 字）…`;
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

  async function executeAiGen(mode = 'full') {
    const ideaInput = $('aiIdea');
    const idea = (ideaInput ? ideaInput.value.trim() : aiIdeaText.trim()) || (mode !== 'full' ? (cur?.label || '换一种氛围') : '');
    if (!idea) {
      setAiBanner('err', '⚠ 请先输入一句话主题创意（或直接点上方灵感标签）');
      return;
    }
    aiIdeaText = idea;
    if (activeAbort) {
      try { activeAbort.abort(); } catch (_) {}
    }
    const controller = new AbortController();
    activeAbort = controller;

    const genBtn = $('aiGenBtn');
    const cancelBtn = $('aiCancelBtn');
    const partBtns = document.querySelectorAll('[data-partial]');
    if (genBtn) { genBtn.disabled = true; genBtn.textContent = '⏳ 生成中…'; }
    if (cancelBtn) cancelBtn.hidden = false;
    partBtns.forEach(b => { b.disabled = true; });

    try {
      const live = isLiveHost();
      const result = live
        ? await runDshStreamGeneration({ idea, mode, currentPack: cur, roomIndex: roomIdx, signal: controller.signal })
        : await runByokGeneration({ idea, mode, currentPack: cur, roomIndex: roomIdx, signal: controller.signal });

      cur = result.pack;
      cur.id = cur.id.replace(/^u_/, '');
      const pasteEl = $('aiPaste');
      if (pasteEl) pasteEl.value = JSON.stringify(Kit.exportable(cur), null, 2);
      preview(true);
      saveDraft();
      const actionWord = mode === 'palette' ? '重新配色' : mode === 'quips' ? '重写台词' : mode === 'room' ? `重做第 ${roomIdx + 1} 间房` : '生成';
      const warnSuffix = result.warnings?.length ? `（${result.warnings[0]}）` : '';
      setAiBanner('ok', `✅ 已由 ${result.model} ${actionWord}「${cur.label}」并实时渲染到左侧画布！${warnSuffix}`);
      setStatus(`✅ 「${cur.label}」已就绪，点右下角「💾 保存到本地」常驻菜单`);
      if (tab === 'rooms') renderBody();
    } catch (err) {
      if (err && err.name === 'AbortError') {
        setAiBanner('', '🛑 已取消本次生成');
      } else {
        setAiBanner('err', '❌ ' + (err?.message || String(err)));
        setStatus('❌ 生成失败', true);
      }
    } finally {
      if (activeAbort === controller) activeAbort = null;
      if (genBtn) { genBtn.disabled = false; genBtn.textContent = '✨ AI 一键生成'; }
      if (cancelBtn) cancelBtn.hidden = true;
      partBtns.forEach(b => { b.disabled = false; });
    }
  }

  // ==================================================================
  // 社区主题广场（本地内置社区库 + 可选手动刷新线上最新广场）
  // ==================================================================
  function galleryBaseFor(source) {
    if (source === 'online') return PAGES_BASE;
    return '.';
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
      cur = clone(pk);
      cur.id = (slug + '_remix').slice(0, 32);
      cur.label = (cur.label + ' 改').slice(0, 40);
      cur.basedOn = slug;
      if (!opened) open(Art.getTheme()?.id, 'ai');
      else { tab = 'ai'; syncDockVisuals(); renderTabs(); renderBody(); }
      preview(true);
      saveDraft();
      setAiBanner('ok', `🧬 已加载「${pk.label}」作为二创基底！可直接微调或点下方局部 AI 改造。`);
      return { ok: true, id: cur.id, pack: cur };
    }
    // 试玩预览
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
        <button id="shRemix">🧬 二创此主题</button>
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
  // 16×16 像素吉祥物编辑器
  // ==================================================================
  function mascotToGrid(mascot) {
    const grid = Array.from({ length: 16 }, () => Array(16).fill(''));
    const rows = Array.isArray(mascot?.pixels) ? mascot.pixels : [];
    const cols = mascot?.colors && typeof mascot.colors === 'object' ? mascot.colors : {};
    const h = Math.min(16, rows.length);
    const w = h ? Math.min(16, Math.max(...rows.map(r => String(r).length))) : 0;
    const ox = Math.floor((16 - w) / 2);
    const oy = Math.floor((16 - h) / 2);
    for (let y = 0; y < h; y++) {
      const line = String(rows[y]);
      for (let x = 0; x < Math.min(16, line.length); x++) {
        const ch = line[x];
        if (ch !== '.' && ch !== ' ' && cols[ch]) {
          grid[oy + y][ox + x] = cols[ch];
        }
      }
    }
    return grid;
  }

  function gridToMascot(grid) {
    let minX = 16, minY = 16, maxX = -1, maxY = -1;
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (grid[y][x]) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX) return { pixels: [], colors: {} };
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const colorToChar = new Map();
    const colors = {};
    const pixels = [];
    for (let y = minY; y <= maxY; y++) {
      let row = '';
      for (let x = minX; x <= maxX; x++) {
        const hex = grid[y][x];
        if (!hex) { row += '.'; continue; }
        let ch = colorToChar.get(hex);
        if (!ch) {
          ch = chars[colorToChar.size % chars.length];
          colorToChar.set(hex, ch);
          colors[ch] = hex;
        }
        row += ch;
      }
      pixels.push(row);
    }
    return { pixels, colors };
  }

  // ==================================================================
  // 标签页渲染
  // ==================================================================
  function renderTabs() {
    const tabs = [
      ['ai', '✨ AI 造世界'],
      ['gallery', '🌐 社区广场'],
      ['basic', '🧩 外形/吉祥物'],
      ['rooms', '🏠 8 房间'],
      ['quips', '💬 台词/天气'],
      ['json', '{} JSON'],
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

  const sel = (opts, val, cls, extra = '') => `<select class="${cls}" ${extra}>${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === val ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;

  function renderBody() {
    const el = $('stBody');
    if (!el || !cur) return;
    const c = cur.character = cur.character || {}, sa = cur.subagent = cur.subagent || {}, w = cur.weather = cur.weather || {};

    if (tab === 'ai') {
      const live = isLiveHost();
      const byok = readByokConfig();
      el.innerHTML = `
        <p class="mute" style="margin:0 0 6px">${live
          ? '说一句话，直接调用 DSH 已配置模型实时生成完整 8 房间像素世界——左侧画布即时可见！'
          : '输入创意即可生成主题包：支持填自带 API Key 网页直连，或一键复制提示词发给任意大模型再粘贴。'}</p>
        <div class="st-chips">${INSPIRATIONS.map(([lbl, prompt], i) => `<button type="button" class="st-chip" data-insp="${i}">${esc(lbl)}</button>`).join('')}</div>
        <div class="rp-row" style="margin-bottom:6px">
          <input id="aiIdea" value="${esc(aiIdeaText)}" placeholder="输入世界创意，如：深夜拉面摊 / 复古像素急诊室…" style="flex:1;min-width:160px">
          <button id="aiGenBtn" class="btn-ok">✨ AI 一键生成</button>
          <button id="aiCancelBtn" class="btn-bad" hidden>🛑 取消</button>
        </div>
        <div id="aiStatus" class="st-status" hidden></div>
        <h3>局部 AI 精修（基于当前画布主题「${esc(cur.label)}」）</h3>
        <div class="st-chips">
          <button type="button" class="st-chip" data-partial="palette">🎨 只换配色</button>
          <button type="button" class="st-chip" data-partial="quips">💬 只重写台词与梗</button>
          <button type="button" class="st-chip" data-partial="room">🏠 只重做第 ${roomIdx + 1} 间房</button>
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
        <details class="st-byok" ${live ? '' : 'open'}>
          <summary>📋 手动模式：复制提示词 / 粘贴任意大模型返回的 JSON</summary>
          <div class="rp-row" style="margin:6px 0">
            <button id="aiCopy">📋 复制完整提示词</button>
            <button id="aiImport" class="btn-ok">✨ 导入下方 JSON 并预览</button>
          </div>
          <textarea id="aiPrompt" rows="4" readonly></textarea>
          <textarea id="aiPaste" rows="6" style="margin-top:6px" placeholder='把大模型返回的 JSON（带 \`\`\`json 或 <think> 也没关系）直接粘贴到这里…'></textarea>
        </details>`;

      const ideaEl = el.querySelector('#aiIdea');
      const promptEl = el.querySelector('#aiPrompt');
      const updateP = () => {
        aiIdeaText = ideaEl.value;
        if (promptEl) promptEl.value = Kit.promptFor(aiIdeaText.trim());
      };
      updateP();
      ideaEl.oninput = updateP;
      ideaEl.onkeydown = e => {
        if (e.key === 'Enter') { e.preventDefault(); void executeAiGen('full'); }
      };
      if (aiStatus.text) setAiBanner(aiStatus.state, aiStatus.text);
      if (activeAbort) {
        el.querySelector('#aiGenBtn').disabled = true;
        el.querySelector('#aiGenBtn').textContent = '⏳ 生成中…';
        el.querySelector('#aiCancelBtn').hidden = false;
      }

      el.querySelectorAll('[data-insp]').forEach(b => b.onclick = () => {
        ideaEl.value = INSPIRATIONS[+b.dataset.insp][1];
        updateP();
        ideaEl.focus();
      });
      el.querySelector('#aiGenBtn').onclick = () => void executeAiGen('full');
      el.querySelector('#aiCancelBtn').onclick = () => { if (activeAbort) activeAbort.abort(); };
      el.querySelectorAll('[data-partial]').forEach(b => b.onclick = () => void executeAiGen(b.dataset.partial));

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
        try { await navigator.clipboard.writeText(promptEl.value); setAiBanner('ok', '✅ 提示词已复制，粘贴给任意大模型，再把返回的 JSON 粘回下方即可'); }
        catch (_) { promptEl.select(); document.execCommand('copy'); setAiBanner('ok', '✅ 提示词已复制'); }
      };
      el.querySelector('#aiImport').onclick = () => {
        const raw = el.querySelector('#aiPaste').value.trim();
        const r = Kit.normalize(raw);
        if (!r.ok) { setAiBanner('err', '❌ ' + r.errors.join('；')); return; }
        cur = r.pack;
        cur.id = cur.id.replace(/^u_/, '');
        preview(true);
        saveDraft();
        setAiBanner('ok', `✅ 已导入「${cur.label}」，左侧画布已实时预览！点底部「💾 保存到本地」常驻菜单`);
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
                <button data-gremix="${esc(t.slug)}">🧬 二创</button>
                <button data-ginst="${esc(t.slug)}">💾 安装</button>
                <button data-glink="${esc(t.slug)}">🔗 短链</button>
              </div>
            </div>`).join('') || (!galleryState.loading ? '<p class="mute">暂无匹配的社区主题，点右上角「📤 投稿主题」成为第一位创作者！</p>' : '')}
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
    } else if (tab === 'basic') {
      const own = Object.values(Kit.userPacks);
      const templates = Object.values(Kit.builtinPacks);
      const grid = mascotToGrid(cur.mascot);
      el.innerHTML = `
        <div class="st-grid">
          <label>基于内置模板克隆 ${sel([['', '— 选一个主题克隆 —'], ...templates.map(p => [p.id, p.label])], '', 'st-clone')}</label>
          <label>主题名 <input id="fLabel" value="${esc(cur.label)}"></label>
          <label>英文 ID <input id="fId" value="${esc(cur.id)}"></label>
          <label>一句话简介 <input id="fSum" value="${esc(cur.summary || '')}" placeholder="适合社区广场展示"></label>
          <label>分类标签（逗号分隔） <input id="fTags" value="${esc((cur.tags || []).join(', '))}" placeholder="治愈, 咖啡, 职场"></label>
          <label>作者 <input id="fAuthor" value="${esc(cur.author || '')}" placeholder="你的昵称 / GitHub ID"></label>
          <label>作者主页 (https://) <input id="fAuthorUrl" value="${esc(cur.authorUrl || '')}" placeholder="https://github.com/..."></label>
          <label>强调色 <input id="fAcc" type="color" value="${esc(cur.accent || '#ffcc4d')}"></label>
          <label>背景音乐 ${sel(BGM_O, typeof cur.bgm === 'string' ? cur.bgm : 'chiptune', 'fBgm')}</label>
        </div>
        <h3>小人 & 子代理外观</h3>
        <div class="st-grid">
          <label>画风 ${sel(SHAPES, c.shape || 'normal', 'fShape')}</label>
          <label>服装 ${sel(OUTFITS, c.outfit || 'shirt', 'fOutfit')}</label>
          <label>头饰/发型 ${sel(HATS, c.hat || 'hair', 'fHat')}</label>
          <label>眼睛 ${sel(EYES, c.eyes || 'dots', 'fEyes')}</label>
          <label>配饰 ${sel(ACCS, c.accessory || 'none', 'fAcc2')}</label>
          <label>肤色 <input id="fSkin" type="color" value="${esc((c.skin && c.skin[0] === '#') ? c.skin : '#ffccaa')}"></label>
          <label>发色 <input id="fHair" type="color" value="${esc((c.hair && c.hair[0] === '#') ? c.hair : '#3a2a1e')}"></label>
          <label>子代理 ${sel(SUBS, sa.style || 'drone', 'fSub')}</label>
        </div>
        <h3>🐾 吉祥物 16×16 像素画板（点击或拖动绘制，画布实时联动）</h3>
        <div class="st-grid" style="margin-bottom:6px">
          <label>吉祥物名字 <input id="fMascot" value="${esc(cur.mascot?.name || '🐾 吉祥物')}"></label>
          <label>撸猫台词（| 分隔） <input id="fPetMsgs" value="${esc((cur.mascot?.petMsgs || []).join(' | '))}" placeholder="♥ 开心~ | ♥ 再摸一下"></label>
        </div>
        <div class="st-pixwrap">
          <div id="pixGrid" class="st-pixgrid"></div>
          <div style="flex:1;min-width:130px">
            <div class="mute" style="font-size:10px;margin-bottom:4px">画笔颜色</div>
            <div class="st-swatches">
              ${PIX_PALETTE.map(hex => `<button type="button" class="st-swatch ${!pixEraser && pixBrush === hex ? 'on' : ''}" data-sw="${hex}" style="background:${hex}" title="${hex}"></button>`).join('')}
            </div>
            <div class="rp-row" style="margin-top:6px">
              <input id="pixColor" type="color" value="${esc(pixBrush)}" style="width:40px">
              <button type="button" id="pixErase" class="${pixEraser ? 'on' : ''}">🧹 橡皮</button>
              <button type="button" id="pixClear">🗑 清空</button>
            </div>
          </div>
        </div>
        ${own.length ? `<h3>我保存的主题（点击编辑或删除）</h3><div class="st-list">${own.map(p =>
          `<span><b>${esc(p.label)}</b><button data-ed="${esc(p.id)}">编辑</button><button data-del="${esc(p.id)}">删</button></span>`).join('')}</div>` : ''}`;

      el.querySelector('.st-clone').onchange = e => {
        if (!e.target.value) return;
        cur = clone(Kit.builtinPacks[e.target.value]);
        cur.id += '_copy'; cur.label += ' 改';
        renderBody(); preview(true); saveDraft();
      };
      const bind = (selStr, fn) => {
        const x = el.querySelector(selStr);
        if (x) x.oninput = x.onchange = () => { fn(x.value); preview(); saveDraft(); };
      };
      bind('#fLabel', v => cur.label = v);
      bind('#fId', v => cur.id = v.replace(/[^a-z0-9_-]/gi, '').toLowerCase());
      bind('#fSum', v => cur.summary = v.slice(0, 120));
      bind('#fTags', v => cur.tags = v.split(/[,，]/).map(s => s.trim()).filter(Boolean).slice(0, 6));
      bind('#fAuthor', v => cur.author = v);
      bind('#fAuthorUrl', v => { cur.authorUrl = /^https:\/\//i.test(v.trim()) ? v.trim() : ''; });
      bind('#fAcc', v => cur.accent = v);
      bind('.fBgm', v => cur.bgm = v);
      bind('.fShape', v => c.shape = v);
      bind('.fOutfit', v => c.outfit = v);
      bind('.fHat', v => c.hat = v);
      bind('.fEyes', v => c.eyes = v);
      bind('.fAcc2', v => c.accessory = v);
      bind('#fSkin', v => c.skin = v);
      bind('#fHair', v => c.hair = v);
      bind('.fSub', v => sa.style = v);
      bind('#fMascot', v => { cur.mascot = cur.mascot || {}; cur.mascot.name = v; });
      bind('#fPetMsgs', v => { cur.mascot = cur.mascot || {}; cur.mascot.petMsgs = v.split('|').map(s => s.trim()).filter(Boolean).slice(0, 6); });

      // 挂载 16×16 画板单元格
      const pixGridEl = el.querySelector('#pixGrid');
      const commitGrid = () => {
        const out = gridToMascot(grid);
        cur.mascot = cur.mascot || {};
        cur.mascot.pixels = out.pixels;
        cur.mascot.colors = out.colors;
        preview();
        saveDraft();
      };
      const paintCell = (cell, y, x) => {
        const val = pixEraser ? '' : pixBrush;
        if (grid[y][x] === val) return;
        grid[y][x] = val;
        cell.style.background = val || '#111524';
        commitGrid();
      };
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const cell = document.createElement('div');
          cell.className = 'st-pixcell';
          cell.style.background = grid[y][x] || '#111524';
          cell.onpointerdown = ev => { ev.preventDefault(); pixDrawing = true; paintCell(cell, y, x); };
          cell.onpointerenter = () => { if (pixDrawing) paintCell(cell, y, x); };
          pixGridEl.appendChild(cell);
        }
      }
      el.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => {
        pixBrush = b.dataset.sw;
        pixEraser = false;
        el.querySelector('#pixColor').value = pixBrush;
        el.querySelector('#pixErase').classList.remove('on');
        el.querySelectorAll('[data-sw]').forEach(s => s.classList.toggle('on', s.dataset.sw === pixBrush));
      });
      el.querySelector('#pixColor').oninput = e => {
        pixBrush = e.target.value;
        pixEraser = false;
        el.querySelector('#pixErase').classList.remove('on');
        el.querySelectorAll('[data-sw]').forEach(s => s.classList.remove('on'));
      };
      el.querySelector('#pixErase').onclick = e => {
        pixEraser = !pixEraser;
        e.target.classList.toggle('on', pixEraser);
        el.querySelectorAll('[data-sw]').forEach(s => s.classList.toggle('on', !pixEraser && s.dataset.sw === pixBrush));
      };
      el.querySelector('#pixClear').onclick = () => {
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) grid[y][x] = '';
        pixGridEl.querySelectorAll('.st-pixcell').forEach(cell => { cell.style.background = '#111524'; });
        commitGrid();
      };

      el.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { cur = clone(Kit.userPacks[b.dataset.ed]); cur.id = cur.id.replace(/^u_/, ''); renderBody(); preview(true); });
      el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { Kit.removeUser(b.dataset.del); onRefresh(); renderBody(); });
    } else if (tab === 'rooms') {
      const rm = cur.rooms[roomIdx] || (cur.rooms[roomIdx] = { wall: {}, floor: {}, props: [], useDefaults: true });
      const stNames = Art.STAGES.map((s, i) => `${i + 1} ${s.name}`);
      el.innerHTML = `
        <div class="st-tip">💡 可直接在左侧画布高亮的第 <b>${roomIdx + 1}</b> 间房内<b>鼠标拖动道具</b>摆位置！</div>
        <div class="st-rooms">${stNames.map((n, i) => `<button class="${i === roomIdx ? 'on' : ''}" data-r="${i}">${n}</button>`).join('')}</div>
        <div class="st-grid">
          <label>房间名 <input id="rPlace" value="${esc(cur.places[roomIdx] || '')}"></label>
          <label>墙面 ${sel(Kit.WALL_STYLES.map(k => [k, k]), rm.wall.style || 'brick', 'rWall')}</label>
          <label>墙色 <input id="rWc1" type="color" value="${esc((rm.wall.c1 && rm.wall.c1[0] === '#') ? rm.wall.c1 : '#2a3350')}"></label>
          <label>地板 ${sel(Kit.FLOOR_STYLES.map(k => [k, k]), rm.floor.style || 'planks', 'rFloor')}</label>
          <label>地色 <input id="rFc1" type="color" value="${esc((rm.floor.c1 && rm.floor.c1[0] === '#') ? rm.floor.c1 : '#5a3e2b')}"></label>
          <label style="flex-direction:row;align-items:center;gap:6px;margin-top:14px"><input id="rDef" type="checkbox" ${rm.useDefaults ? 'checked' : ''}> 附带默认家具</label>
        </div>
        <div class="st-add">
          <span>加道具：</span>
          ${sel(Kit.PROP_TYPES.filter(t => t !== 'sprite').map(t => [t, t]), 'sofa', 'rNewType')}
          <button id="rAddProp">＋ 添加</button>
          <button id="rAiRoom" data-partial="room" title="让 AI 单独重做这一间房">✨ AI 重做此房</button>
        </div>
        <div class="st-props">${rm.props.map((p, i) => `<div data-prow="${i}">
          <b>${esc(p.type)}</b>
          x<input type="number" min="0" max="156" value="${p.x ?? 40}" data-pi="${i}" data-k="x">
          y<input type="number" min="0" max="160" value="${p.y ?? 80}" data-pi="${i}" data-k="y">
          ${p.text !== undefined ? `字<input value="${esc(p.text)}" data-pi="${i}" data-k="text" style="width:90px">` : ''}
          <button data-pdel="${i}">✕</button>
        </div>`).join('') || '<p class="mute">这个房间还没有自定义道具。</p>'}</div>`;
      el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { roomIdx = +b.dataset.r; renderBody(); });
      el.querySelector('#rPlace').oninput = e => { cur.places[roomIdx] = e.target.value; preview(); saveDraft(); };
      el.querySelector('.rWall').onchange = e => { rm.wall.style = e.target.value; preview(); saveDraft(); };
      el.querySelector('#rWc1').oninput = e => { rm.wall.c1 = e.target.value; preview(); saveDraft(); };
      el.querySelector('.rFloor').onchange = e => { rm.floor.style = e.target.value; preview(); saveDraft(); };
      el.querySelector('#rFc1').oninput = e => { rm.floor.c1 = e.target.value; preview(); saveDraft(); };
      el.querySelector('#rDef').onchange = e => { rm.useDefaults = e.target.checked; preview(); saveDraft(); };
      el.querySelector('#rAddProp').onclick = () => {
        const type = el.querySelector('.rNewType').value;
        const p = { type, x: 50, y: 90 };
        if (type === 'sign' || type === 'text') p.text = '标语';
        rm.props.push(p);
        renderBody(); preview(); saveDraft();
      };
      el.querySelector('#rAiRoom').onclick = () => {
        tab = 'ai'; syncDockVisuals(); renderTabs(); renderBody();
        void executeAiGen('room');
      };
      el.querySelectorAll('[data-pi]').forEach(inp => inp.oninput = () => {
        const p = rm.props[+inp.dataset.pi], k = inp.dataset.k;
        p[k] = k === 'text' ? inp.value : +inp.value;
        preview(); saveDraft();
      });
      el.querySelectorAll('[data-pdel]').forEach(b => b.onclick = () => { rm.props.splice(+b.dataset.pdel, 1); renderBody(); preview(); saveDraft(); });
    } else if (tab === 'quips') {
      const q = cur.quips = cur.quips || {}, wn = cur.weatherNames = cur.weatherNames || {};
      const row = (lbl, key) => `<label>${lbl} <input data-q="${key}" value="${esc((q[key] || []).join(' | '))}" placeholder="用 | 分隔多句"></label>`;
      el.innerHTML = `
        <h3>天气与氛围</h3>
        <div class="st-grid">
          <label>忙碌天气 ${sel(BUSY_W, w.busy || 'rain', 'wBusy')}</label>
          <label>风暴天气 ${sel(STORM_W, w.storm || 'thunder', 'wStorm')}</label>
          <label>放晴彩蛋 ${sel(CLEAR_W, w.clear || 'rainbow', 'wClear')}</label>
          <label>晴朗叫法 <input data-wn="calm" value="${esc(wn.calm || '')}"></label>
          <label>忙碌叫法 <input data-wn="busy" value="${esc(wn.busy || '')}"></label>
          <label>风暴叫法 <input data-wn="storm" value="${esc(wn.storm || '')}"></label>
        </div>
        <h3>角色台词 & 梗（用 | 分隔多句）</h3>
        <div class="st-col">
          ${row('打转吐槽 (loop)', 'loop')}
          ${row('429 限流 (retry)', 'retry')}
          ${row('压缩记忆 (compact)', 'compact')}
          ${row('完工庆祝 (done)', 'done')}
          ${row('戳小人 (poke)', 'poke')}
          ${row('等批准 (wait)', 'wait')}
          <label>相遇对话（每行一句，用 / 分隔甲乙）<textarea id="qMeet" rows="3">${esc((q.meet || []).map(p => p.join(' / ')).join('\n'))}</textarea></label>
        </div>`;
      el.querySelector('.wBusy').onchange = e => { w.busy = e.target.value; preview(); saveDraft(); };
      el.querySelector('.wStorm').onchange = e => { w.storm = e.target.value; preview(); saveDraft(); };
      el.querySelector('.wClear').onchange = e => { w.clear = e.target.value; preview(); saveDraft(); };
      el.querySelectorAll('[data-wn]').forEach(i => i.oninput = () => { wn[i.dataset.wn] = i.value; preview(); saveDraft(); });
      el.querySelectorAll('[data-q]').forEach(i => i.oninput = () => { q[i.dataset.q] = i.value.split('|').map(s => s.trim()).filter(Boolean); preview(); saveDraft(); });
      el.querySelector('#qMeet').oninput = e => { q.meet = e.target.value.split('\n').map(l => l.split('/').map(s => s.trim())).filter(p => p.length >= 2); preview(); saveDraft(); };
    } else if (tab === 'json') {
      el.innerHTML = `
        <div class="rp-row" style="margin-bottom:6px">
          <button id="jApply">应用 JSON</button>
          <button id="jDl">⬇ 导出 .json</button>
          <label class="btn-file">⬆ 导入 .json<input id="jUp" type="file" accept=".json,application/json" hidden></label>
          <button id="jShare">🔗 压缩链接</button>
          <button id="jSubmit" class="btn-ok">📤 投稿广场</button>
        </div>
        <div id="jShareOut" class="mute" style="margin-bottom:6px;word-break:break-all;font-size:11px"></div>
        <textarea id="jBox" rows="16" spellcheck="false">${esc(JSON.stringify(Kit.exportable(cur), null, 2))}</textarea>`;
      el.querySelector('#jApply').onclick = () => {
        const r = Kit.normalize(el.querySelector('#jBox').value);
        if (!r.ok) { setStatus('❌ ' + r.errors.join('；'), true); return; }
        cur = r.pack; cur.id = cur.id.replace(/^u_/, '');
        preview(true); saveDraft();
        setStatus(`✅ 已应用「${cur.label}」`);
      };
      el.querySelector('#jDl').onclick = () => {
        const blob = new Blob([JSON.stringify(Kit.exportable(cur), null, 2)], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `pixel-world-theme-${cur.id || 'custom'}.json`; a.click();
      };
      el.querySelector('#jUp').onchange = async e => {
        const f = e.target.files[0]; if (!f) return;
        el.querySelector('#jBox').value = await f.text(); el.querySelector('#jApply').click();
      };
      el.querySelector('#jShare').onclick = async () => {
        const url = await Kit.shareURL(Kit.exportable(cur));
        try { await navigator.clipboard.writeText(url); } catch (_) {}
        el.querySelector('#jShareOut').innerHTML = `已复制分享链接（${url.length} 字符，零代码纯数据）：<br><a href="${esc(url)}" style="color:var(--hi)">${esc(url.slice(0, 110))}…</a>`;
      };
      el.querySelector('#jSubmit').onclick = () => void openSubmitToCommunity();
    }
  }

  // 画布拖拽道具联动钩子（供 app.js 在 rooms 标签页下调用）
  function getDragContext() {
    if (!opened || tab !== 'rooms' || !cur) return null;
    const rm = cur.rooms && cur.rooms[roomIdx];
    return { roomIdx, props: rm ? rm.props : [] };
  }
  function moveProp(propIdx, x, y) {
    const rm = cur && cur.rooms && cur.rooms[roomIdx];
    if (!rm || !rm.props || !rm.props[propIdx]) return;
    const nx = Math.max(0, Math.min(156, Math.round(x)));
    const ny = Math.max(0, Math.min(160, Math.round(y)));
    rm.props[propIdx].x = nx;
    rm.props[propIdx].y = ny;
    const row = document.querySelector(`[data-prow="${propIdx}"]`);
    if (row) {
      const ix = row.querySelector('[data-k="x"]');
      const iy = row.querySelector('[data-k="y"]');
      if (ix) ix.value = String(nx);
      if (iy) iy.value = String(ny);
    }
    preview(true);
    saveDraft();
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
          <div class="rp-row"><button id="shSave" class="btn-ok">保存到本地</button> <button id="shEdit">🧬 二创</button> <button id="shClose">关闭</button></div>`;
        $('shSave').onclick = () => { Kit.register(pk, { persist: true }); onRefresh(); $('shareBar').hidden = true; };
        $('shEdit').onclick = () => {
          $('shareBar').hidden = true;
          cur = clone(r.pack); cur.id = cur.id.replace(/^u_/, '') + '_remix';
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
    window.addEventListener('pointerup', () => { pixDrawing = false; });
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
    getDragContext,
    moveProp,
    checkShareHash,
    loadCommunityPack,
  };
})();
