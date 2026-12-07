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
const PROP_SET = new Set(PROP_TYPES)
const WALL_SET = new Set(WALL_STYLES)
const FLOOR_SET = new Set(FLOOR_STYLES)
const BGM_SET = new Set(BGM_PRESETS)
const DEF_PLACES = ['收件处', '安检口', '资料室', '思考间', '工具间', '出稿台', '档案室', '休息区']
const DEF_DESCS = ['收到新消息', '校验格式、展开引用并开启新轮次', '拼装提示词、历史与工具定义；太满就压缩', '向模型发请求并流式生成', '按工具分台作业', '排版输出最终答复', '结束轮次并落盘', '空闲待机，等待下一轮']

const PROP_DOCS = [
  'rect{x,y,w,h,c} 纯色块（万能）', 'sprite{x,y,pixels,colors,scale,frames,fps,move,flip} 像素精灵', 'text{x,y,text,c,size,bg} 文字',
  'window{x,y,w,h,frame,scene:night|day|dusk|snow|desert|space|city|sea,scroll} 窗户（scroll>0 窗外风景滚动）', 'lamp{x,c} 吊灯（active 时亮）',
  'screen{x,y,w,h,frame,bg,c,c2} 屏幕（active 时滚动）', 'shelf{x,y,w,h,rows,frame,bg,colors[]} 书架/货架', 'table{x,y,w,h,c,top}', 'counter{x,y,w,h,c,top}',
  'sofa{x,y,w,c,c2}', 'plant{x,y,c,c2,pot}', 'door{x,y,w,h,c,frame,glow} 门（子代理出发时发光）', 'machine{x,y,w,h,c,lights,light} 机器指示灯',
  'fire{x,y,w,c1,c2} 火焰（active 变大）', 'campfire{x,y,c1,c2,log} 篝火', 'emitter{x,y,c,rate,vx,vy,life,size,grav,spread} 粒子', 'gauge{x,y,h,c} 上下文水位计',
  'compactor{x,y,w,c,c2,hot,steam,items[]} 压缩机（compact 时砸下）', 'core{x,y,r,c,c2,dim} 推理核心（active 发光，retry 闪红冒烟）', 'flask{x,y,c} 冒泡烧瓶',
  'poster{x,y,w,h,c,c2}', 'board{x,y,w,h,bg,frame,ink,ink2} 白板/黑板（写满公式）', 'mountains{x,y,w,h,c1,c2,snow}', 'clouds{x,y,w,n,speed,c}', 'stars{x,y,w,h,n}',
  'moon{x,y,r,c,sky,crescent}', 'sun{x,y,r,c}', 'tree{x,y,style:pine|round|palm|cactus,c,trunk,snow}', 'building{x,y,w,h,c,roof,windows}',
  'car{x,y,style:rv|car,c,c2,smoke} 房车/汽车', 'sign{x,y,w,h,text,bg,fg,blink} 霓虹招牌', 'conveyor{x,y,w,c,items[]} 传送带', 'portal{x,y,r,c,c2} 旋转传送门',
  'snowfall{x,y,w,h,n}', 'rug{x,y,w,c,c2}', 'cup{x,y,c} 冒热气杯子', 'gate{x,y,w,c,top,beam} 安检门（active 扫描）', 'anvil{x,y,c,c2,top}',
  'antenna{x,y,c,dish,tip,wave} 天线（联网时发波）', 'printer{x,y,c,top,light,paper,ink} 打印机', 'cabinet{x,y,h,drawers,c,c2} 档案柜',
].join('\n')

