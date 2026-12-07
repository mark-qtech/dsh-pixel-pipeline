export const FORMAT = 'dsh-pixel-world-theme@1'

export const WALL_STYLES = ['plain', 'brick', 'tile', 'stone', 'wood', 'panel', 'stripes', 'wallpaper', 'cutout', 'sky', 'desert']
export const FLOOR_STYLES = ['planks', 'check', 'tiles', 'carpet', 'metal', 'grass', 'snow', 'sand', 'plain']
export const PROP_TYPES = [
  'rect', 'sprite', 'text', 'window', 'lamp', 'screen', 'shelf', 'table', 'counter', 'sofa', 'plant',
  'door', 'machine', 'fire', 'campfire', 'emitter', 'gauge', 'compactor', 'core', 'flask', 'poster',
  'board', 'mountains', 'clouds', 'stars', 'moon', 'sun', 'tree', 'building', 'car', 'sign',
  'conveyor', 'portal', 'snowfall', 'rug', 'cup', 'gate', 'anvil', 'antenna', 'printer', 'cabinet',
]
export const BGM_PRESETS = ['lofi', 'chiptune', 'sitcom', 'western', 'rpg', 'synth', 'pentatonic', 'jazz']
export const UI_KEYS = ['bg', 'hdr', 'panel', 'panel2', 'sub', 'ink', 'mute', 'line', 'hi', 'ok', 'bad', 'cool']

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i
const ID_ALPHA = '0123456789abcdefghjkmnpqrstvwxyz'
const ID_EPOCH_SEC = 1735689600 // 2025-01-01T00:00:00Z
const SHORT_ID_RE = /^[0-9a-hjkmnp-tv-z]{12}$/
let lastIdSec = -1
const lastIdRand = new Uint8Array(6)

export function isShortId(s) {
  return typeof s === 'string' && SHORT_ID_RE.test(s)
}

export function generateShortId() {
  const sec = Math.max(0, Math.floor(Date.now() / 1000) - ID_EPOCH_SEC)
  const rand = new Uint8Array(6)
  if (sec === lastIdSec) {
    rand.set(lastIdRand)
    for (let i = 5; i >= 0; i--) {
      rand[i] = (rand[i] + 1) & 31
      if (rand[i] !== 0) break
    }
  } else {
    if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
      globalThis.crypto.getRandomValues(rand)
      for (let i = 0; i < 6; i++) rand[i] &= 31
    } else {
      for (let i = 0; i < 6; i++) rand[i] = (Math.random() * 32) | 0
    }
    lastIdSec = sec
  }
  lastIdRand.set(rand)

  let t = sec
  const chars = new Array(12)
  for (let i = 5; i >= 0; i--) {
    chars[i] = ID_ALPHA[t & 31]
    t = Math.floor(t / 32)
  }
  for (let i = 0; i < 6; i++) chars[6 + i] = ID_ALPHA[rand[i]]
  return chars.join('')
}

const PROP_SET = new Set(PROP_TYPES)
const WALL_SET = new Set(WALL_STYLES)
const FLOOR_SET = new Set(FLOOR_STYLES)
const BGM_SET = new Set(BGM_PRESETS)
const DEF_PLACES = ['收件处', '安检口', '资料室', '思考间', '工具间', '出稿台', '档案室', '休息区']
const DEF_DESCS = ['收到新消息', '校验格式、展开引用并开启新轮次', '拼装提示词、历史与工具定义；太满就压缩', '向模型发请求并流式生成', '按工具分台作业', '排版输出最终答复', '结束轮次并落盘', '空闲待机，等待下一轮']

const COMPACT_PROP_DOCS = [
  'window{x,y,w,h,frame,scene:night|day|dusk|snow|desert|space|city|sea,scroll}',
  'lamp{x,c} screen{x,y,w,h,frame,bg,c,c2} shelf{x,y,w,h,rows,frame,bg,colors[]}',
  'table{x,y,w,h,c,top} counter{x,y,w,h,c,top} sofa{x,y,w,c,c2} plant{x,y,c,c2,pot} rug{x,y,w,c,c2}',
  'door{x,y,w,h,c,frame,glow} gate{x,y,w,c,top,beam} machine{x,y,w,h,c,lights,light} printer{x,y,c,top,light,paper,ink}',
  'gauge{x,y,h,c} compactor{x,y,w,c,c2,hot,steam} core{x,y,r,c,c2,dim} flask{x,y,c} portal{x,y,r,c,c2}',
  'fire{x,y,w,c1,c2} campfire{x,y,c1,c2,log} cup{x,y,c} poster{x,y,w,h,c,c2} board{x,y,w,h,bg,frame,ink,ink2}',
  'sign{x,y,w,h,text,bg,fg,blink} text{x,y,text,c,size,bg} conveyor{x,y,w,c} anvil{x,y,c,c2,top} antenna{x,y,c,dish,tip,wave} cabinet{x,y,h,drawers,c,c2}',
  'mountains{x,y,w,h,c1,c2,snow} clouds{x,y,w,n,speed,c} stars{x,y,w,h,n} moon{x,y,r,c,sky,crescent} sun{x,y,r,c} tree{x,y,style:pine|round|palm|cactus,c,trunk,snow} building{x,y,w,h,c,roof,windows} car{x,y,style:rv|car,c,c2,smoke} snowfall{x,y,w,h,n} rect{x,y,w,h,c}',
].join('\n')

