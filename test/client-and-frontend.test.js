import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import vm from 'node:vm'

const ROOT = resolve(import.meta.dirname, '..')

test('client.js registers main + sidebar slots (no shell.overlay) and coordinates external pin & user-DS prompts', async () => {
  const clientCode = readFileSync(resolve(ROOT, 'client.js'), 'utf8')
  const stripped = clientCode.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')
  assert.equal(/^\s*(?:import|export)\b/m.test(stripped), false, 'client.js must contain no raw ESM syntax')

  let loadedModule = null
  const listeners = new Map()
  const bridgeInstances = []
  const iframeWin = { kind: 'iframeWindow' }
  const openedSessions = []
  const selectedPanels = []
  const slotRegistrations = []
  const registeredLocales = new Map()

  const compStates = new WeakMap()
  let activeState = null
  let hookIdx = 0
  let pendingEffects = []

  const fakeReact = {
    createElement(type, props, ...children) {
      return { type, props: props ?? {}, children: children.flat(Infinity) }
    },
    useState(init) {
      const i = hookIdx++
      const stateObj = activeState
      if (!(i in stateObj.hooks)) {
        stateObj.hooks[i] = typeof init === 'function' ? init() : init
      }
      const set = (v) => {
        stateObj.hooks[i] = typeof v === 'function' ? v(stateObj.hooks[i]) : v
      }
      return [stateObj.hooks[i], set]
    },
    useRef(init) {
      const i = hookIdx++
      const stateObj = activeState
      if (!(i in stateObj.hooks)) {
        stateObj.hooks[i] = { current: init }
      }
      return stateObj.hooks[i]
    },
    useEffect(fn, deps) {
      const i = hookIdx++
      const stateObj = activeState
      pendingEffects.push({ i, fn, deps, stateObj })
    },
  }

  function populateIframeRefs(node) {
    if (!node || typeof node !== 'object') return
    if (node.type === 'iframe' && node.props?.ref && typeof node.props.ref === 'object') {
      node.props.ref.current = { contentWindow: iframeWin }
    }
    if (Array.isArray(node.children)) {
      for (const ch of node.children) populateIframeRefs(ch)
    }
  }

  function renderComp(comp, props) {
    let st = compStates.get(comp)
    if (!st) { st = { hooks: [], effects: [] }; compStates.set(comp, st) }
    activeState = st
    hookIdx = 0
    pendingEffects = []
    const out = comp(props)
    activeState = null
    populateIframeRefs(out)
    for (const eff of pendingEffects) {
      const prev = eff.stateObj.effects[eff.i]
      const changed = !prev || !eff.deps || !prev.deps || eff.deps.some((d, k) => !Object.is(d, prev.deps[k]))
      if (changed) {
        if (prev?.cleanup) prev.cleanup()
        const cleanup = eff.fn()
        eff.stateObj.effects[eff.i] = { deps: eff.deps, cleanup: typeof cleanup === 'function' ? cleanup : null }
      }
    }
    return out
  }

  function emitWindow(type, eventObj) {
    for (const fn of listeners.get(type) || []) fn(eventObj)
  }

  class FakeEventSource {
    constructor(url) {
      this.url = url
      this.closed = false
      this.onmessage = null
      bridgeInstances.push(this)
    }
    emit(ev) {
      this.onmessage?.({ data: JSON.stringify(ev) })
    }
    close() {
      this.closed = true
    }
  }

  vm.runInNewContext(clientCode, {
    window: {
      location: { origin: 'http://localhost:3120' },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, [])
        listeners.get(type).push(fn)
      },
      removeEventListener(type, fn) {
        const arr = listeners.get(type)
        if (!arr) return
        const idx = arr.indexOf(fn)
        if (idx >= 0) arr.splice(idx, 1)
      },
      __ModuleLoader__: {
        load(entry) { loadedModule = entry },
      },
    },
    EventSource: FakeEventSource,
    URL,
  })

  assert.equal(loadedModule.id, 'dsh-pixel-world')
  const plugin = loadedModule.factory(() => fakeReact)
  assert.deepEqual(Array.from(plugin.inject), ['slots', 'sessions', 'locale'])

  const fakeCtx = {
    locale: {
      register(ns, dict) { registeredLocales.set(ns, dict); return () => {} },
      bind: (ns) => (k) => registeredLocales.get(ns)?.zh?.[k] || k,
    },
    sessions: {
      subagentAddress: (id) => id === 'sub_1' ? { parentSessionId: 'main_1', id: 'sub_1' } : undefined,
    },
    uiWorkspace: {
      openSession(target) { openedSessions.push(target) },
    },
    layout: {
      selectPanel(id) { selectedPanels.push(id) },
    },
    get(k) { return this[k] },
    effect(fn) { return fn() },
    slots: {
      inject: (_name, fn) => fn(),
      register(desc, comp) { slotRegistrations.push({ desc, comp }); return () => {} },
    },
  }

  plugin.apply(fakeCtx)
  assert.ok(registeredLocales.has('pixelWorld'))
  const mainSlot = slotRegistrations.find(s => s.desc.name === 'main')
  const sideSlot = slotRegistrations.find(s => s.desc.name === 'sidebar.panellist')
  const overlaySlot = slotRegistrations.find(s => s.desc.name === 'shell.overlay')
  assert.equal(overlaySlot, undefined, 'shell.overlay must not be registered')
  assert.equal(mainSlot.desc.key, 'pixel-world')
  assert.equal(sideSlot.desc.id, 'pixel-world')
  assert.equal(sideSlot.desc.label(), '像素世界')

  // Bridge EventSource subscribes to /pixel-world/events?bridge=1
  assert.equal(bridgeInstances.length, 1)
  assert.equal(bridgeInstances[0].url, '/pixel-world/events?bridge=1')

  // Initially docked in main slot
  const panelEl = renderComp(mainSlot.comp)
  assert.equal(panelEl.type, 'iframe')
  assert.equal(panelEl.props.src, 'http://localhost:3120/pixel-world/?live=1')

  const iconEl = renderComp(sideSlot.comp, { size: 18 })
  assert.equal(iconEl.type, 'svg')

  // Cross-origin message must be ignored
  emitWindow('message', {
    origin: 'https://evil.example',
    source: iframeWin,
    data: { type: 'pixel-world/focus-session', sid: 'ses_x' },
  })
  assert.equal(openedSessions.length, 0)

  // Same-origin message focuses target session and returns to workspace
  emitWindow('message', {
    origin: 'http://localhost:3120',
    source: iframeWin,
    data: { type: 'pixel-world/focus-session', sid: 'sub_1', parent: 'main_1' },
  })
  assert.deepEqual(openedSessions[0], { parentSessionId: 'main_1', id: 'sub_1' })
  assert.deepEqual(selectedPanels, [null])

  // pin-local open=true switches main panel to pinned card & clears main tab
  emitWindow('message', {
    origin: 'http://localhost:3120',
    source: iframeWin,
    data: { type: 'pixel-world/pin-local', open: true },
  })
  const pinnedCard = renderComp(mainSlot.comp)
  assert.equal(pinnedCard.type, 'div')
  assert.equal(pinnedCard.props['data-pixel-world-pinned-card'], '1')
  assert.equal(selectedPanels.length, 2)

  // pin-local open=false restores docked iframe
  emitWindow('message', {
    origin: 'http://localhost:3120',
    source: iframeWin,
    data: { type: 'pixel-world/pin-local', open: false },
  })
  assert.equal(renderComp(mainSlot.comp).type, 'iframe')

  // Bridge SSE events dsh/pin-status and dsh/focus-session work even while PixelWorldPanel is unmounted
  bridgeInstances[0].emit({ kind: 'dsh/pin-status', data: { open: true } })
  assert.equal(renderComp(mainSlot.comp).props['data-pixel-world-pinned-card'], '1')
  bridgeInstances[0].emit({ kind: 'dsh/focus-session', data: { sid: 'sub_1', parent: 'main_1' } })
  assert.equal(openedSessions.length, 2)
  bridgeInstances[0].emit({ kind: 'dsh/pin-status', data: { open: false } })
  assert.equal(renderComp(mainSlot.comp).type, 'iframe')

  // Direct user-DS theme generation via pixel-world/ds-theme-prompt
  const dsReplies = []
  const dsPrompts = []
  const dsRenames = []
  fakeCtx.sessions.create = async () => 'ses_ds_new'
  fakeCtx.sessions.using = async (sid, _opts, fn) => fn({
    sessionId: sid,
    ready: Promise.resolve({
      sessionId: sid,
      session: {
        rename: async (t) => { dsRenames.push(t); return { ok: true } },
        prompt: async (parts, mode) => { dsPrompts.push({ sid, parts, mode }); return { ok: true } },
      },
    }),
  })
  emitWindow('message', {
    origin: 'http://localhost:3120',
    source: { postMessage: (msg, origin) => dsReplies.push({ msg, origin }) },
    data: { type: 'pixel-world/ds-theme-prompt', reqId: 'r1', title: '🎨 像素世界：火锅店', prompt: '造一个火锅店主题' },
  })
  await new Promise(r => setTimeout(r, 20))
  assert.equal(dsRenames[0], '🎨 像素世界：火锅店')
  assert.equal(dsPrompts.length, 1)
  assert.equal(dsPrompts[0].sid, 'ses_ds_new')
  assert.equal(dsPrompts[0].mode, 'queue')
  assert.equal(dsReplies[0].msg.type, 'pixel-world/ds-theme-sid')
  assert.equal(dsReplies[0].msg.sid, 'ses_ds_new')
  assert.equal(dsReplies[1].msg.type, 'pixel-world/ds-theme-started')
  assert.equal(dsReplies[1].msg.sid, 'ses_ds_new')
})

