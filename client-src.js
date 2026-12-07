export function pixelWorld(require) {
  const React = require('react')
  const h = React.createElement

  const NS = 'pixelWorld'
  const PANEL_ID = 'pixel-world'
  const ENTRY_PATH = '/pixel-world/?live=1'
  const LOCALES = {
    zh: {
      title: '像素世界',
      iframeTitle: '像素世界 — DeepSeek Harness 会话实时动画',
      pinnedNotice: '📌 像素世界已在外部置顶窗口打开（支持在置顶窗内切换迷你/完整视图，并拖到任意屏幕与其他应用上方）',
      focusPinned: '🔍 聚焦置顶窗',
      unpinPanel: '📌 取消置顶并收回面板',
    },
    en: {
      title: 'Pixel World',
      iframeTitle: 'Pixel World — Live DeepSeek Harness Session World',
      pinnedNotice: '📌 Pixel World is open in an Always-on-Top external window (toggle Mini / Full views and drag across monitors)',
      focusPinned: '🔍 Focus Pinned Window',
      unpinPanel: '📌 Unpin & Dock Back',
    },
  }

  function resolvePanelUrl(isEn = false) {
    const path = isEn ? `${ENTRY_PATH}&lang=en` : ENTRY_PATH
    try {
      return new URL(path, window.location.origin).toString()
    } catch {
      return path
    }
  }

  function PixelWorldIcon(props) {
    const size = props && typeof props.size === 'number' ? props.size : 18
    return h('svg', {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      'aria-hidden': 'true',
      focusable: 'false',
    }, [
      h('rect', { key: 'bg', x: 2.5, y: 2.5, width: 19, height: 19, rx: 4, stroke: 'currentColor', strokeWidth: 1.7 }),
      h('rect', { key: 'hat', x: 8, y: 6.5, width: 8, height: 2.5, fill: '#ffcc4d' }),
      h('rect', { key: 'head', x: 8.5, y: 9, width: 7, height: 4.5, fill: 'currentColor' }),
      h('rect', { key: 'e1', x: 10, y: 10.5, width: 1.3, height: 1.3, fill: '#ffcc4d' }),
      h('rect', { key: 'e2', x: 12.7, y: 10.5, width: 1.3, height: 1.3, fill: '#ffcc4d' }),
      h('rect', { key: 'body', x: 7.5, y: 14, width: 9, height: 4, fill: 'currentColor', opacity: 0.85 }),
      h('rect', { key: 'cat', x: 16.5, y: 15.5, width: 2.5, height: 2.5, fill: '#ff77a8' }),
    ])
  }

  function apply(ctx) {
    const runEffect = typeof ctx?.effect === 'function' ? ctx.effect.bind(ctx) : (fn) => { try { fn() } catch {} }
    const hasLocale = Boolean(
      ctx?.locale &&
      typeof ctx.locale.register === 'function' &&
      typeof ctx.locale.bind === 'function',
    )
    if (hasLocale) {
      runEffect(() => ctx.locale.register(NS, LOCALES), 'pixel-world: locale')
    }
    const t = hasLocale
      ? ctx.locale.bind(NS)
      : (key) => LOCALES.zh[key] || key

    let pinnedOpen = false
    let pinVersion = 0
    const subscribers = new Set()
    const panelWinRef = { current: null }

    function setPinnedOpen(next) {
      const val = Boolean(next)
      if (pinnedOpen === val) return
      pinnedOpen = val
      pinVersion += 1
      subscribers.forEach((fn) => { try { fn(pinVersion) } catch {} })
    }

    function usePinnedOpen() {
      const [ver, setVer] = React.useState(pinVersion)
      React.useEffect(() => {
        const notify = (v) => setVer(v)
        subscribers.add(notify)
        if (ver !== pinVersion) setVer(pinVersion)
        return () => { subscribers.delete(notify) }
      }, [])
      return pinnedOpen
    }

    function selectPanel(id) {
      try {
        const layout = ctx.get?.('layout')
        if (typeof layout?.selectPanel === 'function') layout.selectPanel(id)
      } catch {}
    }

    function focusSession(sid, parent) {
      const sessions = (() => {
        try { return ctx.get?.('sessions') ?? ctx.sessions } catch { return ctx.sessions }
      })()
      const uiWorkspace = (() => {
        try { return ctx.get?.('uiWorkspace') } catch { return undefined }
      })()

      let target = sid
      try {
        const subAddr = typeof sessions?.subagentAddress === 'function'
          ? sessions.subagentAddress(sid)
          : undefined
        if (subAddr) {
          target = subAddr
        } else if (typeof parent === 'string' && parent.trim()) {
          target = { parentSessionId: parent.trim(), id: sid }
        }
      } catch {}

      if (typeof uiWorkspace?.openSession === 'function') {
        try {
          uiWorkspace.openSession(target)
        } catch {
          try { uiWorkspace.openSession(sid) } catch {}
        }
      }
      selectPanel(null)
    }

    function postPinAction(action) {
      try {
        if (typeof fetch !== 'function') return Promise.resolve(null)
        return fetch('/pixel-world/pin', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-dsh-pixel-world': '1',
          },
          body: JSON.stringify({ action }),
        }).catch(() => null)
      } catch {
        return Promise.resolve(null)
      }
    }

    function onWindowMessage(event) {
      let expectedOrigin = ''
      try {
        expectedOrigin = window.location.origin
      } catch {}
      if (expectedOrigin && event.origin !== expectedOrigin) return
      if (!event.source) return

      const data = event.data
      if (!data || typeof data !== 'object' || typeof data.type !== 'string') return
      if (!data.type.startsWith('pixel-world/')) return

      if (data.type === 'pixel-world/focus-session') {
        const sid = typeof data.sid === 'string' ? data.sid.trim() : ''
        if (!sid) return
        focusSession(sid, data.parent)
      } else if (data.type === 'pixel-world/steer-session') {
        if (data.viaHttp === true) return
        const sid = typeof data.sid === 'string' ? data.sid.trim() : ''
        const text = typeof data.text === 'string' ? data.text.trim() : ''
        if (!sid || !text) return
        try {
          fetch('/pixel-world/steer', {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'x-dsh-pixel-world': '1',
            },
            body: JSON.stringify({
              sid,
              text,
              mode: data.mode === 'followup' ? 'followup' : 'steer',
            }),
          }).catch(() => {})
        } catch {}
      } else if (data.type === 'pixel-world/ds-theme-prompt') {
        const reqId = typeof data.reqId === 'string' ? data.reqId : ''
        const prompt = typeof data.prompt === 'string' ? data.prompt.trim() : ''
        if (!prompt) return
        const replyOrigin = expectedOrigin || '*'
        const replySource = event.source
        const sessions = (() => {
          try { return ctx.get?.('sessions') ?? ctx.sessions } catch { return ctx.sessions }
        })()
        if (!sessions || typeof sessions.create !== 'function' || typeof sessions.using !== 'function') {
          try {
            replySource.postMessage({ type: 'pixel-world/ds-theme-error', reqId, fallback: true, error: '当前宿主不支持直发 DS 会话' }, replyOrigin)
          } catch {}
          return
        }
        void (async () => {
          let sid = typeof data.sessionId === 'string' && data.sessionId.trim() ? data.sessionId.trim() : ''
          const isNew = !sid
          try {
            if (!sid) sid = await sessions.create()
            try {
              replySource.postMessage({ type: 'pixel-world/ds-theme-sid', reqId, sid }, replyOrigin)
            } catch {}
            await sessions.using(sid, { source: 'controllerOperation' }, async (ref) => {
              const binding = await ref.ready
              const sess = binding?.session
              if (!sess || typeof sess.prompt !== 'function') throw new Error('DS 会话未就绪')
              if (isNew && data.title && typeof sess.rename === 'function') {
                try { await sess.rename(String(data.title).slice(0, 48)) } catch {}
              }
              const res = await sess.prompt([{ type: 'text', text: prompt }], 'queue')
              if (res && res.ok === false) {
                throw new Error(res.error?.message || 'DS 拒绝接收提示词')
              }
            })
            try {
              replySource.postMessage({ type: 'pixel-world/ds-theme-started', reqId, sid }, replyOrigin)
            } catch {}
            if (data.openChat) focusSession(sid, null)
          } catch (err) {
            try {
              replySource.postMessage({
                type: 'pixel-world/ds-theme-error',
                reqId,
                fallback: true,
                error: err?.message || String(err),
              }, replyOrigin)
            } catch {}
          }
        })()
      } else if (data.type === 'pixel-world/pin-local') {
        const nextOpen = Boolean(data.open)
        setPinnedOpen(nextOpen)
        if (nextOpen) {
          selectPanel(null)
          try {
            const win = window.__DSH_PIXEL_WORLD_PIP__
            if (win && typeof win.addEventListener === 'function') {
              const onChildMsg = (ev) => {
                if (expectedOrigin && ev.origin !== expectedOrigin) return
                const cd = ev.data
                if (!cd || typeof cd !== 'object') return
                if (cd.type === 'pixel-world/mini-changed') {
                  const w = Number(cd.width) || (cd.mini ? 520 : 980)
                  const hVal = Number(cd.height) || (cd.mini ? 380 : 640)
                  try { win.resizeTo?.(w, hVal) } catch {}
                } else if (cd.type === 'pixel-world/focus-session') {
                  const sid = typeof cd.sid === 'string' ? cd.sid.trim() : ''
                  if (sid) focusSession(sid, cd.parent)
                  try { window.focus?.() } catch {}
                }
              }
              win.addEventListener('message', onChildMsg)
              win.addEventListener('pagehide', () => {
                try { win.removeEventListener('message', onChildMsg) } catch {}
                if (window.__DSH_PIXEL_WORLD_PIP__ === win) window.__DSH_PIXEL_WORLD_PIP__ = null
                setPinnedOpen(false)
              }, { once: true })
            }
            if (win && typeof win.closed === 'boolean' && typeof setInterval === 'function') {
              const poll = setInterval(() => {
                if (!win || win.closed) {
                  clearInterval(poll)
                  if (window.__DSH_PIXEL_WORLD_PIP__ === win) window.__DSH_PIXEL_WORLD_PIP__ = null
                  setPinnedOpen(false)
                }
              }, 700)
            }
          } catch {}
        }
      }
    }

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      runEffect(() => {
        window.addEventListener('message', onWindowMessage)
        return () => {
          if (typeof window.removeEventListener === 'function') {
            window.removeEventListener('message', onWindowMessage)
          }
        }
      }, 'pixel-world: message-bridge')
    }

    if (typeof EventSource === 'function') {
      runEffect(() => {
        let es = null
        try {
          es = new EventSource('/pixel-world/events?bridge=1')
          es.onmessage = (msg) => {
            try {
              const ev = JSON.parse(msg.data)
              if (!ev || typeof ev !== 'object') return
              if (ev.kind === 'dsh/pin-status') {
                const nextOpen = Boolean(ev.data?.open)
                setPinnedOpen(nextOpen)
                if (nextOpen) selectPanel(null)
              } else if (ev.kind === 'dsh/focus-session') {
                const sid = typeof ev.data?.sid === 'string' ? ev.data.sid.trim() : ''
                if (sid) focusSession(sid, ev.data?.parent)
              }
            } catch {}
          }
        } catch {}
        return () => {
          try { es?.close?.() } catch {}
        }
      }, 'pixel-world: bridge-sse')
    }

    function PixelWorldPanel() {
      const isPinned = usePinnedOpen()
      const iframeRef = React.useRef(null)

      React.useEffect(() => {
        panelWinRef.current = (!isPinned && iframeRef.current?.contentWindow) ? iframeRef.current.contentWindow : null
        return () => {
          panelWinRef.current = null
        }
      }, [isPinned])

      if (isPinned) {
        return h('div', {
          'data-pixel-world-pinned-card': '1',
          style: {
            display: 'grid',
            placeItems: 'center',
            width: '100%',
            height: '100%',
            background: '#0d111c',
            color: '#ece7da',
            padding: '24px',
            boxSizing: 'border-box',
          },
        }, h('div', {
          style: {
            textAlign: 'center',
            maxWidth: '460px',
            padding: '22px 26px',
            background: '#161c2c',
            border: '2px solid #ffcc4d',
            borderRadius: '8px',
            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.45)',
          },
        }, [
          h('div', {
            key: 'msg',
            style: { marginBottom: '16px', fontSize: '13px', lineHeight: 1.6 },
          }, t('pinnedNotice')),
          h('div', {
            key: 'btns',
            style: { display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' },
          }, [
            h('button', {
              key: 'focus',
              type: 'button',
              onClick: () => {
                try {
                  if (typeof window !== 'undefined' && window.__DSH_PIXEL_WORLD_PIP__) {
                    window.__DSH_PIXEL_WORLD_PIP__.focus?.()
                  }
                } catch {}
                void postPinAction('focus')
              },
              style: {
                background: '#2b3552',
                color: '#ece7da',
                border: '1px solid #485880',
                padding: '7px 14px',
                cursor: 'pointer',
                borderRadius: '4px',
                fontSize: '12px',
              },
            }, t('focusPinned')),
            h('button', {
              key: 'unpin',
              type: 'button',
              onClick: () => {
                try {
                  if (typeof window !== 'undefined' && window.__DSH_PIXEL_WORLD_PIP__) {
                    window.__DSH_PIXEL_WORLD_PIP__.close?.()
                    window.__DSH_PIXEL_WORLD_PIP__ = null
                  }
                } catch {}
                void postPinAction('close')
                setPinnedOpen(false)
              },
              style: {
                background: '#ffcc4d',
                color: '#121212',
                fontWeight: 700,
                border: '0',
                padding: '7px 14px',
                cursor: 'pointer',
                borderRadius: '4px',
                fontSize: '12px',
              },
            }, t('unpinPanel')),
          ]),
        ]))
      }

      return h('iframe', {
        ref: iframeRef,
        src: resolvePanelUrl(t('title') === 'Pixel World'),
        title: t('iframeTitle'),
        style: {
          border: '0',
          display: 'block',
          width: '100%',
          height: '100%',
          background: '#0d111c',
        },
      })
    }

    if (typeof ctx?.slots?.inject === 'function' && typeof ctx?.slots?.register === 'function') {
      ctx.slots.inject('main', () =>
        ctx.slots.register(
          { name: 'main', key: PANEL_ID, locale: NS },
          PixelWorldPanel,
        ),
      )
      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          { name: 'sidebar.panellist', id: PANEL_ID, order: 22, locale: NS, label: () => t('title') },
          PixelWorldIcon,
        ),
      )
    }
  }

  return {
    inject: ['slots', 'sessions', 'locale'],
    apply,
  }
}