const MOOD_RULES = {
  cozy: '深夜暖灯治愈风（深色暖木/琥珀灯光，高对比易读）',
  bright: '明亮清新日常风（明快温暖色彩、轻松治愈）',
  cyber: '赛博霓虹夜景风（深蓝紫暗底 + 霓虹青粉高光）',
  guofeng: '国风古韵美学（朱红/青玉/墨金与雅致中式建筑）',
  winter: '冬日童话雪景风（冰蓝/暖炉光/飘雪氛围）',
}
const SHAPE_RULES = {
  normal: '标准 16-bit 像素小人（character.shape="normal"）',
  cutout: '剪纸大圆头可爱风（character.shape="cutout"）',
}

function formatRulesHint(rules) {
  if (!rules || typeof rules !== 'object') return ''
  const parts = []
  if (rules.mood && MOOD_RULES[rules.mood]) parts.push(`整体氛围：${MOOD_RULES[rules.mood]}`)
  if (rules.shape && SHAPE_RULES[rules.shape]) parts.push(`人物画风：${SHAPE_RULES[rules.shape]}`)
  if (rules.bgm && BGM_SET.has(rules.bgm)) parts.push(`背景音乐：bgm 固定为 "${rules.bgm}"`)
  return parts.length ? `\n## 用户勾选的风格规则（必须严格遵守）\n- ${parts.join('\n- ')}\n` : ''
}

function summarizePackForRefine(pk) {
  return JSON.stringify({
    label: pk.label,
    summary: pk.summary || '',
    tags: pk.tags || [],
    accent: pk.accent,
    places: pk.places,
    character: pk.character,
    subagent: pk.subagent,
    mascot: pk.mascot ? { name: pk.mascot.name, petMsgs: pk.mascot.petMsgs } : {},
    weather: pk.weather,
    weatherNames: pk.weatherNames,
    bgm: pk.bgm,
    roomStyles: (pk.rooms || []).map((r, i) => ({
      room: i,
      place: pk.places?.[i] || '',
      wall: r?.wall?.style || 'brick',
      wallC1: r?.wall?.c1 || '',
      floor: r?.floor?.style || 'planks',
      floorC1: r?.floor?.c1 || '',
      props: (r?.props || []).map(p => p.type),
    })),
  })
}

