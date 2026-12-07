'use strict';
// 🎨 可视化主题工作室（所见即所得编辑 + 像素道具摆放 + JSON 导入导出 + 分享链接 + 一句话 AI 提示词）
window.PixelStudio = (() => {
  const Art = window.PixelArt, Kit = window.PixelThemeKit;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  let cur = null, prevId = null, saved = false, tab = 'basic', roomIdx = 0, onRefresh = () => {}, onApply = () => {};
  const clone = o => JSON.parse(JSON.stringify(o));

  // 打开工作室（默认克隆当前主题；内置 JS 主题则给一个起步模板）
  function open(baseId) {
    prevId = baseId; saved = false;
    const src = Kit.userPacks[baseId] || Kit.builtinPacks[baseId];
    if (src) { cur = clone(src); if (Kit.builtinPacks[baseId]) { cur.id = baseId + '_copy'; cur.label = cur.label + ' 改'; } }
    else cur = clone(Kit.normalize(Kit.example).pack);
    cur.id = cur.id.replace(/^u_/, '');
    $('studioModal').hidden = false;
    renderTabs(); renderBody(); preview();
  }
  function close() {
    $('studioModal').hidden = true;
    if (!saved && prevId && Art.THEMES[prevId]) onApply(prevId);
  }

  // 实时把当前编辑中的包注册到临时预览槽并应用
  let previewTimer = 0;
  function preview(immediate) {
    clearTimeout(previewTimer);
    const run = () => {
      const tmp = clone(cur); tmp.id = '__preview';
      const r = Kit.register(tmp, { persist: false });
      $('stErr').textContent = r.ok ? (r.errors.length ? '⚠ ' + r.errors.join('；') : '') : '❌ ' + r.errors.join('；');
      if (r.ok) { onApply(r.id, true); }
    };
    if (immediate) run(); else previewTimer = setTimeout(run, 150);
  }
  function saveCurrent() {
    const r = Kit.register(cur, { persist: true });
    if (!r.ok) { $('stErr').textContent = '❌ ' + r.errors.join('；'); return; }
    saved = true; prevId = r.id;
    $('stErr').textContent = `✅ 已保存「${r.pack.label}」到本机`;
    onRefresh(); onApply(r.id);
  }

  function renderTabs() {
    const tabs = [['basic', '1 基本/外形'], ['rooms', '2 8 房间'], ['quips', '3 台词/天气'], ['json', '4 JSON'], ['ai', '✨ AI 生成']];
    $('stTabs').innerHTML = tabs.map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-t="${k}">${l}</button>`).join('');
    $('stTabs').querySelectorAll('button').forEach(b => b.onclick = () => { tab = b.dataset.t; renderTabs(); renderBody(); });
  }

  const sel = (opts, val, cls, extra = '') => `<select class="${cls}" ${extra}>${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === val ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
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

  function renderBody() {
    const el = $('stBody');
    const c = cur.character = cur.character || {}, sa = cur.subagent = cur.subagent || {}, w = cur.weather = cur.weather || {};
    if (tab === 'basic') {
      const own = Object.values(Kit.userPacks);
      const templates = Object.values(Kit.builtinPacks);
      el.innerHTML = `
        <div class="st-grid">
          <label>基于模板重做 ${sel([['', '— 选一个内置主题克隆 —'], ...templates.map(p => [p.id, p.label])], '', 'st-clone')}</label>
          <label>主题名 <input id="fLabel" value="${esc(cur.label)}"></label>
          <label>英文 ID <input id="fId" value="${esc(cur.id)}"></label>
          <label>作者 <input id="fAuthor" value="${esc(cur.author || '')}" placeholder="可选"></label>
          <label>强调色 <input id="fAcc" type="color" value="${esc(cur.accent || '#ffcc4d')}"></label>
          <label>背景音乐 ${sel(BGM_O, typeof cur.bgm === 'string' ? cur.bgm : 'chiptune', 'fBgm')}</label>
        </div>
        <h3>小人形象</h3>
        <div class="st-grid">
          <label>画风 ${sel(SHAPES, c.shape || 'normal', 'fShape')}</label>
          <label>服装 ${sel(OUTFITS, c.outfit || 'shirt', 'fOutfit')}</label>
          <label>头饰/发型 ${sel(HATS, c.hat || 'hair', 'fHat')}</label>
          <label>眼睛 ${sel(EYES, c.eyes || 'dots', 'fEyes')}</label>
          <label>配饰 ${sel(ACCS, c.accessory || 'none', 'fAcc2')}</label>
          <label>肤色 <input id="fSkin" type="color" value="${esc((c.skin && c.skin[0] === '#') ? c.skin : '#ffccaa')}"></label>
          <label>发色 <input id="fHair" type="color" value="${esc((c.hair && c.hair[0] === '#') ? c.hair : '#3a2a1e')}"></label>
          <label>子代理 ${sel(SUBS, sa.style || 'drone', 'fSub')}</label>
          <label>吉祥物名字 <input id="fMascot" value="${esc(cur.mascot?.name || '🐾 吉祥物')}"></label>
        </div>
        ${own.length ? `<h3>我保存的主题（点击编辑或删除）</h3><div class="st-list">${own.map(p =>
          `<span><b>${esc(p.label)}</b><button data-ed="${esc(p.id)}">编辑</button><button data-del="${esc(p.id)}">删</button></span>`).join('')}</div>` : ''}`;
      el.querySelector('.st-clone').onchange = e => { if (!e.target.value) return; cur = clone(Kit.builtinPacks[e.target.value]); cur.id += '_copy'; cur.label += ' 改'; renderBody(); preview(true); };
      const bind = (id, fn) => { const x = el.querySelector(id); if (x) x.oninput = x.onchange = () => { fn(x.value); preview(); }; };
      bind('#fLabel', v => cur.label = v); bind('#fId', v => cur.id = v.replace(/[^a-z0-9_-]/gi, '').toLowerCase());
      bind('#fAuthor', v => cur.author = v); bind('#fAcc', v => cur.accent = v);
      bind('.fBgm', v => cur.bgm = v); bind('.fShape', v => c.shape = v); bind('.fOutfit', v => c.outfit = v);
      bind('.fHat', v => c.hat = v); bind('.fEyes', v => c.eyes = v); bind('.fAcc2', v => c.accessory = v);
      bind('#fSkin', v => c.skin = v); bind('#fHair', v => c.hair = v); bind('.fSub', v => sa.style = v);
      bind('#fMascot', v => { cur.mascot = cur.mascot || {}; cur.mascot.name = v; });
      el.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { cur = clone(Kit.userPacks[b.dataset.ed]); cur.id = cur.id.replace(/^u_/, ''); renderBody(); preview(true); });
      el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { Kit.removeUser(b.dataset.del); onRefresh(); renderBody(); });
    } else if (tab === 'rooms') {
      const rm = cur.rooms[roomIdx] || (cur.rooms[roomIdx] = { wall: {}, floor: {}, props: [], useDefaults: true });
      const stNames = Art.STAGES.map((s, i) => `${i + 1} ${s.name}`);
      el.innerHTML = `
        <div class="st-rooms">${stNames.map((n, i) => `<button class="${i === roomIdx ? 'on' : ''}" data-r="${i}">${n}</button>`).join('')}</div>
        <div class="st-grid">
          <label>房间名 <input id="rPlace" value="${esc(cur.places[roomIdx] || '')}"></label>
          <label>墙面 ${sel(Kit.WALL_STYLES.map(k => [k, k]), rm.wall.style || 'brick', 'rWall')}</label>
          <label>墙色 <input id="rWc1" type="color" value="${esc((rm.wall.c1 && rm.wall.c1[0] === '#') ? rm.wall.c1 : '#2a3350')}"></label>
          <label>地板 ${sel(Kit.FLOOR_STYLES.map(k => [k, k]), rm.floor.style || 'planks', 'rFloor')}</label>
          <label>地色 <input id="rFc1" type="color" value="${esc((rm.floor.c1 && rm.floor.c1[0] === '#') ? rm.floor.c1 : '#5a3e2b')}"></label>
          <label><input id="rDef" type="checkbox" ${rm.useDefaults ? 'checked' : ''}> 附带默认家具</label>
        </div>
        <div class="st-add">
          <span>加一件道具：</span>
          ${sel(Kit.PROP_TYPES.filter(t => t !== 'sprite').map(t => [t, t]), 'sofa', 'rNewType')}
          <button id="rAddProp">＋ 添加</button>
        </div>
        <div class="st-props">${rm.props.map((p, i) => `<div>
          <b>${esc(p.type)}</b>
          x<input type="number" min="0" max="156" value="${p.x ?? 40}" data-pi="${i}" data-k="x">
          y<input type="number" min="0" max="160" value="${p.y ?? 80}" data-pi="${i}" data-k="y">
          ${p.text !== undefined ? `字<input value="${esc(p.text)}" data-pi="${i}" data-k="text" style="width:90px">` : ''}
          <button data-pdel="${i}">✕</button>
        </div>`).join('') || '<p class="mute">这个房间还没有自定义道具。</p>'}</div>`;
      el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { roomIdx = +b.dataset.r; renderBody(); });
      el.querySelector('#rPlace').oninput = e => { cur.places[roomIdx] = e.target.value; preview(); };
      el.querySelector('.rWall').onchange = e => { rm.wall.style = e.target.value; preview(); };
      el.querySelector('#rWc1').oninput = e => { rm.wall.c1 = e.target.value; preview(); };
      el.querySelector('.rFloor').onchange = e => { rm.floor.style = e.target.value; preview(); };
      el.querySelector('#rFc1').oninput = e => { rm.floor.c1 = e.target.value; preview(); };
      el.querySelector('#rDef').onchange = e => { rm.useDefaults = e.target.checked; preview(); };
      el.querySelector('#rAddProp').onclick = () => {
        const type = el.querySelector('.rNewType').value;
        const p = { type, x: 50, y: 90 }; if (type === 'sign' || type === 'text') p.text = '标语';
        rm.props.push(p); renderBody(); preview();
      };
      el.querySelectorAll('[data-pi]').forEach(inp => inp.oninput = () => {
        const p = rm.props[+inp.dataset.pi], k = inp.dataset.k;
        p[k] = k === 'text' ? inp.value : +inp.value; preview();
      });
      el.querySelectorAll('[data-pdel]').forEach(b => b.onclick = () => { rm.props.splice(+b.dataset.pdel, 1); renderBody(); preview(); });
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
      el.querySelector('.wBusy').onchange = e => { w.busy = e.target.value; preview(); };
      el.querySelector('.wStorm').onchange = e => { w.storm = e.target.value; preview(); };
      el.querySelector('.wClear').onchange = e => { w.clear = e.target.value; preview(); };
      el.querySelectorAll('[data-wn]').forEach(i => i.oninput = () => { wn[i.dataset.wn] = i.value; preview(); });
      el.querySelectorAll('[data-q]').forEach(i => i.oninput = () => { q[i.dataset.q] = i.value.split('|').map(s => s.trim()).filter(Boolean); preview(); });
      el.querySelector('#qMeet').oninput = e => { q.meet = e.target.value.split('\n').map(l => l.split('/').map(s => s.trim())).filter(p => p.length >= 2); preview(); };
    } else if (tab === 'json') {
      el.innerHTML = `
        <div class="rp-row" style="margin-bottom:6px">
          <button id="jApply">应用 JSON</button>
          <button id="jDl">⬇ 导出 .json</button>
          <label class="btn-file">⬆ 导入 .json<input id="jUp" type="file" accept=".json,application/json" hidden></label>
          <button id="jShare">🔗 生成分享链接</button>
        </div>
        <div id="jShareOut" class="mute" style="margin-bottom:6px;word-break:break-all"></div>
        <textarea id="jBox" rows="16" spellcheck="false">${esc(JSON.stringify(Kit.exportable(cur), null, 2))}</textarea>`;
      el.querySelector('#jApply').onclick = () => {
        const r = Kit.normalize(el.querySelector('#jBox').value);
        if (!r.ok) { $('stErr').textContent = '❌ ' + r.errors.join('；'); return; }
        cur = r.pack; cur.id = cur.id.replace(/^u_/, ''); preview(true);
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
        el.querySelector('#jShareOut').innerHTML = `已复制分享链接（${url.length} 字符，不含任何代码，打开即可体验）：<br><a href="${esc(url)}" style="color:var(--hi)">${esc(url.slice(0, 110))}…</a>`;
      };
    } else if (tab === 'ai') {
      const isLive = document.body.classList.contains('dsh-live') || (window.PixelSim && window.PixelSim.isLive && window.PixelSim.isLive());
      el.innerHTML = `
        <p class="mute" style="margin:0 0 6px">${isLive
          ? '输入想要的主题想法，点击「✨ AI 一键生成」将直接调用 DSH 已配置模型生成完整 8 房间主题并实时预览；也可复制提示词发给任意大模型。'
          : '输入想要的主题想法，点「复制提示词」发给任意大模型，再把返回的 JSON 粘贴到下方即可预览分享（接入 DSH 插件后支持直接一键生成）。'}</p>
        <div class="rp-row" style="margin-bottom:6px">
          <input id="aiIdea" placeholder="例如：赛博朋克夜市 / 哈利波特霍格沃茨 / 宫崎骏油屋…" style="flex:1;width:auto">
          <button id="aiGenBtn" class="btn-ok" ${isLive ? '' : 'title="仅在 DSH 插件实时模式可用，离线请点复制提示词"'}>✨ AI 一键生成</button>
          <button id="aiCopy">📋 复制提示词</button>
        </div>
        <textarea id="aiPrompt" rows="7" readonly></textarea>
        <h3 style="margin:8px 0 4px">把大模型返回的 JSON 粘贴到这里：</h3>
        <textarea id="aiPaste" rows="7" placeholder='粘贴 {"format":"dsh-pixel-world-theme@1", ...}'></textarea>
        <div style="text-align:right;margin-top:6px"><button id="aiImport" class="btn-ok">✨ 导入并预览</button></div>`;
      const updateP = () => { el.querySelector('#aiPrompt').value = Kit.promptFor(el.querySelector('#aiIdea').value.trim()); };
      updateP();
      el.querySelector('#aiIdea').oninput = updateP;
      const genBtn = el.querySelector('#aiGenBtn');
      async function runAiGen() {
        const idea = el.querySelector('#aiIdea').value.trim();
        if (!idea) { $('stErr').textContent = '⚠ 请先输入一句话主题创意'; return; }
        if (!(document.body.classList.contains('dsh-live') || (window.PixelSim && window.PixelSim.isLive && window.PixelSim.isLive()))) {
          $('stErr').textContent = 'ℹ 当前为离线原型模式，请点「📋 复制提示词」发给大模型，或安装 DSH 插件后使用一键生成';
          return;
        }
        genBtn.disabled = true;
        const origLabel = genBtn.textContent;
        genBtn.textContent = '⏳ 生成中…';
        $('stErr').textContent = '⏳ 正在调用 DSH 模型生成 8 房间像素世界…';
        try {
          const resp = await fetch('/pixel-world/theme-gen', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-dsh-pixel-world': '1' },
            body: JSON.stringify({ idea }),
          });
          const data = await resp.json().catch(() => null);
          if (!resp.ok || !data?.ok || !data.pack) {
            $('stErr').textContent = '❌ ' + (data?.error || `生成失败 (HTTP ${resp.status})`);
            return;
          }
          const r = Kit.normalize(data.pack);
          if (!r.ok) { $('stErr').textContent = '❌ ' + r.errors.join('；'); return; }
          cur = r.pack; cur.id = cur.id.replace(/^u_/, '');
          el.querySelector('#aiPaste').value = JSON.stringify(Kit.exportable(cur), null, 2);
          preview(true);
          $('stErr').textContent = `✅ 已由 ${data.model || 'DSH 模型'} 生成「${cur.label}」，点底部「保存到本地」即可常驻菜单`;
        } catch (err) {
          $('stErr').textContent = '❌ 请求异常：' + (err?.message || String(err));
        } finally {
          genBtn.disabled = false;
          genBtn.textContent = origLabel;
        }
      }
      genBtn.onclick = runAiGen;
      el.querySelector('#aiIdea').onkeydown = e => {
        if (e.key === 'Enter' && (document.body.classList.contains('dsh-live') || (window.PixelSim && window.PixelSim.isLive && window.PixelSim.isLive()))) {
          e.preventDefault();
          runAiGen();
        }
      };
      el.querySelector('#aiCopy').onclick = async () => {
        try { await navigator.clipboard.writeText(el.querySelector('#aiPrompt').value); $('stErr').textContent = '✅ 提示词已复制，粘贴给任意大模型即可'; }
        catch (_) { el.querySelector('#aiPrompt').select(); document.execCommand('copy'); $('stErr').textContent = '✅ 已复制'; }
      };
      el.querySelector('#aiImport').onclick = () => {
        const raw = el.querySelector('#aiPaste').value.trim().replace(/^```json\s*/i, '').replace(/```$/, '').trim();
        const r = Kit.normalize(raw);
        if (!r.ok) { $('stErr').textContent = '❌ ' + r.errors.join('；'); return; }
        cur = r.pack; cur.id = cur.id.replace(/^u_/, '');
        preview(true); $('stErr').textContent = `✅ 已加载「${cur.label}」，点底部「保存」即可常驻菜单`;
      };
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
          <div><button id="shSave" class="btn-ok">保存到本地</button> <button id="shClose">关闭</button></div>`;
        $('shSave').onclick = () => { Kit.register(pk, { persist: true }); onRefresh(); $('shareBar').hidden = true; };
        $('shClose').onclick = () => { $('shareBar').hidden = true; };
        return r.id;
      }
    } catch (e) { console.warn('share decode failed:', e); }
    return null;
  }

  function init(refreshFn, applyFn) {
    onRefresh = refreshFn; onApply = applyFn;
    $('btnStudio').onclick = () => open(Art.getTheme().id);
    $('closeStudio').onclick = close;
    $('studioModal').onclick = e => { if (e.target.id === 'studioModal') close(); };
    $('stSave').onclick = saveCurrent;
    $('stShare').onclick = async () => {
      const url = await Kit.shareURL(Kit.exportable(cur));
      try { await navigator.clipboard.writeText(url); } catch (_) {}
      $('stErr').textContent = `🔗 分享链接已复制（${url.length} 字符，可直接发给朋友）`;
    };
  }
  return { init, open, close, checkShareHash };
})();
