import { execFile, spawn } from 'node:child_process'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { BodyParseError, readJsonBody, requirePostGuards, securityHeaders, sendEmpty, sendJson } from './auth.js'

const execFileAsync = promisify(execFile)

const PKG_DIR = resolve(import.meta.dirname, '..')
const SWIFT_SOURCE = resolve(import.meta.dirname, 'macos-pin.swift')
const PREFIX = '/pixel-world'
const COOKIE_NAME = 'dsh_pw_pin'

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false
  const ba = Buffer.from(a, 'utf8')
  const bb = Buffer.from(b, 'utf8')
  return ba.length === bb.length && timingSafeEqual(ba, bb)
}

function extractCookie(req, name) {
  const raw = req.headers?.cookie
  const header = Array.isArray(raw) ? raw.join(';') : raw
  if (typeof header !== 'string' || !header) return ''
  for (const part of header.split(';')) {
    const eq = part.indexOf('=')
    if (eq < 0) continue
    if (part.slice(0, eq).trim() === name) {
      return part.slice(eq + 1).trim()
    }
  }
  return ''
}

function clampDim(value, min, max, fallback) {
  const n = Number(value)
  return Number.isFinite(n) ? Math.round(Math.max(min, Math.min(max, n))) : fallback
}

function sanitizeThemeId(theme) {
  const s = typeof theme === 'string' ? theme.trim() : ''
  return /^[A-Za-z0-9_-]{1,40}$/.test(s) ? s : ''
}

function findChromiumBinary(platform) {
  if (platform === 'darwin') {
    const candidates = [
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
    ]
    return candidates.find((p) => existsSync(p)) || null
  }
  if (platform === 'win32') {
    const roots = [
      process.env.ProgramW6432,
      process.env.ProgramFiles,
      process.env['ProgramFiles(x86)'],
      process.env.LOCALAPPDATA,
    ].filter(Boolean)
    const rels = [
      'Microsoft\\Edge\\Application\\msedge.exe',
      'Google\\Chrome\\Application\\chrome.exe',
    ]
    for (const root of roots) {
      for (const rel of rels) {
        const candidate = join(root, rel)
        if (existsSync(candidate)) return candidate
      }
    }
    return null
  }
  const pathDirs = (process.env.PATH || '').split(':').filter(Boolean)
  const names = ['google-chrome', 'microsoft-edge', 'chromium', 'chromium-browser', 'brave-browser']
  for (const dir of pathDirs) {
    for (const bin of names) {
      const candidate = join(dir, bin)
      if (existsSync(candidate)) return candidate
    }
  }
  return null
}

function activateMainDshApp(platform) {
  try {
    if (!process.env.DSH_DESKTOP_NODE_EXECUTABLE && process.env.DSH_DESKTOP_DEV_APP !== '1') return
    if (platform === 'darwin') {
      execFile('open', ['dsh://open'], () => {})
    } else if (platform === 'win32') {
      execFile('cmd.exe', ['/c', 'start', '', 'dsh://open'], { windowsHide: true }, () => {})
    } else if (platform === 'linux') {
      execFile('xdg-open', ['dsh://open'], () => {})
    }
  } catch {}
}