export function buildThemePrompt(idea, { mode = 'full', currentPack = null, roomIndex = 0, rules = null } = {}) {
  const safeIdea = idea || '赛博朋克夜市'
  const rulesBlock = formatRulesHint(rules)

  if (mode === 'refine' && currentPack) {
    return `你是 16-bit 像素世界主题设计师。用户正在修改现有主题「${currentPack.label || '当前主题'}」。
当前主题摘要：
${summarizePackForRefine(currentPack)}

用户的修改要求：「${safeIdea}」${rulesBlock}
只输出 1 个紧凑合法的 JSON 增量补丁对象（仅包含需要改动的字段，未提及的不要输出；不要 markdown、不要解释）：
可选字段（按需任选其一或多个）：
- "label": "emoji+新主题名", "summary": "≤30字简介", "tags": ["2~3个标签"], "accent": "#hex"
- "ui": {"bg","hdr","panel","panel2","sub","ink","mute","line","hi","ok","bad","cool": "#hex"}
- "connectors": {"corridor","edge","accent","divider": "#hex", "ladder":{"style":"ladder|vine|stairs|rope","c1":"#hex","c2":"#hex"}, "lift":{"style":"tube|rope|beam|pipe","c1":"#hex","c2":"#hex"}}
- "places": [8个房间名], "descs": [8句说明]
- "roomColors": [8个 {"wallC1":"#hex","wallC2":"#hex","floorC1":"#hex","floorC2":"#hex"}]（仅换全屋配色时用）
- "roomPatches": {"0"~"7": {"wall":{"style":"${WALL_STYLES.join('|')}","c1":"#hex","c2":"#hex","stars":false},"floor":{"style":"${FLOOR_STYLES.join('|')}","c1":"#hex","c2":"#hex"},"useDefaults":false,"props":[5~8个道具]}}（仅改造特定房间时用，房间2须含gauge+compactor，房间3须含core）
- "character": {"shape":"normal|cutout","skin":"#hex","hair":"#hex","pants":"#hex","outfit":"shirt|tee|robe|suit|labcoat|hazmat|apron|dress|hoodie|uniform","outfitColor":"session","hat":"none|hair|cap|beanie|pompom|earflap|toque|wizard|helmet|bun|crown|hood|tophat|porkpie|headband|spiky|afro|ponytail|bald","hatColor":"session","hatTrim":"#hex","eyes":"dots|glasses|shades|big","accessory":"none|beard|mustache|goggles|respirator","emblem":"none|bolt|atom|star"}
- "subagent": {"style":"drone|bird|ghost|clone|cart|robot|blob","c1":"session","carry":"#hex"}
- "mascot": {"name":"emoji+名","petMsgs":[3句],"sound":"meow|quack|poke|done|portal","pixels":["5~8行等宽像素(.透明)"],"colors":{"字符":"#hex"}}
- "quips": {"loop":[2句],"retry":[2句],"compact":[2句],"abort":[2句],"poke":[2句],"done":[2句],"wait":[2句],"idleA":"","idleB":"","subDeliver":"","subRecv":"","meet":[["甲","乙"]],"meet429":[["吐槽","回"]],"chat":[["聊","回"]],"salute":["出发"]}
- "weatherNames": {"calm","busy","storm","rainbow": "emoji+名"}, "weather": {"busy":"rain|snow|mist|sand|leaves|sparkle|ash","storm":"thunder|blizzard|alarm|bloodmoon|sandstorm|radiation","clear":"rainbow|aurora|confetti|sunbeam"}, "bgm": "${BGM_PRESETS.join('|')}"

若涉及 roomPatches，可用道具类型（坐标 x:0~156, y:20~132 墙面, y:132~160 地面）：
${COMPACT_PROP_DOCS}
所有颜色一律 #hex；不使用受版权保护角色名或商标。`
  }

  if (mode === 'character' && currentPack) {
    return `为像素世界主题「${currentPack.label || safeIdea}」（方向：${safeIdea}）重新设计一套全新主角穿搭、子代理造型和像素吉祥物。${rulesBlock}
只输出 1 个紧凑 JSON 对象（不要 markdown、不要解释）：
{
  "character": {"shape":"normal|cutout","skin":"#hex","hair":"#hex","pants":"#hex","outfit":"shirt|tee|robe|suit|labcoat|hazmat|apron|dress|hoodie|uniform","outfitColor":"session","hat":"none|hair|cap|beanie|pompom|earflap|toque|wizard|helmet|bun|crown|hood|tophat|porkpie|headband|spiky|afro|ponytail|bald","hatColor":"session","hatTrim":"#hex","eyes":"dots|glasses|shades|big","accessory":"none|beard|mustache|goggles|respirator","emblem":"none|bolt|atom|star"},
  "subagent": {"style":"drone|bird|ghost|clone|cart|robot|blob","c1":"session","carry":"#hex"},
  "mascot": {"name":"emoji+吉祥物名","kbMsg":"踩键盘台词(≤12字)","petMsgs":[3句撸吉祥物台词],"sound":"meow|quack|poke|done|portal","pixels":["6~8行等宽像素(.透明)"],"colors":{"字符":"#hex"}}
}
所有颜色必须为 #hex，吉祥物像素图案要辨识度高、可爱贴合主题。`
  }

  if (mode === 'palette' && currentPack) {
    return `为像素世界主题「${currentPack.label || safeIdea}」（方向：${safeIdea}）重新设计一套全新配色方案。${rulesBlock}
只输出 1 个紧凑 JSON 对象（不要 markdown、不要解释）：
{
  "accent": "#hex",
  "ui": {"bg":"#hex","hdr":"#hex","panel":"#hex","panel2":"#hex","sub":"#hex","ink":"#hex","mute":"#hex","line":"#hex","hi":"#hex","ok":"#hex","bad":"#hex","cool":"#hex"},
  "connectors": {"corridor":"#hex","edge":"#hex","accent":"#hex","divider":"#hex"},
  "roomColors": [8 个 {"wallC1":"#hex","wallC2":"#hex","floorC1":"#hex","floorC2":"#hex"}]
}
所有颜色必须为 #hex，保持高对比度、可读性强、氛围鲜明。`
  }

  if (mode === 'quips' && currentPack) {
    return `为像素世界主题「${currentPack.label || safeIdea}」（方向：${safeIdea}）重写所有有趣有梗的中文台词与场景名称。
只输出 1 个紧凑 JSON 对象（不要 markdown、不要解释）：
{
  "places": [8 个简短场景名(2~6字)],
  "descs": [8 句简短场景说明(≤20字)],
  "mascotName": "emoji+吉祥物名",
  "petMsgs": [3 句撸吉祥物台词],
  "weatherNames": {"calm":"emoji+名","busy":"emoji+名","storm":"emoji+名","rainbow":"emoji+名"},
  "quips": {
    "loop": [3 句打转吐槽], "retry": [3 句限流吐槽], "compact": [3 句压缩吐槽], "abort": [2 句中断台词],
    "poke": [3 句戳小人反应], "done": [3 句完工庆祝], "wait": [2 句等审批催促],
    "idleA": "待机台词1", "idleB": "待机台词2", "subDeliver": "派子代理", "subRecv": "收回成果",
    "meet": [["甲","乙"],["甲","乙"]], "meet429": [["吐槽限流","回应"]], "chat": [["闲聊","回应"]], "salute": ["子代理出发"]
  }
}
每句台词 ≤14 字，贴合主题氛围且风趣自然。`
  }

  if (mode === 'room' && currentPack) {
    const idx = Math.max(0, Math.min(7, Number(roomIndex) || 0))
    const stageHints = [
      '0 输入(input)：收件/入口，x 18~34 有梯子',
      '1 预处理(prep)：安检/接单',
      '2 上下文(context)：必须含 gauge + compactor',
      '3 推理(infer)：必须含 core，x>118 有电梯',
      '4 工具(tools)：工位 x=24 bash、48 子代理、74 读、82 改、108 联网，x>118 有电梯',
      '5 输出(output)：排版/出稿台',
      '6 持久化(persist)：归档/结算',
      '7 休息区(next)：偏户外/放松区，x 18~34 有梯子',
    ]
    return `为像素世界主题「${currentPack.label || safeIdea}」（创意：${safeIdea}）重新设计第 ${idx + 1} 间房（${stageHints[idx]}）。${rulesBlock}
画布内该房坐标 x:0~156, y:20~132 墙面, y:132~160 地面（顶部 18px 留给标签）。
可用道具类型：
${COMPACT_PROP_DOCS}
只输出 1 个紧凑 JSON 对象（不要 markdown、不要解释）：
{
  "place": "2~6字场景名",
  "desc": "≤20字说明",
  "room": {
    "wall": {"style": "${WALL_STYLES.join('|')}", "c1":"#hex", "c2":"#hex", "stars":false},
    "floor": {"style": "${FLOOR_STYLES.join('|')}", "c1":"#hex", "c2":"#hex"},
    "useDefaults": false,
    "props": [6~10 个贴合主题的道具，均有 type,x,y 和颜色 #hex]
  }
}`
  }

  return `你是 16-bit 像素美术设计师。请为「像素世界（dsh-pixel-world）」设计一套完整主题包，创意：「${safeIdea}」。${rulesBlock}
只输出 1 个紧凑合法的 JSON 对象（不要 markdown 代码块、不要多余解释、不要注释），严格遵守格式 ${FORMAT}。

## 8 房间布局（每间 156×160；x:0~156, y:20~132 墙面, y:132~160 地面；顶部 18px 留给铭牌）
0 输入(input, x18~34有梯子) | 1 预处理(prep) | 2 上下文(context, 必须含 gauge+compactor) | 3 推理(infer, 必须含 core, x>118有电梯) | 4 工具(tools, 工位x:24/48/74/82/108, x>118有电梯) | 5 输出(output) | 6 归档(persist) | 7 休息区(next, 偏户外, x18~34有梯子)。

## JSON 结构（颜色一律 #hex）
{
  "format": "${FORMAT}",
  "id": "english_short_id",
  "label": "emoji+中文主题名",
  "summary": "一句简短介绍(≤30字)",
  "tags": ["2~3个中文分类标签"],
  "accent": "#hex",
  "ui": {"bg":"#hex","hdr":"#hex","panel":"#hex","panel2":"#hex","sub":"#hex","ink":"#hex","mute":"#hex","line":"#hex","hi":"#hex","ok":"#hex","bad":"#hex","cool":"#hex"},
  "places": [8个场景名],
  "descs": [8句场景说明],
  "rooms": [8个 {"wall":{"style":"${WALL_STYLES.join('|')}","c1":"#hex","c2":"#hex","stars":false},"floor":{"style":"${FLOOR_STYLES.join('|')}","c1":"#hex","c2":"#hex"},"useDefaults":false,"props":[5~8个道具]}],
  "connectors": {"corridor":"#hex","edge":"#hex","accent":"#hex","divider":"#hex","ladder":{"style":"ladder|vine|stairs|rope","c1":"#hex","c2":"#hex"},"lift":{"style":"tube|rope|beam|pipe","c1":"#hex","c2":"#hex"}},
  "character": {"shape":"normal|cutout","skin":"#hex","hair":"#hex","pants":"#hex","outfit":"shirt|tee|robe|suit|labcoat|hazmat|apron|dress|hoodie|uniform","outfitColor":"session","hat":"none|hair|cap|beanie|pompom|earflap|toque|wizard|helmet|bun|crown|hood|tophat|porkpie|headband|spiky|afro|ponytail|bald","hatColor":"session","hatTrim":"#hex","eyes":"dots|glasses|shades|big","accessory":"none|beard|mustache|goggles|respirator","emblem":"none|bolt|atom|star"},
  "subagent": {"style":"drone|bird|ghost|clone|cart|robot|blob","c1":"session","carry":"#hex"},
  "mascot": {"name":"emoji+吉祥物名","petMsgs":[3句],"sound":"meow|quack|poke|done|portal","pixels":["5~8行等宽像素(.透明)"],"colors":{"字符":"#hex"}},
  "quips": {"loop":[2句],"retry":[2句],"compact":[2句],"abort":[2句],"poke":[2句],"done":[2句],"wait":[2句],"idleA":"","idleB":"","subDeliver":"","subRecv":"","meet":[["甲","乙"]],"meet429":[["吐槽","回"]],"chat":[["聊","回"]],"salute":["出发"]},
  "weatherNames": {"calm":"emoji+名","busy":"emoji+名","storm":"emoji+名","rainbow":"emoji+名"},
  "weather": {"busy":"rain|snow|mist|sand|leaves|sparkle|ash","storm":"thunder|blizzard|alarm|bloodmoon|sandstorm|radiation","clear":"rainbow|aurora|confetti|sunbeam"},
  "bgm": "${BGM_PRESETS.join('|')}",
  "hotspots": [{"room":0,"x":54,"y":30,"w":40,"h":30,"report":true}]
}

## 可用道具（props 元素，均有 type,x,y，可选 when:"active|idle|compact|retry" 与 anim:"blink|bob|shake|float"）
${COMPACT_PROP_DOCS}

要求：风格统一鲜明、8 间房各 5~8 个高辨识度道具、台词好玩有梗（每句 ≤14 字）、不使用受版权保护角色名或商标、直接输出紧凑 JSON。`
}

