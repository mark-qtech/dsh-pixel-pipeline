import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import vm from 'node:vm'

const ROOT = resolve(import.meta.dirname, '..')

test('client.js registers dsh-pixel-world slots without raw ESM and bridges postMessage safely', () => {
  const clientCode = readFileSync(resolve(ROOT, 'client.js'), 'utf8')
  const stripped = clientCode.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')
  assert.equal(/^\s*(?:import|export)\b/m.test(stripped), false, 'client.js must contain no raw ESM syntax')

  let loadedModule = null
  const listeners = new Map()
  const iframeWin = { kind: 'iframeWindow' }
  const openedSessions = []
  const selectedPanels = []
  const slotRegistrations = []
  const registeredLocales = new Map()

  const fakeReact = {
    createElement(type, props, ...children) {
      return { type, props: props ?? {}, children: children.flat(Infinity) }
    },
    useRef() { return { current: { contentWindow: iframeWin } } },
    useEffect(fn) { fn() },
  }

  vm.runInNewContext(clientCode, {
    window: {
      location: { origin: 'http://localhost:3120' },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, [])
        listeners.get(type).push(fn)
      },
      removeEventListener() {},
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
  assert.equal(mainSlot.desc.key, 'pixel-world')
  assert.equal(sideSlot.desc.id, 'pixel-world')
  assert.equal(sideSlot.desc.label(), '像素世界')

  const panelEl = mainSlot.comp()
  assert.equal(panelEl.type, 'iframe')
  assert.equal(panelEl.props.src, 'http://localhost:3120/pixel-world/?live=1')

  const iconEl = sideSlot.comp({ size: 18 })
  assert.equal(iconEl.type, 'svg')

  // Cross-origin message must be ignored
  const msgListeners = listeners.get('message') || []
  assert.equal(msgListeners.length, 1)
  msgListeners[0]({
    origin: 'https://evil.example',
    source: iframeWin,
    data: { type: 'pixel-world/focus-session', sid: 'ses_x' },
  })
  assert.equal(openedSessions.length, 0)

  // Same-origin message from iframe focuses target session and clears main panel
  msgListeners[0]({
    origin: 'http://localhost:3120',
    source: iframeWin,
    data: { type: 'pixel-world/focus-session', sid: 'sub_1', parent: 'main_1' },
  })
  assert.deepEqual(openedSessions[0], { parentSessionId: 'main_1', id: 'sub_1' })
  assert.deepEqual(selectedPanels, [null])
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
