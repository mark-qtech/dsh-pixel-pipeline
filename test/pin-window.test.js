import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import { Config, createHandlers } from '../index.js'

function createMockHost({ allowOwner = true } = {}) {
  const ctx = {
    connection: {
      admit: () => allowOwner
        ? { peer: { principal: { kind: 'owner' } } }
        : { peer: { principal: { kind: 'visitor' } } },
    },
    sessions: { list: () => [], get: () => null },
    agents: { list: () => [], get: () => null },
    sessionProjections: { snapshot: () => ({ values: {} }) },
    get(k) { return this[k] },
    on() { return () => {} },
  }
  return ctx
}

function makeReq({ url, method = 'GET', headers = {}, body = '' } = {}) {
  const req = new EventEmitter()
  req.url = url
  req.method = method
  req.headers = headers
  req.destroy = () => { req.destroyed = true }
  queueMicrotask(() => {
    if (body) req.emit('data', Buffer.from(body))
    req.emit('end')
  })
  return req
}

function makeRes() {
  const headers = {}
  const chunks = []
  return {
    statusCode: 200,
    headers,
    writableEnded: false,
    setHeader(k, v) { headers[k.toLowerCase()] = v },
    getHeader(k) { return headers[k.toLowerCase()] },
    write(c) { chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(String(c))) },
    end(c) {
      if (c) this.write(c)
      this.writableEnded = true
      this.rawBody = Buffer.concat(chunks).toString('utf8')
      try { this.jsonBody = this.rawBody ? JSON.parse(this.rawBody) : null } catch { this.jsonBody = null }
    },
    on() {},
    removeListener() {},
  }
}

test('POST /pixel-world/pin enforces owner admission, CSRF header, and method checks', async () => {
  const visitorHandlers = createHandlers(createMockHost({ allowOwner: false }), Config({}))
  try {
    const res = makeRes()
    await visitorHandlers.prefixRoute(makeReq({
      url: '/pixel-world/pin',
      method: 'POST',
      headers: { 'sec-fetch-site': 'same-origin', 'x-dsh-pixel-world': '1' },
      body: JSON.stringify({ action: 'status' }),
    }), res)
    assert.equal(res.statusCode, 403)
  } finally {
    visitorHandlers.dispose()
  }

  const ownerHandlers = createHandlers(createMockHost({ allowOwner: true }), Config({}))
  try {
    const noHeader = makeRes()
    await ownerHandlers.prefixRoute(makeReq({
      url: '/pixel-world/pin',
      method: 'POST',
      headers: { 'sec-fetch-site': 'same-origin' },
      body: JSON.stringify({ action: 'status' }),
    }), noHeader)
    assert.equal(noHeader.statusCode, 403)

    const statusRes = makeRes()
    await ownerHandlers.prefixRoute(makeReq({
      url: '/pixel-world/pin',
      method: 'POST',
      headers: { 'sec-fetch-site': 'same-origin', 'x-dsh-pixel-world': '1' },
      body: JSON.stringify({ action: 'status' }),
    }), statusRes)
    assert.equal(statusRes.statusCode, 200)
    assert.deepEqual(statusRes.jsonBody, { ok: true, open: false })
  } finally {
    ownerHandlers.dispose()
  }
})