function scrub(v, depth = 0) {
  if (depth > 9) return undefined
  if (typeof v === 'string') return v.replace(/[<>]/g, '').slice(0, 400)
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0
  if (typeof v === 'boolean' || v === null) return v
  if (Array.isArray(v)) return v.slice(0, 400).map(x => scrub(x, depth + 1))
  if (typeof v === 'object') {
    const o = {}
    for (const k of Object.keys(v).slice(0, 120)) {
      if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype') {
        o[k.slice(0, 40)] = scrub(v[k], depth + 1)
      }
    }
    return o
  }
  return undefined
}

const strArr = (a, n, def) => Array.from({ length: n }, (_, i) => (Array.isArray(a) && typeof a[i] === 'string' && a[i].trim()) ? a[i].slice(0, 120) : def[i])

function tryParseObject(text) {
  if (!text) return null
  try {
    const parsed = JSON.parse(text)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
  } catch {}
  try {
    const cleaned = text.replace(/,\s*([}\]])/g, '$1')
    const parsed = JSON.parse(cleaned)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
  } catch {}
  return null
}

export function extractJsonObject(rawText) {
  if (typeof rawText !== 'string') return null
  const stripped = rawText.replace(/<think>[\s\S]*?<\/think>/gi, '').trim()
  if (!stripped) return null

  const direct = tryParseObject(stripped)
  if (direct) return direct

  const fence = stripped.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fence && fence[1]) {
    const fenced = tryParseObject(fence[1].trim())
    if (fenced) return fenced
  }

  const start = stripped.indexOf('{')
  if (start === -1) return null
  let depth = 0
  let inString = false
  let escaped = false
  for (let i = start; i < stripped.length; i++) {
    const ch = stripped[i]
    if (inString) {
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === '"') inString = false
      continue
    }
    if (ch === '"') { inString = true; continue }
    if (ch === '{') depth++
    else if (ch === '}') {
      depth--
      if (depth === 0) {
        const balanced = tryParseObject(stripped.slice(start, i + 1))
        if (balanced) return balanced
        break
      }
    }
  }
  return null
}

