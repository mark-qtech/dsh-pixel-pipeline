import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import { apply, Config, createHandlers, inject, name } from '../index.js'

const ownerAdmission = { peer: { principal: { kind: 'owner' } } }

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
    destroyed: false,
    setHeader(k, v) { headers[k.toLowerCase()] = v },
    getHeader(k) { return headers[k.toLowerCase()] },
    write(chunk) { chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk))) },
    end(chunk) {
      if (chunk) this.write(chunk)
      this.writableEnded = true
      this.rawBody = Buffer.concat(chunks).toString('utf8')
      try { this.jsonBody = this.rawBody ? JSON.parse(this.rawBody) : null } catch { this.jsonBody = null }
    },
    on() {},
    removeListener() {},
  }
}

async function callPrefix(handlers, opts) {
  const req = makeReq(opts)
  const res = makeRes()
  await handlers.prefixRoute(req, res)
  return res
}

test('plugin exports standard Cordis inject list and name', () => {
  assert.equal(name, 'dsh-pixel-world')
  assert.deepEqual(inject, ['webServer', 'connection'])
})

test('apply registers exact redirect, exact index, prefix route, and cleanup effect', () => {
  const registered = []
  const disposers = []
  const ctx = {
    connection: { admit: () => ownerAdmission },
    webServer: {
      register(entry) {
        registered.push(entry)
        return () => {}
      },
    },
    effect(fn) {
      const cleanup = fn()
      if (typeof cleanup === 'function') disposers.push(cleanup)
      return cleanup
    },
    on() { return () => {} },
  }

  apply(ctx, Config({}))
  assert.deepEqual(
    registered.map(r => [r.kind, r.path]),
    [
      ['exact', '/pixel-world'],
      ['exact', '/pixel-world/'],
      ['prefix', '/pixel-world'],
    ],
  )
  for (const d of disposers) d()
})

test('every HTTP & SSE route rejects unauthenticated, non-owner, and cross-site requests', async () => {
  const badAdmissions = [
    [{ rejection: 401 }, 401],
    [{ rejection: 403 }, 403],
    [{ peer: { principal: { kind: 'visitor' } } }, 403],
    [null, 403],
  ]

  for (const [admission, expectedStatus] of badAdmissions) {
    const h = createHandlers({ connection: { admit: () => admission }, on: () => () => {} }, Config({}))
    try {
      const r1 = makeRes()
      h.redirectRoot(makeReq({ url: '/pixel-world' }), r1)
      assert.equal(r1.statusCode, expectedStatus)

      const r2 = makeRes()
      h.indexRoute(makeReq({ url: '/pixel-world/' }), r2)
      assert.equal(r2.statusCode, expectedStatus)

      const r3 = await callPrefix(h, { url: '/pixel-world/events' })
      assert.equal(r3.statusCode, expectedStatus)

      const r4 = await callPrefix(h, {
        url: '/pixel-world/steer',
        method: 'POST',
        headers: { 'x-dsh-pixel-world': '1' },
        body: JSON.stringify({ sid: 's1', text: 'hi' }),
      })
      assert.equal(r4.statusCode, expectedStatus)
    } finally {
      h.dispose()
    }
  }

  const h = createHandlers({ connection: { admit: () => ownerAdmission }, on: () => () => {} }, Config({}))
  try {
    for (const badSite of ['cross-site', 'same-site', 'none']) {
      const idxRes = makeRes()
      h.indexRoute(makeReq({ url: '/pixel-world/', headers: { 'sec-fetch-site': badSite } }), idxRes)
      assert.equal(idxRes.statusCode, 403)

      const sseRes = await callPrefix(h, { url: '/pixel-world/events', headers: { 'sec-fetch-site': badSite } })
      assert.equal(sseRes.statusCode, 403)

      const postRes = await callPrefix(h, {
        url: '/pixel-world/cancel',
        method: 'POST',
        headers: { 'sec-fetch-site': badSite, 'x-dsh-pixel-world': '1' },
        body: '{"sid":"s1"}',
      })
      assert.equal(postRes.statusCode, 403)
    }
  } finally {
    h.dispose()
  }
})

