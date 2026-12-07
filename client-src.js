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
    },
    en: {
      title: 'Pixel World',
      iframeTitle: 'Pixel World — Live DeepSeek Harness Session World',
    },
  }

  function resolvePanelUrl() {
    try {
      return new URL(ENTRY_PATH, window.location.origin).toString()
    } catch {
      return ENTRY_PATH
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
    const hasLocale = Boolean(
      ctx?.locale &&
      typeof ctx.locale.register === 'function' &&
      typeof ctx.locale.bind === 'function',
    )
    if (hasLocale) {
      ctx.effect(() => ctx.locale.register(NS, LOCALES), 'pixel-world: locale')
    }
    const t = hasLocale
      ? ctx.locale.bind(NS)
      : (key) => LOCALES.zh[key] || key

    function PixelWorldPanel() {
      const iframeRef = React.useRef(null)

      React.useEffect(() => {
        function onMessage(event) {
          let expectedOrigin = ''
          try {
            expectedOrigin = window.location.origin
          } catch {}
          if (expectedOrigin && event.origin !== expectedOrigin) return
          const win = iframeRef.current?.contentWindow
          if (win && event.source !== win) return

          const data = event.data
          if (!data || typeof data !== 'object') return

          if (data.type === 'pixel-world/focus-session') {
            const sid = typeof data.sid === 'string' ? data.sid.trim() : ''
            if (!sid) return
            const sessions = (() => {
              try { return ctx.get?.('sessions') ?? ctx.sessions } catch { return ctx.sessions }
            })()
            const uiWorkspace = (() => {
              try { return ctx.get?.('uiWorkspace') } catch { return undefined }
            })()
            const layout = (() => {
              try { return ctx.get?.('layout') } catch { return undefined }
            })()

            let target = sid
            try {
              const subAddr = typeof sessions?.subagentAddress === 'function'
                ? sessions.subagentAddress(sid)
                : undefined
              if (subAddr) {
                target = subAddr
              } else if (typeof data.parent === 'string' && data.parent.trim()) {
                target = { parentSessionId: data.parent.trim(), id: sid }
              }
            } catch {}

            if (typeof uiWorkspace?.openSession === 'function') {
              try {
                uiWorkspace.openSession(target)
              } catch {
                try { uiWorkspace.openSession(sid) } catch {}
              }
            }
            if (typeof layout?.selectPanel === 'function') {
              try { layout.selectPanel(null) } catch {}
            }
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
          }
        }

        window.addEventListener('message', onMessage)
        return () => window.removeEventListener('message', onMessage)
      }, [])

      return h('iframe', {
        ref: iframeRef,
        src: resolvePanelUrl(),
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

  return {
    inject: ['slots', 'sessions', 'locale'],
    apply,
  }
}