test('index.html, app.js, and studio.js expose converged pin controls and minimal user-DS Studio dock without API-key inputs', () => {
  const html = readFileSync(resolve(ROOT, 'index.html'), 'utf8')
  const appCode = readFileSync(resolve(ROOT, 'app.js'), 'utf8')
  const studioCode = readFileSync(resolve(ROOT, 'studio.js'), 'utf8')
  for (const id of ['btnDelTheme', 'btnPin', 'btnViewMode', 'btnNotif', 'btnAutoWorld', 'autoWorldModal', 'btnStudio', 'btnGallery', 'miniSteerBar', 'miniSessSel', 'miniSteerInput', 'btnMiniSteer', 'studioDock', 'stDraftBar', 'stDelete', 'stSubmit']) {
    assert.ok(html.includes(`id="${id}"`), `index.html missing #${id}`)
  }
  assert.match(html, /id="btnNotif"[^>]*>🔕 通知关<\/button>/, 'desktop notifications must default to OFF')
  assert.match(html, /id="btnAutoWorld"(?![^>]*class="on")[^>]*>🎭 自动切景<\/button>/, 'auto-world switching must default to OFF')
  for (const oldId of ['btnFloat', 'btnPip', 'floatWrap', 'floatBar', 'studioModal']) {
    assert.equal(html.includes(`id="${oldId}"`), false, `index.html must not contain #${oldId}`)
  }
  assert.equal(studioCode.includes('byokKey'), false, 'studio.js must not ask users for separate API keys')
  assert.doesNotThrow(() => new vm.Script(appCode, { filename: 'app.js' }))
  assert.doesNotThrow(() => new vm.Script(studioCode, { filename: 'studio.js' }))
  assert.match(appCode, /\/pixel-world\/pin/)
  assert.match(appCode, /\/pixel-world\/pin-ctl/)
  assert.match(appCode, /setPinnedViewMode/)
  assert.match(appCode, /documentPictureInPicture/)
  assert.match(appCode, /loadCommunityPack/)
  assert.match(appCode, /btnDelTheme/)
  assert.match(appCode, /onThemeDeleted/)
  assert.match(studioCode, /pixel-world\/ds-theme-prompt/)
  assert.match(studioCode, /dsh\/theme-ready/)
  assert.match(studioCode, /community\/index\.json/)
  assert.match(studioCode, /data-guninst/)
  assert.match(studioCode, /deleteUserTheme/)
})