function sanitizeRoom(r, i, errors) {
  const obj = r && typeof r === 'object' ? r : {}
  const wall = obj.wall && typeof obj.wall === 'object' ? { ...obj.wall } : {}
  if (wall.style && !WALL_SET.has(wall.style)) wall.style = i === 7 ? 'sky' : 'brick'
  const floor = obj.floor && typeof obj.floor === 'object' ? { ...obj.floor } : {}
  if (floor.style && !FLOOR_SET.has(floor.style)) floor.style = i === 7 ? 'grass' : 'planks'
  const rawProps = Array.isArray(obj.props) ? obj.props : []
  const props = rawProps.filter(p => p && typeof p === 'object' && PROP_SET.has(p.type)).slice(0, 90)
  const bad = rawProps.filter(p => !p || typeof p !== 'object' || !PROP_SET.has(p.type)).map(p => p && p.type)
  if (bad.length) errors.push(`房间 ${i + 1} 忽略未知道具：${[...new Set(bad)].slice(0, 4).join(', ')}`)
  return {
    wall,
    floor,
    props,
    useDefaults: obj.useDefaults !== false && !props.length ? true : !!obj.useDefaults,
  }
}

export function sanitizeThemePack(raw) {
  const errors = []
  let pk = raw
  if (typeof raw === 'string') {
    pk = extractJsonObject(raw)
    if (!pk) return { ok: false, errors: ['模型输出中未找到合法的 JSON 主题对象'] }
  }
  if (!pk || typeof pk !== 'object' || Array.isArray(pk)) {
    return { ok: false, errors: ['主题包必须是一个 JSON 对象'] }
  }
  if (JSON.stringify(pk).length > 250_000) {
    return { ok: false, errors: ['主题包过大（>250KB）'] }
  }
  pk = scrub(pk)
  if (pk.format && pk.format !== FORMAT && pk.format !== 'dsh-pixel-theme@1') {
    errors.push(`format 已规范为 ${FORMAT}`)
  }
  let id = String(pk.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32)
  if (!id) id = generateShortId()
  if (id.startsWith('u_')) id = id.slice(2)

  const tags = Array.isArray(pk.tags)
    ? [...new Set(pk.tags.map(x => String(x || '').trim().slice(0, 16)).filter(Boolean))].slice(0, 6)
    : []
  const authorUrl = typeof pk.authorUrl === 'string' && /^https:\/\//i.test(pk.authorUrl.trim())
    ? pk.authorUrl.trim().slice(0, 160)
    : ''

  const out = {
    format: FORMAT,
    id,
    label: String(pk.label || id).slice(0, 40),
    author: String(pk.author || 'DSH AI').slice(0, 40),
    ...(authorUrl ? { authorUrl } : {}),
    ...(pk.summary ? { summary: String(pk.summary).slice(0, 100) } : {}),
    ...(tags.length ? { tags } : {}),
    ...(pk.basedOn ? { basedOn: String(pk.basedOn).replace(/[^a-z0-9_-]/gi, '').slice(0, 40) } : {}),
    inspiredBy: String(pk.inspiredBy || '').slice(0, 80),
    palette: {},
    ui: {},
    places: strArr(pk.places, 8, DEF_PLACES),
    descs: strArr(pk.descs, 8, DEF_DESCS),
    rooms: [],
    connectors: pk.connectors && typeof pk.connectors === 'object' ? pk.connectors : {},
    character: pk.character && typeof pk.character === 'object' ? pk.character : {},
    subagent: pk.subagent && typeof pk.subagent === 'object' ? pk.subagent : {},
    mascot: pk.mascot && typeof pk.mascot === 'object' ? pk.mascot : {},
    held: pk.held && typeof pk.held === 'object' ? pk.held : {},
    quips: pk.quips && typeof pk.quips === 'object' ? pk.quips : {},
    weatherNames: pk.weatherNames && typeof pk.weatherNames === 'object' ? pk.weatherNames : {},
    weather: pk.weather && typeof pk.weather === 'object' ? pk.weather : {},
    meet: pk.meet && typeof pk.meet === 'object' ? pk.meet : {},
    bgm: BGM_SET.has(pk.bgm) ? pk.bgm : (pk.bgm && typeof pk.bgm === 'object' && Array.isArray(pk.bgm.melody) ? pk.bgm : 'chiptune'),
    hotspots: Array.isArray(pk.hotspots) ? pk.hotspots.slice(0, 12) : [],
    accent: HEX.test(pk.accent || '') ? pk.accent : '#ffcc4d',
  }

  if (pk.palette && typeof pk.palette === 'object') {
    for (const k of Object.keys(pk.palette).slice(0, 64)) {
      if (HEX.test(pk.palette[k])) out.palette[k] = pk.palette[k]
    }
  }
  if (pk.ui && typeof pk.ui === 'object') {
    for (const k of UI_KEYS) {
      if (HEX.test(pk.ui[k] || '')) out.ui[k] = pk.ui[k]
    }
  }

  const rooms = Array.isArray(pk.rooms) ? pk.rooms : []
  for (let i = 0; i < 8; i++) {
    out.rooms.push(sanitizeRoom(rooms[i], i, errors))
  }

  return { ok: true, errors, pack: out }
}