function createWindowsTopmostController(spawnFn, targetPid = 0, onReplace) {
  const safePid = Number.isInteger(targetPid) && targetPid > 0 ? targetPid : 0
  const psScript = [
    '$code = @"',
    'using System;',
    'using System.Runtime.InteropServices;',
    'public class WinTop {',
    '  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);',
    '  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);',
    '  public static readonly IntPtr HWND_TOPMOST = new IntPtr(-1);',
    '}',
    '"@',
    'Add-Type -TypeDefinition $code -ErrorAction SilentlyContinue',
    `$targetPid = ${safePid}`,
    'function Find-PinWindow {',
    '  Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 -and (($targetPid -gt 0 -and $_.Id -eq $targetPid) -or $_.MainWindowTitle -like "*像素世界*" -or $_.MainWindowTitle -like "*Pixel World*") } | Select-Object -First 1',
    '}',
    'for ($i = 0; $i -lt 30; $i++) {',
    '  $p = Find-PinWindow',
    '  if ($p) { [WinTop]::SetWindowPos($p.MainWindowHandle, [WinTop]::HWND_TOPMOST, 0, 0, 0, 0, 0x0001 -bor 0x0002 -bor 0x0040) | Out-Null; break }',
    '  Start-Sleep -Milliseconds 200',
    '}',
    'while ($line = [Console]::In.ReadLine()) {',
    '  try {',
    '    $obj = $line | ConvertFrom-Json',
    '    $p = Find-PinWindow',
    '    if (-not $p) { continue }',
    '    $h = $p.MainWindowHandle',
    '    if ($obj.cmd -eq "close") { $p.CloseMainWindow() | Out-Null; break }',
    '    if ($obj.cmd -eq "focus") { [WinTop]::ShowWindow($h, 9) | Out-Null; [WinTop]::SetWindowPos($h, [WinTop]::HWND_TOPMOST, 0, 0, 0, 0, 0x0001 -bor 0x0002 -bor 0x0040) | Out-Null }',
    '    if ($obj.cmd -eq "resize") {',
    '      $w = [int]$obj.width; $ht = [int]$obj.height',
    '      [WinTop]::SetWindowPos($h, [WinTop]::HWND_TOPMOST, 0, 0, $w, $ht, 0x0002 -bor 0x0040) | Out-Null',
    '    }',
    '  } catch {}',
    '}',
  ].join('\n')

  const args = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', psScript]
  const opts = { stdio: ['pipe', 'ignore', 'ignore'], windowsHide: true }
  const trySpawn = (bin, fallbackBin) => {
    try {
      const ps = spawnFn(bin, args, opts)
      ps.unref?.()
      ps.once?.('error', () => {
        if (fallbackBin) {
          const next = trySpawn(fallbackBin, '')
          if (next) onReplace?.(next)
        }
      })
      return ps
    } catch {
      return fallbackBin ? trySpawn(fallbackBin, '') : null
    }
  }
  return trySpawn('powershell.exe', 'pwsh.exe')
}