test('external pin loopback server enforces single-use ticket, HttpOnly cookie, resize commands, focus broadcast, and clean close', async () => {
  const launched = []
  const childWrites = []
  let fakeProc = null
  const uiEvents = []

  const ctx = createMockHost({ allowOwner: true })
  const handlers = createHandlers(ctx, Config({}), {
    pinOptions: {
      async launchOverride({ bootUrl, width, height }) {
        launched.push({ bootUrl, width, height })
        const proc = new EventEmitter()
        proc.stdin = {
          writable: true,
          write(line) { childWrites.push(JSON.parse(String(line).trim())) },
          end() {},
        }
        proc.kill = () => {}
        fakeProc = proc
        return { proc, mode: 'test-driver' }
      },
    },
  })

  const unsub = handlers.adapter.subscribeSSE((ev) => uiEvents.push(ev))

  try {
    const openRes = makeRes()
    await handlers.prefixRoute(makeReq({
      url: '/pixel-world/pin',
      method: 'POST',
      headers: { 'sec-fetch-site': 'same-origin', 'x-dsh-pixel-world': '1' },
      body: JSON.stringify({ action: 'open', mini: true, theme: 'train' }),
    }), openRes)

    assert.equal(openRes.statusCode, 200)
    assert.equal(openRes.jsonBody.ok, true)
    assert.equal(openRes.jsonBody.open, true)
    assert.equal(launched.length, 1)
    assert.equal(launched[0].width, 520)
    assert.equal(launched[0].height, 380)
    assert.ok(uiEvents.some(e => e.kind === 'dsh/pin-status' && e.data.open === true))

    const port = handlers.pinManager.getPort()
    assert.ok(port > 0)
    const base = `http://127.0.0.1:${port}`

    // Unauthenticated request to loopback index must be rejected (401)
    const unauth = await fetch(`${base}/pixel-world/?live=1&pinned=1`)
    assert.equal(unauth.status, 401)

    // First ticket exchange succeeds with 302 + HttpOnly cookie
    const bootRes = await fetch(launched[0].bootUrl, { redirect: 'manual' })
    assert.equal(bootRes.status, 302)
    assert.equal(
      bootRes.headers.get('location'),
      '/pixel-world/?live=1&pinned=1&ext=1&mini=1&theme=train',
    )
    const setCookie = bootRes.headers.get('set-cookie') || ''
    assert.match(setCookie, /^dsh_pw_pin=[^;]+; Path=\/pixel-world; HttpOnly; SameSite=Strict$/)
    const cookieHeader = setCookie.split(';')[0]

    // Replay of the single-use ticket must be rejected (403)
    const replay = await fetch(launched[0].bootUrl, { redirect: 'manual' })
    assert.equal(replay.status, 403)

    // Authenticated GET serves HTML
    const htmlRes = await fetch(`${base}/pixel-world/?live=1&pinned=1&ext=1`, {
      headers: { cookie: cookieHeader, 'sec-fetch-site': 'same-origin' },
    })
    assert.equal(htmlRes.status, 200)
    assert.match(await htmlRes.text(), /id="btnPin"/)

    // Toggle to Full View -> resize command (980x640) sent to native child stdin
    const resizeRes = await fetch(`${base}/pixel-world/pin-ctl`, {
      method: 'POST',
      headers: {
        cookie: cookieHeader,
        origin: base,
        'sec-fetch-site': 'same-origin',
        'content-type': 'application/json',
        'x-dsh-pixel-world': '1',
      },
      body: JSON.stringify({ action: 'resize', mini: false, width: 980, height: 640 }),
    })
    assert.equal(resizeRes.status, 200)
    assert.deepEqual(childWrites[0], { cmd: 'resize', width: 980, height: 640, mini: false })

    // Missing CSRF header on pin-ctl rejected (403)
    const badCtl = await fetch(`${base}/pixel-world/pin-ctl`, {
      method: 'POST',
      headers: {
        cookie: cookieHeader,
        origin: base,
        'sec-fetch-site': 'same-origin',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ action: 'focus-session', sid: 'ses_1' }),
    })
    assert.equal(badCtl.status, 403)

    // focus-session emits dsh/focus-session UI event to DSH client
    const focusRes = await fetch(`${base}/pixel-world/pin-ctl`, {
      method: 'POST',
      headers: {
        cookie: cookieHeader,
        origin: base,
        'sec-fetch-site': 'same-origin',
        'content-type': 'application/json',
        'x-dsh-pixel-world': '1',
      },
      body: JSON.stringify({ action: 'focus-session', sid: 'sub_9', parent: 'main_1' }),
    })
    assert.equal(focusRes.status, 200)
    const focusEv = uiEvents.find(e => e.kind === 'dsh/focus-session')
    assert.ok(focusEv)
    assert.equal(focusEv.data.sid, 'sub_9')
    assert.equal(focusEv.data.parent, 'main_1')

    // Closing unpins cleanly and stops the ephemeral loopback server
    const closeRes = makeRes()
    await handlers.prefixRoute(makeReq({
      url: '/pixel-world/pin',
      method: 'POST',
      headers: { 'sec-fetch-site': 'same-origin', 'x-dsh-pixel-world': '1' },
      body: JSON.stringify({ action: 'close' }),
    }), closeRes)
    assert.equal(closeRes.statusCode, 200)
    assert.equal(handlers.pinManager.isOpen(), false)
    assert.equal(handlers.pinManager.getPort(), 0)
    assert.ok(childWrites.some(c => c.cmd === 'close'))
    assert.ok(uiEvents.some(e => e.kind === 'dsh/pin-status' && e.data.open === false))
    assert.ok(fakeProc)
  } finally {
    unsub()
    handlers.dispose()
  }
})