test('POST control routes require custom header, same-origin Origin, reject OPTIONS, and bound bodies', async () => {
  const h = createHandlers({ connection: { admit: () => ownerAdmission }, on: () => () => {} }, Config({}))
  try {
    for (const endpoint of ['/pixel-world/steer', '/pixel-world/cancel', '/pixel-world/resolve', '/pixel-world/theme-gen']) {
      const noHeader = await callPrefix(h, {
        url: endpoint,
        method: 'POST',
        headers: { 'sec-fetch-site': 'same-origin' },
        body: '{}',
      })
      assert.equal(noHeader.statusCode, 403, `${endpoint} missing custom header`)

      const wrongHeader = await callPrefix(h, {
        url: endpoint,
        method: 'POST',
        headers: { 'x-dsh-pixel-world': '0' },
        body: '{}',
      })
      assert.equal(wrongHeader.statusCode, 403, `${endpoint} wrong custom header`)

      const crossOrigin = await callPrefix(h, {
        url: endpoint,
        method: 'POST',
        headers: {
          host: '127.0.0.1:3000',
          origin: 'https://evil.example',
          'x-dsh-pixel-world': '1',
        },
        body: '{}',
      })
      assert.equal(crossOrigin.statusCode, 403, `${endpoint} cross-origin Origin`)

      const preflight = await callPrefix(h, {
        url: endpoint,
        method: 'OPTIONS',
        headers: {
          origin: 'https://evil.example',
          'access-control-request-headers': 'x-dsh-pixel-world',
        },
      })
      assert.equal(preflight.statusCode, 405)
      assert.equal(preflight.headers['access-control-allow-origin'], undefined)
      assert.equal(preflight.headers['access-control-allow-headers'], undefined)

      const wrongMethod = await callPrefix(h, {
        url: endpoint,
        method: 'GET',
        headers: { 'x-dsh-pixel-world': '1' },
      })
      assert.equal(wrongMethod.statusCode, 405)
    }

    const oversized = await callPrefix(h, {
      url: '/pixel-world/steer',
      method: 'POST',
      headers: { 'x-dsh-pixel-world': '1' },
      body: JSON.stringify({ sid: 's1', text: 'a'.repeat(20 * 1024) }),
    })
    assert.equal(oversized.statusCode, 413)

    const malformed = await callPrefix(h, {
      url: '/pixel-world/steer',
      method: 'POST',
      headers: { 'x-dsh-pixel-world': '1' },
      body: '{not-json',
    })
    assert.equal(malformed.statusCode, 400)
  } finally {
    h.dispose()
  }
})

test('static routing enforces strict file allowlist and subpath redirect', async () => {
  const h = createHandlers({ connection: { admit: () => ownerAdmission }, on: () => () => {} }, Config({}))
  try {
    const redir = makeRes()
    h.redirectRoot(makeReq({ url: '/pixel-world?live=1&theme=train', headers: { 'sec-fetch-site': 'same-origin' } }), redir)
    assert.equal(redir.statusCode, 302)
    assert.equal(redir.headers.location, '/pixel-world/?live=1&theme=train')

    const indexRes = makeRes()
    h.indexRoute(makeReq({ url: '/pixel-world/?live=1', headers: { 'sec-fetch-site': 'same-origin' } }), indexRes)
    assert.equal(indexRes.statusCode, 200)
    assert.match(indexRes.headers['content-type'], /^text\/html/)
    assert.equal(indexRes.headers['x-frame-options'], 'SAMEORIGIN')
    assert.match(indexRes.rawBody, /PixelArt|art\.js/)

    const artRes = await callPrefix(h, { url: '/pixel-world/art.js' })
    assert.equal(artRes.statusCode, 200)
    assert.match(artRes.headers['content-type'], /^text\/javascript/)

    const comIdx = await callPrefix(h, { url: '/pixel-world/community/index.json' })
    assert.equal(comIdx.statusCode, 200)
    assert.match(comIdx.headers['content-type'], /^application\/json/)
    assert.ok(Array.isArray(comIdx.jsonBody?.themes) && comIdx.jsonBody.themes.length >= 3)

    const comTheme = await callPrefix(h, { url: '/pixel-world/community/themes/midnight-office.json' })
    assert.equal(comTheme.statusCode, 200)
    assert.equal(comTheme.jsonBody?.format, 'dsh-pixel-world-theme@1')

    for (const blocked of [
      '/pixel-world/package.json',
      '/pixel-world/index.js',
      '/pixel-world/server/adapter.js',
      '/pixel-world/../package.json',
      '/pixel-world/client-src.js',
      '/pixel-world/community/themes/../../package.json',
      '/pixel-world/community/themes/bad%2fname.json',
    ]) {
      const r = await callPrefix(h, { url: blocked })
      assert.equal(r.statusCode, 404, `${blocked} must be 404`)
    }
  } finally {
    h.dispose()
  }
})