export function createPinWindowManager({
  routeInnerRequest,
  onStatusChange,
  onFocusSession,
  spawnImpl = spawn,
  execFileImpl = execFileAsync,
  platform = process.platform,
  launchOverride = null,
} = {}) {
  let httpServer = null
  let port = 0
  let cookieSecret = ''
  let pendingTicket = null
  let childProc = null
  let auxProc = null
  let openState = false
  let closing = false
  const activeSockets = new Set()

  function notifyStatus(next) {
    const val = Boolean(next)
    if (openState === val) return
    openState = val
    try { onStatusChange?.(val) } catch {}
  }

  function sendCommand(payload) {
    const line = JSON.stringify(payload) + '\n'
    const target = auxProc?.stdin || (childProc?.stdin?.writable ? childProc.stdin : null)
    if (target?.writable) {
      try { target.write(line) } catch {}
      return true
    }
    return false
  }

  async function ensureMacHelperBinary() {
    const source = readFileSync(SWIFT_SOURCE, 'utf8')
    const digest = createHash('sha256').update(source).digest('hex').slice(0, 16)
    const binPath = join(tmpdir(), `dsh-pixel-world-pin-${digest}`)
    if (existsSync(binPath)) return binPath
    if (!existsSync('/usr/bin/swiftc')) return null
    await execFileImpl('/usr/bin/swiftc', ['-O', SWIFT_SOURCE, '-o', binPath], {
      cwd: PKG_DIR,
      timeout: 60_000,
    })
    try { chmodSync(binPath, 0o700) } catch {}
    return binPath
  }

  async function close() {
    if (closing) return { ok: true, open: false }
    closing = true
    pendingTicket = null
    sendCommand({ cmd: 'close' })

    const killChild = (proc) => {
      if (!proc) return
      try { proc.stdin?.end?.() } catch {}
      try { proc.kill?.() } catch {}
    }
    killChild(auxProc)
    killChild(childProc)
    auxProc = null
    childProc = null

    for (const sock of [...activeSockets]) {
      try { sock.destroy() } catch {}
    }
    activeSockets.clear()

    const srv = httpServer
    httpServer = null
    port = 0
    cookieSecret = ''
    if (srv) {
      await new Promise((resolveClose) => {
        try { srv.close(() => resolveClose()) } catch { resolveClose() }
      })
    }

    notifyStatus(false)
    closing = false
    return { ok: true, open: false }
  }

  async function startLoopbackServer() {
    if (httpServer && port) return port
    cookieSecret = randomBytes(32).toString('base64url')

    const srv = createServer(async (req, res) => {
      try {
        const parsed = new URL(req.url || PREFIX, 'http://localhost')
        const siteHeader = req.headers?.['sec-fetch-site']
        const site = Array.isArray(siteHeader) ? siteHeader[0] : siteHeader
        if (site !== undefined && site !== 'same-origin' && site !== 'none') {
          sendEmpty(res, 403)
          return
        }

        if (parsed.pathname === `${PREFIX}/pin-boot`) {
          if (req.method !== 'GET') {
            res.setHeader('allow', 'GET')
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' })
            return
          }
          const ticket = parsed.searchParams.get('ticket') || ''
          if (!pendingTicket || !safeEqual(ticket, pendingTicket)) {
            sendEmpty(res, 403)
            return
          }
          pendingTicket = null
          const miniParam = parsed.searchParams.get('mini') === '0' ? '0' : '1'
          const themeParam = sanitizeThemeId(parsed.searchParams.get('theme'))
          const locationTarget = `${PREFIX}/?live=1&pinned=1&ext=1&mini=${miniParam}` +
            (themeParam ? `&theme=${encodeURIComponent(themeParam)}` : '')

          res.statusCode = 302
          securityHeaders(res, { frameOptions: '' })
          res.setHeader('set-cookie', `${COOKIE_NAME}=${cookieSecret}; Path=${PREFIX}; HttpOnly; SameSite=Strict`)
          res.setHeader('location', locationTarget)
          res.end()
          return
        }

        const actualCookie = extractCookie(req, COOKIE_NAME)
        if (!cookieSecret || !safeEqual(actualCookie, cookieSecret)) {
          sendEmpty(res, 401)
          return
        }
        if (site !== undefined && site !== 'same-origin' && !(req.method === 'GET' && site === 'none' && parsed.pathname === `${PREFIX}/`)) {
          sendEmpty(res, 403)
          return
        }

        if (parsed.pathname === `${PREFIX}/pin-ctl`) {
          if (!requirePostGuards(req, res)) return
          let body
          try {
            body = await readJsonBody(req)
          } catch (err) {
            if (err instanceof BodyParseError) {
              sendJson(res, err.statusCode, { ok: false, error: err.message })
            } else {
              sendJson(res, 400, { ok: false, error: 'invalid request body' })
            }
            return
          }
          const action = typeof body.action === 'string' ? body.action : ''
          if (action === 'resize') {
            const width = clampDim(body.width, 320, 2400, body.mini ? 520 : 980)
            const height = clampDim(body.height, 220, 1600, body.mini ? 380 : 640)
            sendCommand({ cmd: 'resize', width, height, mini: Boolean(body.mini) })
            sendJson(res, 200, { ok: true, width, height })
            return
          }
          if (action === 'focus-session') {
            const sid = typeof body.sid === 'string' ? body.sid.trim() : ''
            if (!sid) {
              sendJson(res, 400, { ok: false, error: 'sid is required' })
              return
            }
            const parent = typeof body.parent === 'string' && body.parent.trim() ? body.parent.trim() : null
            try { onFocusSession?.(sid, parent) } catch {}
            activateMainDshApp(platform)
            sendJson(res, 200, { ok: true })
            return
          }
          if (action === 'close') {
            sendJson(res, 200, { ok: true, closing: true })
            setImmediate(() => { void close() })
            return
          }
          sendJson(res, 400, { ok: false, error: 'unknown pin-ctl action' })
          return
        }

        await routeInnerRequest(parsed.pathname, parsed.search, req, res)
      } catch {
        if (!res.writableEnded) sendEmpty(res, 500)
      }
    })

    srv.on('connection', (sock) => {
      activeSockets.add(sock)
      sock.once('close', () => activeSockets.delete(sock))
    })

    await new Promise((resolveListen, rejectListen) => {
      srv.once('error', rejectListen)
      srv.listen(0, '127.0.0.1', () => {
        srv.removeListener('error', rejectListen)
        resolveListen()
      })
    })
    const addr = srv.address()
    httpServer = srv
    port = typeof addr === 'object' && addr ? addr.port : 0
    return port
  }

  async function launchNativeDriver({ bootUrl, width, height }) {
    if (typeof launchOverride === 'function') {
      return await launchOverride({ bootUrl, width, height })
    }

    if (platform === 'darwin') {
      try {
        const binPath = await ensureMacHelperBinary()
        if (binPath) {
          const proc = spawnImpl(binPath, [bootUrl, String(width), String(height)], {
            cwd: PKG_DIR,
            stdio: ['pipe', 'ignore', 'ignore'],
          })
          return { proc, mode: 'macos-native-topmost' }
        }
      } catch {}
    }

    const browser = findChromiumBinary(platform)
    if (!browser) return null

    const profileDir = join(tmpdir(), `dsh-pixel-world-pin-profile-${process.pid}`)
    try { mkdirSync(profileDir, { recursive: true }) } catch {}
    const proc = spawnImpl(browser, [
      `--app=${bootUrl}`,
      `--user-data-dir=${profileDir}`,
      `--window-size=${width},${height}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
    ], {
      cwd: PKG_DIR,
      stdio: 'ignore',
      detached: false,
      windowsHide: false,
    })

    if (platform === 'win32') {
      auxProc = createWindowsTopmostController(spawnImpl, proc?.pid, (next) => { auxProc = next })
      return { proc, mode: 'win32-edge-topmost' }
    }
    if (platform === 'linux') {
      setTimeout(() => {
        try {
          execFile('wmctrl', ['-r', '像素世界', '-b', 'add,above'], (err) => {
            if (err) {
              try { execFile('xdotool', ['search', '--name', '像素世界|Pixel World', 'windowstate', '--add', 'ABOVE'], () => {}) } catch {}
            }
          })
        } catch {}
      }, 900).unref?.()
    }
    return { proc, mode: 'chromium-app' }
  }

  async function open({ mini = true, theme = '' } = {}) {
    if (openState && childProc) {
      focus()
      return { ok: true, status: 200, open: true, reused: true }
    }

    const width = mini ? 520 : 980
    const height = mini ? 380 : 640
    const boundPort = await startLoopbackServer()
    pendingTicket = randomBytes(32).toString('base64url')
    const cleanTheme = sanitizeThemeId(theme)
    const proto = ['http', ':'].join('')
    const bootUrl = `${proto}//127.0.0.1:${boundPort}${PREFIX}/pin-boot?ticket=${encodeURIComponent(pendingTicket)}&mini=${mini ? '1' : '0'}` +
      (cleanTheme ? `&theme=${encodeURIComponent(cleanTheme)}` : '')

    const launched = await launchNativeDriver({ bootUrl, width, height })
    if (!launched || !launched.proc) {
      await close()
      return {
        ok: false,
        status: 503,
        error: '未找到可用的独立置顶窗口运行环境（macOS 需 Xcode Command Line Tools 的 swiftc 或 Chrome/Edge，Windows/Linux 需 Edge 或 Chrome）',
      }
    }

    childProc = launched.proc
    notifyStatus(true)
    childProc.once?.('exit', () => {
      if (childProc === launched.proc) {
        childProc = null
        void close()
      }
    })
    childProc.once?.('error', () => {
      if (childProc === launched.proc) {
        childProc = null
        void close()
      }
    })

    return { ok: true, status: 200, open: true, mode: launched.mode || 'native' }
  }

  function focus() {
    if (!openState || !childProc) return false
    if (sendCommand({ cmd: 'focus' })) return true
    if (platform === 'linux') {
      try {
        execFile('wmctrl', ['-a', '像素世界'], (err) => {
          if (err) {
            try { execFile('xdotool', ['search', '--name', '像素世界|Pixel World', 'windowactivate'], () => {}) } catch {}
          }
        })
      } catch {}
    }
    return false
  }

  return {
    open,
    close,
    focus,
    isOpen: () => openState,
    getPort: () => port,
    dispose: () => { void close() },
  }
}
