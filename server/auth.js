export function securityHeaders(res, { frameOptions = 'SAMEORIGIN' } = {}) {
  res.setHeader('cache-control', 'no-store')
  res.setHeader('x-content-type-options', 'nosniff')
  res.setHeader('referrer-policy', 'no-referrer')
  res.setHeader('cross-origin-resource-policy', 'same-origin')
  if (frameOptions) res.setHeader('x-frame-options', frameOptions)
}

export function sendEmpty(res, statusCode) {
  res.statusCode = statusCode
  securityHeaders(res)
  res.end()
}

export function sendJson(res, statusCode, body) {
  const payload = JSON.stringify(body)
  res.statusCode = statusCode
  securityHeaders(res)
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('content-length', String(Buffer.byteLength(payload)))
  res.end(payload)
}

export function admitOwner(ctx, req, res) {
  try {
    const admission = ctx?.connection?.admit?.(req)
    if (!admission || typeof admission !== 'object') {
      sendEmpty(res, 403)
      return false
    }
    if ('rejection' in admission) {
      sendEmpty(res, admission.rejection)
      return false
    }
    const site = req.headers?.['sec-fetch-site']
    const normalizedSite = Array.isArray(site) ? site[0] : site
    if (admission.peer?.principal?.kind !== 'owner' || (normalizedSite !== undefined && normalizedSite !== 'same-origin')) {
      sendEmpty(res, 403)
      return false
    }
    return true
  } catch {
    sendEmpty(res, 403)
    return false
  }
}

export function requirePostGuards(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('allow', 'POST')
    sendJson(res, 405, { ok: false, error: 'method-not-allowed' })
    return false
  }
  const marker = req.headers?.['x-dsh-pixel-world']
  const normalizedMarker = Array.isArray(marker) ? marker[0] : marker
  if (normalizedMarker !== '1') {
    sendEmpty(res, 403)
    return false
  }
  const origin = req.headers?.origin
  if (origin !== undefined) {
    const rawOrigin = Array.isArray(origin) ? origin[0] : origin
    const rawHost = Array.isArray(req.headers?.host) ? req.headers.host[0] : req.headers?.host
    if (!rawHost) {
      sendEmpty(res, 403)
      return false
    }
    try {
      if (new URL(rawOrigin).host !== rawHost) {
        sendEmpty(res, 403)
        return false
      }
    } catch {
      sendEmpty(res, 403)
      return false
    }
  }
  return true
}

export class BodyParseError extends Error {
  constructor(message, code, statusCode) {
    super(message)
    this.name = 'BodyParseError'
    this.code = code
    this.statusCode = statusCode
  }
}

export function readJsonBody(req, maxBytes = 16 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0
    let settled = false
    const chunks = []
    const fail = (err) => {
      if (settled) return
      settled = true
      reject(err)
    }
    req.on('data', (chunk) => {
      if (settled) return
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      total += buf.length
      if (total > maxBytes) {
        req.destroy?.()
        fail(new BodyParseError('request body too large', 'BODY_TOO_LARGE', 413))
        return
      }
      chunks.push(buf)
    })
    req.on('end', () => {
      if (settled) return
      settled = true
      const raw = Buffer.concat(chunks).toString('utf8').trim()
      if (!raw) {
        resolve({})
        return
      }
      try {
        const parsed = JSON.parse(raw)
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          reject(new BodyParseError('request body must be a JSON object', 'INVALID_JSON', 400))
          return
        }
        resolve(parsed)
      } catch {
        reject(new BodyParseError('invalid JSON request body', 'INVALID_JSON', 400))
      }
    })
    req.on('error', (err) => {
      fail(new BodyParseError(err?.message || 'stream error', 'INVALID_BODY', 400))
    })
  })
}