test('POST /pixel-world/community-sync enforces owner/CSRF guards, falls back across upstreams, and sanitizes packs', async () => {
  const validPack = JSON.parse(
    (await import('node:fs')).readFileSync(new URL('../community/themes/midnight-office.json', import.meta.url), 'utf8'),
  )
  let calls = 0
  const fakeFetch = async (url) => {
    calls++
    if (String(url).includes('github.io')) return { ok: false, status: 503 }
    if (String(url).endsWith('/index.json')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          themes: [
            {
              slug: 'cloud-new-world',
              label: '☁️ 云端新世界',
              summary: '测试增量同步',
              author: 'alice',
              authorUrl: 'javascript:alert(1)',
              accent: '#38e8ff',
              tags: ['赛博', '云端'],
            },
          ],
        }),
      }
    }
    if (String(url).endsWith('/themes/cloud-new-world.json')) {
      return { ok: true, status: 200, json: async () => ({ ...validPack, id: 'cloud-new-world', evilFn: 'alert(1)' }) }
    }
    if (String(url).endsWith('/themes/broken-pack.json')) {
      return { ok: true, status: 200, json: async () => ({ notATheme: true }) }
    }
    return { ok: false, status: 404 }
  }

  const h = createHandlers({ connection: { admit: () => ownerAdmission }, on: () => () => {} }, Config({}), { fetchImpl: fakeFetch })
  try {
    const missingHeader = await callPrefix(h, {
      url: '/pixel-world/community-sync',
      method: 'POST',
      body: JSON.stringify({ action: 'index' }),
    })
    assert.equal(missingHeader.statusCode, 403)

    const idxRes = await callPrefix(h, {
      url: '/pixel-world/community-sync',
      method: 'POST',
      headers: { 'x-dsh-pixel-world': '1', 'sec-fetch-site': 'same-origin' },
      body: JSON.stringify({ action: 'index' }),
    })
    assert.equal(idxRes.statusCode, 200)
    assert.ok(calls >= 2, 'must fall back to raw.githubusercontent upstream when Pages fails')
    assert.equal(idxRes.jsonBody.themes.length, 1)
    assert.equal(idxRes.jsonBody.themes[0].slug, 'cloud-new-world')
    assert.equal(idxRes.jsonBody.themes[0].authorUrl, undefined, 'javascript: URLs must be stripped')

    const packRes = await callPrefix(h, {
      url: '/pixel-world/community-sync',
      method: 'POST',
      headers: { 'x-dsh-pixel-world': '1', 'sec-fetch-site': 'same-origin' },
      body: JSON.stringify({ action: 'pack', slug: 'cloud-new-world' }),
    })
    assert.equal(packRes.statusCode, 200)
    assert.equal(packRes.jsonBody.pack.id, 'cloud-new-world')
    assert.equal(packRes.jsonBody.pack.evilFn, undefined)

    const badSlug = await callPrefix(h, {
      url: '/pixel-world/community-sync',
      method: 'POST',
      headers: { 'x-dsh-pixel-world': '1' },
      body: JSON.stringify({ action: 'pack', slug: '../etc/passwd' }),
    })
    assert.equal(badSlug.statusCode, 400)
  } finally {
    h.dispose()
  }
})