test('browser pixel engine + 13 themes + PixelSim ingest work in sandbox', () => {
  const noopCtx = {
    fillStyle: '',
    strokeStyle: '',
    globalAlpha: 1,
    lineWidth: 1,
    font: '',
    textBaseline: 'top',
    textAlign: 'left',
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    rect() {},
    clip() {},
    ellipse() {},
    arc() {},
    stroke() {},
    fill() {},
    fillRect() {},
    fillText() {},
    measureText: (s) => ({ width: String(s).length * 6 }),
  }
  const ls = new Map()
  const sandbox = {
    console,
    Math,
    Date,
    JSON,
    Object,
    Array,
    Number,
    String,
    Boolean,
    Map,
    Set,
    Promise,
    setTimeout,
    clearTimeout,
    performance: { now: () => Date.now() },
    location: { href: 'http://localhost:3120/pixel-world/?live=1', search: '?live=1', hash: '' },
    localStorage: {
      getItem: (k) => ls.get(k) ?? null,
      setItem: (k, v) => ls.set(k, String(v)),
      removeItem: (k) => ls.delete(k),
    },
    document: {
      body: { style: { setProperty() {}, removeProperty() {} }, classList: { contains: () => true } },
    },
    navigator: {},
    fetch: async () => ({ ok: true, async json() { return { ok: true } } }),
  }
  sandbox.window = sandbox

  for (const file of ['art.js', 'themes.js', 'theme-train.js', 'theme-xianxia.js', 'themekit.js', 'packs-shows-a.js', 'packs-shows-b.js', 'sim.js']) {
    const code = readFileSync(resolve(ROOT, file), 'utf8')
    vm.runInNewContext(code, sandbox, { filename: file })
  }

  assert.equal(Object.keys(sandbox.PixelArt.THEMES).length, 13)

  // Verify render runs across all 13 built-in themes without throwing
  for (const id of Object.keys(sandbox.PixelArt.THEMES)) {
    sandbox.PixelArt.setTheme(id)
    sandbox.PixelArt.render(noopCtx, 1.5, 0.016, new Map(), { x: 100, y: 334, dir: 1, state: 'sit', hearts: 0 }, null, null, false, { meets: [], weather: { k: { busy: 0, storm: 0 }, rainbow: 0 } })
  }

  // Verify all community showcase themes register cleanly and render without throwing
  const comIndex = JSON.parse(readFileSync(resolve(ROOT, 'community/index.json'), 'utf8'))
  assert.ok(Array.isArray(comIndex.themes) && comIndex.themes.length >= 3)
  for (const entry of comIndex.themes) {
    const raw = readFileSync(resolve(ROOT, 'community/themes', `${entry.slug}.json`), 'utf8')
    const reg = sandbox.PixelThemeKit.register(raw, { persist: false })
    assert.equal(reg.ok, true, `community theme ${entry.slug} failed to register: ${reg.errors.join(', ')}`)
    assert.equal(reg.pack.summary, entry.summary)
    sandbox.PixelArt.setTheme(reg.id)
    sandbox.PixelArt.render(noopCtx, 2.2, 0.016, new Map(), { x: 120, y: 334, dir: -1, state: 'walk', hearts: 0 }, null, null, false, { meets: [], weather: { k: { busy: 1, storm: 0 }, rainbow: 0 } })
  }

  // Verify tolerant <think> parsing + mergePartial (palette / refine / character) in PixelThemeKit
  const thinkRes = sandbox.PixelThemeKit.normalize('<think>ok</think>```json\n{"id":"t1","label":"测试","summary":"简介","tags":["治愈"],"authorUrl":"https://github.com/mark-qtech","accent":"#112233",}\n```')
  assert.equal(thinkRes.ok, true)
  assert.equal(thinkRes.pack.summary, '简介')
  assert.deepEqual(Array.from(thinkRes.pack.tags), ['治愈'])
  assert.equal(thinkRes.pack.authorUrl, 'https://github.com/mark-qtech')
  const patched = sandbox.PixelThemeKit.mergePartial('palette', thinkRes.pack, '{"accent":"#ff00aa"}')
  assert.equal(patched.ok, true)
  assert.equal(patched.pack.accent, '#ff00aa')
  const refined = sandbox.PixelThemeKit.mergePartial('refine', patched.pack, '{"label":"🌸 新标题","bgm":"jazz"}')
  assert.equal(refined.ok, true)
  assert.equal(refined.pack.label, '🌸 新标题')
  assert.equal(refined.pack.bgm, 'jazz')
  const rechar = sandbox.PixelThemeKit.mergePartial('character', refined.pack, '{"character":{"shape":"cutout"},"mascot":{"name":"🐶 柯基"}}')
  assert.equal(rechar.ok, true)
  assert.equal(rechar.pack.character.shape, 'cutout')
  assert.equal(rechar.pack.mascot.name, '🐶 柯基')

  // Verify v2 declarative primitives (ambient, parallax, decal) normalize, patch, appear in AI prompts, and render cleanly
  const promptTxt = sandbox.PixelThemeKit.promptFor('赛博火锅', { mode: 'full' })
  assert.match(promptTxt, /parallax\{/)
  assert.match(promptTxt, /decal\{/)
  assert.match(promptTxt, /ambient/)
  const v2Reg = sandbox.PixelThemeKit.register({
    format: 'dsh-pixel-world-theme@1',
    id: 'v2_test_pack',
    label: '🌸 v2 原语测试',
    ambient: 'sakura',
    rooms: [
      { wall: { style: 'wood' }, floor: { style: 'planks' }, ambient: 'steam', props: [
        { type: 'parallax', x: 10, y: 24, w: 136, h: 46, preset: 'city', speed: 18 },
        { type: 'decal', x: 20, y: 74, preset: 'lantern' },
        { type: 'decal', x: 54, y: 74, preset: 'neon-kanji' },
        { type: 'decal', x: 90, y: 92, preset: 'hotpot' },
      ] },
      { wall: { style: 'panel' }, floor: { style: 'metal' }, ambient: 'neon-rain', props: [
        { type: 'parallax', x: 10, y: 24, w: 136, h: 46, preset: 'space' },
        { type: 'decal', x: 30, y: 80, preset: 'vending' },
        { type: 'decal', x: 70, y: 80, preset: 'arcade-cab' },
      ] },
      { wall: { style: 'stone' }, floor: { style: 'tiles' }, ambient: 'embers', props: [
        { type: 'parallax', x: 10, y: 24, w: 136, h: 46, preset: 'mountains' },
        { type: 'decal', x: 30, y: 90, preset: 'bonsai' },
      ] },
      { wall: { style: 'tile' }, floor: { style: 'check' }, ambient: 'fireflies', props: [
        { type: 'parallax', x: 10, y: 24, w: 136, h: 46, preset: 'bamboo' },
        { type: 'decal', x: 30, y: 90, preset: 'cat-paw' },
        { type: 'decal', x: 70, y: 80, preset: 'torii' },
      ] },
      { wall: { style: 'sky' }, floor: { style: 'snow' }, ambient: 'snow', props: [
        { type: 'parallax', x: 10, y: 24, w: 136, h: 46, preset: 'sea' },
      ] },
    ],
  }, { persist: false })
  assert.equal(v2Reg.ok, true)
  assert.equal(v2Reg.errors.length, 0)
  sandbox.PixelArt.setTheme(v2Reg.id)
  sandbox.PixelArt.render(noopCtx, 2.5, 0.016, sandbox.PixelSim.sessions, sandbox.PixelSim.cat, null, null, false, {
    meets: sandbox.PixelSim.meets,
    weather: sandbox.PixelSim.weather,
  })

  // Verify PixelSim handles dsh/hello, session/snapshot, subagent lifecycle, and session/disposed 1:1
  const Sim = sandbox.PixelSim
  Sim.ingest({ sid: '—', kind: 'dsh/hello', data: { live: true }, t: 1 })
  assert.equal(Sim.isLive(), true)
  assert.equal(Sim.sessions.size, 0)

  Sim.ingest({
    sid: 'ses_a',
    parent: null,
    kind: 'session/snapshot',
    data: { task: '修 bug', status: 'running', stage: 3, turn: 2, step: 1, tokens: 300, ctxPct: 45 },
    t: 2,
  })
  assert.equal(Sim.sessions.size, 1)
  assert.equal(Sim.sessions.get('ses_a').task, '修 bug')
  assert.equal(Sim.sessions.get('ses_a').stage, 3)

  Sim.ingest({ sid: 'ses_a', kind: 'subagent/start', data: { child: 'ses_a_sub', task: '查单测' }, t: 3 })
  assert.ok(Sim.packets.length >= 1, 'subagent/start should spawn a dispatch packet')
  assert.equal(Sim.packets[0].kind, 'dispatch')
  Sim.ingest({ sid: 'ses_a_sub', parent: 'ses_a', kind: 'session/created', data: { task: '查单测' }, t: 4 })
  assert.equal(Sim.sessions.size, 2)
  assert.equal(Sim.sessions.get('ses_a').subHistory[0].id, 'ses_a_sub')

  // Render with active subagent tether, flying packet, and mascot accessory across all 5 accessory types
  for (const acc of ['shades', 'headphones', 'crown', 'scarf', 'halo']) {
    sandbox.PixelArt.render(noopCtx, 2.8, 0.016, Sim.sessions, Sim.cat, 'ses_a', null, false, {
      meets: Sim.meets,
      weather: Sim.weather,
      packets: Sim.packets,
      mascotAcc: acc,
    })
  }

  // Verify bilingual PixelI18n toggle translates stages and all 13 built-in world labels/places cleanly
  assert.equal(sandbox.PixelI18n.lang, 'zh')
  sandbox.PixelI18n.setLang('en')
  assert.equal(sandbox.PixelI18n.isEn(), true)
  assert.equal(sandbox.PixelArt.STAGES[0].name, 'Input')
  sandbox.PixelArt.setTheme('workshop')
  assert.equal(sandbox.PixelI18n.themeMeta(sandbox.PixelArt.getTheme()).label, '🌙 Midnight Workshop')
  assert.equal(sandbox.PixelArt.STAGES[0].place, 'Mail Depot')
  const enPrompt = sandbox.PixelThemeKit.promptFor('Cyberpunk cafe', { mode: 'full', lang: 'en' })
  assert.match(enPrompt, /You are a 16-bit pixel-art designer/)
  sandbox.PixelI18n.setLang('zh')
  assert.equal(sandbox.PixelArt.STAGES[0].name, '输入')
  assert.equal(sandbox.PixelArt.STAGES[0].place, '收件驿站')

  Sim.ingest({ sid: 'ses_a', kind: 'subagent/end', data: { child: 'ses_a_sub' }, t: 5 })
  assert.equal(Sim.sessions.get('ses_a_sub').returning, true)
  assert.ok(Sim.packets.some(p => p.kind === 'result'), 'subagent/end should spawn a result packet')
  assert.equal(Sim.sessions.get('ses_a').subHistory[0].status, 'done')
  Sim.tick(1.2, Date.now())
  assert.equal(Sim.packets.length, 0, 'expired packets should clean up after flight duration')

  Sim.ingest({ sid: 'ses_a', kind: 'session/disposed', data: {}, t: 6 })
  assert.equal(Sim.sessions.has('ses_a'), false)

  // dsh/theme-ready must notify listeners without spawning phantom sessions
  const heard = []
  Sim.onEvent(ev => heard.push(ev))
  const sizeBefore = Sim.sessions.size
  Sim.ingest({ sid: 'ses_phantom', kind: 'dsh/theme-ready', data: { isPatch: false, pack: { id: 'x', label: '测试' } }, t: 7 })
  assert.equal(Sim.sessions.size, sizeBefore)
  assert.equal(heard.some(e => e.kind === 'dsh/theme-ready'), true)
})

test('one-click submit pre-fills all GitHub Issue Form fields (including #pack payload) and round-trips cleanly', async () => {
  const { parseThemeIssueBody } = await import('../scripts/parse-theme-issue.mjs')
  const ls = new Map()
  const sandbox = {
    console, Math, Date, JSON, Object, Array, Number, String, Boolean, Map, Set, Promise, RegExp, Error,
    setTimeout, clearTimeout, URLSearchParams, TextEncoder, TextDecoder, Blob, Response,
    CompressionStream, DecompressionStream, btoa, atob, Uint8Array,
    performance: { now: () => Date.now() },
    location: { href: 'http://localhost:3120/pixel-world/?live=1', search: '?live=1', hash: '', origin: 'http://localhost:3120', protocol: 'http:' },
    localStorage: { getItem: (k) => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k) },
    document: {
      body: { style: { setProperty() {}, removeProperty() {} }, classList: { contains: () => true, toggle() {} } },
      getElementById: () => null,
    },
    navigator: {},
    addEventListener() {},
  }
  sandbox.window = sandbox

  for (const file of ['art.js', 'themekit.js', 'sim.js', 'studio.js']) {
    vm.runInNewContext(readFileSync(resolve(ROOT, file), 'utf8'), sandbox, { filename: file })
  }

  // Normal community theme -> all fields including clickable #pack URL pre-filled under 7500 chars
  const catCafe = JSON.parse(readFileSync(resolve(ROOT, 'community/themes/cat-cafe.json'), 'utf8'))
  const built = await sandbox.PixelStudio.buildSubmitUrl(catCafe)
  assert.equal(built.prefilledPayload, true)
  assert.ok(built.url.length <= 7500, `expected URL <= 7500, got ${built.url.length}`)
  const u = new URL(built.url)
  assert.equal(u.searchParams.get('template'), 'theme-submission.yml')
  assert.equal(u.searchParams.get('slug'), 'cat-cafe')
  assert.ok(u.searchParams.get('title').includes('猫咖'))
  assert.ok(u.searchParams.get('summary').length > 0)
  assert.ok(u.searchParams.get('tags').length > 0)
  assert.match(u.searchParams.get('json'), /^https:\/\/mark-qtech\.github\.io\/dsh-pixel-world\/#pack=z[A-Za-z0-9_-]+$/)

  // Simulate GitHub rendering the prefilled Issue Form into Markdown body -> parseThemeIssueBody round-trips losslessly
  const issueBody = [
    '### 英文短 ID（slug）\n\n' + u.searchParams.get('slug'),
    '### 一句话介绍\n\n' + u.searchParams.get('summary'),
    '### 分类标签\n\n' + u.searchParams.get('tags'),
    '### 作者署名\n\n_No response_',
    '### 主题数据包（已自动填入在线试玩包，也支持直接粘贴 JSON）\n\n' + u.searchParams.get('json'),
  ].join('\n\n')
  const parsed = parseThemeIssueBody(issueBody, { issueAuthor: 'alice' })
  assert.equal(parsed.ok, true)
  assert.equal(parsed.sourceKind, 'pack')
  assert.equal(parsed.slug, 'cat-cafe')
  assert.equal(parsed.pack.label, catCafe.label)
  assert.equal(parsed.pack.author, '@alice')
  assert.equal(parsed.pack.authorUrl, 'https://github.com/alice')
  assert.equal(parsed.pack.rooms.length, 8)
  assert.ok(parsed.propCount >= 30)

  // Raw JSON pasted directly into Issue also parses cleanly
  const rawBody = [
    '### 英文短 ID（slug）\n\nboba-test',
    '### 一句话介绍\n\n测试奶茶店',
    '### 主题数据包\n\n```json\n' + JSON.stringify(catCafe) + '\n```',
  ].join('\n\n')
  const parsedRaw = parseThemeIssueBody(rawBody, { issueAuthor: 'bob' })
  assert.equal(parsedRaw.ok, true)
  assert.equal(parsedRaw.sourceKind, 'json')
  assert.equal(parsedRaw.slug, 'boba-test')
  assert.equal(parsedRaw.pack.summary, '测试奶茶店')

  // Oversized mega theme gracefully falls back without exceeding GitHub URL limit
  const hugePack = structuredClone(catCafe)
  hugePack.rooms[0].props = Array.from({ length: 80 }, (_, i) => ({
    type: 'sprite',
    x: i % 100,
    y: 40 + (i % 60),
    pixels: Array.from({ length: 16 }, (__, r) => `a${(i * 13 + r * 7).toString(36).padStart(14, 'b')}c`),
    colors: { a: '#112233', b: '#445566', c: '#778899' },
  }))
  const builtHuge = await sandbox.PixelStudio.buildSubmitUrl(hugePack)
  assert.equal(builtHuge.prefilledPayload, false)
  assert.ok(builtHuge.url.length <= 7500)
  assert.equal(new URL(builtHuge.url).searchParams.get('json'), null)

  // Theme issue template must not contain un-prefillable required checkboxes and slug must be optional
  const tpl = readFileSync(resolve(ROOT, '.github/ISSUE_TEMPLATE/theme-submission.yml'), 'utf8')
  assert.equal(tpl.includes('type: checkboxes'), false)
  assert.equal(tpl.includes('render: json'), false)

  // Submitting a generic/remix ID auto-mints a unique 12-char Crockford Base32 short ID
  const remixPack = { ...structuredClone(catCafe), id: 'cat-cafe_remix' }
  const builtRemix = await sandbox.PixelStudio.buildSubmitUrl(remixPack)
  const remixSlug = new URL(builtRemix.url).searchParams.get('slug')
  assert.match(remixSlug, /^[0-9a-hjkmnp-tv-z]{12}$/)
  assert.equal(builtRemix.clean.id, remixSlug)

  // Blank slug OR colliding existing community slug in GitHub Issue auto-mints unique short ID
  const blankSlugBody = [
    '### 主题唯一编号（已自动生成，无需手填）\n\n_No response_',
    '### 一句话介绍\n\n无手动编号投稿',
    '### 主题数据包\n\n```json\n' + JSON.stringify({ ...catCafe, id: 'mytheme' }) + '\n```',
  ].join('\n\n')
  const parsedBlank = parseThemeIssueBody(blankSlugBody, { issueAuthor: 'charlie', checkCollision: true })
  assert.equal(parsedBlank.ok, true)
  assert.match(parsedBlank.slug, /^[0-9a-hjkmnp-tv-z]{12}$/)

  const collidingBody = [
    '### 主题唯一编号（已自动生成，无需手填）\n\ncat-cafe',
    '### 一句话介绍\n\n撞名测试',
    '### 主题数据包\n\n```json\n' + JSON.stringify(catCafe) + '\n```',
  ].join('\n\n')
  const parsedCollide = parseThemeIssueBody(collidingBody, { issueAuthor: 'other-user', checkCollision: true })
  assert.equal(parsedCollide.ok, true)
  assert.notEqual(parsedCollide.slug, 'cat-cafe')
  assert.match(parsedCollide.slug, /^[0-9a-hjkmnp-tv-z]{12}$/)
})

test('generateShortId and PixelThemeKit.genId are high-performance, monotonic, and collision-free across 10,000 IDs', async () => {
  const { generateShortId, isShortId } = await import('../server/theme-schema.js')
  const t0 = performance.now()
  const seen = new Set()
  let prev = ''
  for (let i = 0; i < 10_000; i++) {
    const id = generateShortId()
    assert.equal(isShortId(id), true, `invalid short id: ${id}`)
    assert.equal(seen.has(id), false, `duplicate id at ${i}: ${id}`)
    if (prev && id.slice(0, 6) === prev.slice(0, 6)) {
      assert.ok(id > prev || prev.endsWith('zzzzzz'), `expected monotonic order: ${prev} -> ${id}`)
    }
    seen.add(id)
    prev = id
  }
  const elapsedMs = performance.now() - t0
  assert.equal(seen.size, 10_000)
  assert.ok(elapsedMs < 500, `expected 10k IDs in <500ms, took ${elapsedMs.toFixed(1)}ms`)
})

test('PixelThemeKit.loadUser migrates legacy packs and removeUser prevents resurrection on reload', () => {
  const ls = new Map()
  const catCafe = JSON.parse(readFileSync(resolve(ROOT, 'community/themes/cat-cafe.json'), 'utf8'))
  ls.set('dsh_pixel_user_packs', JSON.stringify({ u_cat_cafe: { ...catCafe, id: 'u_cat_cafe' } }))

  const makeSandbox = () => {
    const sb = {
      console, Math, Date, JSON, Object, Array, Number, String, Boolean, Map, Set, RegExp,
      location: { href: 'http://localhost:3120/pixel-world/' },
      localStorage: {
        getItem: (k) => ls.get(k) ?? null,
        setItem: (k, v) => ls.set(k, String(v)),
        removeItem: (k) => ls.delete(k),
      },
      document: { body: { style: { setProperty() {}, removeProperty() {} } } },
    }
    sb.window = sb
    for (const f of ['art.js', 'themekit.js']) {
      vm.runInNewContext(readFileSync(resolve(ROOT, f), 'utf8'), sb, { filename: f })
    }
    return sb
  }

  const sb1 = makeSandbox()
  sb1.PixelThemeKit.loadUser()
  assert.ok(sb1.PixelThemeKit.userPacks.u_cat_cafe)
  assert.equal(ls.has('dsh_pixel_user_packs'), false, 'legacy storage key should be cleared after migration')

  // Deleting a persisted user theme moves it into the Recycle Bin and does not resurrect into active list on reload
  const trashed = sb1.PixelThemeKit.removeUser('u_cat_cafe')
  assert.ok(trashed && trashed.id === 'u_cat_cafe')
  assert.equal(sb1.PixelThemeKit.userPacks.u_cat_cafe, undefined)
  assert.equal(sb1.PixelArt.THEMES.u_cat_cafe, undefined)
  assert.equal(sb1.PixelThemeKit.getTrash().length, 1)

  // Built-in themes cannot be removed by removeUser
  assert.equal(sb1.PixelThemeKit.removeUser('workshop'), null)
  assert.ok(sb1.PixelArt.THEMES.workshop)

  // Reloading in a fresh sandbox keeps theme in Recycle Bin (not active) and supports restore / purge / empty
  const sb2 = makeSandbox()
  sb2.PixelThemeKit.loadUser()
  assert.equal(sb2.PixelThemeKit.userPacks.u_cat_cafe, undefined)
  assert.equal(sb2.PixelArt.THEMES.u_cat_cafe, undefined)
  assert.equal(sb2.PixelThemeKit.getTrash().length, 1)
  assert.equal(sb2.PixelThemeKit.getTrash()[0].id, 'u_cat_cafe')

  const restored = sb2.PixelThemeKit.restoreTrash('u_cat_cafe')
  assert.equal(restored.ok, true)
  assert.ok(sb2.PixelThemeKit.userPacks.u_cat_cafe)
  assert.ok(sb2.PixelArt.THEMES.u_cat_cafe)
  assert.equal(sb2.PixelThemeKit.getTrash().length, 0)

  // Move back to trash and permanently purge
  sb2.PixelThemeKit.removeUser('u_cat_cafe')
  assert.equal(sb2.PixelThemeKit.purgeTrash('u_cat_cafe'), true)
  assert.equal(sb2.PixelThemeKit.getTrash().length, 0)
  assert.equal(ls.has('dsh_pixel_world_trash_packs'), false)
})
