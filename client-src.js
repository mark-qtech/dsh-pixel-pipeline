export function pixelWorld(require) {
  const React = require('react')
  const h = React.createElement

  const NS = 'pixelWorld'
  const PANEL_ID = 'pixel-world'
  const OVERLAY_ID = 'pixel-world-float'
  const ENTRY_PATH = '/pixel-world/?live=1'
  const STORAGE_KEY = 'dsh_pixel_world_float'
  const LOCALES = {
    zh: {
      title: '像素世界',
      iframeTitle: '像素世界 — DeepSeek Harness 会话实时动画',
      floatHint: '按住拖动 · 迷你/展开皆可任意移位',
      expand: '🗖 展开',
      mini: '🗕 迷你',
      pip: '📌 桌面置顶',
      dock: '⤢ 停靠',
      close: '✕',
      floatingNow: '🪟 像素世界正在悬浮挂窗中运行（可在任意会话上方自由拖动与缩放）',
      dockBack: '⤢ 停靠回主面板',
    },
    en: {
      title: 'Pixel World',
      iframeTitle: 'Pixel World — Live DeepSeek Harness Session World',
      floatHint: 'Drag anywhere · Movable in mini & expanded modes',
      expand: '🗖 Expand',
      mini: '🗕 Mini',
      pip: '📌 Always on Top',
      dock: '⤢ Dock',
      close: '✕',
      floatingNow: '🪟 Pixel World is running in the floating window (draggable & resizable over any conversation)',
      dockBack: '⤢ Dock back to panel',
    },
  }

  function resolvePanelUrl(querySuffix) {
    const raw = ENTRY_PATH + (querySuffix || '')
    try {
      return new URL(raw, window.location.origin).toString()
    } catch {
      return raw
    }
  }

  function clampNum(v, min, max, fallback) {
    return typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback
  }

  function loadFloatPrefs() {
    const base = {
      open: false,
      mini: true,
      x: null,
      y: null,
      miniW: 480,
      miniH: 320,
      expW: 920,
      expH: 580,
    }
    try {
      if (typeof localStorage === 'undefined') return base
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return base
      const parsed = JSON.parse(raw)
      if (!parsed || typeof parsed !== 'object') return base
      return {
        open: false,
        mini: typeof parsed.mini === 'boolean' ? parsed.mini : true,
        x: typeof parsed.x === 'number' && Number.isFinite(parsed.x) ? parsed.x : null,
        y: typeof parsed.y === 'number' && Number.isFinite(parsed.y) ? parsed.y : null,
        miniW: clampNum(parsed.miniW, 320, 1600, 480),
        miniH: clampNum(parsed.miniH, 220, 1200, 320),
        expW: clampNum(parsed.expW, 480, 2400, 920),
        expH: clampNum(parsed.expH, 320, 1600, 580),
      }
    } catch {
      return base
    }
  }

  function saveFloatPrefs(st) {
    try {
      if (typeof localStorage === 'undefined') return
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        mini: st.mini,
        x: st.x,
        y: st.y,
        miniW: st.miniW,
        miniH: st.miniH,
        expW: st.expW,
        expH: st.expH,
      }))
    } catch {}
  }

  function computeRect(st) {
    const vw = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 1280
    const vh = (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : 800
    const rawW = st.mini ? st.miniW : st.expW
    const rawH = st.mini ? st.miniH : st.expH
    const w = Math.round(Math.max(320, Math.min(Math.max(320, vw - 16), rawW)))
    const hVal = Math.round(Math.max(220, Math.min(Math.max(220, vh - 16), rawH)))
    const defX = Math.max(12, vw - w - 20)
    const defY = 52
    const rawX = typeof st.x === 'number' && Number.isFinite(st.x) ? st.x : defX
    const rawY = typeof st.y === 'number' && Number.isFinite(st.y) ? st.y : defY
    const x = Math.round(Math.max(8, Math.min(Math.max(8, vw - w - 8), rawX)))
    const y = Math.round(Math.max(8, Math.min(Math.max(8, vh - 38), rawY)))
    return { x, y, w, h: hVal, vw, vh }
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

    let floatState = loadFloatPrefs()
    let floatVersion = 0
    const subscribers = new Set()
    const panelWinRef = { current: null }
    const floatWinRef = { current: null }

    function setFloatState(patch) {
      const nextPatch = typeof patch === 'function' ? patch(floatState) : patch
      if (!nextPatch || typeof nextPatch !== 'object') return
      floatState = { ...floatState, ...nextPatch }
      floatVersion += 1
      saveFloatPrefs(floatState)
      subscribers.forEach((fn) => { try { fn(floatVersion) } catch {} })
    }

    function useFloatState() {
      const [ver, setVer] = React.useState(floatVersion)
      React.useEffect(() => {
        const notify = (v) => setVer(v)
        subscribers.add(notify)
        if (ver !== floatVersion) setVer(floatVersion)
        return () => { subscribers.delete(notify) }
      }, [])
      return floatState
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

    // Plugin-level message bridge: stays mounted across main panel, floating overlay, and PiP windows
    function onWindowMessage(event) {
      let expectedOrigin = ''
      try {
        expectedOrigin = window.location.origin
      } catch {}
      if (expectedOrigin && event.origin !== expectedOrigin) return

      const knownWins = [panelWinRef.current, floatWinRef.current].filter(Boolean)
      const data = event.data
      if (!data || typeof data !== 'object' || typeof data.type !== 'string') return
      if (!data.type.startsWith('pixel-world/')) return
      if (!event.source) return
      if (knownWins.length > 0 && !knownWins.includes(event.source) && data.fromChild !== true && event.origin !== expectedOrigin) return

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
      } else if (data.type === 'pixel-world/float-request') {
        const nextOpen = data.open !== false
        const patch = { open: nextOpen }
        if (typeof data.mini === 'boolean') patch.mini = data.mini
        setFloatState(patch)
        if (nextOpen) {
          selectPanel(null)
        } else {
          selectPanel(PANEL_ID)
        }
      } else if (data.type === 'pixel-world/mini-changed') {
        if (typeof data.mini === 'boolean') {
          setFloatState({ mini: data.mini })
        }
      }
    }

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      ctx.effect(() => {
        window.addEventListener('message', onWindowMessage)
        return () => {
          if (typeof window.removeEventListener === 'function') {
            window.removeEventListener('message', onWindowMessage)
          }
        }
      }, 'pixel-world: message-bridge')
    }

    function PixelWorldPanel() {
      const st = useFloatState()
      const iframeRef = React.useRef(null)

      React.useEffect(() => {
        panelWinRef.current = (!st.open && iframeRef.current?.contentWindow) ? iframeRef.current.contentWindow : null
        return () => {
          panelWinRef.current = null
        }
      }, [st.open])

      if (st.open) {
        return h('div', {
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
            maxWidth: '440px',
            padding: '20px 24px',
            background: '#161c2c',
            border: '2px solid #2b3552',
            borderRadius: '8px',
          },
        }, [
          h('div', { key: 'msg', style: { marginBottom: '12px', fontSize: '13px', lineHeight: 1.55 } }, t('floatingNow')),
          h('button', {
            key: 'dock',
            type: 'button',
            onClick: () => setFloatState({ open: false }),
            style: {
              background: '#ffcc4d',
              color: '#121212',
              fontWeight: 700,
              border: '0',
              padding: '6px 14px',
              cursor: 'pointer',
              borderRadius: '4px',
              fontSize: '12px',
            },
          }, t('dockBack')),
        ]))
      }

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

    function PixelWorldFloatingOverlay() {
      const st = useFloatState()
      const floatIframeRef = React.useRef(null)
      const initialSrcRef = React.useRef('')
      const dragRef = React.useRef(null)
      const [dragging, setDragging] = React.useState(false)
      const [, setViewportTick] = React.useState(0)

      React.useEffect(() => {
        floatWinRef.current = (st.open && floatIframeRef.current?.contentWindow) ? floatIframeRef.current.contentWindow : null
        return () => {
          floatWinRef.current = null
        }
      }, [st.open])

      React.useEffect(() => {
        if (!st.open || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return undefined
        const onResize = () => setViewportTick((n) => n + 1)
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
      }, [st.open])

      React.useEffect(() => {
        if (!dragging || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return undefined
        function onMove(e) {
          const d = dragRef.current
          if (!d) return
          const vw = window.innerWidth || 1280
          const vh = window.innerHeight || 800
          if (d.kind === 'move') {
            const nextX = Math.round(Math.max(8, Math.min(Math.max(8, vw - d.w - 8), d.origX + (e.clientX - d.startX))))
            const nextY = Math.round(Math.max(8, Math.min(Math.max(8, vh - 38), d.origY + (e.clientY - d.startY))))
            setFloatState({ x: nextX, y: nextY })
          } else if (d.kind === 'resize') {
            const minW = d.mini ? 320 : 520
            const minH = d.mini ? 220 : 340
            const nextW = Math.round(Math.max(minW, Math.min(Math.max(minW, vw - d.origX - 8), d.origW + (e.clientX - d.startX))))
            const nextH = Math.round(Math.max(minH, Math.min(Math.max(minH, vh - d.origY - 8), d.origH + (e.clientY - d.startY))))
            setFloatState(d.mini ? { miniW: nextW, miniH: nextH } : { expW: nextW, expH: nextH })
          }
        }
        function onUp() {
          dragRef.current = null
          setDragging(false)
        }
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
        window.addEventListener('pointercancel', onUp)
        return () => {
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onUp)
          window.removeEventListener('pointercancel', onUp)
        }
      }, [dragging])

      if (!st.open) {
        initialSrcRef.current = ''
        return null
      }
      if (!initialSrcRef.current) {
        initialSrcRef.current = resolvePanelUrl('&floating=1&mini=' + (st.mini ? '1' : '0'))
      }

      const rect = computeRect(st)
      const headBtnStyle = {
        background: '#1f2840',
        color: '#ece7da',
        border: '1px solid #2b3552',
        borderRadius: '3px',
        padding: '2px 7px',
        fontSize: '11px',
        lineHeight: 1.3,
        cursor: 'pointer',
        whiteSpace: 'nowrap',
      }

      function startDrag(kind, e) {
        if (e.button != null && e.button !== 0) return
        e.preventDefault?.()
        e.stopPropagation?.()
        try { e.currentTarget?.setPointerCapture?.(e.pointerId) } catch {}
        dragRef.current = {
          kind,
          mini: st.mini,
          startX: e.clientX,
          startY: e.clientY,
          origX: rect.x,
          origY: rect.y,
          origW: rect.w,
          origH: rect.h,
          w: rect.w,
          h: rect.h,
        }
        setDragging(true)
      }

      function toggleMiniExpanded() {
        const nextMini = !st.mini
        setFloatState({ mini: nextMini })
        const win = floatIframeRef.current?.contentWindow
        try {
          if (win?.PixelWorldApp?.setMini) {
            win.PixelWorldApp.setMini(nextMini, false)
          } else if (win?.postMessage) {
            let targetOrigin = '*'
            try { if (window.location?.origin) targetOrigin = window.location.origin } catch {}
            win.postMessage({ type: 'pixel-world/set-mini', mini: nextMini }, targetOrigin)
          }
        } catch {}
      }

      function openDesktopPip() {
        const win = floatIframeRef.current?.contentWindow
        try {
          if (win?.PixelWorldApp?.toggleDesktopPip) {
            win.PixelWorldApp.toggleDesktopPip()
          } else if (win?.postMessage) {
            let targetOrigin = '*'
            try { if (window.location?.origin) targetOrigin = window.location.origin } catch {}
            win.postMessage({ type: 'pixel-world/pip-request' }, targetOrigin)
          }
        } catch {}
      }

      return h('div', {
        'data-pixel-world-float': st.mini ? 'mini' : 'expanded',
        style: {
          position: 'fixed',
          left: rect.x + 'px',
          top: rect.y + 'px',
          width: rect.w + 'px',
          height: rect.h + 'px',
          zIndex: 90,
          pointerEvents: 'auto',
          display: 'flex',
          flexDirection: 'column',
          background: '#0d111c',
          border: '2px solid #ffcc4d',
          borderRadius: '6px',
          boxShadow: '0 14px 38px rgba(0, 0, 0, 0.72), 0 0 0 1px #000',
          overflow: 'hidden',
        },
      }, [
        h('div', {
          key: 'bar',
          onPointerDown: (e) => startDrag('move', e),
          onDoubleClick: toggleMiniExpanded,
          style: {
            height: '30px',
            flex: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            padding: '0 8px',
            background: '#161c2c',
            borderBottom: '1px solid #2b3552',
            color: '#ece7da',
            fontSize: '12px',
            cursor: dragging ? 'grabbing' : 'grab',
            userSelect: 'none',
            touchAction: 'none',
          },
        }, [
          h('div', {
            key: 'title',
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              minWidth: 0,
              overflow: 'hidden',
              whiteSpace: 'nowrap',
            },
          }, [
            h('span', { key: 'name', style: { fontWeight: 700, color: '#ffcc4d' } }, '⠿ ' + t('title')),
            rect.w >= 560
              ? h('span', { key: 'hint', style: { fontSize: '11px', color: '#8e97ad', overflow: 'hidden', textOverflow: 'ellipsis' } }, t('floatHint'))
              : null,
          ]),
          h('div', {
            key: 'actions',
            onPointerDown: (e) => e.stopPropagation?.(),
            style: { display: 'flex', alignItems: 'center', gap: '4px', flex: 'none' },
          }, [
            h('button', {
              key: 'size',
              type: 'button',
              onClick: toggleMiniExpanded,
              style: { ...headBtnStyle, background: st.mini ? '#2b3552' : '#ffcc4d', color: st.mini ? '#ece7da' : '#121212', fontWeight: st.mini ? 400 : 700 },
            }, st.mini ? t('expand') : t('mini')),
            h('button', {
              key: 'pip',
              type: 'button',
              onClick: openDesktopPip,
              style: headBtnStyle,
            }, t('pip')),
            h('button', {
              key: 'dock',
              type: 'button',
              onClick: () => { setFloatState({ open: false }); selectPanel(PANEL_ID) },
              style: headBtnStyle,
            }, t('dock')),
            h('button', {
              key: 'close',
              type: 'button',
              onClick: () => setFloatState({ open: false }),
              style: headBtnStyle,
            }, t('close')),
          ]),
        ]),
        h('iframe', {
          key: 'frame',
          ref: floatIframeRef,
          src: initialSrcRef.current,
          title: t('iframeTitle'),
          style: {
            border: '0',
            display: 'block',
            width: '100%',
            flex: '1 1 auto',
            minHeight: 0,
            background: '#0d111c',
            pointerEvents: dragging ? 'none' : 'auto',
          },
        }),
        h('div', {
          key: 'grip',
          title: '拖动缩放大小',
          onPointerDown: (e) => startDrag('resize', e),
          style: {
            position: 'absolute',
            right: '0',
            bottom: '0',
            width: '16px',
            height: '16px',
            cursor: 'nwse-resize',
            zIndex: 5,
            touchAction: 'none',
            background: 'linear-gradient(135deg, transparent 50%, #ffcc4d 50%, #ffcc4d 62%, transparent 62%, transparent 76%, #ffcc4d 76%)',
            opacity: 0.85,
          },
        }),
      ])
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
    ctx.slots.inject('shell.overlay', () =>
      ctx.slots.register(
        { name: 'shell.overlay', id: OVERLAY_ID, order: 40 },
        PixelWorldFloatingOverlay,
      ),
    )
  }

  return {
    inject: ['slots', 'sessions', 'locale'],
    apply,
  }
}
