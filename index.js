import { readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import z from '@deepseek-ai/schemastery'
import { BodyParseError, admitOwner, readJsonBody, requirePostGuards, securityHeaders, sendEmpty, sendJson } from './server/auth.js'
import { createRuntimeAdapter } from './server/adapter.js'
import { createPinWindowManager } from './server/pin-window.js'
import { safeSummary } from './server/sanitize.js'
import { createThemeGenerator } from './server/theme-gen.js'
import { sanitizeThemePack } from './server/theme-schema.js'

export const name = 'dsh-pixel-world'
export const inject = ['webServer', 'connection']

export const Config = z.object({
  stallThresholdMs: z.number().step(1).min(5000).default(20_000).volatile(),
  themeGenProvider: z.string().default('').volatile(),
  themeGenModel: z.string().default('').volatile(),
})

const PREFIX = '/pixel-world'
const SSE_HEARTBEAT_MS = 15_000
const PKG_DIR = import.meta.dirname
const COMMUNITY_UPSTREAMS = [
  'https://mark-qtech.github.io/dsh-pixel-world/community',
  'https://raw.githubusercontent.com/mark-qtech/dsh-pixel-world/main/community',
]

function sanitizeCommunityEntry(raw) {
  if (!raw || typeof raw !== 'object') return null
  const slug = String(raw.slug || raw.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 64)
  if (!slug) return null
  const label = safeSummary(String(raw.label || slug), 40)
  if (!label) return null
  const urlStr = typeof raw.authorUrl === 'string' ? raw.authorUrl.trim() : ''
  const authorUrl = /^https?:\/\/[^\s"'<>]{3,160}$/i.test(urlStr) ? urlStr : ''
  const accent = /^#[0-9a-f]{3,8}$/i.test(String(raw.accent || '')) ? String(raw.accent) : '#ffcc4d'
  const tags = Array.isArray(raw.tags)
    ? raw.tags.slice(0, 6).map(t => safeSummary(String(t || ''), 16)).filter(Boolean)
    : []
  return {
    slug,
    id: safeSummary(String(raw.id || slug), 64) || slug,
    label,
    summary: safeSummary(String(raw.summary || ''), 120),
    author: safeSummary(String(raw.author || ''), 32),
    ...(authorUrl ? { authorUrl } : {}),
    ...(raw.basedOn ? { basedOn: safeSummary(String(raw.basedOn), 40) } : {}),
    accent,
    tags,
  }
}

const ALLOWLIST_PATHS = [
  ['index.html', 'text/html; charset=utf-8'],
  ['art.js', 'text/javascript; charset=utf-8'],
  ['themes.js', 'text/javascript; charset=utf-8'],
  ['theme-train.js', 'text/javascript; charset=utf-8'],
  ['theme-xianxia.js', 'text/javascript; charset=utf-8'],
  ['themekit.js', 'text/javascript; charset=utf-8'],
  ['packs-shows-a.js', 'text/javascript; charset=utf-8'],
  ['packs-shows-b.js', 'text/javascript; charset=utf-8'],
  ['sim.js', 'text/javascript; charset=utf-8'],
  ['fun.js', 'text/javascript; charset=utf-8'],
  ['studio.js', 'text/javascript; charset=utf-8'],
  ['app.js', 'text/javascript; charset=utf-8'],
  ['icon.svg', 'image/svg+xml'],
  ['assets/preview.png', 'image/png'],
  ['assets/show-coffeelounge.png', 'image/png'],
  ['assets/show-desertlab.png', 'image/png'],
  ['assets/show-geekapt.png', 'image/png'],
  ['assets/show-portallab.png', 'image/png'],
  ['assets/show-snowtown.png', 'image/png'],
  ['assets/show-wulininn.png', 'image/png'],
  ['assets/show-yellowtown.png', 'image/png'],
  ['assets/world-fantasy.png', 'image/png'],
  ['assets/world-kitchen.png', 'image/png'],
  ['assets/world-space.png', 'image/png'],
  ['assets/world-train.png', 'image/png'],
  ['assets/world-xianxia.png', 'image/png'],
  ['community/index.json', 'application/json; charset=utf-8'],
]

const STATIC_FILES = new Map(
  ALLOWLIST_PATHS.map(([rel, contentType]) => [rel, { diskPath: resolve(PKG_DIR, rel), contentType }]),
)
const COMMUNITY_THEMES_DIR = resolve(PKG_DIR, 'community', 'themes')

function resolveStaticSpec(relPath) {
  const direct = STATIC_FILES.get(relPath)
  if (direct) return direct
  const match = /^community\/themes\/([a-z0-9_-]{1,64}\.json)$/.exec(relPath)
  if (match) {
    return {
      diskPath: resolve(COMMUNITY_THEMES_DIR, match[1]),
      contentType: 'application/json; charset=utf-8',
    }
  }
  return null
}

export function createHandlers(ctx, config = Config({}), { pinOptions, fetchImpl = globalThis.fetch } = {}) {
  const adapter = createRuntimeAdapter(ctx, {
    stallThresholdMs: () => (typeof config?.stallThresholdMs?.get === 'function' ? config.stallThresholdMs.get() : config?.stallThresholdMs) ?? 20_000,
  })
  const generateThemePack = createThemeGenerator(ctx, config, adapter)
  const fileCache = new Map()
  const activeSseResponses = new Set()

  async function fetchRemoteCommunityJson(subPath) {
    if (typeof fetchImpl !== 'function') throw new Error('fetch unavailable')
    let lastErr = null
    for (const base of COMMUNITY_UPSTREAMS) {
      try {
        const signal = typeof AbortSignal?.timeout === 'function' ? AbortSignal.timeout(6000) : undefined
        const resp = await fetchImpl(`${base}/${subPath}`, {
          method: 'GET',
          headers: { accept: 'application/json' },
          signal,
        })
        if (!resp || !resp.ok) throw new Error(`HTTP ${resp?.status || 502}`)
        return await resp.json()
      } catch (err) {
        lastErr = err
      }
    }
    throw lastErr || new Error('upstream unreachable')
  }

  async function syncCommunity(body = {}) {
    const action = body?.action === 'pack' ? 'pack' : 'index'
    if (action === 'pack') {
      const slug = typeof body?.slug === 'string' ? body.slug.trim().toLowerCase() : ''
      if (!/^[a-z0-9_-]{1,64}$/.test(slug)) {
        return { ok: false, status: 400, error: 'invalid theme slug' }
      }
      try {
        const raw = await fetchRemoteCommunityJson(`themes/${slug}.json`)
        const clean = sanitizeThemePack(raw)
        if (!clean.ok) return { ok: false, status: 422, error: clean.errors.join('; ') || 'invalid theme pack' }
        return { ok: true, status: 200, slug, pack: clean.pack }
      } catch (err) {
        return { ok: false, status: 502, error: safeSummary(err?.message || 'remote pack fetch failed', 64) }
      }
    }
    try {
      const data = await fetchRemoteCommunityJson('index.json')
      const list = Array.isArray(data?.themes) ? data.themes : []
      const seen = new Set()
      const themes = []
      for (const item of list.slice(0, 200)) {
        const entry = sanitizeCommunityEntry(item)
        if (entry && !seen.has(entry.slug)) {
          seen.add(entry.slug)
          themes.push(entry)
        }
      }
      return { ok: true, status: 200, themes }
    } catch (err) {
      return { ok: false, status: 502, error: safeSummary(err?.message || 'community sync failed', 64) }
    }
  }

  const pinManager = createPinWindowManager({
    ...pinOptions,
    routeInnerRequest: (pathname, search, req, res) => dispatchAuthorized(pathname, search, req, res),
    onStatusChange: (open) => adapter.broadcastUiEvent('dsh/pin-status', { open }),
    onFocusSession: (sid, parent) => adapter.broadcastUiEvent('dsh/focus-session', { sid, parent }),
  })

  function serveStatic(req, res, relPath) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('allow', 'GET, HEAD')
      sendJson(res, 405, { ok: false, error: 'method-not-allowed' })
      return true
    }
    const spec = resolveStaticSpec(relPath)
    if (!spec) return false

    let stat
    try {
      stat = statSync(spec.diskPath)
    } catch {
      return false
    }
    if (!stat.isFile()) return false

    let cached = fileCache.get(relPath)
    if (!cached || cached.mtimeMs !== stat.mtimeMs) {
      cached = {
        mtimeMs: stat.mtimeMs,
        body: readFileSync(spec.diskPath),
      }
      fileCache.set(relPath, cached)
    }

    res.statusCode = 200
    securityHeaders(res)
    res.setHeader('content-type', spec.contentType)
    res.setHeader('content-length', String(cached.body.length))
    if (req.method === 'HEAD') {
      res.end()
    } else {
      res.end(cached.body)
    }
    return true
  }

  function handleSSE(req, res, { bridgeOnly = false } = {}) {
    if (req.method !== 'GET') {
      res.setHeader('allow', 'GET')
      sendJson(res, 405, { ok: false, error: 'method-not-allowed' })
      return
    }
    res.statusCode = 200
    securityHeaders(res)
    res.setHeader('content-type', 'text/event-stream; charset=utf-8')
    res.setHeader('cache-control', 'no-cache, no-transform')
    res.setHeader('connection', 'keep-alive')
    res.setHeader('x-accel-buffering', 'no')
    res.flushHeaders?.()

    res.write('retry: 2000\n\n')
    const snapshot = adapter.buildSnapshotEvents({ bridgeOnly, pinOpen: pinManager.isOpen() })
    for (const ev of snapshot) {
      res.write(`data: ${JSON.stringify(ev)}\n\n`)
    }

    activeSseResponses.add(res)
    const unsubscribe = adapter.subscribeSSE((ev) => {
      if (res.writableEnded || res.destroyed) return
      if (bridgeOnly && !String(ev?.kind || '').startsWith('dsh/')) return
      try {
        res.write(`data: ${JSON.stringify(ev)}\n\n`)
      } catch {}
    })

    const heartbeat = setInterval(() => {
      if (res.writableEnded || res.destroyed) return
      try {
        res.write(': keepalive\n\n')
      } catch {}
    }, SSE_HEARTBEAT_MS)
    heartbeat.unref?.()

    let closed = false
    const close = () => {
      if (closed) return
      closed = true
      clearInterval(heartbeat)
      unsubscribe()
      activeSseResponses.delete(res)
    }
    req.on?.('aborted', close)
    req.on?.('close', close)
    res.on?.('close', close)
  }

  async function handlePostBody(req, res, onBody, { maxBytes = 16 * 1024 } = {}) {
    if (!requirePostGuards(req, res)) return
    let body
    try {
      body = await readJsonBody(req, maxBytes)
    } catch (err) {
      if (err instanceof BodyParseError) {
        sendJson(res, err.statusCode, { ok: false, error: err.message })
      } else {
        sendJson(res, 400, { ok: false, error: 'invalid request body' })
      }
      return
    }
    const result = await onBody(body)
    if (result === undefined || res.writableEnded) return
    const { status: statusCode, ...payload } = result
    sendJson(res, statusCode || (result.ok ? 200 : 400), payload)
  }

  async function dispatchAuthorized(path, search, req, res) {
    if (path === `${PREFIX}/`) {
      if (!serveStatic(req, res, 'index.html')) {
        sendJson(res, 404, { ok: false, error: 'not-found' })
      }
      return
    }
    if (path === `${PREFIX}/events`) {
      const bridgeOnly = new URLSearchParams(search || '').get('bridge') === '1'
      handleSSE(req, res, { bridgeOnly })
      return
    }
    if (path === `${PREFIX}/steer`) {
      await handlePostBody(req, res, (body) => adapter.steerSession(body.sid, body.text, body.mode))
      return
    }
    if (path === `${PREFIX}/cancel`) {
      await handlePostBody(req, res, (body) => adapter.cancelSession(body.sid))
      return
    }
    if (path === `${PREFIX}/resolve`) {
      await handlePostBody(req, res, (body) => adapter.resolveInteraction(body.sid, body))
      return
    }
    if (path === `${PREFIX}/community-sync`) {
      await handlePostBody(req, res, (body) => syncCommunity(body))
      return
    }
    if (path === `${PREFIX}/theme-gen`) {
      const accept = String(req.headers?.accept || '')
      const wantStream = new URLSearchParams(search || '').get('stream') === '1' || accept.includes('application/x-ndjson')
      const controller = new AbortController()
      const abort = () => controller.abort()
      req.on?.('aborted', abort)
      res.on?.('close', abort)
      try {
        await handlePostBody(req, res, async (body) => {
          const genInput = {
            idea: body.idea,
            mode: body.mode || 'full',
            currentPack: body.currentPack,
            roomIndex: body.roomIndex,
            rules: body.rules,
            lang: body.lang === 'en' ? 'en' : 'zh',
          }
          if (!wantStream) {
            return await generateThemePack(genInput, controller.signal)
          }
          res.statusCode = 200
          securityHeaders(res)
          res.setHeader('content-type', 'application/x-ndjson; charset=utf-8')
          res.setHeader('cache-control', 'no-cache, no-transform')
          res.setHeader('x-accel-buffering', 'no')
          res.flushHeaders?.()
          const writeLine = (obj) => {
            if (res.writableEnded || res.destroyed) return
            try { res.write(`${JSON.stringify(obj)}\n`) } catch {}
          }
          const result = await generateThemePack(genInput, controller.signal, (ev) => writeLine(ev))
          const { status: statusCode, ...payload } = result
          writeLine({ type: result.ok ? 'done' : 'error', status: statusCode || (result.ok ? 200 : 400), ...payload })
          if (!res.writableEnded && !res.destroyed) res.end()
          return undefined
        }, { maxBytes: 128 * 1024 })
      } finally {
        req.removeListener?.('aborted', abort)
        res.removeListener?.('close', abort)
      }
      return
    }

    const rel = path.startsWith(`${PREFIX}/`) ? path.slice(`${PREFIX}/`.length) : ''
    if (rel && serveStatic(req, res, rel)) return
    sendEmpty(res, 404)
  }

  function redirectRoot(req, res) {
    if (!admitOwner(ctx, req, res)) return
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('allow', 'GET, HEAD')
      sendJson(res, 405, { ok: false, error: 'method-not-allowed' })
      return
    }
    const parsed = new URL(req.url || PREFIX, 'http://pixel-world.local')
    res.statusCode = 302
    securityHeaders(res)
    res.setHeader('location', `${PREFIX}/${parsed.search}`)
    res.end()
  }

  function indexRoute(req, res) {
    if (!admitOwner(ctx, req, res)) return
    if (!serveStatic(req, res, 'index.html')) {
      sendJson(res, 404, { ok: false, error: 'not-found' })
    }
  }

  async function prefixRoute(req, res) {
    if (!admitOwner(ctx, req, res)) return
    const parsed = new URL(req.url || PREFIX, 'http://pixel-world.local')
    const path = parsed.pathname

    if (path === `${PREFIX}/pin`) {
      await handlePostBody(req, res, async (body) => {
        const action = typeof body.action === 'string' ? body.action : ''
        if (action === 'open') {
          return await pinManager.open({ mini: body.mini !== false, theme: body.theme })
        }
        if (action === 'close') {
          const closed = await pinManager.close()
          return { ok: true, status: 200, ...closed }
        }
        if (action === 'focus') {
          return { ok: true, status: 200, open: pinManager.isOpen(), focused: pinManager.focus() }
        }
        if (action === 'status') {
          return { ok: true, status: 200, open: pinManager.isOpen() }
        }
        return { ok: false, status: 400, error: 'unknown pin action' }
      })
      return
    }

    await dispatchAuthorized(path, parsed.search, req, res)
  }

  function dispose() {
    pinManager.dispose()
    adapter.dispose()
    fileCache.clear()
    for (const res of [...activeSseResponses]) {
      try { res.end() } catch {}
    }
    activeSseResponses.clear()
  }

  return {
    adapter,
    pinManager,
    redirectRoot,
    indexRoute,
    prefixRoute,
    dispose,
  }
}

export function apply(ctx, config = Config({})) {
  const handlers = createHandlers(ctx, config)

  if (typeof ctx.inject === 'function') {
    ctx.inject(['sessions'], () => handlers.adapter.hydrateFromHost())
    ctx.inject(['agents'], () => handlers.adapter.hydrateFromHost())
  }

  ctx.effect(() => () => handlers.dispose(), 'dsh-pixel-world: runtime cleanup')
  ctx.effect(
    () => ctx.webServer.register({ kind: 'exact', path: PREFIX, handler: handlers.redirectRoot }),
    'dsh-pixel-world: /pixel-world redirect',
  )
  ctx.effect(
    () => ctx.webServer.register({ kind: 'exact', path: `${PREFIX}/`, handler: handlers.indexRoute }),
    'dsh-pixel-world: /pixel-world/ index',
  )
  ctx.effect(
    () => ctx.webServer.register({ kind: 'prefix', path: PREFIX, handler: handlers.prefixRoute }),
    'dsh-pixel-world: /pixel-world prefix',
  )
}
