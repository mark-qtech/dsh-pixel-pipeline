'use strict';
// 🎨 声明式 JSON 主题核心与渲染引擎（前后端同构单一数据源 + 离屏静态层缓存）
(() => {
  const root = typeof globalThis !== 'undefined' ? globalThis : window;
  const FORMAT = 'dsh-pixel-world-theme@1';
  const HEX = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
  const STAGE_KEYS = ['input', 'prep', 'context', 'infer', 'tools', 'output', 'persist', 'next'];
  const WALL_STYLES = ['plain', 'brick', 'tile', 'stone', 'wood', 'panel', 'stripes', 'wallpaper', 'cutout', 'sky', 'desert'];
  const FLOOR_STYLES = ['planks', 'check', 'tiles', 'carpet', 'metal', 'grass', 'snow', 'sand', 'plain'];
  const AMBIENT_STYLES = ['none', 'sakura', 'steam', 'neon-rain', 'snow', 'fireflies', 'embers'];
  const PROP_TYPES = [
    'rect', 'sprite', 'text', 'window', 'lamp', 'screen', 'shelf', 'table', 'counter', 'sofa', 'plant',
    'door', 'machine', 'fire', 'campfire', 'emitter', 'gauge', 'compactor', 'core', 'flask', 'poster',
    'board', 'mountains', 'clouds', 'stars', 'moon', 'sun', 'tree', 'building', 'car', 'sign',
    'conveyor', 'portal', 'snowfall', 'rug', 'cup', 'gate', 'anvil', 'antenna', 'printer', 'cabinet',
    'parallax', 'decal',
  ];
  const BGM_PRESETS = {
    lofi: { bpm: 84, lead: 'triangle', bass: 'sine', root: 57, scale: [0, 3, 5, 7, 10], melody: [4, null, 3, null, 2, null, 3, 4, 5, null, 4, null, 2, null, null, null, 2, null, 3, 4, 3, null, 2, 1, 0, null, 1, null, 2, null, null, null], bassLine: [0, -2, -3, -1] },
    chiptune: { bpm: 120, lead: 'square', bass: 'triangle', root: 60, scale: [0, 2, 4, 5, 7, 9, 11], melody: [0, 2, 4, 7, 4, 2, 4, null, 5, 4, 2, 0, 1, null, null, null, 0, 2, 4, 7, 9, 7, 4, null, 5, 4, 2, 1, 0, null, null, null], bassLine: [0, 3, 4, 4] },
    sitcom: { bpm: 126, lead: 'square', bass: 'triangle', root: 62, scale: [0, 2, 4, 5, 7, 9, 11], melody: [0, null, 2, 4, null, 4, 5, null, 4, 2, 0, null, 1, null, 2, null, 4, null, 5, 7, null, 7, 8, null, 7, 5, 4, 2, 0, null, null, null], bassLine: [0, 5, 3, 4] },
    western: { bpm: 88, lead: 'square', bass: 'triangle', root: 52, scale: [0, 3, 5, 6, 7, 10], melody: [0, null, null, 2, 3, null, 4, null, 3, 2, 0, null, null, null, -1, null, 0, null, 2, 3, 4, null, 5, 4, 3, null, 2, null, 0, null, null, null], bassLine: [0, 0, 3, 4] },
    rpg: { bpm: 92, lead: 'triangle', bass: 'square', root: 57, scale: [0, 2, 3, 5, 7, 8, 10], melody: [4, null, 5, 6, 7, null, 6, 5, 4, null, 2, null, 3, 4, null, null, 4, null, 2, 3, 4, null, 3, 2, 1, null, 2, null, 0, null, null, null], bassLine: [0, 5, 3, 4] },
    synth: { bpm: 100, lead: 'sawtooth', bass: 'sine', root: 52, scale: [0, 3, 5, 7, 10], melody: [0, 2, 4, 7, 4, 2, 0, 2, 1, 3, 5, 8, 5, 3, 1, 3, 0, 2, 4, 7, 9, 7, 4, 2, 3, 5, 7, 10, 7, 5, 3, null], bassLine: [0, 1, -2, -1] },
    pentatonic: { bpm: 104, lead: 'triangle', bass: 'triangle', root: 62, scale: [0, 2, 4, 7, 9], melody: [4, null, 3, 2, 3, null, null, null, 2, 1, 0, 1, 2, null, null, null, 4, 5, 6, 5, 4, null, 3, null, 2, 3, 2, 1, 0, null, null, null], bassLine: [0, 3, 1, 2] },
    jazz: { bpm: 96, lead: 'triangle', bass: 'sine', root: 55, scale: [0, 2, 3, 5, 7, 9, 10], melody: [0, null, 2, 4, 6, null, 4, null, 3, 2, null, 0, 1, null, null, null, 4, null, 6, 7, 8, null, 7, 6, 4, null, 2, null, 0, null, null, null], bassLine: [0, 3, 1, 4] },
  };
  const BGM_NAMES = Object.keys(BGM_PRESETS);
  const UI_KEYS = ['bg', 'hdr', 'panel', 'panel2', 'sub', 'ink', 'mute', 'line', 'hi', 'ok', 'bad', 'cool'];
  const WALL_SET = new Set(WALL_STYLES), FLOOR_SET = new Set(FLOOR_STYLES), PROP_SET = new Set(PROP_TYPES), BGM_SET = new Set(BGM_NAMES), AMBIENT_SET = new Set(AMBIENT_STYLES);
  const DEF_PLACES = ['收件处', '安检口', '资料室', '思考间', '工具间', '出稿台', '档案室', '休息区'];
  const DEF_DESCS = ['收到新消息', '校验格式、展开引用并开启新轮次', '拼装提示词、历史与工具定义；太满就压缩', '向模型发请求并流式生成', '按工具分台作业', '排版输出最终答复', '结束轮次并落盘', '空闲待机，等待下一轮'];

  // ==================================================================
  // 12 位时间有序 Crockford Base32 短编号（无碰撞单调递增）
  // ==================================================================
  const ID_ALPHA = '0123456789abcdefghjkmnpqrstvwxyz';
  const ID_EPOCH_SEC = 1735689600;
  const SHORT_ID_RE = /^[0-9a-hjkmnp-tv-z]{12}$/;
  let _lastIdSec = -1;
  const _lastIdRand = new Uint8Array(6);

  const isShortId = s => typeof s === 'string' && SHORT_ID_RE.test(s);
  function genId() {
    const sec = Math.max(0, Math.floor(Date.now() / 1000) - ID_EPOCH_SEC);
    const rand = new Uint8Array(6);
    if (sec === _lastIdSec) {
      rand.set(_lastIdRand);
      for (let i = 5; i >= 0; i--) { rand[i] = (rand[i] + 1) & 31; if (rand[i] !== 0) break; }
    } else {
      if (root.crypto && typeof root.crypto.getRandomValues === 'function') {
        root.crypto.getRandomValues(rand);
        for (let i = 0; i < 6; i++) rand[i] &= 31;
      } else {
        for (let i = 0; i < 6; i++) rand[i] = (Math.random() * 32) | 0;
      }
      _lastIdSec = sec;
    }
    _lastIdRand.set(rand);
    let t = sec;
    const chars = new Array(12);
    for (let i = 5; i >= 0; i--) { chars[i] = ID_ALPHA[t & 31]; t = Math.floor(t / 32); }
    for (let i = 0; i < 6; i++) chars[6 + i] = ID_ALPHA[rand[i]];
    return chars.join('');
  }

  // ==================================================================
  // 容错 JSON 提取、脱敏清洗与增量补丁合并（前后端共用）
  // ==================================================================
  function scrub(v, depth = 0) {
    if (depth > 9) return undefined;
    if (typeof v === 'string') return v.replace(/[<>]/g, '').slice(0, 400);
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (typeof v === 'boolean' || v === null) return v;
    if (Array.isArray(v)) return v.slice(0, 400).map(x => scrub(x, depth + 1));
    if (typeof v === 'object') {
      const o = {};
      Object.keys(v).slice(0, 120).forEach(k => {
        if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype') o[k.slice(0, 40)] = scrub(v[k], depth + 1);
      });
      return o;
    }
    return undefined;
  }
  const strArr = (a, n, def) => Array.from({ length: n }, (_, i) => (Array.isArray(a) && typeof a[i] === 'string' && a[i].trim()) ? a[i].slice(0, 120) : def[i]);

  function tryParseObject(text) {
    if (!text) return null;
    try { const p = JSON.parse(text); if (p && typeof p === 'object' && !Array.isArray(p)) return p; } catch (_) {}
    try { const p = JSON.parse(text.replace(/,\s*([}\]])/g, '$1')); if (p && typeof p === 'object' && !Array.isArray(p)) return p; } catch (_) {}
    return null;
  }
  function extractJsonObject(rawText) {
    if (typeof rawText !== 'string') return null;
    const stripped = rawText.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
    if (!stripped) return null;
    const direct = tryParseObject(stripped);
    if (direct) return direct;
    const fence = stripped.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence && fence[1]) { const fenced = tryParseObject(fence[1].trim()); if (fenced) return fenced; }
    const start = stripped.indexOf('{');
    if (start === -1) return null;
    let depth = 0, inStr = false, esc = false;
    for (let i = start; i < stripped.length; i++) {
      const ch = stripped[i];
      if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
      if (ch === '"') { inStr = true; continue; }
      if (ch === '{') depth++;
      else if (ch === '}' && --depth === 0) {
        const balanced = tryParseObject(stripped.slice(start, i + 1));
        if (balanced) return balanced;
        break;
      }
    }
    return null;
  }

  function normalize(raw, { builtin = false, prefixUser = !builtin, defaultAuthor = '' } = {}) {
    const errors = [];
    let pk = raw;
    if (typeof raw === 'string') {
      pk = extractJsonObject(raw);
      if (!pk) {
        try { JSON.parse(raw); } catch (e) { return { ok: false, errors: ['不是合法 JSON：' + e.message] }; }
        return { ok: false, errors: ['主题包必须是一个 JSON 对象'] };
      }
    }
    if (!pk || typeof pk !== 'object' || Array.isArray(pk)) return { ok: false, errors: ['主题包必须是一个 JSON 对象'] };
    if (JSON.stringify(pk).length > 250000) return { ok: false, errors: ['主题包过大（>250KB）'] };
    pk = scrub(pk);
    if (pk.format && pk.format !== FORMAT && pk.format !== 'dsh-pixel-theme@1') errors.push(`format 应为 ${FORMAT}（已按 v1 尝试解析）`);
    let id = String(pk.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32) || genId();
    if (prefixUser && !id.startsWith('u_')) id = 'u_' + id;
    if (!prefixUser && id.startsWith('u_')) id = id.slice(2);
    const tags = Array.isArray(pk.tags) ? [...new Set(pk.tags.map(x => String(x || '').trim().slice(0, 16)).filter(Boolean))].slice(0, 6) : [];
    const authorUrl = typeof pk.authorUrl === 'string' && /^https:\/\//i.test(pk.authorUrl.trim()) ? pk.authorUrl.trim().slice(0, 160) : '';
    const bgm = BGM_SET.has(pk.bgm) ? pk.bgm : (pk.bgm && typeof pk.bgm === 'object' && Array.isArray(pk.bgm.melody) ? pk.bgm : 'chiptune');
    const out = {
      format: FORMAT, id, label: String(pk.label || id).slice(0, 40),
      author: String(pk.author || defaultAuthor).slice(0, 40),
      ...(authorUrl ? { authorUrl } : {}),
      ...(pk.summary ? { summary: String(pk.summary).slice(0, 120) } : {}),
      ...(tags.length ? { tags } : {}),
      ...(pk.basedOn ? { basedOn: String(pk.basedOn).replace(/[^a-z0-9_-]/gi, '').slice(0, 48) } : {}),
      inspiredBy: String(pk.inspiredBy || '').slice(0, 80),
      palette: {}, ui: {}, places: strArr(pk.places, 8, DEF_PLACES), descs: strArr(pk.descs, 8, DEF_DESCS),
      rooms: [], connectors: pk.connectors && typeof pk.connectors === 'object' ? pk.connectors : {},
      character: pk.character && typeof pk.character === 'object' ? pk.character : {},
      subagent: pk.subagent && typeof pk.subagent === 'object' ? pk.subagent : {},
      mascot: pk.mascot && typeof pk.mascot === 'object' ? pk.mascot : {},
      held: pk.held && typeof pk.held === 'object' ? pk.held : {},
      quips: pk.quips && typeof pk.quips === 'object' ? pk.quips : {},
      weatherNames: pk.weatherNames && typeof pk.weatherNames === 'object' ? pk.weatherNames : {},
      weather: pk.weather && typeof pk.weather === 'object' ? pk.weather : {},
      ...(typeof pk.ambient === 'string' && AMBIENT_SET.has(pk.ambient) && pk.ambient !== 'none' ? { ambient: pk.ambient } : {}),
      meet: pk.meet && typeof pk.meet === 'object' ? pk.meet : {},
      bgm, hotspots: Array.isArray(pk.hotspots) ? pk.hotspots.slice(0, 12) : [],
      accent: HEX.test(pk.accent || '') ? pk.accent : '#ffcc4d',
    };
    if (pk.palette && typeof pk.palette === 'object') Object.keys(pk.palette).slice(0, 64).forEach(k => { if (HEX.test(pk.palette[k])) out.palette[k] = pk.palette[k]; });
    if (pk.ui && typeof pk.ui === 'object') UI_KEYS.forEach(k => { if (HEX.test(pk.ui[k] || '')) out.ui[k] = pk.ui[k]; });
    const rooms = Array.isArray(pk.rooms) ? pk.rooms : [];
    for (let i = 0; i < 8; i++) {
      const r = rooms[i] && typeof rooms[i] === 'object' ? rooms[i] : {};
      const wall = r.wall && typeof r.wall === 'object' ? Object.assign({}, r.wall) : {};
      if (wall.style && !WALL_SET.has(wall.style)) wall.style = i === 7 ? 'sky' : 'brick';
      const floor = r.floor && typeof r.floor === 'object' ? Object.assign({}, r.floor) : {};
      if (floor.style && !FLOOR_SET.has(floor.style)) floor.style = i === 7 ? 'grass' : 'planks';
      const rawProps = Array.isArray(r.props) ? r.props : [];
      const props = rawProps.filter(p => p && typeof p === 'object' && PROP_SET.has(p.type)).slice(0, 90);
      const bad = rawProps.filter(p => !p || typeof p !== 'object' || !PROP_SET.has(p.type)).map(p => p && p.type);
      if (bad.length) errors.push(`房间 ${i + 1} 有未知道具类型：${[...new Set(bad)].slice(0, 5).join(', ')}（已忽略）`);
      const ambient = typeof r.ambient === 'string' && AMBIENT_SET.has(r.ambient) && r.ambient !== 'none' ? r.ambient : undefined;
      out.rooms.push({ wall, floor, props, ...(ambient ? { ambient } : {}), useDefaults: r.useDefaults !== false && !props.length ? true : !!r.useDefaults });
    }
    return { ok: true, errors, pack: out };
  }

  const sanitizeThemePack = raw => normalize(raw, { builtin: true, prefixUser: false, defaultAuthor: 'DSH AI' });

  const PATCH_ALLOWED_KEYS = new Set([
    'pixelWorldPatch', 'mode', 'roomIndex', 'label', 'summary', 'tags', 'accent', 'ui',
    'connectors', 'places', 'descs', 'roomColors', 'roomPatches', 'rooms',
    'character', 'subagent', 'mascot', 'mascotName', 'petMsgs', 'quips',
    'weatherNames', 'weather', 'ambient', 'bgm', 'place', 'desc', 'room',
  ]);
  function sanitizeThemePatch(raw) {
    const obj = typeof raw === 'string' ? extractJsonObject(raw) : raw;
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
    if (JSON.stringify(obj).length > 160000) return null;
    const clean = scrub(obj), out = {};
    Object.keys(clean).forEach(k => { if (PATCH_ALLOWED_KEYS.has(k)) out[k] = clean[k]; });
    return Object.keys(out).length ? out : null;
  }

  function mergePartialInternal(mode, basePack, rawPatch, roomIndex = 0, normOpts = {}) {
    const baseRes = normalize(basePack, normOpts);
    if (!baseRes.ok) return baseRes;
    const patch = typeof rawPatch === 'string' ? extractJsonObject(rawPatch) : rawPatch;
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return { ok: false, errors: ['模型局部更新输出不是合法 JSON 对象'] };
    const cp = scrub(patch), merged = JSON.parse(JSON.stringify(baseRes.pack));
    const applyPal = p => {
      if (HEX.test(p.accent || '')) merged.accent = p.accent;
      if (p.ui && typeof p.ui === 'object') { merged.ui = merged.ui || {}; UI_KEYS.forEach(k => { if (HEX.test(p.ui[k] || '')) merged.ui[k] = p.ui[k]; }); }
      if (p.connectors && typeof p.connectors === 'object') merged.connectors = Object.assign({}, merged.connectors, p.connectors);
      if (Array.isArray(p.roomColors)) {
        for (let i = 0; i < 8; i++) {
          const rc = p.roomColors[i], rm = merged.rooms[i];
          if (!rc || typeof rc !== 'object' || !rm) continue;
          rm.wall = rm.wall || {}; rm.floor = rm.floor || {};
          if (HEX.test(rc.wallC1 || '')) rm.wall.c1 = rc.wallC1;
          if (HEX.test(rc.wallC2 || '')) rm.wall.c2 = rc.wallC2;
          if (HEX.test(rc.floorC1 || '')) rm.floor.c1 = rc.floorC1;
          if (HEX.test(rc.floorC2 || '')) rm.floor.c2 = rc.floorC2;
        }
      }
    };
    if (mode === 'palette') applyPal(cp);
    else if (mode === 'character') {
      ['character', 'subagent', 'mascot'].forEach(k => { if (cp[k] && typeof cp[k] === 'object') merged[k] = Object.assign({}, merged[k], cp[k]); });
    } else if (mode === 'refine') {
      if (typeof cp.label === 'string' && cp.label.trim()) merged.label = cp.label.trim();
      if (typeof cp.summary === 'string' && cp.summary.trim()) merged.summary = cp.summary.trim();
      if (Array.isArray(cp.tags) && cp.tags.length) merged.tags = cp.tags;
      applyPal(cp);
      if (Array.isArray(cp.places) && cp.places.length === 8) merged.places = cp.places;
      if (Array.isArray(cp.descs) && cp.descs.length === 8) merged.descs = cp.descs;
      ['character', 'subagent', 'mascot', 'quips', 'weatherNames', 'weather'].forEach(k => {
        if (cp[k] && typeof cp[k] === 'object') merged[k] = Object.assign({}, merged[k], cp[k]);
      });
      if (typeof cp.ambient === 'string' && AMBIENT_SET.has(cp.ambient)) {
        if (cp.ambient === 'none') delete merged.ambient;
        else merged.ambient = cp.ambient;
      }
      if (typeof cp.bgm === 'string' && BGM_SET.has(cp.bgm)) merged.bgm = cp.bgm;
      if (cp.roomPatches && typeof cp.roomPatches === 'object') {
        Object.keys(cp.roomPatches).forEach(k => {
          const idx = Number(k), rm = cp.roomPatches[k];
          if (Number.isInteger(idx) && idx >= 0 && idx <= 7 && rm && typeof rm === 'object') {
            if (typeof rm.place === 'string' && rm.place.trim()) merged.places[idx] = rm.place.trim();
            if (typeof rm.desc === 'string' && rm.desc.trim()) merged.descs[idx] = rm.desc.trim();
            merged.rooms[idx] = rm.room && typeof rm.room === 'object' ? rm.room : rm;
          }
        });
      }
      if (Array.isArray(cp.rooms) && cp.rooms.length === 8) merged.rooms = cp.rooms;
    } else if (mode === 'quips') {
      if (Array.isArray(cp.places)) merged.places = strArr(cp.places, 8, merged.places);
      if (Array.isArray(cp.descs)) merged.descs = strArr(cp.descs, 8, merged.descs);
      ['quips', 'weatherNames'].forEach(k => { if (cp[k] && typeof cp[k] === 'object') merged[k] = Object.assign({}, merged[k], cp[k]); });
      if (typeof cp.mascotName === 'string' && cp.mascotName.trim()) merged.mascot = Object.assign({}, merged.mascot, { name: cp.mascotName.trim().slice(0, 32) });
      if (Array.isArray(cp.petMsgs) && cp.petMsgs.length) merged.mascot = Object.assign({}, merged.mascot, { petMsgs: cp.petMsgs.slice(0, 5) });
    } else if (mode === 'room') {
      const idx = Math.max(0, Math.min(7, Number(roomIndex) || 0));
      if (typeof cp.place === 'string' && cp.place.trim()) merged.places[idx] = cp.place.trim().slice(0, 30);
      if (typeof cp.desc === 'string' && cp.desc.trim()) merged.descs[idx] = cp.desc.trim().slice(0, 80);
      const roomObj = cp.room && typeof cp.room === 'object' ? cp.room : cp;
      if (roomObj && (roomObj.wall || roomObj.floor || Array.isArray(roomObj.props))) merged.rooms[idx] = roomObj;
    } else {
      return normalize(cp, normOpts);
    }
    return normalize(merged, normOpts);
  }
  const mergePartial = (mode, basePack, rawPatch, roomIndex = 0) => mergePartialInternal(mode, basePack, rawPatch, roomIndex);
  const mergePartialTheme = (mode, basePack, rawPatch, roomIndex = 0) => mergePartialInternal(mode, basePack, rawPatch, roomIndex, { builtin: true, prefixUser: false, defaultAuthor: 'DSH AI' });

  // ==================================================================
  // AI 提示词模板（前后端统一）
  // ==================================================================
  const PROP_DOCS = [
    'window{x,y,w,h,frame,scene:night|day|dusk|snow|desert|space|city|sea,scroll} parallax{x,y,w,h,preset:city|mountains|sea|space|bamboo,speed,sky,c1,c2,frame} lamp{x,c} screen{x,y,w,h,frame,bg,c,c2}',
    'shelf{x,y,w,h,rows,frame,bg,colors[]} table{x,y,w,h,c,top} counter{x,y,w,h,c,top} sofa{x,y,w,c,c2} plant{x,y,c,c2,pot} rug{x,y,w,c,c2}',
    'door{x,y,w,h,c,frame,glow} gate{x,y,w,c,top,beam} machine{x,y,w,h,c,lights,light} printer{x,y,c,top,light,paper,ink} cabinet{x,y,h,drawers,c,c2}',
    'gauge{x,y,h,c} compactor{x,y,w,c,c2,hot,steam,items[]} core{x,y,r,c,c2,dim} flask{x,y,c} portal{x,y,r,c,c2} anvil{x,y,c,c2,top} antenna{x,y,c,dish,tip,wave}',
    'fire{x,y,w,c1,c2} campfire{x,y,c1,c2,log} cup{x,y,c} poster{x,y,w,h,c,c2} board{x,y,w,h,bg,frame,ink,ink2} sign{x,y,w,h,text,bg,fg,blink} text{x,y,text,c,size,bg}',
    'decal{x,y,preset:lantern|neon-kanji|cat-paw|bonsai|vending|torii|arcade-cab|hotpot,c,c2,scale} conveyor{x,y,w,c,items[]} emitter{x,y,c,rate,vx,vy,life,size,grav,spread} sprite{x,y,pixels,colors,scale,frames,fps,move,flip} rect{x,y,w,h,c}',
    'mountains{x,y,w,h,c1,c2,snow} clouds{x,y,w,n,speed,c} stars{x,y,w,h,n} moon{x,y,r,c,sky,crescent} sun{x,y,r,c} tree{x,y,style:pine|round|palm|cactus,c,trunk,snow} building{x,y,w,h,c,roof,windows} car{x,y,style:rv|car,c,c2,smoke} snowfall{x,y,w,h,n}',
  ].join('\n');
  const MOOD_RULES = {
    cozy: '深夜暖灯治愈风（深色暖木/琥珀灯光，高对比易读）',
    bright: '明亮清新日常风（明快温暖色彩、轻松治愈）',
    cyber: '赛博霓虹夜景风（深蓝紫暗底 + 霓虹青粉高光）',
    guofeng: '国风古韵美学（朱红/青玉/墨金与雅致中式建筑）',
    winter: '冬日童话雪景风（冰蓝/暖炉光/飘雪氛围）',
  };
  const MOOD_RULES_EN = {
    cozy: 'Cozy midnight amber glow (dark warm wood, high readability)',
    bright: 'Bright cheerful daytime vibe (clean warm colors, cozy feel)',
    cyber: 'Cyberpunk neon night (deep navy/violet + cyan/magenta neon highlights)',
    guofeng: 'Classical Eastern aesthetics (vermilion, jade, ink-gold architecture)',
    winter: 'Winter fairy-tale snowscape (ice blue, warm hearth glow, snowfall)',
  };
  const SHAPE_RULES = {
    normal: '标准 16-bit 像素小人（character.shape="normal"）',
    cutout: '剪纸大圆头可爱风（character.shape="cutout"）',
  };
  const SHAPE_RULES_EN = {
    normal: 'Classic 16-bit pixel sprite (character.shape="normal")',
    cutout: 'Cute paper-cutout round-head sprite (character.shape="cutout")',
  };
  const CHAR_SPEC = '{"shape":"normal|cutout","skin":"#hex","hair":"#hex","pants":"#hex","outfit":"shirt|tee|robe|suit|labcoat|hazmat|apron|dress|hoodie|uniform","outfitColor":"session","hat":"none|hair|cap|beanie|pompom|earflap|toque|wizard|helmet|bun|crown|hood|tophat|porkpie|headband|spiky|afro|ponytail|bald","hatColor":"session","hatTrim":"#hex","eyes":"dots|glasses|shades|big","accessory":"none|beard|mustache|goggles|respirator","emblem":"none|bolt|atom|star"}';

  function formatRulesHint(rules, isEn = false) {
    if (!rules || typeof rules !== 'object') return '';
    const parts = [];
    const moods = isEn ? MOOD_RULES_EN : MOOD_RULES;
    const shapes = isEn ? SHAPE_RULES_EN : SHAPE_RULES;
    if (rules.mood && moods[rules.mood]) parts.push(isEn ? `Mood: ${moods[rules.mood]}` : `整体氛围：${moods[rules.mood]}`);
    if (rules.shape && shapes[rules.shape]) parts.push(isEn ? `Character style: ${shapes[rules.shape]}` : `人物画风：${shapes[rules.shape]}`);
    if (rules.bgm && BGM_SET.has(rules.bgm)) parts.push(isEn ? `BGM preset: set bgm to "${rules.bgm}"` : `背景音乐：bgm 固定为 "${rules.bgm}"`);
    if (!parts.length) return '';
    return isEn
      ? `\n## Selected Style Constraints (MUST follow)\n- ${parts.join('\n- ')}\n`
      : `\n## 用户勾选的风格规则（必须严格遵守）\n- ${parts.join('\n- ')}\n`;
  }
  function summarizePackForRefine(pk) {
    return JSON.stringify({
      label: pk.label, summary: pk.summary || '', tags: pk.tags || [], accent: pk.accent, ambient: pk.ambient || '',
      places: pk.places, character: pk.character, subagent: pk.subagent,
      mascot: pk.mascot ? { name: pk.mascot.name, petMsgs: pk.mascot.petMsgs } : {},
      weather: pk.weather, weatherNames: pk.weatherNames, bgm: pk.bgm,
      roomStyles: (pk.rooms || []).map((r, i) => ({
        room: i, place: pk.places?.[i] || '', wall: r?.wall?.style || 'brick', wallC1: r?.wall?.c1 || '',
        floor: r?.floor?.style || 'planks', floorC1: r?.floor?.c1 || '', ambient: r?.ambient || '', props: (r?.props || []).map(p => p.type),
      })),
    });
  }

  function makePrompt(idea, { mode = 'full', currentPack = null, roomIndex = 0, rules = null, patchEnvelope = true, lang = '' } = {}) {
    const isEn = lang ? lang === 'en' : false;
    const safeIdea = idea || (isEn ? 'Cyberpunk Night Market' : '赛博朋克夜市');
    const rulesBlock = formatRulesHint(rules, isEn);
    const env = m => patchEnvelope ? `"pixelWorldPatch":true,"mode":"${m}",` : '';
    if (isEn) {
      const noToolEn = patchEnvelope ? 'Do NOT call any file or shell tools. ' : '';
      if (mode === 'refine' && currentPack) {
        return `You are a 16-bit pixel-world theme designer. ${noToolEn}The user is refining theme "${currentPack.label || 'Current Theme'}".\nCurrent theme summary:\n${summarizePackForRefine(currentPack)}\n\nUser request: "${safeIdea}"${rulesBlock}\nOutput ONLY 1 compact valid JSON patch object (${patchEnvelope ? 'must include "pixelWorldPatch":true, "mode":"refine", and changed fields' : 'only changed fields'}; no markdown, no prose):\nOptional fields: label, summary, tags, accent, ambient(none|sakura|steam|neon-rain|snow|fireflies|embers), ui, connectors, places(8), descs(8), roomColors(8 {wallC1,wallC2,floorC1,floorC2}), roomPatches({"0"~"7":{place,desc,wall,floor,ambient,useDefaults:false,props}}), character(${CHAR_SPEC}), subagent({"style":"drone|bird|ghost|clone|cart|robot|blob","c1":"session","carry":"#hex"}), mascot({"name":"emoji+Name","petMsgs":[3],"sound":"meow|quack|poke|done|portal","pixels":["5~8 rows (. transparent)"],"colors":{"ch":"#hex"}}), quips, weatherNames, weather, bgm(${BGM_NAMES.join('|')}).\nProps catalog (room x:0~156, wall y:20~132, floor y:132~160; room 2 needs gauge+compactor, room 3 needs core):\n${PROP_DOCS}\nAll colors #hex; no copyrighted character names or trademarks.`;
      }
      if (mode === 'character' && currentPack) {
        return `${noToolEn}Redesign the main character outfit, subagent sprite, and pixel mascot for theme "${currentPack.label || safeIdea}" (direction: ${safeIdea}).${rulesBlock}\nOutput ONLY 1 compact JSON object (no markdown, no explanation):\n{${env('character')}"character":${CHAR_SPEC},"subagent":{"style":"drone|bird|ghost|clone|cart|robot|blob","c1":"session","carry":"#hex"},"mascot":{"name":"emoji+Mascot","kbMsg":"keyboard walk quip","petMsgs":["quip1","quip2","quip3"],"sound":"meow|quack|poke|done|portal","pixels":["6~8 equal-width rows (. transparent)"],"colors":{"ch":"#hex"}}}\nAll colors must be #hex.`;
      }
      if (mode === 'palette' && currentPack) {
        return `${noToolEn}Redesign a high-contrast color palette for theme "${currentPack.label || safeIdea}" (direction: ${safeIdea}).${rulesBlock}\nOutput ONLY 1 compact JSON object (no markdown, no explanation):\n{${env('palette')}"accent":"#hex","ui":{"bg":"#hex","hdr":"#hex","panel":"#hex","panel2":"#hex","sub":"#hex","ink":"#hex","mute":"#hex","line":"#hex","hi":"#hex","ok":"#hex","bad":"#hex","cool":"#hex"},"connectors":{"corridor":"#hex","edge":"#hex","accent":"#hex","divider":"#hex"},"roomColors":[8 {"wallC1":"#hex","wallC2":"#hex","floorC1":"#hex","floorC2":"#hex"}]}\nAll colors must be #hex.`;
      }
      if (mode === 'quips' && currentPack) {
        return `${noToolEn}Rewrite witty English room names and character quips for theme "${currentPack.label || safeIdea}" (direction: ${safeIdea}).\nOutput ONLY 1 compact JSON object (no markdown):\n{${env('quips')}"places":[8 names],"descs":[8 descriptions],"mascotName":"emoji+Name","petMsgs":[3],"weatherNames":{"calm":"emoji+Name","busy":"emoji+Name","storm":"emoji+Name","rainbow":"emoji+Name"},"quips":{"loop":[3],"retry":[3],"compact":[3],"abort":[2],"poke":[3],"done":[3],"wait":[2],"idleA":"","idleB":"","subDeliver":"","subRecv":"","meet":[["A","B"]],"meet429":[["A","B"]],"chat":[["A","B"]],"salute":["Go!"]}}\nKeep each quip punchy (≤36 chars).`;
      }
      if (mode === 'room' && currentPack) {
        const idx = Math.max(0, Math.min(7, Number(roomIndex) || 0));
        const hintsEn = ['0 Input (ladder at x18~34)', '1 Preprocess', '2 Context (must include gauge+compactor)', '3 Inference (must include core, lift x>118)', '4 Tools (stations x:24/48/74/82/108, lift x>118)', '5 Output', '6 Persist', '7 Idle Camp (outdoor feel, ladder x18~34)'];
        return `${noToolEn}Redesign Room ${idx + 1} (${hintsEn[idx]}) for theme "${currentPack.label || safeIdea}" (idea: ${safeIdea}).${rulesBlock}\nCoords x:0~156, wall y:20~132, floor y:132~160 (top 18px reserved for tag). Available props:\n${PROP_DOCS}\nOutput ONLY 1 compact JSON object:\n{${patchEnvelope ? `"pixelWorldPatch":true,"mode":"room","roomIndex":${idx},` : ''}"place":"Room Name","desc":"Short description","room":{"wall":{"style":"${WALL_STYLES.join('|')}","c1":"#hex","c2":"#hex","stars":false},"floor":{"style":"${FLOOR_STYLES.join('|')}","c1":"#hex","c2":"#hex"},"ambient":"none|sakura|steam|neon-rain|snow|fireflies|embers","useDefaults":false,"props":[6~10 props]}}`;
      }
      return `You are a 16-bit pixel-art designer. ${noToolEn}Design a complete theme pack for "Pixel World (dsh-pixel-world)" based on idea: "${safeIdea}".${rulesBlock}\nOutput ONLY 1 compact valid JSON object (no markdown, no prose, no comments) conforming strictly to ${FORMAT}.\n\n## 8-Room Layout (156×160 each; x:0~156, wall y:20~132, floor y:132~160; top 18px reserved for tag)\n0 Input (ladder x18~34) | 1 Preprocess | 2 Context (MUST include gauge+compactor) | 3 Inference (MUST include core, lift x>118) | 4 Tools (stations x:24/48/74/82/108, lift x>118) | 5 Output | 6 Persist | 7 Idle Camp (outdoor vibe, ladder x18~34).\n\n## JSON Schema (all colors #hex)\n{"format":"${FORMAT}","id":"english_short_id","label":"emoji+Theme Title","summary":"Short pitch (≤60 chars)","tags":["2~3 tags"],"author":"","accent":"#hex","ambient":"none|sakura|steam|neon-rain|snow|fireflies|embers","ui":{"bg":"#hex","hdr":"#hex","panel":"#hex","panel2":"#hex","sub":"#hex","ink":"#hex","mute":"#hex","line":"#hex","hi":"#hex","ok":"#hex","bad":"#hex","cool":"#hex"},"places":[8 room names],"descs":[8 room descriptions],"rooms":[8 {"wall":{"style":"${WALL_STYLES.join('|')}","c1":"#hex","c2":"#hex","stars":false},"floor":{"style":"${FLOOR_STYLES.join('|')}","c1":"#hex","c2":"#hex"},"useDefaults":false,"props":[5~8 props]}],"connectors":{"corridor":"#hex","edge":"#hex","accent":"#hex","divider":"#hex","ladder":{"style":"ladder|vine|stairs|rope","c1":"#hex","c2":"#hex"},"lift":{"style":"tube|rope|beam|pipe","c1":"#hex","c2":"#hex"}},"character":${CHAR_SPEC},"subagent":{"style":"drone|bird|ghost|clone|cart|robot|blob","c1":"session","carry":"#hex"},"mascot":{"name":"emoji+Mascot","petMsgs":[3],"sound":"meow|quack|poke|done|portal","pixels":["5~8 rows (. transparent)"],"colors":{"ch":"#hex"}},"quips":{"loop":[2],"retry":[2],"compact":[2],"abort":[2],"poke":[2],"done":[2],"wait":[2],"idleA":"","idleB":"","subDeliver":"","subRecv":"","meet":[["A","B"]],"meet429":[["A","B"]],"chat":[["A","B"]],"salute":["Go!"]},"weatherNames":{"calm":"emoji+Name","busy":"emoji+Name","storm":"emoji+Name","rainbow":"emoji+Name"},"weather":{"busy":"rain|snow|mist|sand|leaves|sparkle|ash","storm":"thunder|blizzard|alarm|bloodmoon|sandstorm|radiation","clear":"rainbow|aurora|confetti|sunbeam"},"bgm":"${BGM_NAMES.join('|')}","hotspots":[{"room":0,"x":54,"y":30,"w":40,"h":30,"report":true}]}\n\n## Available Props (each has type,x,y; optional when:"active|idle|compact|retry" and anim:"blink|bob|shake|float")\n${PROP_DOCS}\n\nRequirements: cohesive style, 5~8 recognizable props per room (leverage parallax windows, decal pixel landmarks & ambient particles), witty quips, no copyrighted character names or trademarks, compact JSON only.`;
    }
    const noTool = patchEnvelope ? '请不要调用任何文件或命令工具，' : '';
    if (mode === 'refine' && currentPack) {
      return `你是 16-bit 像素世界主题设计师。${noTool}用户正在修改现有主题「${currentPack.label || '当前主题'}」。\n当前主题摘要：\n${summarizePackForRefine(currentPack)}\n\n用户的修改要求：「${safeIdea}」${rulesBlock}\n只输出 1 个紧凑合法的 JSON 增量补丁对象（${patchEnvelope ? '必须包含 "pixelWorldPatch":true、"mode":"refine" 及需要改动的字段' : '仅包含需要改动的字段'}；不要 markdown、不要解释）：\n可选字段：label, summary, tags, accent, ambient(none|sakura|steam|neon-rain|snow|fireflies|embers), ui, connectors, places(8个), descs(8句), roomColors(8个{wallC1,wallC2,floorC1,floorC2}), roomPatches({"0"~"7":{place,desc,wall,floor,ambient,useDefaults:false,props}}), character(${CHAR_SPEC}), subagent({"style":"drone|bird|ghost|clone|cart|robot|blob","c1":"session","carry":"#hex"}), mascot({"name":"emoji+名","petMsgs":[3句],"sound":"meow|quack|poke|done|portal","pixels":["5~8行(.透明)"],"colors":{"字符":"#hex"}}), quips, weatherNames, weather, bgm(${BGM_NAMES.join('|')})。\n若涉及 roomPatches（坐标 x:0~156, y:20~132 墙面, y:132~160 地面；房间2须含gauge+compactor，房间3须含core），可用道具：\n${PROP_DOCS}\n所有颜色一律 #hex；不使用受版权保护角色名或商标。`;
    }
    if (mode === 'character' && currentPack) {
      return `${noTool}为像素世界主题「${currentPack.label || safeIdea}」（方向：${safeIdea}）重新设计一套全新主角穿搭、子代理造型和像素吉祥物。${rulesBlock}\n只输出 1 个紧凑 JSON 对象（不要 markdown、不要解释）：\n{${env('character')}"character":${CHAR_SPEC},"subagent":{"style":"drone|bird|ghost|clone|cart|robot|blob","c1":"session","carry":"#hex"},"mascot":{"name":"emoji+吉祥物名","kbMsg":"踩键盘台词(≤12字)","petMsgs":[3句],"sound":"meow|quack|poke|done|portal","pixels":["6~8行等宽像素(.透明)"],"colors":{"字符":"#hex"}}}\n所有颜色必须为 #hex。`;
    }
    if (mode === 'palette' && currentPack) {
      return `${noTool}为像素世界主题「${currentPack.label || safeIdea}」（方向：${safeIdea}）重新设计一套全新配色方案。${rulesBlock}\n只输出 1 个紧凑 JSON 对象（不要 markdown、不要解释）：\n{${env('palette')}"accent":"#hex","ui":{"bg":"#hex","hdr":"#hex","panel":"#hex","panel2":"#hex","sub":"#hex","ink":"#hex","mute":"#hex","line":"#hex","hi":"#hex","ok":"#hex","bad":"#hex","cool":"#hex"},"connectors":{"corridor":"#hex","edge":"#hex","accent":"#hex","divider":"#hex"},"roomColors":[8个{"wallC1":"#hex","wallC2":"#hex","floorC1":"#hex","floorC2":"#hex"}]}\n所有颜色必须为 #hex，高对比度易读。`;
    }
    if (mode === 'quips' && currentPack) {
      return `${noTool}为像素世界主题「${currentPack.label || safeIdea}」（方向：${safeIdea}）重写所有有趣有梗的中文台词与场景名称。\n只输出 1 个紧凑 JSON 对象（不要 markdown、不要解释）：\n{${env('quips')}"places":[8个场景名],"descs":[8句说明],"mascotName":"emoji+名","petMsgs":[3句],"weatherNames":{"calm":"emoji+名","busy":"emoji+名","storm":"emoji+名","rainbow":"emoji+名"},"quips":{"loop":[3句],"retry":[3句],"compact":[3句],"abort":[2句],"poke":[3句],"done":[3句],"wait":[2句],"idleA":"","idleB":"","subDeliver":"","subRecv":"","meet":[["甲","乙"]],"meet429":[["吐槽限流","回应"]],"chat":[["闲聊","回应"]],"salute":["子代理出发"]}}\n每句台词 ≤14 字，贴合主题氛围。`;
    }
    if (mode === 'room' && currentPack) {
      const idx = Math.max(0, Math.min(7, Number(roomIndex) || 0));
      const hints = ['0 输入(input,x18~34有梯子)', '1 预处理(prep)', '2 上下文(context,须含gauge+compactor)', '3 推理(infer,须含core,x>118有电梯)', '4 工具(tools,工位x:24/48/74/82/108,x>118有电梯)', '5 输出(output)', '6 归档(persist)', '7 休息区(next,偏户外,x18~34有梯子)'];
      return `${noTool}为像素世界主题「${currentPack.label || safeIdea}」（创意：${safeIdea}）重新设计第 ${idx + 1} 间房（${hints[idx]}）。${rulesBlock}\n坐标 x:0~156, y:20~132 墙面, y:132~160 地面（顶部 18px 留给标签）。可用道具：\n${PROP_DOCS}\n只输出 1 个紧凑 JSON 对象（不要 markdown、不要解释）：\n{${patchEnvelope ? `"pixelWorldPatch":true,"mode":"room","roomIndex":${idx},` : ''}"place":"2~6字场景名","desc":"≤20字说明","room":{"wall":{"style":"${WALL_STYLES.join('|')}","c1":"#hex","c2":"#hex","stars":false},"floor":{"style":"${FLOOR_STYLES.join('|')}","c1":"#hex","c2":"#hex"},"ambient":"none|sakura|steam|neon-rain|snow|fireflies|embers","useDefaults":false,"props":[6~10个道具]}}`;
    }
    return `你是 16-bit 像素美术设计师。${noTool}请为「像素世界（dsh-pixel-world）」设计一套完整主题包，创意：「${safeIdea}」。${rulesBlock}\n只输出 1 个紧凑合法的 JSON 对象（不要 markdown、不要解释、不要注释），严格遵守格式 ${FORMAT}。\n\n## 8 房间布局（每间 156×160；x:0~156, y:20~132 墙面, y:132~160 地面；顶部 18px 留给铭牌）\n0 输入(input, x18~34有梯子) | 1 预处理(prep) | 2 上下文(context, 必须含 gauge+compactor) | 3 推理(infer, 必须含 core, x>118有电梯) | 4 工具(tools, 工位x:24/48/74/82/108, x>118有电梯) | 5 输出(output) | 6 归档(persist) | 7 休息区(next, 偏户外, x18~34有梯子)。\n\n## JSON 结构（颜色一律 #hex）\n{"format":"${FORMAT}","id":"english_short_id","label":"emoji+中文主题名","summary":"一句简介(≤30字)","tags":["2~3个标签"],"author":"","accent":"#hex","ambient":"none|sakura|steam|neon-rain|snow|fireflies|embers","ui":{"bg":"#hex","hdr":"#hex","panel":"#hex","panel2":"#hex","sub":"#hex","ink":"#hex","mute":"#hex","line":"#hex","hi":"#hex","ok":"#hex","bad":"#hex","cool":"#hex"},"places":[8个场景名],"descs":[8句场景说明],"rooms":[8个{"wall":{"style":"${WALL_STYLES.join('|')}","c1":"#hex","c2":"#hex","stars":false},"floor":{"style":"${FLOOR_STYLES.join('|')}","c1":"#hex","c2":"#hex"},"useDefaults":false,"props":[5~8个道具]}],"connectors":{"corridor":"#hex","edge":"#hex","accent":"#hex","divider":"#hex","ladder":{"style":"ladder|vine|stairs|rope","c1":"#hex","c2":"#hex"},"lift":{"style":"tube|rope|beam|pipe","c1":"#hex","c2":"#hex"}},"character":${CHAR_SPEC},"subagent":{"style":"drone|bird|ghost|clone|cart|robot|blob","c1":"session","carry":"#hex"},"mascot":{"name":"emoji+吉祥物名","petMsgs":[3句],"sound":"meow|quack|poke|done|portal","pixels":["5~8行等宽像素(.透明)"],"colors":{"字符":"#hex"}},"quips":{"loop":[2句],"retry":[2句],"compact":[2句],"abort":[2句],"poke":[2句],"done":[2句],"wait":[2句],"idleA":"","idleB":"","subDeliver":"","subRecv":"","meet":[["甲","乙"]],"meet429":[["吐槽","回"]],"chat":[["聊","回"]],"salute":["出发"]},"weatherNames":{"calm":"emoji+名","busy":"emoji+名","storm":"emoji+名","rainbow":"emoji+名"},"weather":{"busy":"rain|snow|mist|sand|leaves|sparkle|ash","storm":"thunder|blizzard|alarm|bloodmoon|sandstorm|radiation","clear":"rainbow|aurora|confetti|sunbeam"},"bgm":"${BGM_NAMES.join('|')}","hotspots":[{"room":0,"x":54,"y":30,"w":40,"h":30,"report":true}]}\n\n## 可用道具（props 元素，均有 type,x,y；可加 when:"active|idle|compact|retry" 与 anim:"blink|bob|shake|float"）\n${PROP_DOCS}\n\n要求：风格统一鲜明、8 间房各 5~8 个高辨识度道具（善用 parallax 视差窗景、decal 精致像素地标与 ambient 氛围粒子）、台词好玩有梗（每句 ≤14 字）、不使用受版权保护角色名或商标、直接输出紧凑 JSON。`;
  }
  const promptFor = (idea, opts = {}) => makePrompt(idea || (opts.lang === 'en' ? '(Describe your theme idea, e.g. Cyberpunk Night Market)' : '（在这里写你的创意，例如：赛博朋克夜市）'), Object.assign({ patchEnvelope: true }, opts));
  const buildThemePrompt = (idea, opts = {}) => makePrompt(idea || (opts.lang === 'en' ? 'Cyberpunk Night Market' : '赛博朋克夜市'), Object.assign({ patchEnvelope: false }, opts));

  root.PixelThemeCore = {
    FORMAT, WALL_STYLES, FLOOR_STYLES, AMBIENT_STYLES, PROP_TYPES, BGM_PRESETS: BGM_NAMES, UI_KEYS,
    isShortId, generateShortId: genId, extractJsonObject,
    sanitizeThemePack, sanitizeThemePatch, mergePartialTheme, buildThemePrompt,
  };

  // 若在 Node 服务端（无 PixelArt 画布上下文）加载，仅导出同构校验核心即可返回
  if (!root.PixelArt) return;

  // ==================================================================
  // 浏览器端像素编译与离屏静态层缓存渲染器
  // ==================================================================
  const Art = root.PixelArt, A = Art.api;
  const { W, H, RW, RH, MX, TOP_Y, BOT_Y, WALK_TOP, WALK_BOT, X_LADDER, X_TUBE, P, STAGES } = A;
  const { hash, spawn, burst, addMeteor, boostSpecial, firework } = A;
  const CORR = { x: MX, y: TOP_Y + RH, w: W - MX * 2, h: BOT_Y - TOP_Y - RH };

  let targetCtx = null;
  const g = () => targetCtx || A.ctx();
  const R = (x, y, w, h, c) => { const cx = g(); cx.fillStyle = c; cx.fillRect(x | 0, y | 0, w | 0, h | 0); };
  const alpha = (a, fn) => { const c = g(), o = c.globalAlpha; c.globalAlpha = Math.max(0, Math.min(1, a)) * o; fn(); c.globalAlpha = o; };
  const num = (v, d, lo = -9999, hi = 9999) => (typeof v === 'number' && isFinite(v)) ? Math.max(lo, Math.min(hi, v)) : d;
  const drawFloorTo = (s, a, b, trim) => {
    const fy = s.y + 132;
    R(s.x, fy, s.w, 28, a); R(s.x, fy, s.w, 3, trim);
    for (let px = s.x + 8; px < s.x + s.w; px += 20) R(px, fy + 4, 1, 24, b);
    R(s.x, fy + 14, s.w, 1, b); R(s.x, fy + 9, s.w, 11, '#ffffff0e');
  };
  const drawBrickTo = (x, y, w, h, base, seam, shade) => {
    R(x, y, w, h, base); R(x, y, w, 10, shade);
    for (let ry = y + 14; ry < y + h - 22; ry += 10) {
      R(x, ry, w, 1, seam);
      const off = ((ry / 10) | 0) % 2 ? 9 : 0;
      for (let rx = x + off; rx < x + w; rx += 18) R(rx, ry, 1, 10, seam);
    }
  };

  function mkC(pk) {
    return (v, d, s) => {
      if (typeof v === 'string') {
        if (v === 'session' && s) return s.color;
        if (HEX.test(v)) return v;
        if (v[0] === '$') { const k = v.slice(1); if (pk.palette[k]) return pk.palette[k]; if (P[k]) return P[k]; }
      }
      return d;
    };
  }

  const WALLS = {
    plain(s, w, C) { R(s.x, s.y, s.w, 132, C(w.c1, '#2a3048')); R(s.x, s.y, s.w, 10, C(w.top, '#1e2336')); },
    brick(s, w, C) { drawBrickTo(s.x, s.y, s.w, 132, C(w.c1, '#2a3350'), C(w.c2, '#1f2740'), C(w.top, '#182034')); },
    tile(s, w, C) {
      R(s.x, s.y, s.w, 132, C(w.c1, '#efe6d6')); R(s.x, s.y, s.w, 12, C(w.top, '#5a3a2a'));
      for (let ry = s.y + 16; ry < s.y + 110; ry += 12) { R(s.x, ry, s.w, 1, C(w.c2, '#d8ccb6')); for (let rx = s.x; rx < s.x + s.w; rx += 16) R(rx, ry, 1, 12, C(w.c2, '#d8ccb6')); }
    },
    stone(s, w, C) {
      const c2 = C(w.c2, '#2e221b'); R(s.x, s.y, s.w, 132, C(w.c1, '#3b2e26')); R(s.x, s.y, s.w, 10, C(w.top, '#211812'));
      for (let ry = s.y + 14; ry < s.y + 110; ry += 14) { R(s.x, ry, s.w, 1, c2); const off = ((ry / 14) | 0) % 2 ? 12 : 0; for (let rx = s.x + off; rx < s.x + s.w; rx += 24) R(rx, ry, 1, 14, c2); }
    },
    wood(s, w, C) {
      const c2 = C(w.c2, '#5a3a22'); R(s.x, s.y, s.w, 132, C(w.c1, '#7a5232')); R(s.x, s.y, s.w, 10, C(w.top, '#3e2614'));
      for (let rx = s.x + 6; rx < s.x + s.w; rx += 12) { R(rx, s.y + 10, 1, 122, c2); R(rx + 4, s.y + 20 + hash(rx) * 70, 2, 6, c2); }
    },
    panel(s, w, C) {
      const c2 = C(w.c2, '#1b2a44'); R(s.x, s.y, s.w, 132, C(w.c1, '#26385a')); R(s.x, s.y, s.w, 10, C(w.top, '#131d30'));
      for (let ry = s.y + 12; ry < s.y + 120; ry += 24) for (let rx = s.x + 2; rx < s.x + s.w; rx += 30) { R(rx, ry, 28, 1, c2); R(rx, ry, 1, 22, c2); R(rx + 2, ry + 2, 1, 1, '#ffffff33'); R(rx + 25, ry + 2, 1, 1, '#ffffff33'); }
    },
    stripes(s, w, C) {
      R(s.x, s.y, s.w, 132, C(w.c1, '#c9b6e0')); for (let rx = s.x; rx < s.x + s.w; rx += 12) R(rx, s.y, 6, 132, C(w.c2, '#b39dd0'));
      R(s.x, s.y, s.w, 10, C(w.top, '#5b3f7a'));
    },
    wallpaper(s, w, C) {
      R(s.x, s.y, s.w, 132, C(w.c1, '#e9d8b4')); R(s.x, s.y, s.w, 10, C(w.top, '#6b4a2e'));
      for (let ry = s.y + 16; ry < s.y + 120; ry += 12) for (let rx = s.x + ((ry / 12 | 0) % 2 ? 6 : 0); rx < s.x + s.w; rx += 12) R(rx, ry, 2, 2, C(w.c2, '#cdb48a'));
    },
    cutout(s, w, C) {
      R(s.x, s.y, s.w, 132, C(w.c1, '#9fd3f0'));
      for (let i = 0; i < 30; i++) R(s.x + hash(i * 7 + s.x) * s.w, s.y + 12 + hash(i * 3 + s.x) * 110, 1, 1, C(w.c2, '#ffffff55'));
      R(s.x, s.y, s.w, 6, C(w.top, '#6aa8d0'));
    },
    sky(s, w, C, t) {
      const c1 = C(w.c1, '#0f1734'), c2 = C(w.c2, '#2a3a6e');
      R(s.x, s.y, s.w, 132, c1); alpha(0.5, () => R(s.x, s.y + 60, s.w, 72, c2)); alpha(0.5, () => R(s.x, s.y + 96, s.w, 36, c2));
      if (w.stars) for (let i = 0; i < 18; i++) R(s.x + 4 + hash(i * 5 + 3) * (s.w - 8), s.y + 10 + hash(i * 9 + 1) * 70, 1, 1, Math.sin(t * 2 + i) > 0 ? P.wh : '#6b7db3');
    },
    desert(s, w, C) {
      R(s.x, s.y, s.w, 132, C(w.c1, '#f2a65a')); alpha(0.6, () => R(s.x, s.y + 40, s.w, 40, C(w.top, '#f7c977')));
      const c2 = C(w.c2, '#d98c3f');
      for (let i = 0; i < s.w; i += 4) { const hh = 18 + Math.sin((s.x + i) * 0.05) * 8 + hash(i) * 3; R(s.x + i, s.y + 132 - hh, 4, hh, c2); }
    },
  };
  const FLOORS = {
    planks(s, f, C) { drawFloorTo(s, C(f.c1, '#5a3e2b'), C(f.c2, '#46301f'), C(f.trim, '#7a5a42')); },
    check(s, f, C) { const fy = s.y + 132; R(s.x, fy, s.w, 28, C(f.c1, '#d8c3a5')); R(s.x, fy, s.w, 3, C(f.trim, '#8f5236'));
      for (let gx = 0; gx < 10; gx++) for (let gy = 0; gy < 2; gy++) if ((gx + gy) % 2) R(s.x + gx * 16, fy + 4 + gy * 12, 16, 12, C(f.c2, '#c5ad8b')); },
    tiles(s, f, C) { const fy = s.y + 132; R(s.x, fy, s.w, 28, C(f.c1, '#7a8494')); R(s.x, fy, s.w, 3, C(f.trim, '#a3adbd'));
      for (let px = s.x; px < s.x + s.w; px += 14) R(px, fy + 3, 1, 25, C(f.c2, '#5f6878')); R(s.x, fy + 15, s.w, 1, C(f.c2, '#5f6878')); },
    carpet(s, f, C) { const fy = s.y + 132; R(s.x, fy, s.w, 28, C(f.c1, '#7a2a3a')); R(s.x, fy, s.w, 3, C(f.trim, '#c9a24a'));
      for (let px = s.x + 6; px < s.x + s.w; px += 12) R(px, fy + 12, 4, 4, C(f.c2, '#9a3a4e')); },
    metal(s, f, C) { const fy = s.y + 132; R(s.x, fy, s.w, 28, C(f.c1, '#3a4252')); R(s.x, fy, s.w, 3, C(f.trim, '#6a7488'));
      for (let px = s.x + 4; px < s.x + s.w; px += 10) for (let py = fy + 6; py < fy + 26; py += 8) R(px, py, 2, 1, C(f.c2, '#525c70')); },
    grass(s, f, C) { const fy = s.y + 132; R(s.x, fy, s.w, 28, C(f.c1, '#3e7a3a')); R(s.x, fy, s.w, 3, C(f.trim, '#5aa04e'));
      for (let i = 0; i < 26; i++) R(s.x + hash(i + s.x) * s.w, fy + 4 + hash(i * 3) * 20, 1, 3, C(f.c2, '#2e5e2a')); },
    snow(s, f, C) { const fy = s.y + 132; R(s.x, fy, s.w, 28, C(f.c1, '#eef4fb')); R(s.x, fy, s.w, 3, C(f.trim, '#ffffff'));
      for (let i = 0; i < 14; i++) R(s.x + hash(i + s.x) * s.w, fy + 6 + hash(i * 5) * 18, 4, 1, C(f.c2, '#cfdcec')); },
    sand(s, f, C) { const fy = s.y + 132; R(s.x, fy, s.w, 28, C(f.c1, '#e3b26b')); R(s.x, fy, s.w, 3, C(f.trim, '#f0c98a'));
      for (let i = 0; i < 20; i++) R(s.x + hash(i + s.x) * s.w, fy + 5 + hash(i * 7) * 20, 2, 1, C(f.c2, '#c9934e')); },
    plain(s, f, C) { const fy = s.y + 132; R(s.x, fy, s.w, 28, C(f.c1, '#3a3a48')); R(s.x, fy, s.w, 3, C(f.trim, '#55556a')); },
  };

  function drawPixels(rows, colors, x, y, scale, C, flip) {
    if (!Array.isArray(rows)) return;
    const sc = Math.max(1, Math.min(4, scale | 0 || 1)), n = Math.min(48, rows.length);
    for (let ry = 0; ry < n; ry++) {
      const row = String(rows[ry]).slice(0, 48);
      for (let rx = 0; rx < row.length; rx++) {
        const ch = row[rx]; if (ch === '.' || ch === ' ') continue;
        const col = C(colors && colors[ch], null); if (!col) continue;
        R(x + (flip ? (row.length - 1 - rx) : rx) * sc, y + ry * sc, sc, sc, col);
      }
    }
  }

  const PROPS = {
    rect(s, p, t, st, C) { R(s.x + num(p.x, 0), s.y + num(p.y, 0), num(p.w, 8, 0, 160), num(p.h, 8, 0, 160), C(p.c, '#888888')); },
    sprite(s, p, t, st, C) {
      let rows = p.pixels;
      if (Array.isArray(p.frames) && p.frames.length) rows = p.frames[Math.floor(t * num(p.fps, 4, 0.5, 20)) % p.frames.length];
      let ox = 0, oy = 0;
      if (p.move && typeof p.move === 'object') {
        const sp = num(p.move.speed, 1, -20, 20), rg = num(p.move.range, 20, 0, 640);
        ox = p.move.loop ? ((t * sp * 20) % (rg || 1) + (rg || 1)) % (rg || 1) : Math.round(Math.sin(t * sp) * rg);
        if (p.move.axis === 'y') { oy = ox; ox = 0; }
      }
      drawPixels(rows, p.colors, s.x + num(p.x, 0) + ox, s.y + num(p.y, 0) + oy, p.scale, C, !!p.flip);
    },
    text(s, p, t, st, C) {
      const c = g(), size = num(p.size, 8, 6, 14), txt = String(p.text || '').slice(0, 40);
      c.font = `${size}px ui-monospace, Menlo, monospace`; c.textBaseline = 'top';
      if (p.bg) { const w = Math.ceil(c.measureText(txt).width) + 4; R(s.x + num(p.x, 0) - 2, s.y + num(p.y, 0) - 1, w, size + 2, C(p.bg, '#000')); }
      c.fillStyle = C(p.c, '#ffffff'); c.fillText(txt, s.x + num(p.x, 0), s.y + num(p.y, 0));
    },
    window(s, p, t, st, C) {
      const x = s.x + num(p.x, 20), y = s.y + num(p.y, 30), w = num(p.w, 40, 8, 150), h = num(p.h, 34, 8, 130);
      const scene = p.scene || 'night', sc = num(p.scroll, 0, -200, 200);
      const SKY = { night: '#0d1530', day: '#7ec8f0', dusk: '#f08a5d', snow: '#a9c4dc', desert: '#f5b46a', space: '#05060f', city: '#1a1f3a', sea: '#5fb0e0' };
      R(x - 2, y - 2, w + 4, h + 4, C(p.frame, '#5a3a22')); R(x, y, w, h, C(p.sky, SKY[scene] || SKY.night));
      const c = g(); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
      if (scene === 'night' || scene === 'space' || scene === 'city') for (let i = 0; i < 8; i++) R(x + hash(i * 3 + x) * w, y + hash(i * 7 + y) * h * 0.7, 1, 1, Math.sin(t * 2.5 + i) > 0.2 ? P.wh : '#7a8ec2');
      if (scene === 'day' || scene === 'desert' || scene === 'sea') R(x + w - 12, y + 4, 7, 7, '#fff3a0');
      const far = scene === 'space' ? null : (scene === 'snow' ? '#e8f0f8' : scene === 'desert' ? '#d98c3f' : scene === 'sea' ? '#2e7ab0' : scene === 'day' ? '#5a9a5a' : '#162042');
      const near = scene === 'snow' ? '#ffffff' : scene === 'desert' ? '#b86a2a' : scene === 'sea' ? '#1e5a90' : scene === 'day' ? '#3e7a3a' : '#0c1428';
      if (far) for (let i = -1; i < w / 6 + 1; i++) { const off = t * sc * 0.3, col = Math.floor((i * 6 + off) / 6), hh = 4 + hash(col * 1.3) * h * 0.35; R(x + i * 6 - (off % 6), y + h - hh, 6, hh, far); }
      if (scene === 'city') for (let i = -1; i < w / 8 + 1; i++) { const off = t * sc * 0.6, col = Math.floor((i * 8 + off) / 8), hh = 8 + hash(col * 2.1) * h * 0.6, bx = x + i * 8 - (off % 8);
        R(bx, y + h - hh, 7, hh, '#0a0e20'); if (hash(col) > 0.3) R(bx + 2, y + h - hh + 3, 2, 2, '#ffec2799'); }
      if (far && sc) for (let i = -1; i < w / 14 + 1; i++) { const off = t * sc, col = Math.floor((i * 14 + off) / 14); if (hash(col * 5.7) > 0.5) { const tx = x + i * 14 - (off % 14); R(tx + 4, y + h - 10, 4, 10, near); R(tx + 2, y + h - 14, 8, 6, near); } }
      if (scene === 'snow') for (let i = 0; i < 10; i++) R(x + ((hash(i) * w + t * 6) % w), y + ((hash(i * 3) * h + t * 14) % h), 1, 1, P.wh);
      c.restore();
      if (p.cross !== false) { R(x + (w >> 1), y, 2, h, C(p.frame, '#5a3a22')); R(x, y + (h >> 1), w, 2, C(p.frame, '#5a3a22')); }
    },
    lamp(s, p, t, st, C) {
      const x = s.x + num(p.x, 70), y = s.y + num(p.y, 0), on = st.active || p.always, col = C(p.c, P.ye);
      R(x, y, 2, 10, P.dk); R(x - 5, y + 10, 12, 4, P.dk2); R(x - 3, y + 14, 8, 2, on ? col : '#4a5066');
      if (on) alpha(0.08 + 0.04 * Math.sin(t * 4), () => R(x - 24, y + 16, 50, 70, col));
    },
    screen(s, p, t, st, C) {
      const x = s.x + num(p.x, 20), y = s.y + num(p.y, 40), w = num(p.w, 30, 6, 150), h = num(p.h, 22, 6, 130);
      R(x - 2, y - 2, w + 4, h + 4, C(p.frame, '#2a2a33')); R(x, y, w, h, C(p.bg, '#0c1e26'));
      const lc = C(p.c, P.cy), n = Math.max(1, Math.floor((h - 4) / 4));
      for (let i = 0; i < n; i++) R(x + 2, y + 2 + i * 4, st.active ? 3 + ((Math.floor(t * 5 + i * 3)) % Math.max(2, w - 6)) : Math.min(w - 4, 6 + i * 3 % (w - 4)), 2, i === 0 ? C(p.c2, P.gr) : lc);
      if (st.active && Math.floor(t * 4) % 2) R(x + w - 4, y + h - 4, 2, 2, lc);
    },
    shelf(s, p, t, st, C) {
      const x = s.x + num(p.x, 10), y = s.y + num(p.y, 26), w = num(p.w, 70, 10, 150), h = num(p.h, 104, 10, 130), rows = num(p.rows, 4, 1, 8);
      const cols = Array.isArray(p.colors) && p.colors.length ? p.colors.map(c => C(c, P.rd)) : [P.rd, P.bl, P.ye, P.gr, P.pk, P.or, P.cy];
      R(x, y, w, h, C(p.frame, '#5a3a22')); R(x + 3, y + 3, w - 6, h - 6, C(p.bg, '#2a1a12'));
      const rh = (h - 6) / rows;
      for (let r = 0; r < rows; r++) { const sy = Math.round(y + 3 + (r + 1) * rh - 3); R(x + 3, sy, w - 6, 3, C(p.frame, '#5a3a22'));
        for (let b = 0; b < Math.floor((w - 8) / 6); b++) { const bh = Math.round(rh * 0.5 + hash(r * 13 + b) * rh * 0.3); R(x + 5 + b * 6, sy - bh, 5, bh, cols[Math.floor(hash(r * 7 + b * 3) * cols.length)]); } }
    },
    table(s, p, t, st, C) {
      const x = s.x + num(p.x, 40), y = s.y + num(p.y, 106), w = num(p.w, 50, 6, 150), h = num(p.h, 26, 4, 120);
      R(x, y, w, 4, C(p.top, '#a0703f')); R(x + 2, y + 4, 3, h - 4, C(p.c, '#6a4424')); R(x + w - 5, y + 4, 3, h - 4, C(p.c, '#6a4424'));
    },
    counter(s, p, t, st, C) {
      const x = s.x + num(p.x, 40), y = s.y + num(p.y, 100), w = num(p.w, 80, 6, 156), h = num(p.h, 32, 4, 130);
      R(x, y, w, h, C(p.c, '#7a4a2a')); R(x - 2, y - 4, w + 4, 5, C(p.top, '#c88a52')); R(x + 4, y + 6, w - 8, h - 10, C(p.c2, '#00000022'));
    },
    sofa(s, p, t, st, C) {
      const x = s.x + num(p.x, 50), y = s.y + num(p.y, 108), w = num(p.w, 50, 20, 150), c = C(p.c, '#8a4a3a'), c2 = C(p.c2, '#6a3428');
      R(x, y, w, 16, c); R(x, y - 12, w, 12, c2); R(x - 4, y - 6, 6, 22, c2); R(x + w - 2, y - 6, 6, 22, c2); R(x + 2, y + 16, 3, 8, '#2a1a12'); R(x + w - 5, y + 16, 3, 8, '#2a1a12');
      R(x + (w >> 1), y, 1, 16, c2);
    },
    plant(s, p, t, st, C) {
      const x = s.x + num(p.x, 130), y = s.y + num(p.y, 110);
      R(x, y + 10, 12, 12, C(p.pot, P.br)); R(x - 2, y + 8, 16, 3, C(p.pot2, P.br3));
      R(x + 1, y, 10, 10, C(p.c, P.dg)); R(x + 3, y - 4, 6, 6, C(p.c2, P.gr2)); R(x - 2, y + 3, 4, 4, C(p.c, P.dg)); R(x + 10, y + 2, 4, 4, C(p.c2, P.gr2));
    },
    door(s, p, t, st, C) {
      const x = s.x + num(p.x, 40), y = s.y + num(p.y, 76), w = num(p.w, 20, 8, 60), h = num(p.h, 56, 10, 130), on = st.portal || p.always;
      R(x, y, w, h, C(p.frame, '#3a2a22')); R(x + 3, y + 4, w - 6, h - 4, on ? C(p.glow, '#1a385c') : C(p.c, '#141624'));
      if (on) for (let yy = 0; yy < h - 10; yy += 6) R(x + 5, y + 6 + ((t * 40 + yy) % (h - 10)), w - 10, 2, C(p.glow2, P.cy));
      R(x + w - 6, y + (h >> 1), 2, 2, P.ye);
    },
    machine(s, p, t, st, C) {
      const x = s.x + num(p.x, 10), y = s.y + num(p.y, 80), w = num(p.w, 26, 6, 150), h = num(p.h, 52, 6, 130), n = num(p.lights, 3, 0, 12);
      R(x, y, w, h, C(p.c, '#4a4f5e')); R(x + 2, y + 2, w - 4, 3, C(p.c2, '#6a7080'));
      for (let i = 0; i < n; i++) { const on = (Math.floor(t * (st.active ? 6 : 1.5)) + i) % 3 === 0; R(x + 3 + (i % 4) * 6, y + 8 + Math.floor(i / 4) * 6, 4, 3, on ? C(p.light, P.gr) : '#1e2230'); }
    },
    fire(s, p, t, st, C) {
      const x = s.x + num(p.x, 50), y = s.y + num(p.y, 94), w = num(p.w, 30, 6, 120), boost = A.special() > 0 ? 6 : 0;
      const f = Math.floor(t * 10) % 3, fh = (st.active || p.always ? 12 + f * 3 : 5) + boost;
      if (p.base !== false) R(x - 4, y, w + 8, 6, C(p.baseC, '#3a3a44'));
      R(x, y - fh, w, fh, C(p.c1, P.or)); R(x + w * 0.2, y - fh * 0.6, w * 0.6, fh * 0.6, C(p.c2, P.ye));
      alpha(0.14, () => R(x - 14, y - fh - 14, w + 28, fh + 22, C(p.c1, P.or)));
      if (Math.random() < 0.15) spawn(x + Math.random() * w, y - fh, (Math.random() - 0.5) * 10, -24, C(p.c1, P.or), 0.8, 2);
    },
    campfire(s, p, t, st, C) {
      const x = s.x + num(p.x, 112), y = s.y + num(p.y, 128), boost = A.special() > 0 ? 6 : 0, f = Math.floor(t * (boost ? 14 : 9)) % 3;
      R(x, y, 22, 5, C(p.log, P.br2)); alpha(0.16 + f * 0.04, () => R(x - 18, y - 36 - boost, 58, 44 + boost, C(p.c1, P.or)));
      R(x + 3, y - 12 - f * 2 - boost, 16, 12 + f * 2 + boost, C(p.c1, P.or)); R(x + 6, y - 16 - f * 2 - boost, 10, 12 + boost, C(p.c2, P.ye)); R(x + 9, y - 12 - f, 4, 6, P.wh);
      if (Math.random() < (boost ? 0.5 : 0.18)) spawn(x + 11 + (Math.random() - 0.5) * 10, y - 18 - boost, (Math.random() - 0.5) * 12, -24, C(p.c1, P.or), 0.9, 2);
    },
    emitter(s, p, t, st, C) {
      if (Math.random() < num(p.rate, 0.2, 0, 1)) spawn(s.x + num(p.x, 70) + (Math.random() - 0.5) * num(p.spread, 6, 0, 80), s.y + num(p.y, 60),
        num(p.vx, 0, -200, 200) + (Math.random() - 0.5) * 10, num(p.vy, -20, -200, 200), C(p.c, '#ffffff88'), num(p.life, 0.8, 0.1, 3), num(p.size, 2, 1, 6), num(p.grav, 0, -200, 200));
    },
    gauge(s, p, t, st, C) {
      const x = s.x + num(p.x, 92), y = s.y + num(p.y, 40), h = num(p.h, 64, 10, 120), v = A.ctxGauge(), fh = Math.round(v / 100 * (h - 4));
      R(x, y, 5, h, C(p.bg, P.k2)); R(x + 1, y + h - 2 - fh, 3, fh, v > 80 ? P.rd : v > 60 ? P.or : C(p.c, P.cy));
    },
    compactor(s, p, t, st, C) {
      const x = s.x + num(p.x, 100), y = s.y + num(p.y, 112), w = num(p.w, 46, 20, 100), on = st.compact;
      R(x, y, w, 20, C(p.c, P.dk)); R(x + 2, y - 4, w - 4, 4, C(p.c2, P.lg));
      const n = on ? 2 : Math.max(2, Math.min(7, Math.round(A.ctxGauge() / 14)));
      const items = Array.isArray(p.items) && p.items.length ? p.items.map(c => C(c, P.ye)) : [P.rd, P.bl, P.ye, P.gr, P.pk, P.or];
      for (let i = 0; i < n; i++) R(x + 6, y - 10 - i * 6, w - 12, 5, on ? C(p.hot, P.ye) : items[i % items.length]);
      const py = on ? y - 50 + ((Math.sin(t * 9) + 1) / 2) * 26 : y - 78;
      R(x + (w >> 1) - 2, s.y + 12, 4, Math.max(0, py - s.y - 12), C(p.c2, P.lg)); R(x, py, w, 10, on ? C(p.hot, P.or) : C(p.c, P.dk));
      if (on && Math.random() < 0.55) spawn(x + 2 + Math.random() * (w - 4), py + 10, (Math.random() - 0.5) * 44, -18, C(p.steam, P.wh), 0.65, 3);
    },
    core(s, p, t, st, C) {
      const cx = s.x + num(p.x, 62), cy0 = s.y + num(p.y, 62), r = num(p.r, 20, 6, 50), a = st.active, rt = st.retry;
      const cy = cy0 + Math.round(Math.sin(t * (a ? 5 : 2)) * 3);
      const c1 = rt ? (Math.floor(t * 10) % 2 ? P.rd : P.ye) : (a ? C(p.c, P.cy) : C(p.dim, P.bl2)), c2 = rt ? P.or : C(p.c2, P.bl);
      if (a || rt) alpha(0.16, () => R(cx - r * 1.6, cy - r * 1.5, r * 3.2, r * 3, rt ? P.or : c2));
      for (let i = 0; i < r; i++) { const hw = i < r / 2 ? (i + 1) * 2 : (r - i) * 2; R(cx - hw, cy - r + i * 2, hw * 2, 2, i > r * 0.25 && i < r * 0.75 ? c2 : c1); }
      R(cx - r / 4, cy - r * 0.6, 3, r * 0.5, P.wh);
      for (let i = 0; i < 3; i++) { const an = t * (a ? 3.2 : 0.8) + i * 2.1; R(cx + Math.cos(an) * r * 1.3 - 1, cy + Math.sin(an) * r * 0.45 - 1, 3, 3, rt ? P.ye : P.wh); }
      if (a && Math.random() < 0.35) spawn(cx + (Math.random() - 0.5) * r * 1.6, cy - r * 0.8, (Math.random() - 0.5) * 14, -30, c1, 0.9, 2);
      if (rt && Math.random() < 0.5) spawn(cx + (Math.random() - 0.5) * r, cy - r * 0.5, (Math.random() - 0.5) * 34, -28, P.dk, 0.85, 3);
    },
    flask(s, p, t, st, C) {
      const x = s.x + num(p.x, 60), y = s.y + num(p.y, 96), c = C(p.c, P.gr);
      R(x + 3, y - 10, 4, 10, '#cfe8ff88'); R(x, y, 10, 10, '#cfe8ff88'); R(x + 1, y + 3, 8, 7, c);
      if ((st.active || p.always) && Math.random() < 0.25) spawn(x + 5, y - 10, (Math.random() - 0.5) * 6, -16, c, 0.8, 2);
    },
    poster(s, p, t, st, C) {
      const x = s.x + num(p.x, 20), y = s.y + num(p.y, 30), w = num(p.w, 20, 4, 120), h = num(p.h, 26, 4, 120);
      R(x, y, w, h, C(p.c, '#e8d8b0')); R(x + 2, y + 2, w - 4, h * 0.55, C(p.c2, '#c84a3a')); R(x + 2, y + h * 0.65, w - 4, 2, '#00000055'); R(x + 2, y + h * 0.65 + 4, (w - 4) * 0.6, 2, '#00000055');
    },
    board(s, p, t, st, C) {
      const x = s.x + num(p.x, 50), y = s.y + num(p.y, 30), w = num(p.w, 46, 10, 150), h = num(p.h, 32, 8, 120), ink = C(p.ink, '#2a5aa8');
      R(x - 2, y - 2, w + 4, h + 4, C(p.frame, '#8a8f99')); R(x, y, w, h, C(p.bg, '#f4f6f8'));
      for (let i = 0; i < Math.floor(h / 6); i++) { const lw = 6 + hash(i * 7 + x) * (w - 12); R(x + 3, y + 3 + i * 6, lw, 1, ink); if (hash(i * 3 + x) > 0.5) R(x + 4 + lw, y + 2 + i * 6, 3, 3, C(p.ink2, '#c8323a')); }
      if (st.active) R(x + 3 + ((t * 30) % (w - 8)), y + h - 6, 3, 3, ink);
    },
    mountains(s, p, t, st, C) {
      const x = s.x + num(p.x, 0), y = s.y + num(p.y, 100), w = num(p.w, 156, 10, 156), h = num(p.h, 40, 6, 130);
      const c1 = C(p.c1, '#5a6a8a'), c2 = C(p.c2, '#3e4a66'), sn = p.snow !== false ? C(p.snowC, '#ffffff') : null;
      for (let i = 0; i < w; i += 2) {
        const h1 = h * (0.45 + 0.4 * Math.abs(Math.sin((i + x) * 0.035))), h2 = h * (0.3 + 0.35 * Math.abs(Math.sin((i + x) * 0.06 + 1)));
        R(x + i, y + h - h1, 2, h1, c1); if (sn && h1 > h * 0.72) R(x + i, y + h - h1, 2, 3, sn); R(x + i, y + h - h2, 2, h2, c2);
      }
    },
    clouds(s, p, t, st, C) {
      const x = s.x + num(p.x, 0), y = s.y + num(p.y, 20), w = num(p.w, 156, 10, 640), n = num(p.n, 3, 1, 10), sp = num(p.speed, 4, -60, 60), c = C(p.c, '#ffffffcc');
      const cl = g(); cl.save(); cl.beginPath(); cl.rect(x, y - 10, w, 40); cl.clip();
      for (let i = 0; i < n; i++) { const cx = x + ((hash(i * 9) * w + t * sp) % (w + 40) + w + 40) % (w + 40) - 20, cy = y + hash(i * 4) * 18; R(cx, cy + 3, 22, 5, c); R(cx + 5, cy, 12, 4, c); }
      cl.restore();
    },
    stars(s, p, t) {
      const x = s.x + num(p.x, 4), y = s.y + num(p.y, 12), w = num(p.w, 148, 4, 156), h = num(p.h, 70, 4, 130), n = num(p.n, 16, 1, 60);
      for (let i = 0; i < n; i++) R(x + hash(i * 5 + 3 + x) * w, y + hash(i * 9 + 1 + y) * h, 1, 1, Math.sin(t * 2 + i) > 0 ? P.wh : '#6b7db3');
    },
    moon(s, p, t, st, C) { const x = s.x + num(p.x, 118), y = s.y + num(p.y, 24), r = num(p.r, 7, 2, 30); R(x, y, r * 2, r * 2, C(p.c, P.ye)); if (p.crescent !== false) R(x + r * 0.7, y - r * 0.4, r * 2, r * 2, C(p.sky, '#0f1734')); },
    sun(s, p, t, st, C) { const x = s.x + num(p.x, 118), y = s.y + num(p.y, 22), r = num(p.r, 8, 2, 30), c = C(p.c, '#fff3a0'); alpha(0.25, () => R(x - r, y - r, r * 4, r * 4, c)); R(x, y, r * 2, r * 2, c); },
    tree(s, p, t, st, C) {
      const x = s.x + num(p.x, 120), y = s.y + num(p.y, 132), style = p.style || 'pine', c = C(p.c, '#2e6a3a'), tr = C(p.trunk, '#5a3a22');
      if (style === 'pine') { R(x - 1, y - 8, 3, 8, tr); for (let i = 0; i < 4; i++) R(x - 10 + i * 2, y - 14 - i * 8, 21 - i * 4, 8, c); if (p.snow) for (let i = 0; i < 4; i++) R(x - 8 + i * 2, y - 14 - i * 8, 17 - i * 4, 2, P.wh); }
      else if (style === 'cactus') { R(x - 3, y - 26, 6, 26, c); R(x - 9, y - 18, 4, 10, c); R(x - 9, y - 10, 8, 3, c); R(x + 5, y - 22, 4, 10, c); R(x + 2, y - 14, 7, 3, c); }
      else if (style === 'palm') { R(x - 1, y - 30, 3, 30, tr); R(x - 12, y - 34, 26, 4, c); R(x - 8, y - 38, 18, 4, c); }
      else { R(x - 1, y - 12, 3, 12, tr); R(x - 9, y - 30, 19, 18, c); R(x - 6, y - 34, 13, 6, c); }
    },
    building(s, p, t, st, C) {
      const x = s.x + num(p.x, 10), y = s.y + num(p.y, 60), w = num(p.w, 40, 6, 156), h = num(p.h, 72, 6, 130), c = C(p.c, '#6a4a5a'), wc = C(p.windows, '#ffec27');
      R(x, y, w, h, c); if (p.roof) R(x - 3, y - 4, w + 6, 5, C(p.roof, '#3a2a32'));
      for (let yy = y + 6; yy < y + h - 8; yy += 10) for (let xx = x + 4; xx < x + w - 5; xx += 9) R(xx, yy, 5, 6, hash(xx * 3 + yy) > 0.35 ? wc : '#1a1420');
    },
    car(s, p, t, st, C) {
      const x = s.x + num(p.x, 20), y = s.y + num(p.y, 100), c = C(p.c, '#e8e0c8'), c2 = C(p.c2, '#c8b890'), style = p.style || 'rv';
      if (style === 'rv') {
        R(x, y, 64, 26, c); R(x, y + 14, 64, 4, c2); R(x + 6, y + 4, 12, 8, '#3a5a7a'); R(x + 24, y + 4, 10, 8, '#3a5a7a'); R(x + 44, y + 6, 12, 18, c2); R(x + 47, y + 9, 6, 6, '#3a5a7a');
        R(x + 6, y + 24, 10, 8, '#1a1a1a'); R(x + 44, y + 24, 10, 8, '#1a1a1a'); R(x + 9, y + 27, 4, 2, '#888'); R(x + 47, y + 27, 4, 2, '#888');
        if (st.active || p.smoke) { R(x + 58, y - 8, 3, 8, '#555'); if (Math.random() < 0.3) spawn(x + 59, y - 9, -6 + Math.random() * 4, -18, '#d8d8d8aa', 1.2, 3); }
      } else { R(x, y + 8, 46, 14, c); R(x + 8, y, 26, 10, c); R(x + 11, y + 2, 9, 6, '#3a5a7a'); R(x + 22, y + 2, 9, 6, '#3a5a7a'); R(x + 5, y + 20, 9, 8, '#1a1a1a'); R(x + 32, y + 20, 9, 8, '#1a1a1a'); }
    },
    sign(s, p, t, st, C) {
      const x = s.x + num(p.x, 40), y = s.y + num(p.y, 24), w = num(p.w, 60, 8, 156), h = num(p.h, 14, 6, 60);
      const on = !p.blink || Math.floor(t * 2) % 2 || st.active;
      R(x, y, w, h, C(p.bg, '#1a1020')); R(x, y, w, 1, C(p.fg, P.pk)); R(x, y + h - 1, w, 1, C(p.fg, P.pk));
      if (on) alpha(0.18, () => R(x - 6, y - 6, w + 12, h + 12, C(p.fg, P.pk)));
      const c = g(); c.font = `${Math.min(12, h - 4)}px ui-monospace, Menlo, monospace`; c.textBaseline = 'middle'; c.textAlign = 'center';
      c.fillStyle = on ? C(p.fg, P.pk) : '#55405a'; c.fillText(String(p.text || '').slice(0, 20), x + w / 2, y + h / 2 + 1); c.textAlign = 'left';
    },
    conveyor(s, p, t, st, C) {
      const x = s.x + num(p.x, 20), y = s.y + num(p.y, 118), w = num(p.w, 80, 10, 150), c = C(p.c, '#3a3a44');
      R(x, y, w, 6, c); R(x, y + 6, w, 2, '#1a1a22'); const sp = st.active ? 30 : 4;
      for (let i = 0; i < w; i += 10) R(x + ((i + t * sp) % w), y + 2, 4, 1, '#6a6a7a');
      const items = Array.isArray(p.items) && p.items.length ? p.items.map(v => C(v, P.ye)) : [P.ye, P.cy, P.pk];
      for (let i = 0; i < 3; i++) R(x + ((i * w / 3 + t * sp) % (w - 8)), y - 6, 8, 6, items[i % items.length]);
    },
    portal(s, p, t, st, C) {
      const cx = s.x + num(p.x, 60), cy = s.y + num(p.y, 80), r = num(p.r, 16, 4, 50), on = st.portal || st.active || p.always;
      const c = g(), c1 = C(p.c, '#5dff5d'), c2 = C(p.c2, '#b8ff4d');
      c.save(); c.globalAlpha = on ? 1 : 0.45;
      for (let i = 0; i < 4; i++) { c.strokeStyle = i % 2 ? c2 : c1; c.lineWidth = 2; c.beginPath(); c.ellipse(cx, cy, r - i * 3, (r - i * 3) * 1.25, 0, t * (on ? 3 : 0.6) + i, t * (on ? 3 : 0.6) + i + Math.PI * 1.5); c.stroke(); }
      c.restore();
      if (on && Math.random() < 0.3) spawn(cx + (Math.random() - 0.5) * r, cy + (Math.random() - 0.5) * r, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, c1, 0.6, 2);
    },
    snowfall(s, p, t) {
      const x = s.x + num(p.x, 0), y = s.y + num(p.y, 0), w = num(p.w, 156, 4, 156), h = num(p.h, 132, 4, 160), n = num(p.n, 20, 1, 80);
      for (let i = 0; i < n; i++) R(x + ((hash(i * 3 + x) * w + Math.sin(t + i) * 4) % w + w) % w, y + ((hash(i * 7 + y) * h + t * (10 + hash(i) * 10)) % h), 2, 2, P.wh);
    },
    rug(s, p, t, st, C) { const x = s.x + num(p.x, 40), y = s.y + num(p.y, 134), w = num(p.w, 70, 6, 156); R(x, y, w, 8, C(p.c, '#8a3a4a')); R(x + 3, y + 2, w - 6, 4, C(p.c2, '#c8a24a')); },
    cup(s, p, t, st, C) { const x = s.x + num(p.x, 130), y = s.y + num(p.y, 92); R(x, y, 6, 6, C(p.c, P.wh)); R(x + 6, y + 1, 2, 3, C(p.c, P.wh)); if (Math.random() < 0.06) spawn(x + 3, y - 2, 0, -10, '#ffffff66', 0.7, 1); },
    gate(s, p, t, st, C) {
      const x = s.x + num(p.x, 36), y = s.y + num(p.y, 38), w = num(p.w, 84, 20, 140), c = C(p.c, P.lg), beam = C(p.beam, P.gr);
      R(x, y, 12, 94, c); R(x + w - 12, y, 12, 94, c); R(x - 6, y - 12, w + 12, 14, C(p.top, P.dk));
      for (let i = 0; i < 5; i++) R(x + 14 + i * ((w - 28) / 5), y - 8, 6, 4, st.active ? ((Math.floor(t * 7) % 5) === i ? beam : P.dg) : '#2a3345');
      if (st.active) { const ly = y + 8 + ((Math.sin(t * 5.5) + 1) / 2) * 78; R(x + 12, ly, w - 24, 2, beam); alpha(0.16, () => R(x + 12, ly - 5, w - 24, 12, beam)); }
    },
    anvil(s, p, t, st, C) { const x = s.x + num(p.x, 66), y = s.y + num(p.y, 110), c = C(p.c, P.dk); R(x + 2, y, 26, 6, c); R(x + 8, y + 6, 14, 6, c); R(x + 5, y + 12, 20, 10, C(p.c2, P.dk2)); R(x, y - 3, 30, 3, C(p.top, P.lg));
      if (st.active && Math.random() < 0.2) spawn(x + 15, y - 4, (Math.random() - 0.5) * 50, -30, P.ye, 0.4, 2, 80); },
    antenna(s, p, t, st, C) {
      const x = s.x + num(p.x, 98), y = s.y + num(p.y, 84), c = C(p.c, P.lg);
      R(x + 8, y + 18, 5, 30, P.dk); R(x, y, 20, 20, c); R(x + 3, y + 3, 14, 14, C(p.dish, P.dk)); R(x + 9, y + 5, 3, 6, C(p.tip, P.or));
      if (st.radar) { const cg = g(); cg.strokeStyle = C(p.wave, P.cy); cg.lineWidth = 1; cg.beginPath(); cg.arc(x + 10, y + 2, 5 + ((t * 28) % 18), -2.5, -0.5); cg.stroke(); }
    },
    printer(s, p, t, st, C) {
      const x = s.x + num(p.x, 26), y = s.y + num(p.y, 76), c = C(p.c, P.lg);
      R(x, y, 68, 56, c); R(x, y, 68, 5, C(p.top, P.wh)); R(x + 6, y + 10, 56, 10, P.dk2);
      if (st.active) R(x + 12 + ((t * 48) % 40), y + 12, 6, 6, C(p.light, P.cy));
      const len = st.active ? 14 + ((t * 28) % 34) : 16; R(x + 68, y + 16, len, 24, C(p.paper, P.wh));
      for (let i = 4; i < len - 4; i += 6) { R(x + 68 + i, y + 22, 4, 2, P.dk); R(x + 68 + i, y + 28, 3, 2, C(p.ink, P.bl)); }
    },
    cabinet(s, p, t, st, C) {
      const x = s.x + num(p.x, 76), y = s.y + num(p.y, 34), h = num(p.h, 98, 20, 130), n = num(p.drawers, 4, 1, 8), c = C(p.c, P.dk);
      R(x, y, 62, h, c); const dh = (h - 8) / n;
      for (let i = 0; i < n; i++) { const open = (st.active && i === Math.floor(t * 2) % n) ? 10 : 0; R(x + 4 - open, y + 6 + i * dh, 54, dh - 4, C(p.c2, P.gy)); R(x + 24 - open, y + 6 + i * dh + dh / 2 - 3, 14, 3, P.wh); }
    },
    parallax(s, p, t, st, C) {
      const x = s.x + num(p.x, 8), y = s.y + num(p.y, 24), w = num(p.w, 140, 16, 156), h = num(p.h, 48, 12, 130);
      const preset = p.preset || 'city', sp = num(p.speed, 14, -180, 180);
      const SKIES = { city: '#11132b', mountains: '#1c2d4a', sea: '#1a4d7a', space: '#050712', bamboo: '#1a2e2b' };
      if (p.frame !== false) R(x - 2, y - 2, w + 4, h + 4, C(p.frame, '#3a2c24'));
      R(x, y, w, h, C(p.sky, SKIES[preset] || SKIES.city));
      const cg = g(); cg.save(); cg.beginPath(); cg.rect(x, y, w, h); cg.clip();
      const wrap = (i, step, mul) => { const off = t * sp * mul, mod = ((off % step) + step) % step; return { px: x + i * step - mod, col: Math.floor((i * step + off) / step) }; };
      if (preset === 'space') {
        alpha(0.3, () => R(x, y + (h >> 1) - 6, w, 14, C(p.c1, '#5b21b6')));
        for (let i = 0; i < 16; i++) { const sx = x + ((hash(i * 5 + 3) * w - t * sp * (0.2 + (i % 3) * 0.25)) % w + w) % w; R(sx, y + hash(i * 9 + 1) * h, i % 4 === 0 ? 2 : 1, 1, Math.sin(t * 3 + i) > 0 ? P.wh : C(p.c2, '#38e8ff')); }
      } else if (preset === 'sea') {
        R(x, y + (h >> 1), w, h - (h >> 1), C(p.c1, '#0f3460'));
        R(x + w - 18, y + 5, 8, 8, '#ffd166');
        for (let i = -1; i < w / 16 + 2; i++) { const { px, col } = wrap(i, 16, 0.35); if (hash(col * 3.1) > 0.55) R(px, y + (h >> 1) - 5, 12, 5, C(p.c2, '#2d6a4f')); }
        for (let i = -1; i < w / 10 + 2; i++) { const { px } = wrap(i, 10, 0.9); R(px, y + (h >> 1) + 4 + (i % 3) * 5, 6, 1, '#a8dadc99'); }
      } else if (preset === 'bamboo') {
        alpha(0.35, () => R(x, y + h - 18, w, 18, C(p.c2, '#8ecae6')));
        for (let i = -1; i < w / 10 + 2; i++) { const { px, col } = wrap(i, 10, 0.45), bh = 10 + hash(col * 2.3) * (h * 0.5); R(px, y + h - bh, 10, bh, '#243e36'); }
        for (let i = -1; i < w / 12 + 2; i++) { const { px, col } = wrap(i, 12, 1); if (hash(col * 4.7) > 0.3) { const c = C(p.c1, '#52b788'); R(px + 3, y + 2, 2, h - 2, c); R(px + 1, y + 10 + (col & 3) * 6, 6, 2, c); } }
      } else if (preset === 'mountains') {
        for (let i = -1; i < w / 12 + 2; i++) { const { px, col } = wrap(i, 12, 0.3), mh = 12 + hash(col * 1.9) * (h * 0.6); R(px, y + h - mh, 13, mh, C(p.c1, '#3d5a80')); R(px + 2, y + h - mh, 8, 3, '#e0fbfc'); }
        for (let i = -1; i < w / 10 + 2; i++) { const { px, col } = wrap(i, 10, 0.85); if (hash(col * 5.3) > 0.35) { R(px + 2, y + h - 12, 6, 12, C(p.c2, '#1d3557')); R(px, y + h - 8, 10, 8, C(p.c2, '#1d3557')); } }
      } else {
        for (let i = -1; i < w / 10 + 2; i++) { const { px, col } = wrap(i, 10, 0.35), bh = 14 + hash(col * 1.7) * (h * 0.55); R(px, y + h - bh, 9, bh, C(p.c1, '#1e1b4b')); }
        for (let i = -1; i < w / 12 + 2; i++) { const { px, col } = wrap(i, 12, 0.8), bh = 10 + hash(col * 3.3) * (h * 0.68); R(px, y + h - bh, 10, bh, '#0b0f24');
          if (hash(col * 7.1) > 0.35) R(px + 2, y + h - bh + 3, 6, 2, col % 2 ? C(p.c2, '#ff2e88') : '#38e8ff');
          for (let wy = y + h - bh + 7; wy < y + h - 3; wy += 5) if (hash(col + wy) > 0.4) R(px + 3, wy, 2, 2, '#fde047aa'); }
      }
      cg.restore();
    },
    decal(s, p, t, st, C) {
      const sc = Math.max(1, Math.min(3, num(p.scale, 1, 1, 3) | 0)), x = s.x + num(p.x, 40), y = s.y + num(p.y, 40);
      const pr = p.preset || 'lantern', c1 = C(p.c, null), c2 = C(p.c2, null);
      const B = (dx, dy, bw, bh, col) => R(x + dx * sc, y + dy * sc, bw * sc, bh * sc, col);
      if (pr === 'lantern') {
        const sw = Math.round(Math.sin(t * 2.4 + x) * 1), mc = c1 || '#e63946', gc = c2 || '#ffd166';
        B(4, 0, 2, 4, '#2a1a12'); B(2 + sw, 4, 6, 2, gc); B(1 + sw, 6, 8, 8, mc); B(3 + sw, 7, 4, 6, '#ff758f'); B(2 + sw, 14, 6, 2, gc); B(4 + sw, 16, 2, 4, gc);
        alpha(0.12, () => B(-3 + sw, 3, 16, 15, mc));
      } else if (pr === 'neon-kanji') {
        const on = Math.sin(t * 7 + x) > -0.85, fg = c1 || '#ff2e88', f2 = c2 || '#38e8ff';
        B(0, 0, 16, 22, '#100c1c'); B(0, 0, 16, 1, fg); B(0, 21, 16, 1, fg); B(0, 0, 1, 22, f2); B(15, 0, 1, 22, f2);
        if (on) { B(3, 3, 10, 2, fg); B(7, 3, 2, 7, fg); B(4, 7, 8, 2, fg); B(3, 12, 10, 2, f2); B(5, 14, 2, 5, f2); B(9, 14, 2, 5, f2); alpha(0.16, () => B(-3, -3, 22, 28, fg)); }
      } else if (pr === 'cat-paw') {
        const bg = c1 || '#f4a261', pad = c2 || '#ffb5c5';
        B(1, 1, 12, 12, bg); B(3, 3, 2, 2, pad); B(6, 2, 2, 2, pad); B(9, 3, 2, 2, pad); B(4, 6, 6, 5, pad);
      } else if (pr === 'bonsai') {
        const lf = c1 || '#2d6a4f', pt = c2 || '#3d405b';
        B(3, 12, 10, 4, pt); B(2, 11, 12, 2, pt); B(7, 7, 2, 5, '#6c4830'); B(5, 8, 3, 2, '#6c4830');
        B(1, 5, 7, 4, lf); B(6, 2, 8, 5, lf); B(7, 1, 6, 2, '#52b788');
      } else if (pr === 'vending') {
        const bd = c1 || '#e63946', gl = c2 || '#a8dadc';
        B(0, 0, 18, 28, bd); B(2, 2, 11, 14, '#1d2d44'); B(2, 2, 11, 2, gl);
        for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) B(3 + k * 3, 5 + r * 4, 2, 3, [P.ye, P.cy, P.gr, P.pk][(r + k) & 3]);
        B(14, 6, 2, 6, '#f1faee'); B(14, 13, 2, 2, Math.floor(t * 3) % 2 ? P.gr : P.ye); B(3, 20, 12, 5, '#111622');
      } else if (pr === 'torii') {
        const rd = c1 || '#d62828', dk = c2 || '#222222';
        B(0, 0, 24, 3, rd); B(2, 3, 20, 2, dk); B(3, 7, 18, 2, rd); B(4, 3, 3, 25, rd); B(17, 3, 3, 25, rd); B(3, 26, 5, 2, dk); B(16, 26, 5, 2, dk);
      } else if (pr === 'arcade-cab') {
        const bd = c1 || '#3a0ca3', sr = c2 || '#4cc9f0', fl = Math.floor(t * 5) % 2;
        B(1, 0, 14, 4, '#f72585'); B(0, 4, 16, 24, bd); B(2, 6, 12, 8, '#0b132b'); B(3 + (fl ? 2 : 0), 8, 4, 4, sr); B(9, 9, 3, 2, P.ye);
        B(1, 15, 14, 3, '#240046'); B(4, 13, 1, 3, P.wh); B(4, 12, 2, 2, P.rd); B(10, 15, 2, 1, P.ye); B(7, 21, 2, 4, P.rd);
      } else if (pr === 'hotpot') {
        const pt = c1 || '#d97706', br = c2 || '#dc2626', bub = Math.floor(t * 8) % 3;
        B(0, 6, 20, 8, '#4a3525'); B(2, 3, 16, 6, pt); B(3, 4, 14, 4, br); B(9, 4, 1, 4, pt); B(3, 6, 14, 1, pt);
        B(5 + bub * 3, 4, 2, 2, '#fef08a');
        alpha(0.45, () => { B(6, 0 - (bub & 1), 2, 2, P.wh); B(12, 1 - ((bub + 1) & 1), 2, 2, P.wh); });
      }
    },
  };

  function drawAmbientRect(kind, rx, ry, rw, rh, t, n) {
    if (!kind || kind === 'none') return;
    for (let i = 0; i < n; i++) {
      const h1 = hash(i * 3.7 + rx * 0.13), h2 = hash(i * 7.3 + ry * 0.17);
      if (kind === 'sakura') {
        const px = rx + ((h1 * rw - t * (10 + (i & 3) * 3) + Math.sin(t * 1.8 + i) * 6) % rw + rw) % rw;
        const py = ry + ((h2 * rh + t * (12 + (i % 3) * 4)) % rh);
        R(px, py, (i & 1) ? 3 : 2, 2, (i % 3) ? '#ffb5c5' : '#ff77a8');
      } else if (kind === 'steam') {
        const age = (h2 + t * (0.22 + (i & 3) * 0.05)) % 1;
        const px = rx + 12 + h1 * Math.max(16, rw - 24) + Math.sin(t * 1.6 + i) * 4;
        const py = ry + rh - 10 - age * (rh * 0.55);
        alpha((1 - age) * 0.36, () => R(px, py, 3, 3, '#ffffff'));
      } else if (kind === 'neon-rain') {
        const py = ((h2 * rh + t * (110 + (i & 3) * 20)) % rh);
        const px = rx + ((h1 * rw - py * 0.2) % rw + rw) % rw;
        R(px, ry + py, 1, 5, (i % 3) ? '#38e8ff88' : '#ff2e8899');
      } else if (kind === 'snow') {
        const px = rx + ((h1 * rw + Math.sin(t * 1.4 + i) * 5) % rw + rw) % rw;
        const py = ry + ((h2 * rh + t * (11 + (i & 3) * 3)) % rh);
        R(px, py, 2, 2, '#ffffffcc');
      } else if (kind === 'fireflies') {
        const pulse = 0.5 + 0.5 * Math.sin(t * 3.2 + i * 1.9);
        if (pulse < 0.25) continue;
        const px = rx + 8 + h1 * Math.max(12, rw - 16) + Math.cos(t * 0.9 + i) * 7;
        const py = ry + 14 + h2 * Math.max(16, rh - 26) + Math.sin(t * 1.2 + i * 1.3) * 5;
        alpha(pulse * 0.85, () => R(px, py, 2, 2, (i & 1) ? '#bef264' : '#fde047'));
      } else if (kind === 'embers') {
        const age = (h2 + t * (0.32 + (i & 3) * 0.08)) % 1;
        const px = rx + 6 + h1 * Math.max(12, rw - 12) + Math.sin(t * 2.5 + i) * 5;
        const py = ry + rh - 6 - age * (rh * 0.75);
        alpha(1 - age * 0.85, () => R(px, py, 2, 2, age < 0.4 ? '#fde047' : '#fb923c'));
      }
    }
  }

  // 纯静态道具判定（不含时间/状态/粒子副作用，可烘焙入离屏底图缓存且保持严格图层顺序）
  const PURE_STATIC_TYPES = new Set(['rect', 'text', 'shelf', 'table', 'counter', 'sofa', 'plant', 'poster', 'mountains', 'moon', 'sun', 'tree', 'building', 'rug']);
  function isStaticProp(p) {
    if (!p || p.when || p.anim) return false;
    if (PURE_STATIC_TYPES.has(p.type)) return true;
    if (p.type === 'decal') return ['cat-paw', 'bonsai', 'torii'].includes(p.preset);
    if (p.type === 'sprite') return (!Array.isArray(p.frames) || !p.frames.length) && !p.move;
    if (p.type === 'sign') return !p.blink;
    if (p.type === 'car') return p.style && p.style !== 'rv';
    if (p.type === 'window') return !p.scroll && !['night', 'space', 'city', 'snow'].includes(p.scene || 'night');
    return false;
  }

  function defaultProps(i, pk) {
    const ac = pk.accent;
    return [
      [{ type: 'board', x: 54, y: 30, w: 40, h: 28 }, { type: 'counter', x: 88, y: 102, w: 56, h: 30 }, { type: 'screen', x: 100, y: 76, w: 28, h: 18, c: ac }, { type: 'plant', x: 136, y: 108 }],
      [{ type: 'gate', x: 36, y: 38, w: 84, beam: ac }, { type: 'screen', x: 126, y: 70, w: 22, h: 20 }],
      [{ type: 'lamp', x: 46 }, { type: 'shelf', x: 10, y: 24, w: 76, h: 108 }, { type: 'gauge', x: 92, y: 40 }, { type: 'compactor', x: 100, y: 112, w: 46, hot: ac }],
      [{ type: 'core', x: 62, y: 62, r: 20, c: ac }, { type: 'rect', x: 28, y: 114, w: 68, h: 18, c: '#2a2a33' }],
      [{ type: 'machine', x: 10, y: 80, w: 26, h: 52, lights: 4 }, { type: 'door', x: 40, y: 76, w: 20, h: 56 }, { type: 'screen', x: 56, y: 38, w: 34, h: 22, c: ac },
        { type: 'anvil', x: 66, y: 110 }, { type: 'antenna', x: 98, y: 84 }],
      [{ type: 'lamp', x: 78 }, { type: 'printer', x: 26, y: 76, light: ac }],
      [{ type: 'screen', x: 18, y: 38, w: 40, h: 30 }, { type: 'cabinet', x: 76, y: 34, h: 98 }, { type: 'rect', x: 16, y: 104, w: 46, h: 28, c: '#3a3a44' }],
      [{ type: 'stars', x: 4, y: 12, w: 148, h: 70 }, { type: 'moon', x: 118, y: 22 }, { type: 'campfire', x: 112, y: 128 }, { type: 'tree', x: 60, y: 132 }],
    ][i];
  }

  function drawCharacter(ch, C, s, x, y, t, leg, climb) {
    const shape = ch.shape || 'normal', skin = C(ch.skin, P.pe), hair = C(ch.hair, '#3a2a1e');
    const oc = C(ch.outfitColor || 'session', s.color, s), pants = C(ch.pants, P.dk2), outfit = ch.outfit || 'shirt';
    const arm = climb ? (Math.floor(t * 10) % 2 ? -2 : 1) : 0, ex = s.dir < 0 ? 1 : 2;
    let hx = x, hy = y + 2, hw = 8;
    const legs = () => { R(x, y + 16, 3, 3 - (leg ? 1 : 0), pants); R(x + 5, y + 16, 3, 3 - (leg ? 0 : 1), pants); };
    const sleeve = outfit === 'hazmat' ? C(ch.outfitColor, '#e8d21f', s) : outfit === 'labcoat' ? '#f2f2f2' : oc;
    if (shape === 'cutout') {
      R(x - 2, y + 10, 12, 6, oc); R(x - 4, y + 11 + arm, 2, 3, C(ch.hands, oc)); R(x + 10, y + 11 - arm, 2, 3, C(ch.hands, oc));
      legs();
      R(x - 1, y, 10, 10, skin); R(x - 2, y + 1, 12, 8, skin);
      if (!climb) { R(x, y + 3, 4, 3, P.wh); R(x + 4, y + 3, 4, 3, P.wh); R(x + (s.dir < 0 ? 1 : 2), y + 4, 1, 1, P.k); R(x + (s.dir < 0 ? 5 : 6), y + 4, 1, 1, P.k); R(x + 3, y + 8, 2, 1, '#00000066'); }
      hx = x - 1; hy = y; hw = 10;
    } else {
      if (outfit === 'robe') { R(x - 1, y + 9, 10, 9, oc); R(x - 1, y + 12, 10, 1, C(ch.trim, P.ye)); R(x + 3, y + 9, 2, 3, skin); }
      else if (outfit === 'dress') { R(x, y + 9, 8, 4, oc); R(x - 2, y + 13, 12, 4, oc); }
      else if (outfit === 'hazmat') { const hz = C(ch.outfitColor, '#e8d21f', s); R(x - 1, y + 9, 10, 8, hz); R(x - 1, y + 13, 10, 1, '#00000033'); }
      else if (outfit === 'labcoat') { R(x - 1, y + 9, 10, 8, '#f2f2f2'); R(x + 3, y + 9, 2, 6, oc); R(x - 1, y + 16, 2, 1, '#dcdcdc'); R(x + 7, y + 16, 2, 1, '#dcdcdc'); }
      else if (outfit === 'suit') { R(x - 1, y + 9, 10, 7, C(ch.suit, '#2a2e3a')); R(x + 3, y + 9, 2, 5, P.wh); R(x + 3, y + 10, 2, 4, oc); }
      else if (outfit === 'apron') { R(x - 1, y + 9, 10, 7, P.wh); R(x + 1, y + 11, 6, 5, oc); }
      else if (outfit === 'hoodie') { R(x - 1, y + 9, 10, 7, oc); R(x + 2, y + 13, 4, 2, '#00000033'); R(x + 2, y + 9, 1, 3, P.wh); R(x + 5, y + 9, 1, 3, P.wh); }
      else if (outfit === 'uniform') { R(x - 1, y + 9, 10, 7, oc); R(x - 1, y + 14, 10, 1, '#222'); R(x + 5, y + 10, 2, 2, P.ye); }
      else { R(x - 1, y + 9, 10, 7, oc); R(x, y + 9, 8, 2, '#ffffff35');
        if (outfit === 'tee' && ch.emblem) { const ec = C(ch.emblemColor, P.ye); if (ch.emblem === 'bolt') { R(x + 4, y + 10, 2, 2, ec); R(x + 3, y + 12, 2, 2, ec); } else { R(x + 3, y + 10, 2, 3, ec); R(x + 2, y + 11, 4, 1, ec); } } }
      R(x - 3, y + 10 + arm, 2, 5, sleeve); R(x - 3, y + 14 + arm, 2, 2, outfit === 'hazmat' ? '#333' : skin);
      R(x + 9, y + 10 - arm, 2, 5, sleeve); R(x + 9, y + 14 - arm, 2, 2, outfit === 'hazmat' ? '#333' : skin);
      if (outfit !== 'robe' && outfit !== 'dress') legs(); else { R(x + 1, y + 18, 2, 1, P.k); R(x + 5, y + 18, 2, 1, P.k); }
      R(x, y + 2, 8, 7, skin); R(x, y + 7, 8, 2, C(ch.skin2, '#00000014'));
      if (!climb) {
        const eyes = ch.eyes || 'dots';
        if (eyes === 'shades') R(x, y + 4, 8, 2, '#111');
        else if (eyes === 'glasses') { R(x + ex - 1, y + 3, 4, 4, '#222'); R(x + ex + 3, y + 3, 4, 4, '#222'); R(x + ex, y + 4, 2, 2, '#cfe8ff'); R(x + ex + 4, y + 4, 2, 2, '#cfe8ff'); }
        else if (eyes === 'big') { R(x + ex - 1, y + 3, 3, 3, P.wh); R(x + ex + 3, y + 3, 3, 3, P.wh); R(x + ex, y + 4, 1, 1, P.k); R(x + ex + 4, y + 4, 1, 1, P.k); }
        else { R(x + ex, y + 4, 2, 2, P.k); R(x + ex + 4, y + 4, 2, 2, P.k); }
      }
    }
    const acc = ch.accessory || 'none';
    if (acc === 'beard') R(hx + 1, hy + 5, hw - 2, 4, hair);
    else if (acc === 'mustache') R(hx + 2, hy + 5, hw - 4, 1, hair);
    else if (acc === 'goggles') { R(hx, hy + 1, hw, 3, C(ch.goggleColor, '#5a5a66')); R(hx + 1, hy + 2, 2, 1, P.cy); R(hx + hw - 3, hy + 2, 2, 1, P.cy); }
    else if (acc === 'respirator') { R(hx + 1, hy + 4, hw - 2, 3, '#333'); R(hx, hy + 5, 2, 2, '#666'); R(hx + hw - 2, hy + 5, 2, 2, '#666'); }
    const hc = C(ch.hatColor, hair, s), hat = ch.hat || 'none', d = s.dir > 0;
    switch (hat) {
      case 'cap': R(hx - 1, hy - 1, hw + 2, 2, hc); R(hx, hy - 3, hw, 2, hc); R(d ? hx + hw - 2 : hx - 3, hy - 1, 4, 2, hc); break;
      case 'beanie': R(hx - 1, hy - 3, hw + 2, 4, hc); R(hx - 1, hy, hw + 2, 1, '#00000033'); break;
      case 'pompom': R(hx - 1, hy - 3, hw + 2, 4, hc); R(hx - 1, hy, hw + 2, 1, C(ch.hatTrim, '#c8323a')); R(hx + (hw >> 1) - 1, hy - 5, 3, 2, C(ch.hatTrim, '#c8323a')); break;
      case 'earflap': R(hx - 1, hy - 3, hw + 2, 4, hc); R(hx - 2, hy, 2, 5, hc); R(hx + hw, hy, 2, 5, hc); R(hx + (hw >> 1) - 1, hy - 5, 3, 2, C(ch.hatTrim, P.ye)); break;
      case 'toque': R(hx - 1, hy - 5, hw + 2, 5, P.wh); R(hx, hy - 7, hw, 3, P.wh); R(hx, hy, hw, 1, hc); break;
      case 'wizard': R(hx - 2, hy, hw + 4, 2, hc); R(hx, hy - 2, hw, 2, hc); R(hx + 2, hy - 5, hw - 4, 3, hc); R(hx + 3, hy - 7, 2, 2, P.ye); break;
      case 'helmet': R(hx - 1, hy - 2, hw + 2, 6, hc); R(hx + 1, hy + 1, hw - 2, 2, P.cy); break;
      case 'bun': R(hx, hy - 1, hw, 2, hair); R(hx + (hw >> 1) - 2, hy - 4, 4, 3, hair); R(hx + (hw >> 1) - 1, hy - 5, 2, 1, C(ch.hatTrim, P.ye)); break;
      case 'crown': R(hx, hy - 3, hw, 3, P.ye); R(hx, hy - 5, 2, 2, P.ye); R(hx + 3, hy - 5, 2, 2, P.ye); R(hx + hw - 2, hy - 5, 2, 2, P.ye); break;
      case 'hood': R(hx - 1, hy - 2, hw + 2, 3, hc); R(hx - 1, hy, 2, 7, hc); R(hx + hw - 1, hy, 2, 7, hc); break;
      case 'tophat': R(hx - 2, hy - 1, hw + 4, 2, hc); R(hx, hy - 7, hw, 6, hc); R(hx, hy - 3, hw, 1, C(ch.hatTrim, P.rd)); break;
      case 'porkpie': R(hx - 2, hy - 1, hw + 4, 2, hc); R(hx, hy - 4, hw, 3, hc); R(hx, hy - 2, hw, 1, '#00000055'); break;
      case 'headband': R(hx, hy - 1, hw, 2, hair); R(hx, hy + 1, hw, 1, C(ch.hatColor, P.rd, s)); R(d ? hx - 2 : hx + hw, hy + 1, 2, 3, C(ch.hatColor, P.rd, s)); break;
      case 'spiky': R(hx - 1, hy - 1, hw + 2, 2, hc); R(hx, hy - 3, 2, 2, hc); R(hx + 3, hy - 4, 2, 3, hc); R(hx + 6, hy - 3, 2, 2, hc); break;
      case 'afro': R(hx - 2, hy - 4, hw + 4, 6, hc); break;
      case 'ponytail': R(hx, hy - 1, hw, 2, hc); R(d ? hx - 2 : hx + hw, hy, 2, 6, hc); break;
      case 'bald': R(hx + 2, hy, 2, 1, '#ffffff66'); break;
      case 'hair': R(hx, hy - 1, hw, 2, hc); R(hx - 1, hy, 1, 3, hc); R(hx + hw, hy, 1, 3, hc); break;
      default: break;
    }
  }

  function drawSubagentPack(sa, C, s, t, px, py) {
    const style = sa.style || 'drone', c1 = C(sa.c1 || 'session', s.color, s), carry = C(sa.carry, P.or);
    const fy = py - 16 + Math.round(Math.sin(t * 7 + s.born) * 2);
    if (style === 'bird') { const f = Math.floor(t * 8) % 2; R(px - 2, fy + 4, 6, 3, c1); R(px - 7, fy + (f ? 1 : 5), 6, 2, c1); R(px + 3, fy + (f ? 1 : 5), 6, 2, c1); R(px + 3, fy + 3, 3, 2, c1); R(px + 5, fy + 3, 1, 1, P.k); }
    else if (style === 'ghost' || style === 'clone') { alpha(0.6, () => { R(px - 4, fy, 8, 7, c1); R(px - 5, fy + 7, 10, 6, c1); R(px - 5, fy + 13, 2, 2, c1); R(px - 1, fy + 13, 2, 2, c1); R(px + 3, fy + 13, 2, 2, c1); }); R(px - 2, fy + 3, 1, 2, P.k); R(px + 2, fy + 3, 1, 2, P.k); }
    else if (style === 'cart') { R(px - 6, fy + 6, 12, 7, c1); R(px - 6, fy + 4, 12, 2, P.wh); R(px - 5, fy + 13, 3, 3, P.k); R(px + 2, fy + 13, 3, 3, P.k); }
    else if (style === 'robot') { R(px - 4, fy, 8, 6, c1); R(px - 3, fy + 2, 2, 2, P.cy); R(px + 1, fy + 2, 2, 2, P.cy); R(px - 5, fy + 6, 10, 7, P.lg); R(px, fy - 3, 1, 3, P.lg); R(px - 1, fy - 4, 3, 1, Math.floor(t * 6) % 2 ? P.rd : c1); }
    else if (style === 'blob') { const sq = Math.floor(t * 6) % 2; R(px - 6, fy + 6 + sq, 12, 8 - sq, c1); R(px - 4, fy + 4 + sq, 8, 2, c1); R(px - 3, fy + 8, 2, 2, P.wh); R(px + 1, fy + 8, 2, 2, P.wh); }
    else { R(px - 1, fy - 5, 2, 4, P.lg); R(px - 2, fy - 7, 4, 2, Math.floor(t * 8) % 2 ? P.cy : c1); R(px - 6, fy, 12, 9, c1); R(px - 5, fy + 1, 10, 7, P.k2); R(px - 4, fy + 3, 3, 2, P.cy); R(px + 1, fy + 3, 3, 2, P.cy); R(px - 4, fy + 9, 8, 2, P.lg); }
    if (s.returning) { R(px - 4, fy + 14, 8, 6, carry); R(px - 1, fy + 14, 2, 6, P.ye); }
    if (s.alert > 0) A.drawAlert(px, fy - 14);
  }

  function drawWeatherPack(wc, C, w, t) {
    const kb = w.k.busy, ks = w.k.storm, camp = STAGES[7];
    const out = [{ x: camp.x, y: camp.y, w: camp.w, h: 132 }, CORR];
    const busy = wc.busy || 'rain', storm = wc.storm || 'thunder', clear = wc.clear || 'rainbow';
    const fall = (n, col, spd, slant, len, wdt = 1) => out.forEach(r => {
      const c = g(); c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip();
      for (let i = 0; i < n; i++) { const x0 = r.x + hash(i * 3.1 + 7) * (r.w + 40), y = r.y + ((t * spd * (0.8 + hash(i + 9) * 0.4) + hash(i * 1.7) * r.h) % r.h); R(x0 + (y - r.y) * slant, y, wdt, len, col); }
      c.restore();
    });
    const nB = Math.round(10 * kb + 40 * ks);
    if (kb > 0.03) {
      if (busy === 'snow' || storm === 'blizzard' && ks > 0.3) fall(nB, '#ffffffdd', 40 + ks * 80, -0.3 - ks * 0.8, 2, 2);
      else if (busy === 'mist') for (let i = 0; i < 7; i++) { const mx = CORR.x + ((i * 92 + t * 14) % (CORR.w + 60)) - 60; alpha(0.22 * kb, () => R(mx, CORR.y + 4 + (i % 3) * 5, 70, 8, C(wc.mistColor, '#cbd5e1'))); }
      else if (busy === 'sand' || storm === 'sandstorm' && ks > 0.3) fall(nB, '#e3b26baa', 90 + ks * 120, -2.2, 1, 3);
      else if (busy === 'leaves') fall(Math.round(nB / 2), C(wc.leafColor, '#e0892a'), 40, -0.6, 2, 2);
      else if (busy === 'sparkle') for (let i = 0; i < nB; i++) R(hash(i * 3) * W, hash(i * 7) * H, 1, 1, Math.sin(t * 6 + i) > 0.6 ? P.wh : 'transparent');
      else if (busy === 'ash') fall(nB, '#888888aa', 30, 0.2, 2, 2);
      else { A.rain(out[0], nB, t, ks > 0.4 ? '#b8d4ffaa' : '#9fc4ff77', 170 + ks * 110, -0.25 - ks * 0.25); A.rain(out[1], nB, t, '#9fc4ff77', 170 + ks * 110, -0.25 - ks * 0.25); }
    }
    if (ks > 0.03) {
      if (storm === 'alarm') A.tint('#ff1030', (Math.sin(t * 6) > 0 ? 0.13 : 0.04) * ks);
      else if (storm === 'bloodmoon') { A.tint('#5a0010', 0.2 * ks); alpha(ks, () => R(camp.x + 106, camp.y + 22, 22, 22, '#d1122e')); }
      else if (storm === 'radiation') { A.tint('#7fff3f', (0.06 + 0.04 * Math.sin(t * 4)) * ks); for (let i = 0; i < 12; i++) R(hash(i * 5 + Math.floor(t * 3)) * W, hash(i * 11 + Math.floor(t * 3)) * H, 2, 2, '#b8ff4d'); }
      else if (storm === 'sandstorm') A.tint('#c98a3a', 0.22 * ks);
      else if (storm === 'blizzard') A.tint('#dfe9f5', 0.18 * ks);
      else A.tint(C(wc.tint, '#05081a'), 0.18 * ks);
      const L = A.lightning();
      if (L.flash > 0) { A.bolt(L.x, camp.y + 14, camp.y + 96, L.seed, C(wc.boltColor, P.wh)); A.tint('#ffffff', L.flash * 0.55); }
    }
    if (w.rainbow > 0) {
      const sky = { x: camp.x + 6, y: camp.y + 18, w: 144, h: 74 };
      if (clear === 'aurora') { for (let b = 0; b < 3; b++) for (let i = 0; i < 36; i++) alpha(w.rainbow * (0.35 - b * 0.08), () => R(sky.x + i * 4, sky.y + 10 + b * 9 + Math.sin(t * 1.5 + i * 0.35 + b) * 6, 4, 12, b === 1 ? '#a78bfa' : '#34e89e')); }
      else if (clear === 'confetti') { for (let i = 0; i < 30; i++) alpha(w.rainbow, () => R(hash(i * 3) * W, (hash(i) * H + t * 40) % H, 2, 2, [P.rd, P.ye, P.gr, P.pk, P.cy][i % 5])); }
      else if (clear === 'sunbeam') { alpha(w.rainbow * 0.25, () => { for (let i = 0; i < 4; i++) R(camp.x + 20 + i * 34, camp.y, 14, 132, '#fff3a0'); }); }
      else A.rainbow(camp.x + 78, camp.y + 104, 62, w.rainbow * 0.75);
    }
  }

  function makeOffscreen(w, h) {
    try {
      if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
      if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
        const cv = document.createElement('canvas');
        if (cv && typeof cv.getContext === 'function') { cv.width = w; cv.height = h; return cv; }
      }
    } catch (_) {}
    return null;
  }

  function build(pk) {
    const C = mkC(pk), cn = pk.connectors || {}, ch = pk.character || {}, ms = pk.mascot || {};
    const flags = s => ({ compact: s.flag.compact > 0, retry: !!s.flag.retry, portal: s.flag.portal > 0, radar: !!s.flag.radar, special: A.special() > 0 });
    const roomPlans = STAGE_KEYS.map((_, i) => {
      const room = pk.rooms[i];
      const wallStyle = WALLS[room.wall.style] ? room.wall.style : (i === 7 ? 'sky' : 'brick');
      const floorStyle = FLOORS[room.floor.style] ? room.floor.style : (i === 7 ? 'grass' : 'planks');
      const props = room.useDefaults ? defaultProps(i, pk).concat(room.props) : room.props;
      const wallStatic = !(wallStyle === 'sky' && room.wall.stars);
      let split = 0;
      if (wallStatic) { while (split < props.length && isStaticProp(props[split])) split++; }
      return { room, wallStyle, floorStyle, props, wallStatic, split };
    });

    // 惰性离屏静态基底缓存（首次真实 Canvas 渲染时烘焙 8 间房墙面+地面+前缀静态道具，每帧 1 次 blit 省去 ~70% fillRect）
    let baseLayer = undefined;
    function ensureBaseLayer() {
      if (baseLayer !== undefined) return baseLayer;
      const cv = makeOffscreen(W, H);
      const oc = cv && cv.getContext('2d');
      if (!oc) { baseLayer = null; return null; }
      oc.imageSmoothingEnabled = false;
      const prev = targetCtx;
      targetCtx = oc;
      try {
        roomPlans.forEach((pl, i) => {
          const s = STAGES[i];
          if (!pl.wallStatic) return;
          WALLS[pl.wallStyle](s, pl.room.wall, C, 0);
          FLOORS[pl.floorStyle](s, pl.room.floor, C);
          if (pl.split > 0) {
            oc.save(); oc.beginPath(); oc.rect(s.x, s.y, s.w, s.h); oc.clip();
            const st0 = { active: false, compact: false, retry: false, portal: false, radar: false, special: false };
            for (let k = 0; k < pl.split; k++) {
              const p = pl.props[k];
              try { if (p.alpha !== undefined) alpha(num(p.alpha, 1, 0, 1), () => PROPS[p.type](s, p, 0, st0, C)); else PROPS[p.type](s, p, 0, st0, C); } catch (_) {}
            }
            oc.restore();
          }
        });
        baseLayer = cv;
      } catch (_) {
        baseLayer = null;
      } finally {
        targetCtx = prev;
      }
      return baseLayer;
    }

    const scenes = {};
    STAGE_KEYS.forEach((key, i) => {
      const pl = roomPlans[i], roomAmb = pl.room.ambient || pk.ambient || '';
      scenes[key] = (s, t, a) => {
        const cg = A.ctx();
        const canBlit = typeof cg.drawImage === 'function' && ensureBaseLayer();
        if (i === 0 && canBlit) cg.drawImage(baseLayer, 0, 0);
        const st = Object.assign({ active: a }, flags(s));
        let startIdx = 0;
        if (canBlit && pl.wallStatic) {
          startIdx = pl.split;
        } else {
          WALLS[pl.wallStyle](s, pl.room.wall, C, t);
          FLOORS[pl.floorStyle](s, pl.room.floor, C);
        }
        if (startIdx >= pl.props.length && !roomAmb) return;
        cg.save(); cg.beginPath(); cg.rect(s.x, s.y, s.w, s.h); cg.clip();
        for (let k = startIdx; k < pl.props.length; k++) {
          const p = pl.props[k], w = p.when;
          if (w && w !== 'always' && !(w === 'idle' ? !a : st[w])) continue;
          if (p.anim === 'blink' && Math.floor(t * num(p.rate, 2, 0.2, 20)) % 2) continue;
          let q = p;
          if (p.anim === 'bob' || p.anim === 'shake' || p.anim === 'float') {
            const dx = p.anim === 'shake' && a ? (Math.floor(t * 20) % 2 ? 1 : -1) : 0;
            const dy = p.anim === 'bob' ? Math.round(Math.sin(t * num(p.rate, 3, 0.2, 20)) * 2) : p.anim === 'float' ? Math.round(Math.sin(t * num(p.rate, 1.5, 0.2, 20)) * 4) : 0;
            q = Object.assign({}, p, { x: num(p.x, 0) + dx, y: num(p.y, 0) + dy });
          }
          try { if (p.alpha !== undefined) alpha(num(p.alpha, 1, 0, 1), () => PROPS[p.type](s, q, t, st, C)); else PROPS[p.type](s, q, t, st, C); } catch (_) {}
        }
        if (roomAmb) drawAmbientRect(roomAmb, s.x, s.y + 18, s.w, 114, t, i === 7 ? 11 : 7);
        cg.restore();
      };
    });

    const def = {
      id: pk.id, label: pk.label, isPack: true, pack: pk, ui: pk.ui,
      places: pk.places, descs: pk.descs,
      mascot: { name: ms.name || '🐾 小吉祥物', kbMsg: ms.kbMsg || '⌨ 踩到键盘了！', petMsgs: Array.isArray(ms.petMsgs) && ms.petMsgs.length ? ms.petMsgs.slice(0, 6) : ['♥ 开心~', '♥ 再摸一下', '♥ 嘿嘿'], sound: ['meow', 'quack', 'poke', 'done', 'portal'].includes(ms.sound) ? ms.sound : 'poke' },
      quips: Object.assign({
        loop: ['🌀 又绕回来了', '🌀 再试最后一次…'], retry: ['⚡ 被限流了，等等'], compact: ['🗜 压缩记忆中'], abort: ['🛑 收到，停下'],
        poke: ['👀 在忙呢！', '🫡 马上好'], done: ['🎉 搞定！'], wait: ['✋ 等你批准'], idleA: '☕ 休息一下', idleB: '💤 打个盹',
        subDeliver: '📦 送回成果！', subRecv: '👍 收到！', meet: [['👋 嗨！', '👋 嗨！']], meet429: [['😵 你也 429？', '🫠 同病相怜']], chat: [['☕ 喝点啥？', '🍵 来杯茶']], salute: ['🫡 出发！'],
      }, sanitizeQuips(pk.quips)),
      weatherNames: Object.assign({ calm: '☀ 晴朗', busy: '🌧 忙碌', storm: '⛈ 风暴', rainbow: '🌈 雨过天晴' }, pk.weatherNames),
      noThunder: !['thunder', 'bloodmoon'].includes(pk.weather.storm || 'thunder'),
      bgm: typeof pk.bgm === 'string' ? (BGM_PRESETS[pk.bgm] || BGM_PRESETS.chiptune) : (pk.bgm && Array.isArray(pk.bgm.melody) ? pk.bgm : BGM_PRESETS.chiptune),
      hotspots: [], scenes,
      connectors(t, loopActive, loopWarn) {
        const cc = C(cn.corridor, '#141928'), ca = C(cn.accent, pk.accent);
        R(MX, TOP_Y + RH, W - MX * 2, BOT_Y - TOP_Y - RH, cc); R(MX, TOP_Y + RH, W - MX * 2, 2, C(cn.edge, '#2d3756')); R(MX, BOT_Y - 2, W - MX * 2, 2, '#0a0d16');
        for (let i = 0; i < 6; i++) R(MX + 48 + ((t * 40 + i * 92) % (W - MX * 2 - 104)), TOP_Y + RH + 11, 10, 2, ca);
        const wallC = C(cn.divider, '#0f1320'); for (let c = 1; c <= 3; c++) { const wx = MX + c * RW - 2; R(wx, TOP_Y, 4, 100, wallC); R(wx, BOT_Y, 4, 100, wallC); }
        const ld = cn.ladder || {}, lx = X_LADDER - 8, l1 = C(ld.c1, P.br3), l2 = C(ld.c2, P.br), lh = WALK_BOT - TOP_Y - 122;
        if (ld.style === 'vine') { for (let yy = TOP_Y + 124; yy < WALK_BOT; yy += 4) R(lx + 6 + Math.round(Math.sin(yy * 0.2) * 3), yy, 4, 4, l1); for (let yy = TOP_Y + 130; yy < WALK_BOT; yy += 12) R(lx + 2, yy, 6, 3, l2); }
        else if (ld.style === 'stairs') { for (let i = 0; i < 18; i++) R(lx - 2 + (i % 2) * 4, TOP_Y + 124 + i * (lh / 18), 16, 3, l1); R(lx - 4, TOP_Y + 124, 2, lh, l2); }
        else if (ld.style === 'rope') { R(lx + 7, TOP_Y + 124, 2, lh, l1); for (let yy = TOP_Y + 130; yy < WALK_BOT; yy += 10) R(lx + 5, yy, 6, 2, l2); }
        else { R(lx, TOP_Y + 124, 3, lh, l1); R(lx + 13, TOP_Y + 124, 3, lh, l1); for (let ry = TOP_Y + 132; ry < WALK_BOT; ry += 10) R(lx + 3, ry, 10, 3, l2); }
        const lf = cn.lift || {}, tx = X_TUBE - 12, f1 = C(lf.c1, P.cy), f2 = C(lf.c2, '#0c1828'), th = WALK_BOT - TOP_Y - 102;
        const rail = loopWarn && Math.floor(t * 6) % 2 ? P.or : f1;
        R(tx - 2, TOP_Y + 106, 28, th, f2);
        if (lf.style === 'rope') { R(tx + 11, TOP_Y + 108, 2, th - 4, rail); R(tx + 3, TOP_Y + 120 + ((Math.sin(t * (loopActive ? 5 : 1.2)) + 1) / 2) * 120, 18, 4, C(lf.c3, P.br3)); }
        else if (lf.style === 'beam') { alpha(loopWarn ? 0.35 : loopActive ? 0.3 : 0.14, () => R(tx + 2, TOP_Y + 108, 20, th - 4, loopWarn ? P.or : f1)); for (let i = 0; i < 4; i++) R(tx + 4 + i * 5, TOP_Y + 108 + ((t * 80 + i * 40) % (th - 6)), 2, 4, P.wh); }
        else if (lf.style === 'pipe') { R(tx + 4, TOP_Y + 106, 16, th, rail); R(tx + 6, TOP_Y + 106, 4, th, '#ffffff33'); for (let yy = TOP_Y + 116; yy < WALK_BOT; yy += 30) R(tx + 2, yy, 20, 3, f2); }
        else { R(tx, TOP_Y + 106, 2, th, rail); R(tx + 22, TOP_Y + 106, 2, th, rail); alpha(loopWarn ? 0.28 : loopActive ? 0.24 : 0.1, () => R(tx + 2, TOP_Y + 108, 20, th - 2, loopWarn ? P.or : f1)); R(tx + 3, TOP_Y + 120 + ((t * 60) % 140), 18, 2, loopActive ? P.ye : f1); }
      },
      drawBody(s, x, y, t, leg, climb) { drawCharacter(ch, C, s, x, y, t, leg, climb); },
      drawHat() {},
      drawSubagent(s, t, px, py) { drawSubagentPack(pk.subagent || {}, C, s, t, px, py); },
      drawProp(s, x, y, t) {
        const h = pk.held && pk.held[String(s.stage)];
        if (h && Array.isArray(h.pixels)) { drawPixels(h.pixels, h.colors, x + num(h.x, 9), y + num(h.y, 4), h.scale, C, s.dir < 0 && h.flip !== false); return; }
        const ac = pk.accent, st = s.stage;
        if (st === 0) { R(x + 9, y + 7, 6, 4, P.wh); R(x + 11, y + 8, 2, 1, ac); }
        else if (st === 2) { const n = Math.max(2, Math.min(6, Math.round((s.ctxPct || 30) / 15))); for (let i = 0; i < n; i++) R(x + 8, y + 8 - i * 2, 7, 2, [P.rd, P.ye, P.bl, P.gr, P.pk, P.or][i % 6]); }
        else if (st === 3) { R(x + 9, y + 5, 5, 6, P.dk); R(x + 10, y + 6, 3, 4, ac); }
        else if (st === 4) { const dn = Math.sin(t * 14) > 0; if (s.tool === 'fs.edit') R(x + 9, y + (dn ? 8 : 1), dn ? 8 : 2, dn ? 2 : 8, P.br3); else R(x + 9, y + 6, 5, 5, ac); }
        else if (st === 5) R(x + 9, y + 6, 5, 4, ac);
        else if (st === 6) { R(x + 8, y + 6, 6, 6, P.or); R(x + 9, y + 7, 4, 2, P.ye); }
        else if (st === 7 && s.status === 'idle') R(x + 9, y + 8, 4, 4, P.wh);
      },
      drawMascot(cat, t) {
        const x = Math.round(cat.x), y = Math.round(cat.y);
        R(x - 6, y - 1, 12, 2, '#00000044');
        const fr = Array.isArray(ms.frames) && ms.frames.length && cat.state === 'walk' ? ms.frames[Math.floor(t * 6) % ms.frames.length] : ms.pixels;
        if (Array.isArray(fr) && fr.length) {
          const sc = Math.max(1, Math.min(3, ms.scale | 0 || 1)), wpx = String(fr[0]).length * sc, hpx = Math.min(48, fr.length) * sc;
          drawPixels(fr, ms.colors, x - (wpx >> 1), y - hpx, sc, C, cat.dir < 0);
        } else {
          const c = C(ms.color, P.or), d = cat.dir;
          R(x - 5, y - 6, 10, 5, c); const hx = d > 0 ? x + 2 : x - 7; R(hx, y - 10, 6, 5, c); R(hx, y - 12, 2, 2, c); R(hx + 4, y - 12, 2, 2, c);
          R(hx + 1, y - 9, 1, 1, P.k); R(hx + 4, y - 9, 1, 1, P.k); R(d > 0 ? x - 7 : x + 5, y - 8, 2, 4, c);
        }
        if (cat.hearts > 0) { const hy = y - 20 - (1.4 - cat.hearts) * 8; R(x - 2, hy, 2, 2, P.pk); R(x + 1, hy, 2, 2, P.pk); R(x - 1, hy + 1, 3, 2, P.rd); }
      },
      drawWaitSign(x, y, kind, t) {
        const blink = Math.floor(t * 5) % 2, wc = pk.wait || {};
        R(x + 10, y - 2, 2, 12, C(wc.pole, P.br3));
        if (kind === 'question') { R(x + 5, y - 12, 12, 10, blink ? C(wc.ask, P.cy) : P.bl); R(x + 8, y - 10, 5, 2, P.k); R(x + 11, y - 8, 2, 2, P.k); R(x + 9, y - 7, 2, 2, P.k); R(x + 9, y - 4, 2, 1, P.k); }
        else { R(x + 5, y - 11, 12, 9, blink ? C(wc.approve, P.ye) : P.or); R(x + 10, y - 9, 2, 4, P.k); R(x + 10, y - 4, 2, 1, P.k); }
      },
      drawMeet(m, t) {
        const mt = pk.meet || {};
        if (Array.isArray(mt.pixels)) { const p = m.age / m.dur; drawPixels(mt.pixels, mt.colors, Math.round(m.x - String(mt.pixels[0]).length / 2), Math.round(m.y - 34 - p * 6), 1, C); return; }
        A.drawMeetDefault(m, t);
      },
      drawWeather(w, t) { drawWeatherPack(pk.weather || {}, C, w, t); },
    };

    def.hotspots = (pk.hotspots || []).filter(h => h && typeof h === 'object').map((h, i) => {
      const room = STAGES[num(h.room, 7, 0, 7) | 0];
      const hs = { id: String(h.id || 'egg' + i).slice(0, 20), x: room.x + num(h.x, 60, 0, 156), y: room.y + num(h.y, 60, 0, 160), w: num(h.w, 24, 4, 156), h: num(h.h, 24, 4, 160) };
      if (h.report) { hs.report = true; return hs; }
      if (['meow', 'quack', 'poke', 'done', 'portal', 'tool', 'alert'].includes(h.sound)) hs.sound = h.sound;
      hs.hit = p => {
        const cx = hs.x + hs.w / 2, cy = hs.y + hs.h / 2, col = C(h.color, P.ye);
        if (h.fx === 'firework') firework(cx, cy); else if (h.fx === 'meteor') addMeteor(p.x, p.y);
        else if (h.fx === 'special') { boostSpecial(3.2); burst(cx, cy, col, 12, 20); } else burst(cx, cy, col, 14, 60);
        return `<b>${escH(h.title || '✨ 彩蛋')}</b>${escH(h.text || '')}`;
      };
      return hs;
    });
    return def;
  }

  const escH = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function sanitizeQuips(q = {}) {
    const o = {};
    ['loop', 'retry', 'compact', 'abort', 'poke', 'done', 'wait', 'salute'].forEach(k => { if (Array.isArray(q[k]) && q[k].length) o[k] = q[k].filter(x => typeof x === 'string').slice(0, 12); });
    ['meet', 'meet429', 'chat'].forEach(k => { if (Array.isArray(q[k])) { const v = q[k].filter(x => Array.isArray(x) && x.length >= 2).map(x => [String(x[0]), String(x[1])]).slice(0, 12); if (v.length) o[k] = v; } });
    ['idleA', 'idleB', 'subDeliver', 'subRecv'].forEach(k => { if (typeof q[k] === 'string' && q[k]) o[k] = q[k]; });
    return o;
  }

  const builtinPacks = {}, userPacks = {};
  let trashPacks = [];
  const LS = 'dsh_pixel_world_user_packs', LS_TRASH = 'dsh_pixel_world_trash_packs', MAX_TRASH = 30;
  const persist = () => { try { localStorage.setItem(LS, JSON.stringify(userPacks)); } catch (_) {} };
  const persistTrash = () => { try { if (trashPacks.length) localStorage.setItem(LS_TRASH, JSON.stringify(trashPacks)); else localStorage.removeItem(LS_TRASH); } catch (_) {} };

  function loadTrash() {
    trashPacks = [];
    try {
      const arr = JSON.parse(localStorage.getItem(LS_TRASH) || '[]');
      if (!Array.isArray(arr)) return;
      const seen = new Set();
      for (const item of arr) {
        if (!item || typeof item !== 'object' || !item.pack) continue;
        const r = normalize(item.pack);
        if (!r.ok || seen.has(r.pack.id)) continue;
        seen.add(r.pack.id);
        trashPacks.push({ id: r.pack.id, pack: r.pack, deletedAt: Number(item.deletedAt) || Date.now() });
        if (trashPacks.length >= MAX_TRASH) break;
      }
    } catch (_) {}
  }
  function register(raw, opts = {}) {
    const r = normalize(raw, opts);
    if (!r.ok) return r;
    Art.registerTheme(build(r.pack));
    if (opts.builtin) builtinPacks[r.pack.id] = r.pack;
    else if (opts.persist) {
      userPacks[r.pack.id] = r.pack;
      persist();
      const before = trashPacks.length;
      trashPacks = trashPacks.filter(x => x.id !== r.pack.id);
      if (trashPacks.length !== before) persistTrash();
    }
    return { ok: true, errors: r.errors, pack: r.pack, id: r.pack.id };
  }
  function loadUser() {
    try { localStorage.removeItem('dsh_pixel_world_hidden_themes'); } catch (_) {}
    loadTrash();
    let legacy = {}, cur = {}, hasLegacy = false;
    try { const rawLegacy = localStorage.getItem('dsh_pixel_user_packs'); if (rawLegacy) { legacy = JSON.parse(rawLegacy); hasLegacy = true; } } catch (_) {}
    try { cur = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (_) {}
    Object.values(Object.assign({}, legacy, cur)).forEach(pk => { const r = register(pk, { persist: false }); if (r.ok) userPacks[r.id] = r.pack; });
    if (hasLegacy) { persist(); try { localStorage.removeItem('dsh_pixel_user_packs'); } catch (_) {} }
  }
  function removeUser(id, { toTrash = true } = {}) {
    if (!id || !id.startsWith('u_') || id === 'u___preview') return null;
    const existing = userPacks[id];
    let trashed = null;
    if (toTrash && existing) {
      trashed = { id, pack: JSON.parse(JSON.stringify(existing)), deletedAt: Date.now() };
      trashPacks = [trashed, ...trashPacks.filter(x => x.id !== id)].slice(0, MAX_TRASH);
      persistTrash();
    }
    delete userPacks[id]; delete Art.THEMES[id]; persist();
    try {
      const rawLegacy = localStorage.getItem('dsh_pixel_user_packs');
      if (rawLegacy) {
        const legacy = JSON.parse(rawLegacy);
        if (legacy && Object.prototype.hasOwnProperty.call(legacy, id)) {
          delete legacy[id];
          if (Object.keys(legacy).length) localStorage.setItem('dsh_pixel_user_packs', JSON.stringify(legacy));
          else localStorage.removeItem('dsh_pixel_user_packs');
        }
      }
    } catch (_) {}
    return trashed;
  }
  const getTrash = () => trashPacks.slice();
  function restoreTrash(id) {
    const entry = trashPacks.find(x => x.id === id);
    if (!entry) return { ok: false, errors: ['回收站中未找到该主题'] };
    const r = register(entry.pack, { persist: true });
    if (!r.ok) return r;
    trashPacks = trashPacks.filter(x => x.id !== id);
    persistTrash();
    return r;
  }
  function restoreAllTrash() {
    if (!trashPacks.length) return [];
    const restored = [];
    for (const entry of trashPacks.slice()) { const r = register(entry.pack, { persist: true }); if (r.ok) restored.push(r); }
    trashPacks = []; persistTrash();
    return restored;
  }
  function purgeTrash(id) {
    const before = trashPacks.length;
    trashPacks = trashPacks.filter(x => x.id !== id);
    if (trashPacks.length !== before) { persistTrash(); return true; }
    return false;
  }
  function emptyTrash() {
    const count = trashPacks.length;
    if (count) { trashPacks = []; persistTrash(); }
    return count;
  }
  function applyUI(th) {
    const b = document.body.style;
    UI_KEYS.forEach(k => b.removeProperty('--' + k));
    if (th && th.ui) UI_KEYS.forEach(k => { if (HEX.test(th.ui[k] || '')) b.setProperty('--' + k, th.ui[k]); });
  }
  const b64u = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = str => { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  async function encode(pk) {
    const json = new TextEncoder().encode(JSON.stringify(pk));
    if (root.CompressionStream) {
      const buf = await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
      return 'z' + b64u(new Uint8Array(buf));
    }
    return 'j' + b64u(json);
  }
  async function decode(code) {
    const kind = code[0], bytes = unb64u(code.slice(1));
    if (kind === 'z') {
      if (!root.DecompressionStream) throw new Error('当前浏览器不支持解压分享链接');
      const buf = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
      return JSON.parse(new TextDecoder().decode(buf));
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  async function shareURL(pk) {
    return location.href.split('#')[0].split('?')[0] + '#pack=' + (await encode(pk));
  }
  const exportable = pk => { const o = JSON.parse(JSON.stringify(pk)); if (o.id.startsWith('u_')) o.id = o.id.slice(2); return o; };

  const example = {
    format: FORMAT, id: 'mytheme', label: '🌸 我的主题', accent: '#ff77a8',
    places: ['樱花门', '茶道席', '书院', '神社', '工房', '信笺台', '仓库', '花见庭'],
    character: { outfit: 'robe', hat: 'bun', outfitColor: 'session' }, subagent: { style: 'bird', c1: '#ffffff' },
    mascot: { name: '🦊 小狐狸', pixels: ['o...o', 'ooooo', 'owowo', '.ooo.'], colors: { o: '#ff9a3c', w: '#222222' } },
    weather: { busy: 'leaves', storm: 'thunder', clear: 'rainbow' }, bgm: 'pentatonic',
    rooms: [{ wall: { style: 'wood' }, floor: { style: 'planks' }, useDefaults: true, props: [{ type: 'sign', x: 40, y: 24, w: 70, h: 14, text: '欢迎光临', fg: '#ff77a8' }] }],
  };

  root.PixelThemeKit = {
    FORMAT, genId, isShortId, register, normalize, extractJsonObject, mergePartial, build, encode, decode, shareURL, exportable, loadUser, removeUser,
    getTrash, restoreTrash, restoreAllTrash, purgeTrash, emptyTrash, applyUI, promptFor,
    userPacks, builtinPacks, PROP_TYPES, WALL_STYLES, FLOOR_STYLES, AMBIENT_STYLES, BGM_PRESETS, example,
  };
})();