export function buildThemePrompt(idea) {
  return `你是像素美术设计师。请为「像素世界（dsh-pixel-world）」设计一个像素世界主题包，主题创意：「${idea || '赛博朋克夜市'}」。
只输出一个 JSON 对象（不要 markdown、不要解释），严格遵守下面的格式 ${FORMAT}。

## 世界结构
画布 640×360，8 个房间（每个 156×160）对应会话处理的 8 个阶段：
0 输入(input) 1 提交预处理(prep) 2 上下文组装(context，满了要压缩) 3 模型推理(infer，429 限流时出故障) 4 工具调用(tools) 5 输出渲染(output) 6 收尾持久化(persist) 7 等待下一轮(next，通常是室外休息区)。
房间内坐标以房间左上角为原点：x 0~156，y 0~132 是墙面，y 132~160 是地面，小人站在 y≈140。房间顶部 18px 会盖着名字标签，别放重要东西。
房间 4 的工位 x 必须是：bash 24、子代理 48、读文件 74、改代码 82、联网 108；房间 3、4 右侧 x>118 会被电梯挡住；房间 0、7 的 x 18~34 会被梯子挡住。

## JSON 字段
{
  "format": "${FORMAT}", "id": "英文短id", "label": "emoji+中文名", "author": "", "inspiredBy": "致敬对象（可选，仅风格致敬，不要使用真实角色名或商标）",
  "accent": "#hex 主题强调色", "palette": { "名字": "#hex" },
  "ui": { "bg":"#hex","hdr":"#hex","panel":"#hex","panel2":"#hex","sub":"#hex","ink":"#hex","mute":"#hex","line":"#hex","hi":"#hex","ok":"#hex","bad":"#hex","cool":"#hex" },
  "places": [8 个场景名], "descs": [8 句场景说明],
  "rooms": [8 个 { "wall": {"style": ${WALL_STYLES.map(k => `"${k}"`).join('|')}, "c1":"#hex","c2":"#hex","top":"#hex","stars":false},
                    "floor": {"style": ${FLOOR_STYLES.map(k => `"${k}"`).join('|')}, "c1":"#hex","c2":"#hex","trim":"#hex"},
                    "useDefaults": false, "props": [ 道具... ] }],
  "connectors": { "corridor":"#hex","edge":"#hex","accent":"#hex","divider":"#hex", "ladder": {"style":"ladder|vine|stairs|rope","c1":"#hex","c2":"#hex"}, "lift": {"style":"tube|rope|beam|pipe","c1":"#hex","c2":"#hex"} },
  "character": { "shape":"normal|cutout", "skin":"#hex","hair":"#hex","pants":"#hex", "outfit":"shirt|tee|robe|suit|labcoat|hazmat|apron|dress|hoodie|uniform",
                 "outfitColor":"session", "hat":"none|hair|cap|beanie|pompom|earflap|toque|wizard|helmet|bun|crown|hood|tophat|porkpie|headband|spiky|afro|ponytail|bald",
                 "hatColor":"session", "hatTrim":"#hex", "eyes":"dots|glasses|shades|big", "accessory":"none|beard|mustache|goggles|respirator", "emblem":"none|bolt|atom|star" },
  "subagent": { "style":"drone|bird|ghost|clone|cart|robot|blob", "c1":"session", "carry":"#hex" },
  "mascot": { "name":"emoji+名字", "kbMsg":"", "petMsgs":[3 句], "sound":"meow|quack|poke|done|portal", "pixels":["像素行..."], "colors":{"字符":"#hex"} },
  "held": { "0": { "pixels":[...], "colors":{...} } },
  "quips": { "loop":[], "retry":[], "compact":[], "abort":[], "poke":[], "done":[], "wait":[], "idleA":"", "idleB":"", "subDeliver":"", "subRecv":"",
             "meet":[["甲说","乙回"]], "meet429":[["吐槽限流","回应"]], "chat":[["闲聊","回应"]], "salute":["子代理出发台词"] },
  "weatherNames": { "calm":"emoji+名字","busy":"emoji+名字","storm":"emoji+名字","rainbow":"emoji+名字" },
  "weather": { "busy":"rain|snow|mist|sand|leaves|sparkle|ash", "storm":"thunder|blizzard|alarm|bloodmoon|sandstorm|radiation", "clear":"rainbow|aurora|confetti|sunbeam" },
  "bgm": ${BGM_PRESETS.map(k => `"${k}"`).join('|')},
  "hotspots": [ { "room":0, "x":54,"y":30,"w":40,"h":30, "report":true } ]
}

## 道具（props 数组元素，均有 type,x,y；可加 "when":"active|idle|compact|retry|portal|radar|special" 和 "anim":"blink|bob|shake|float"）
${PROP_DOCS}

## 像素精灵 sprite 写法
{"type":"sprite","x":100,"y":90,"scale":1,"pixels":["..aa..",".abba.","abbbba"],"colors":{"a":"#333333","b":"#ffcc00"}}，"." 为透明，每行等宽，最大 48×48。

## 设计要求
1. 8 个房间都要有符合主题的丰富场景（每间 8~20 个道具），房间 2 必须有 gauge + compactor，房间 3 要有 core 或类似会随 active/retry 变化的主体，房间 4 按工位放道具，房间 7 偏户外。
2. 小人外观、子代理、吉祥物、台词、天气、BGM 都要贴合主题；台词要好玩有梗。
3. 只用上面列出的字段和取值；颜色一律 #hex。`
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

export function extractJsonObject(rawText) {
  if (typeof rawText !== 'string') return null
  const trimmed = rawText.trim()
  if (!trimmed) return null
  try {
    const direct = JSON.parse(trimmed)
    if (direct && typeof direct === 'object' && !Array.isArray(direct)) return direct
  } catch {}
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fence && fence[1]) {
    try {
      const fenced = JSON.parse(fence[1].trim())
      if (fenced && typeof fenced === 'object' && !Array.isArray(fenced)) return fenced
    } catch {}
  }
  const start = trimmed.indexOf('{')
  if (start === -1) return null
  let depth = 0
  let inString = false
  let escaped = false
  for (let i = start; i < trimmed.length; i++) {
    const ch = trimmed[i]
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
        try {
          const obj = JSON.parse(trimmed.slice(start, i + 1))
          if (obj && typeof obj === 'object' && !Array.isArray(obj)) return obj
        } catch {}
        break
      }
    }
  }
  return null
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
  let id = String(pk.id || pk.label || 'theme').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32)
  if (!id) id = 'ai_' + Math.floor(1000 + Math.random() * 9000)
  if (id.startsWith('u_')) id = id.slice(2)

  const out = {
    format: FORMAT,
    id,
    label: String(pk.label || id).slice(0, 40),
    author: String(pk.author || 'DSH AI').slice(0, 40),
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
    const r = rooms[i] && typeof rooms[i] === 'object' ? rooms[i] : {}
    const wall = r.wall && typeof r.wall === 'object' ? { ...r.wall } : {}
    if (wall.style && !WALL_SET.has(wall.style)) wall.style = i === 7 ? 'sky' : 'brick'
    const floor = r.floor && typeof r.floor === 'object' ? { ...r.floor } : {}
    if (floor.style && !FLOOR_SET.has(floor.style)) floor.style = i === 7 ? 'grass' : 'planks'
    const rawProps = Array.isArray(r.props) ? r.props : []
    const props = rawProps.filter(p => p && typeof p === 'object' && PROP_SET.has(p.type)).slice(0, 90)
    const bad = rawProps.filter(p => !p || typeof p !== 'object' || !PROP_SET.has(p.type)).map(p => p && p.type)
    if (bad.length) errors.push(`房间 ${i + 1} 忽略未知道具：${[...new Set(bad)].slice(0, 4).join(', ')}`)
    out.rooms.push({
      wall,
      floor,
      props,
      useDefaults: r.useDefaults !== false && !props.length ? true : !!r.useDefaults,
    })
  }

  return { ok: true, errors, pack: out }
}