const PATCH_ALLOWED_KEYS = new Set([
  'pixelWorldPatch', 'mode', 'roomIndex', 'label', 'summary', 'tags', 'accent', 'ui',
  'connectors', 'places', 'descs', 'roomColors', 'roomPatches', 'rooms',
  'character', 'subagent', 'mascot', 'mascotName', 'petMsgs', 'quips',
  'weatherNames', 'weather', 'bgm', 'place', 'desc', 'room',
])

export function sanitizeThemePatch(raw) {
  const obj = typeof raw === 'string' ? extractJsonObject(raw) : raw
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null
  if (JSON.stringify(obj).length > 160_000) return null
  const clean = scrub(obj)
  const out = {}
  for (const k of Object.keys(clean)) {
    if (PATCH_ALLOWED_KEYS.has(k)) out[k] = clean[k]
  }
  return Object.keys(out).length ? out : null
}

export function mergePartialTheme(mode, basePack, rawPatch, roomIndex = 0) {
  const baseRes = sanitizeThemePack(basePack)
  if (!baseRes.ok) return baseRes
  const patch = typeof rawPatch === 'string' ? extractJsonObject(rawPatch) : rawPatch
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    return { ok: false, errors: ['模型局部更新输出不是合法 JSON 对象'] }
  }
  const cleanPatch = scrub(patch)
  const merged = JSON.parse(JSON.stringify(baseRes.pack))

  function applyPalettePatch(patchObj) {
    if (HEX.test(patchObj.accent || '')) merged.accent = patchObj.accent
    if (patchObj.ui && typeof patchObj.ui === 'object') {
      merged.ui = merged.ui || {}
      for (const k of UI_KEYS) {
        if (HEX.test(patchObj.ui[k] || '')) merged.ui[k] = patchObj.ui[k]
      }
    }
    if (patchObj.connectors && typeof patchObj.connectors === 'object') {
      merged.connectors = { ...merged.connectors, ...patchObj.connectors }
    }
    if (Array.isArray(patchObj.roomColors)) {
      for (let i = 0; i < 8; i++) {
        const rc = patchObj.roomColors[i]
        if (!rc || typeof rc !== 'object' || !merged.rooms[i]) continue
        const rm = merged.rooms[i]
        rm.wall = rm.wall || {}
        rm.floor = rm.floor || {}
        if (HEX.test(rc.wallC1 || '')) rm.wall.c1 = rc.wallC1
        if (HEX.test(rc.wallC2 || '')) rm.wall.c2 = rc.wallC2
        if (HEX.test(rc.floorC1 || '')) rm.floor.c1 = rc.floorC1
        if (HEX.test(rc.floorC2 || '')) rm.floor.c2 = rc.floorC2
      }
    }
  }

  if (mode === 'palette') {
    applyPalettePatch(cleanPatch)
    return sanitizeThemePack(merged)
  }

  if (mode === 'character') {
    if (cleanPatch.character && typeof cleanPatch.character === 'object') {
      merged.character = { ...merged.character, ...cleanPatch.character }
    }
    if (cleanPatch.subagent && typeof cleanPatch.subagent === 'object') {
      merged.subagent = { ...merged.subagent, ...cleanPatch.subagent }
    }
    if (cleanPatch.mascot && typeof cleanPatch.mascot === 'object') {
      merged.mascot = { ...merged.mascot, ...cleanPatch.mascot }
    }
    return sanitizeThemePack(merged)
  }

  if (mode === 'refine') {
    if (typeof cleanPatch.label === 'string' && cleanPatch.label.trim()) merged.label = cleanPatch.label.trim()
    if (typeof cleanPatch.summary === 'string' && cleanPatch.summary.trim()) merged.summary = cleanPatch.summary.trim()
    if (Array.isArray(cleanPatch.tags) && cleanPatch.tags.length) merged.tags = cleanPatch.tags
    applyPalettePatch(cleanPatch)
    if (Array.isArray(cleanPatch.places) && cleanPatch.places.length === 8) merged.places = cleanPatch.places
    if (Array.isArray(cleanPatch.descs) && cleanPatch.descs.length === 8) merged.descs = cleanPatch.descs
    if (cleanPatch.character && typeof cleanPatch.character === 'object') merged.character = { ...merged.character, ...cleanPatch.character }
    if (cleanPatch.subagent && typeof cleanPatch.subagent === 'object') merged.subagent = { ...merged.subagent, ...cleanPatch.subagent }
    if (cleanPatch.mascot && typeof cleanPatch.mascot === 'object') merged.mascot = { ...merged.mascot, ...cleanPatch.mascot }
    if (cleanPatch.quips && typeof cleanPatch.quips === 'object') merged.quips = { ...merged.quips, ...cleanPatch.quips }
    if (cleanPatch.weatherNames && typeof cleanPatch.weatherNames === 'object') merged.weatherNames = { ...merged.weatherNames, ...cleanPatch.weatherNames }
    if (cleanPatch.weather && typeof cleanPatch.weather === 'object') merged.weather = { ...merged.weather, ...cleanPatch.weather }
    if (typeof cleanPatch.bgm === 'string' && BGM_SET.has(cleanPatch.bgm)) merged.bgm = cleanPatch.bgm
    if (cleanPatch.roomPatches && typeof cleanPatch.roomPatches === 'object') {
      for (const [k, rm] of Object.entries(cleanPatch.roomPatches)) {
        const idx = Number(k)
        if (Number.isInteger(idx) && idx >= 0 && idx <= 7 && rm && typeof rm === 'object') {
          if (typeof rm.place === 'string' && rm.place.trim()) merged.places[idx] = rm.place.trim()
          if (typeof rm.desc === 'string' && rm.desc.trim()) merged.descs[idx] = rm.desc.trim()
          merged.rooms[idx] = rm.room && typeof rm.room === 'object' ? rm.room : rm
        }
      }
    }
    if (Array.isArray(cleanPatch.rooms) && cleanPatch.rooms.length === 8) {
      merged.rooms = cleanPatch.rooms
    }
    return sanitizeThemePack(merged)
  }

  if (mode === 'quips') {
    if (Array.isArray(cleanPatch.places) && cleanPatch.places.length === 8) merged.places = cleanPatch.places
    if (Array.isArray(cleanPatch.descs) && cleanPatch.descs.length === 8) merged.descs = cleanPatch.descs
    if (cleanPatch.quips && typeof cleanPatch.quips === 'object') merged.quips = { ...merged.quips, ...cleanPatch.quips }
    if (cleanPatch.weatherNames && typeof cleanPatch.weatherNames === 'object') merged.weatherNames = { ...merged.weatherNames, ...cleanPatch.weatherNames }
    if (typeof cleanPatch.mascotName === 'string' && cleanPatch.mascotName.trim()) {
      merged.mascot = { ...merged.mascot, name: cleanPatch.mascotName.trim() }
    }
    if (Array.isArray(cleanPatch.petMsgs) && cleanPatch.petMsgs.length) {
      merged.mascot = { ...merged.mascot, petMsgs: cleanPatch.petMsgs.slice(0, 5) }
    }
    return sanitizeThemePack(merged)
  }

  if (mode === 'room') {
    const idx = Math.max(0, Math.min(7, Number(roomIndex) || 0))
    if (typeof cleanPatch.place === 'string' && cleanPatch.place.trim()) merged.places[idx] = cleanPatch.place.trim()
    if (typeof cleanPatch.desc === 'string' && cleanPatch.desc.trim()) merged.descs[idx] = cleanPatch.desc.trim()
    if (cleanPatch.room && typeof cleanPatch.room === 'object') {
      merged.rooms[idx] = cleanPatch.room
    }
    return sanitizeThemePack(merged)
  }

  return sanitizeThemePack(cleanPatch)
}
