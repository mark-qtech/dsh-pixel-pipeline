import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import vm from 'node:vm'

const ROOT = resolve(import.meta.dirname, '..')

test('client.js registers dsh-pixel-world slots (main, sidebar, shell.overlay) and manages mini/expanded draggable float state', () => {
  const clientCode = readFileSync(resolve(ROOT, 'client.js'), 'utf8')
  const stripped = clientCode.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')
  assert.equal(/^\s*(?:import|export)\b/m.test(stripped), false, 'client.js must contain no raw ESM syntax')

  let loadedModule = null
  const listeners = new Map()
  const iframeWin = { kind: 'iframeWindow', posted: [], postMessage(m) { this.posted.push(m) } }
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

  vm.runInNewContext(clientCode, {
    window: {
      location: { origin: 'http://localhost:3120' },
      innerWidth: 1280,
      innerHeight: 800,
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
  assert.equal(mainSlot.desc.key, 'pixel-world')
  assert.equal(sideSlot.desc.id, 'pixel-world')
  assert.equal(sideSlot.desc.label(), '像素世界')
  assert.equal(overlaySlot.desc.id, 'pixel-world-float')

  // Initially docked in main slot, overlay closed
  const panelEl = renderComp(mainSlot.comp)
  assert.equal(panelEl.type, 'iframe')
  assert.equal(panelEl.props.src, 'http://localhost:3120/pixel-world/?live=1')
  assert.equal(renderComp(overlaySlot.comp), null)

  const iconEl = renderComp(sideSlot.comp, { size: 18 })
  assert.equal(iconEl.type, 'svg')

  // Cross-origin message must be ignored
  emitWindow('message', {
    origin: 'https://evil.example',
    source: iframeWin,
    data: { type: 'pixel-world/focus-session', sid: 'ses_x' },
  })
  assert.equal(openedSessions.length, 0)

  // Same-origin message from iframe focuses target session and clears main panel
  emitWindow('message', {
    origin: 'http://localhost:3120',
    source: iframeWin,
    data: { type: 'pixel-world/focus-session', sid: 'sub_1', parent: 'main_1' },
  })
  assert.deepEqual(openedSessions[0], { parentSessionId: 'main_1', id: 'sub_1' })
  assert.deepEqual(selectedPanels, [null])

  // Request mini floating overlay -> main panel shows placeholder, overlay shows 480x320 fixed window
  emitWindow('message', {
    origin: 'http://localhost:3120',
    source: iframeWin,
    data: { type: 'pixel-world/float-request', open: true, mini: true },
  })
  const dockedPlaceholder = renderComp(mainSlot.comp)
  assert.equal(dockedPlaceholder.type, 'div')
  let overlayEl = renderComp(overlaySlot.comp)
  assert.equal(overlayEl.props['data-pixel-world-float'], 'mini')
  assert.equal(overlayEl.props.style.position, 'fixed')
  assert.equal(overlayEl.props.style.width, '480px')
  assert.equal(overlayEl.props.style.height, '320px')

  // Expanding to full view keeps the overlay open & draggable at 920x580
  emitWindow('message', {
    origin: 'http://localhost:3120',
    source: iframeWin,
    data: { type: 'pixel-world/mini-changed', mini: false },
  })
  overlayEl = renderComp(overlaySlot.comp)
  assert.equal(overlayEl.props['data-pixel-world-float'], 'expanded')
  assert.equal(overlayEl.props.style.position, 'fixed')
  assert.equal(overlayEl.props.style.width, '920px')
  assert.equal(overlayEl.props.style.height, '580px')

  // Dragging expanded overlay via titlebar updates left/top position anywhere within viewport
  const dragBar = overlayEl.children.find(c => c.props?.key === 'bar')
  dragBar.props.onPointerDown({ button: 0, clientX: 500, clientY: 100, pointerId: 1, preventDefault() {}, stopPropagation() {} })
  overlayEl = renderComp(overlaySlot.comp)
  assert.equal(overlayEl.children.find(c => c.props?.key === 'frame').props.style.pointerEvents, 'none')
  emitWindow('pointermove', { clientX: 250, clientY: 140 })
  emitWindow('pointerup', {})
  overlayEl = renderComp(overlaySlot.comp)
  assert.equal(overlayEl.props['data-pixel-world-float'], 'expanded')
  assert.equal(overlayEl.props.style.left, '90px')
  assert.equal(overlayEl.props.style.top, '92px')

  // Docking back restores main iframe and closes overlay
  emitWindow('message', {
    origin: 'http://localhost:3120',
    source: iframeWin,
    data: { type: 'pixel-world/float-request', open: false },
  })
  assert.equal(renderComp(overlaySlot.comp), null)
  assert.equal(renderComp(mainSlot.comp).type, 'iframe')
  assert.equal(selectedPanels[selectedPanels.length - 1], 'pixel-world')
})

test('index.html and app.js define floating, mini/expand, and OS PiP controls cleanly', () => {
  const html = readFileSync(resolve(ROOT, 'index.html'), 'utf8')
  const appCode = readFileSync(resolve(ROOT, 'app.js'), 'utf8')
  for (const id of ['floatWrap', 'floatBar', 'floatScroll', 'floatGrip', 'btnFloat', 'btnMini', 'btnPip', 'fbSize', 'fbPip', 'fbDock']) {
    assert.ok(html.includes(`id="${id}"`), `index.html missing #${id}`)
  }
  assert.doesNotThrow(() => new vm.Script(appCode, { filename: 'app.js' }))
  assert.match(appCode, /pixel-world\/float-request/)
  assert.match(appCode, /pixel-world\/mini-changed/)
  assert.match(appCode, /documentPictureInPicture/)
  assert.match(appCode, /requestPictureInPicture/)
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

  // Verify render runs across all 13 themes without throwing
  for (const id of Object.keys(sandbox.PixelArt.THEMES)) {
    sandbox.PixelArt.setTheme(id)
    sandbox.PixelArt.render(noopCtx, 1.5, 0.016, new Map(), { x: 100, y: 334, dir: 1, state: 'sit', hearts: 0 }, null, null, false, { meets: [], weather: { k: { busy: 0, storm: 0 }, rainbow: 0 } })
  }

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

  Sim.ingest({ sid: 'ses_a', kind: 'subagent/start', data: { child: 'ses_a_sub' }, t: 3 })
  Sim.ingest({ sid: 'ses_a_sub', parent: 'ses_a', kind: 'session/created', data: { task: '查单测' }, t: 4 })
  assert.equal(Sim.sessions.size, 2)

  Sim.ingest({ sid: 'ses_a', kind: 'subagent/end', data: { child: 'ses_a_sub' }, t: 5 })
  assert.equal(Sim.sessions.get('ses_a_sub').returning, true)

  Sim.ingest({ sid: 'ses_a', kind: 'session/disposed', data: {}, t: 6 })
  assert.equal(Sim.sessions.has('ses_a'), false)
})
