import { randomUUID } from 'node:crypto'
import {
  mapToolName,
  safeSummary,
  summarizeToolTarget,
  summarizeUserMessage,
} from './sanitize.js'
import { extractJsonObject, sanitizeThemePack, sanitizeThemePatch } from './theme-schema.js'

const STREAM_THROTTLE_MS = 350
const STALL_WATCH_MS = 2000
const DEFAULT_CONTEXT_WINDOW = 128_000
const HYDRATE_TAIL_LIMIT = 40

function getService(ctx, name) {
  try {
    const svc = ctx?.get?.(name)
    if (svc !== undefined) return svc
  } catch {}
  return ctx?.[name]
}

function safe(fn, fallback = undefined) {
  try {
    return fn()
  } catch {
    return fallback
  }
}

export function createRuntimeAdapter(ctx, { stallThresholdMs = 20_000 } = {}) {
  const trackedSessions = new Map() // sid -> state
  const activeSubagentRuns = new Map() // childSid -> parentSid
  const disposedSids = new Set()
  const themeSessionIds = new Set() // sids known to be Pixel World theme creation sessions
  const pendingApprovals = new Map() // sid -> { id, resolve, cleanup }
  const pendingQuestions = new Map() // sid -> { questionId, question, options, resolve, cleanup }
  const sseSubscribers = new Set() // fn(eventObj)
  const disposers = []
  let lastModelRoute = null

  const getStallThresholdMs = () => {
    const v = typeof stallThresholdMs === 'function' ? stallThresholdMs() : stallThresholdMs
    return Number.isFinite(v) && v >= 5000 ? v : 20_000
  }

  function broadcast(ev) {
    for (const fn of [...sseSubscribers]) {
      try {
        fn(ev)
      } catch {}
    }
  }

  function ensureRecord(sid, parent = null) {
    let s = trackedSessions.get(sid)
    if (!s) {
      s = {
        sid,
        parent: parent || activeSubagentRuns.get(sid) || null,
        task: parent ? '执行子任务' : '等待任务',
        status: parent ? 'running' : 'idle',
        stage: parent ? 4 : 7,
        turn: 0,
        step: 0,
        tokens: 0,
        ctxPct: parent ? 16 : 22,
        contextWindow: DEFAULT_CONTEXT_WINDOW,
        tool: '',
        toolTarget: '',
        toolsUsed: {},
        waitingFor: null,
        questionOpts: null,
        stalled: false,
        stallSec: 0,
        activity: parent ? '🤖 启动中' : '☕ 待机',
        activeToolCallId: null,
        activeToolStartAt: 0,
        activeToolName: '',
        activeToolTarget: '',
        stalledEmitted: false,
        lastStreamEmitAt: 0,
        pendingStreamTokens: 0,
        compacting: false,
      }
      trackedSessions.set(sid, s)
    } else if (parent && !s.parent) {
      s.parent = parent
    }
    return s
  }

  function clearActiveTool(s) {
    s.activeToolCallId = null
    s.activeToolStartAt = 0
    s.activeToolName = ''
    s.activeToolTarget = ''
    s.stalled = false
    s.stallSec = 0
    s.stalledEmitted = false
  }

  function resolveAgent(sid) {
    const agents = getService(ctx, 'agents')
    if (!agents || typeof agents.get !== 'function') return null
    return safe(() => agents.get(sid), null) || null
  }

  function updateContextPct(s, inputTokens) {
    if (!Number.isFinite(inputTokens) || inputTokens <= 0) return
    const win = s.contextWindow > 0 ? s.contextWindow : DEFAULT_CONTEXT_WINDOW
    s.ctxPct = Math.max(5, Math.min(98, Math.round((inputTokens / win) * 100)))
  }

  function countToolCalls(message) {
    const content = message?.content
    if (!Array.isArray(content)) return 0
    let n = 0
    for (const block of content) {
      if (block && block.type === 'tool-call') n++
    }
    return n
  }

  function applySessionEventToRecord(s, event, { emit = true, time = Date.now() } = {}) {
    if (!event || typeof event !== 'object') return
    const type = event.type
    const d = event.data && typeof event.data === 'object' ? event.data : {}
    const sid = s.sid
    const parent = s.parent

    if (type !== 'session/end-seed' && type !== 'request/context' && type !== 'request/header') {
      s.stalled = false
      s.stallSec = 0
    }

    switch (type) {
      case 'session/end-seed':
        return

      case 'session/title': {
        const title = safeSummary(d.title, 40)
        if (title) {
          s.task = title
          if (emit) broadcast({ sid, parent, kind: 'session/title', data: { title }, t: time })
        }
        return
      }

      case 'agent/inbox/spliced': {
        const inserted = Array.isArray(d.inserted) ? d.inserted : []
        if (inserted.length > 0) {
          const msgSummary = summarizeUserMessage(inserted[0])
          if (msgSummary) s.task = msgSummary
          s.status = 'running'
          s.stage = 0
          s.tool = ''
          s.waitingFor = null
          s.questionOpts = null
          s.activity = `💬 ${s.task}`
          if (emit) {
            broadcast({
              sid,
              parent,
              kind: 'agent/inbox/spliced',
              data: { task: s.task, summary: s.task },
              t: time,
            })
          }
        }
        return
      }

      case 'user/message': {
        const rawUser = (() => {
          const c = d.message?.content ?? d.content ?? d.text
          if (typeof c === 'string') return c
          if (Array.isArray(c)) return c.filter(b => b && b.type === 'text' && typeof b.text === 'string').map(b => b.text).join('\n')
          return ''
        })()
        if (rawUser && (rawUser.includes('dsh-pixel-world-theme@1') || rawUser.includes('pixelWorldPatch'))) {
          themeSessionIds.add(sid)
        }
        const msgSummary = summarizeUserMessage(d)
        if (msgSummary && (s.task === '等待任务' || s.task === '执行子任务')) {
          s.task = msgSummary
          if (emit) broadcast({ sid, parent, kind: 'session/title', data: { title: msgSummary }, t: time })
        }
        return
      }

      case 'turn/start': {
        s.turn = Number.isFinite(d.turn) ? d.turn : (s.turn + 1)
        s.step = 0
        s.status = 'running'
        s.stage = 1
        s.waitingFor = null
        s.questionOpts = null
        clearActiveTool(s)
        s.activity = `🛂 预处理 · 第${s.turn}轮`
        if (emit) {
          broadcast({
            sid,
            parent,
            kind: 'turn/start',
            data: { turn: s.turn, summary: `开启第 ${s.turn} 轮` },
            t: time,
          })
        }
        return
      }

      case 'request/header': {
        const cfg = d.header?.config
        if (cfg?.provider && cfg?.model) {
          lastModelRoute = { provider: String(cfg.provider), model: String(cfg.model) }
        }
        s.stage = 2
        if (emit) {
          broadcast({
            sid,
            parent,
            kind: 'request/header',
            data: { summary: safeSummary(String(d.reason || 'step'), 32) },
            t: time,
          })
        }
        return
      }

      case 'request/context': {
        if (Number.isFinite(d.contextWindow) && d.contextWindow > 0) {
          s.contextWindow = d.contextWindow
        }
        if (d.provider && d.model) {
          lastModelRoute = { provider: String(d.provider), model: String(d.model) }
        }
        return
      }

      case 'compaction/start': {
        s.compacting = true
        s.stage = 2
        s.activity = '🗜 压缩上下文中'
        if (emit) {
          broadcast({
            sid,
            parent,
            kind: 'compaction/start',
            data: { turn: d.turn ?? s.turn, summary: '上下文超限，启动压缩' },
            t: time,
          })
        }
        return
      }

      case 'compaction/summary': {
        const saved = Number(d.shadowedTokenCount) || 0
        if (emit) {
          broadcast({
            sid,
            parent,
            kind: 'compaction/summary',
            data: {
              savedTokens: saved,
              summary: saved > 0 ? `压缩摘要完成（-${(saved / 1000).toFixed(1)}k tok）` : '压缩摘要完成',
            },
            t: time,
          })
        }
        return
      }

      case 'compaction/end': {
        s.compacting = false
        s.ctxPct = Math.min(s.ctxPct, 28)
        s.activity = d.error ? '⚠ 压缩未完成' : '✨ 浓缩完成！'
        if (emit) {
          broadcast({
            sid,
            parent,
            kind: 'compaction/end',
            data: { turn: d.turn ?? s.turn, summary: d.error ? safeSummary(d.error, 40) : '压缩完成' },
            t: time,
          })
        }
        return
      }

      case 'llm/retry':
      case 'llm/retry-started': {
        s.stage = 3
        s.activity = '⚡ 模型限流重试'
        if (emit) {
          broadcast({
            sid,
            parent,
            kind: 'llm/retry',
            data: { summary: safeSummary(d.error?.message || d.reason || '限流/重试中', 48) },
            t: time,
          })
        }
        return
      }

      case 'assistant/message': {
        const msg = d.message
        const toolCalls = countToolCalls(msg)
        const usage = d.usage
        const addTokens = Number(usage?.outputTokens) || 0
        if (addTokens > 0) s.tokens += addTokens
        if (Number.isFinite(usage?.inputTokens)) updateContextPct(s, usage.inputTokens)
        else s.ctxPct = Math.min(96, s.ctxPct + 2)
        s.step = Number.isFinite(d.step) ? d.step : s.step
        s.stage = toolCalls > 0 ? 3 : 5
        s.activity = toolCalls > 0 ? `💡 调 ${toolCalls} 个工具` : '🖨 排版最终回复'
        if (emit) {
          broadcast({
            sid,
            parent,
            kind: 'assistant/message',
            data: {
              turn: d.turn ?? s.turn,
              step: s.step,
              toolCalls,
              tokens: addTokens,
              ctxPct: s.ctxPct,
              summary: toolCalls > 0 ? `调用 ${toolCalls} 个工具` : '输出最终答复',
            },
            t: time,
          })
          // 若用户自己的 DS 回复了像素世界主题包或补丁，自动校验脱敏并实时推送到画布
          const content = msg?.content
          const replyText = typeof content === 'string'
            ? content
            : (Array.isArray(content)
              ? content.filter(b => b && b.type === 'text' && typeof b.text === 'string').map(b => b.text).join('\n')
              : '')
          const hasMarker = Boolean(replyText && (replyText.includes('dsh-pixel-world-theme@1') || replyText.includes('dsh-pixel-theme@1') || replyText.includes('pixelWorldPatch')))
          if (replyText && (hasMarker || (themeSessionIds.has(sid) && replyText.includes('{')))) {
            const rawObj = extractJsonObject(replyText)
            if (rawObj) {
              const isFullTheme = rawObj.format === 'dsh-pixel-world-theme@1' || rawObj.format === 'dsh-pixel-theme@1' || Array.isArray(rawObj.rooms)
              if (rawObj.pixelWorldPatch === true || (!isFullTheme && themeSessionIds.has(sid))) {
                const patch = sanitizeThemePatch(rawObj)
                if (patch) {
                  themeSessionIds.add(sid)
                  broadcast({
                    sid,
                    parent,
                    kind: 'dsh/theme-ready',
                    data: { sid, isPatch: true, mode: typeof patch.mode === 'string' ? patch.mode : 'refine', patch },
                    t: time,
                  })
                }
              } else if (isFullTheme) {
                const res = sanitizeThemePack(rawObj)
                if (res.ok) {
                  themeSessionIds.add(sid)
                  broadcast({
                    sid,
                    parent,
                    kind: 'dsh/theme-ready',
                    data: { sid, isPatch: false, pack: res.pack, warnings: res.errors },
                    t: time,
                  })
                }
              }
            }
          }
        }
        return
      }

      case 'tool/call': {
        const rawName = String(d.name || 'tool')
        const mapped = mapToolName(rawName)
        const target = summarizeToolTarget(rawName, d.arguments ?? d.args ?? d.input)
        s.stage = 4
        s.tool = mapped
        s.toolTarget = target
        s.toolsUsed[mapped] = (s.toolsUsed[mapped] || 0) + 1
        s.ctxPct = Math.min(96, s.ctxPct + 3)
        s.activity = `🔧 ${mapped}${target ? ' ' + target : ''}`
        if (mapped !== 'subagent' && rawName !== 'ask_user_question') {
          s.activeToolCallId = d.callId || null
          s.activeToolStartAt = Date.now()
          s.activeToolName = mapped
          s.activeToolTarget = target
          s.stalledEmitted = false
        } else {
          clearActiveTool(s)
        }
        if (emit) {
          broadcast({
            sid,
            parent,
            kind: 'tool/call',
            data: {
              turn: d.turn ?? s.turn,
              step: d.step ?? s.step,
              name: mapped,
              rawName: safeSummary(rawName, 24),
              target,
              summary: `${mapped}${target ? ' ' + target : ''}`,
            },
            t: time,
          })
        }
        return
      }

      case 'tool/result': {
        const msg = d.message
        const rawName = String(msg?.toolName || s.tool || 'tool')
        const mapped = mapToolName(rawName)
        const target = s.activeToolTarget || s.toolTarget || mapped
        const isError = Boolean(msg?.isError)
        clearActiveTool(s)
        s.stage = 4
        s.activity = isError ? `⚠ ${target} 异常` : `✓ ${target} 完成`
        if (emit) {
          broadcast({
            sid,
            parent,
            kind: 'tool/result',
            data: {
              turn: d.turn ?? s.turn,
              step: d.step ?? s.step,
              name: mapped,
              target,
              isError,
              summary: isError ? `${target} ✗` : `${target} ✓`,
            },
            t: time,
          })
        }
        return
      }

      case 'todo/write': {
        const todos = Array.isArray(d.todos) ? d.todos : []
        const done = todos.filter(x => x?.status === 'completed').length
        const summary = todos.length ? `${done}/${todos.length} 项待办` : '更新待办'
        s.tool = 'todo.write'
        s.activity = `📋 ${summary}`
        if (emit) {
          broadcast({
            sid,
            parent,
            kind: 'todo/write',
            data: { total: todos.length, completed: done, summary },
            t: time,
          })
        }
        return
      }

      case 'approval/asked': {
        const toolName = mapToolName(d.toolName || 'tool')
        const target = safeSummary(d.reason || toolName, 44) || toolName
        s.waitingFor = 'approval'
        s.questionOpts = null
        s.stage = 4
        clearActiveTool(s)
        s.activity = `✋ 等批示: ${target}`
        if (emit) {
          broadcast({
            sid,
            parent,
            kind: 'approval/wait',
            data: { id: d.id, target, summary: `等待批准：${target}` },
            t: time,
          })
        }
        return
      }

      case 'approval/decided': {
        s.waitingFor = null
        const outcome = String(d.outcome || 'allowed-once')
        s.activity = outcome === 'allowed-once' ? '🫡 已批准' : '✋ 已拒绝'
        if (emit) {
          broadcast({
            sid,
            parent,
            kind: 'approval/resolved',
            data: { id: d.id, outcome, summary: `审批结果：${outcome}` },
            t: time,
          })
        }
        return
      }

      case 'turn/end': {
        s.waitingFor = null
        s.questionOpts = null
        clearActiveTool(s)
        s.stage = 6
        const rawKind = d.reason?.kind || 'completed'
        const normKind = rawKind === 'completed' ? 'completed' : rawKind === 'blocked' ? 'blocked' : 'aborted'
        s.activity = normKind === 'completed' ? '💾 写入档案' : '🛑 本轮中断'
        if (emit) {
          broadcast({
            sid,
            parent,
            kind: 'turn/end',
            data: {
              turn: d.turn ?? s.turn,
              reason: { kind: normKind },
              summary: normKind === 'completed' ? '本轮完成' : `轮次结束 (${normKind})`,
            },
            t: time,
          })
        }
        return
      }

      default:
        return
    }
  }

  function hydrateSession(session) {
    if (!session || typeof session !== 'object') return
    const sid = String(session.id || '')
    if (!sid || disposedSids.has(sid)) return
    const isSub = session.header?.origin === 'subagent'
    const parent = session.header?.parentSession ? String(session.header.parentSession) : null
    const agent = resolveAgent(sid)
    const isRunning = agent?.status === 'running' || activeSubagentRuns.has(sid)
    if (isSub && !isRunning) return

    const alreadyTracked = trackedSessions.has(sid)
    const s = ensureRecord(sid, isSub ? parent : null)
    s.status = isRunning ? 'running' : s.status

    const projections = getService(ctx, 'sessionProjections')
    if (projections && typeof projections.snapshot === 'function') {
      const vals = safe(() => projections.snapshot(session, ['title', 'sessionStats', 'modelSelection'])?.values, null)
      if (vals) {
        if (typeof vals.title === 'string' && vals.title.trim()) {
          s.task = safeSummary(vals.title, 40)
        }
        if (vals.sessionStats && typeof vals.sessionStats === 'object') {
          if (Number.isFinite(vals.sessionStats.turns) && vals.sessionStats.turns > s.turn) {
            s.turn = vals.sessionStats.turns
          }
          if (Number.isFinite(vals.sessionStats.decodeTokens) && vals.sessionStats.decodeTokens > s.tokens) {
            s.tokens = Math.round(vals.sessionStats.decodeTokens)
          }
        }
        const sel = vals.modelSelection?.lastUsed ?? vals.modelSelection?.next
        if (sel?.provider && sel?.model) {
          lastModelRoute = { provider: String(sel.provider), model: String(sel.model) }
        }
      }
    }

    if (!alreadyTracked && typeof session.snapshotEvents === 'function') {
      const seqEnd = Number(session.seq) || 0
      const startFrom = Math.max(Number(session.inheritedEventCount) || 0, seqEnd - HYDRATE_TAIL_LIMIT)
      const tail = safe(() => session.snapshotEvents(startFrom, seqEnd), null)
      if (Array.isArray(tail)) {
        for (const ev of tail) applySessionEventToRecord(s, ev, { emit: false, time: ev?.time || Date.now() })
      }
    }

    if (pendingApprovals.has(sid)) {
      s.waitingFor = 'approval'
      s.stage = 4
    } else if (pendingQuestions.has(sid)) {
      const q = pendingQuestions.get(sid)
      s.waitingFor = 'question'
      s.questionOpts = q.options
      s.stage = 4
    } else if (!isRunning && !s.parent) {
      s.status = 'idle'
      s.stage = 7
      s.activity = '☕ 待机'
    }
  }

  function hydrateFromHost() {
    const sessionsSvc = getService(ctx, 'sessions')
    const list = safe(() => sessionsSvc?.list?.(), null)
    const listedIds = new Set()
    if (Array.isArray(list)) {
      for (const session of list) {
        const sid = String(session?.id || '')
        if (sid) listedIds.add(sid)
        hydrateSession(session)
      }
    }
    const agentsSvc = getService(ctx, 'agents')
    if (agentsSvc && typeof agentsSvc.list === 'function') {
      const agentList = safe(() => agentsSvc.list(), null)
      if (Array.isArray(agentList)) {
        for (const agent of agentList) {
          const sid = String(agent?.session?.id || agent?.id || '')
          if (!sid) continue
          if (agent?.session && (listedIds.has(sid) || agent.status === 'running')) {
            hydrateSession(agent.session)
          }
        }
      }
    }
  }

  function broadcastUiEvent(kind, data) {
    broadcast({
      sid: '—',
      parent: null,
      kind,
      data: data && typeof data === 'object' ? data : {},
      t: Date.now(),
    })
  }

  function buildSnapshotEvents({ bridgeOnly = false, pinOpen = false } = {}) {
    const now = Date.now()
    if (!bridgeOnly) hydrateFromHost()
    const events = [
      {
        sid: '—',
        parent: null,
        kind: 'dsh/hello',
        data: { live: true, sessions: trackedSessions.size, summary: '已接入真实 DSH 运行时' },
        t: now,
      },
      {
        sid: '—',
        parent: null,
        kind: 'dsh/pin-status',
        data: { open: Boolean(pinOpen) },
        t: now,
      },
    ]
    if (bridgeOnly) return events
    const all = [...trackedSessions.values()]
    const ordered = [
      ...all.filter(s => !s.parent),
      ...all.filter(s => !!s.parent),
    ]
    for (const s of ordered) {
      events.push({
        sid: s.sid,
        parent: s.parent,
        kind: 'session/snapshot',
        data: {
          task: s.task,
          status: s.status,
          stage: s.stage,
          turn: s.turn,
          step: s.step,
          tokens: s.tokens,
          ctxPct: s.ctxPct,
          tool: s.tool,
          toolTarget: s.toolTarget,
          toolsUsed: { ...s.toolsUsed },
          waitingFor: s.waitingFor,
          questionOpts: s.questionOpts,
          stalled: s.stalled,
          stallSec: s.stallSec,
          activity: s.activity,
        },
        t: now,
      })
    }
    return events
  }

  function subscribeSSE(sendFn) {
    sseSubscribers.add(sendFn)
    return () => { sseSubscribers.delete(sendFn) }
  }

  function registerCordisEvents() {
    if (typeof ctx?.on !== 'function') return
    const listen = (event, handler) => {
      const off = ctx.on(event, handler, { global: true })
      if (typeof off === 'function') disposers.push(off)
    }

    listen('session/created', (session) => {
      const sid = String(session?.id || '')
      if (!sid) return
      disposedSids.delete(sid)
      const isSub = session.header?.origin === 'subagent'
      const parent = session.header?.parentSession ? String(session.header.parentSession) : null
      if (isSub && !parent && !activeSubagentRuns.has(sid)) return
      const s = ensureRecord(sid, isSub ? parent : null)
      hydrateSession(session)
      broadcast({
        sid,
        parent: s.parent,
        kind: 'session/created',
        data: { task: s.task, summary: s.parent ? '子代理上线' : '新建会话' },
        t: Date.now(),
      })
    })

    listen('session/disposed', (session) => {
      const sid = String(session?.id || '')
      if (!sid) return
      disposedSids.add(sid)
      const existing = trackedSessions.get(sid)
      const parent = existing?.parent || (session.header?.parentSession ? String(session.header.parentSession) : null)
      pendingApprovals.get(sid)?.cleanup?.()
      pendingQuestions.get(sid)?.cleanup?.()
      trackedSessions.delete(sid)
      activeSubagentRuns.delete(sid)
      themeSessionIds.delete(sid)
      broadcast({ sid, parent, kind: 'session/disposed', data: { summary: '会话已关闭' }, t: Date.now() })
    })

    listen('session/flush', (session) => {
      const sid = String(session?.id || '')
      if (!sid) return
      const s = trackedSessions.get(sid)
      if (!s) return
      s.stage = 6
      s.activity = `💾 落盘 · ${(s.tokens / 1000).toFixed(1)}k`
      broadcast({ sid, parent: s.parent, kind: 'session/flush', data: { summary: '会话日志 & 记忆落盘' }, t: Date.now() })
    })

    listen('session/event', (session, event) => {
      const sid = String(session?.id || '')
      if (!sid || !event) return
      const firstLive = Number(session.firstLiveSeq) || 0
      if (Number.isFinite(event.seq) && event.seq < firstLive) return
      const isSub = session.header?.origin === 'subagent'
      const parent = session.header?.parentSession ? String(session.header.parentSession) : null
      const s = ensureRecord(sid, isSub ? parent : null)
      applySessionEventToRecord(s, event, { emit: true, time: event.time || Date.now() })
    })

    listen('agent/created', ({ agent }) => {
      const sid = String(agent?.session?.id || agent?.id || '')
      if (!sid) return
      const session = agent.session
      const isSub = session?.header?.origin === 'subagent'
      const parent = session?.header?.parentSession ? String(session.header.parentSession) : null
      const s = ensureRecord(sid, isSub ? parent : null)
      s.status = agent.status === 'running' ? 'running' : 'idle'
    })

    listen('agent/status', ({ agent, status }) => {
      const sid = String(agent?.session?.id || agent?.id || '')
      if (!sid) return
      const isSub = agent?.session?.header?.origin === 'subagent'
      const parent = agent?.session?.header?.parentSession ? String(agent.session.header.parentSession) : null
      const s = ensureRecord(sid, isSub ? parent : null)
      s.status = status === 'running' ? 'running' : 'idle'
      if (s.status === 'idle') {
        s.tool = ''
        s.waitingFor = null
        s.questionOpts = null
        clearActiveTool(s)
        s.stage = s.parent ? s.stage : 7
        s.activity = '☕ 待机'
      }
      broadcast({
        sid,
        parent: s.parent,
        kind: 'agent/status',
        data: { status: s.status, summary: s.status === 'idle' ? '进入待机' : '开始运行' },
        t: Date.now(),
      })
    })

    listen('agent/disposed', ({ agent }) => {
      const sid = String(agent?.session?.id || agent?.id || '')
      if (!sid) return
      const s = trackedSessions.get(sid)
      if (!s) return
      if (s.parent) {
        trackedSessions.delete(sid)
        activeSubagentRuns.delete(sid)
        broadcast({ sid, parent: s.parent, kind: 'agent/disposed', data: {}, t: Date.now() })
        return
      }
      const sessionStillOpen = safe(() => getService(ctx, 'sessions')?.get?.(sid), null)
      if (!sessionStillOpen) {
        trackedSessions.delete(sid)
        broadcast({ sid, parent: null, kind: 'session/disposed', data: {}, t: Date.now() })
      } else {
        s.status = 'idle'
        s.stage = 7
        clearActiveTool(s)
        broadcast({ sid, parent: null, kind: 'agent/status', data: { status: 'idle', summary: '进入待机' }, t: Date.now() })
      }
    })

    listen('agent/inbox/claimed', ({ agent, turn }) => {
      const sid = String(agent?.session?.id || agent?.id || '')
      const s = sid ? trackedSessions.get(sid) : null
      if (!s) return
      s.turn = Number.isFinite(turn) ? turn : s.turn
      s.status = 'running'
      s.stage = 1
      broadcast({
        sid,
        parent: s.parent,
        kind: 'agent/inbox/claimed',
        data: { turn: s.turn, summary: `认领任务 · 第${s.turn}轮` },
        t: Date.now(),
      })
    })

    listen('agent/inbox/discarded', ({ agent }) => {
      const sid = String(agent?.session?.id || agent?.id || '')
      const s = sid ? trackedSessions.get(sid) : null
      if (!s) return
      broadcast({
        sid,
        parent: s.parent,
        kind: 'agent/inbox/discarded',
        data: { summary: '丢弃待处理消息' },
        t: Date.now(),
      })
    })

    listen('agent/turn-stopping', ({ agent, turn }) => {
      const sid = String(agent?.session?.id || agent?.id || '')
      const s = sid ? trackedSessions.get(sid) : null
      if (!s) return
      s.stage = 5
      s.activity = '🖨 收束本轮回复'
      broadcast({
        sid,
        parent: s.parent,
        kind: 'agent/turn-stopping',
        data: { turn, summary: '准备结束本轮' },
        t: Date.now(),
      })
    })

    listen('agent/assistant-stream', ({ agent, frame }) => {
      const sid = String(agent?.session?.id || agent?.id || '')
      if (!sid || !frame) return
      const s = ensureRecord(sid, agent?.session?.header?.parentSession || null)
      if (frame.type !== 'chunk') return
      const chunk = frame.chunk
      let chars = 0
      if (chunk?.type === 'text-delta' || chunk?.type === 'reasoning-delta') chars = String(chunk.text || '').length
      else if (chunk?.type === 'tool-call-delta') chars = String(chunk.argumentsDelta || '').length
      const deltaTok = Math.max(1, Math.round(chars / 3.5))
      s.pendingStreamTokens += deltaTok
      const now = Date.now()
      if (now - s.lastStreamEmitAt >= STREAM_THROTTLE_MS) {
        const emitTok = s.pendingStreamTokens
        s.pendingStreamTokens = 0
        s.lastStreamEmitAt = now
        s.tokens += emitTok
        s.stage = 3
        s.activity = `🧠 生成中 +${emitTok}tok`
        broadcast({
          sid,
          parent: s.parent,
          kind: 'llm/stream',
          data: { tokens: emitTok, summary: `流式输出 +${emitTok}tok` },
          t: now,
        })
      }
    })

    listen('agent/error', ({ agent, turn, step, error }) => {
      const sid = String(agent?.session?.id || agent?.id || '')
      if (!sid) return
      const s = ensureRecord(sid, agent?.session?.header?.parentSession || null)
      const msg = safeSummary(error instanceof Error ? error.message : String(error || '请求错误'), 48)
      s.stage = 3
      s.activity = `❌ ${msg || '请求异常'}`
      broadcast({
        sid,
        parent: s.parent,
        kind: 'agent/request-error',
        data: { turn, step, summary: msg || '请求异常' },
        t: Date.now(),
      })
    })

    // Waterfall listeners MUST always delegate via next()
    listen('agent/pre-step', (payload, next) => {
      const agent = payload?.agent
      const sid = String(agent?.session?.id || agent?.id || '')
      if (sid) {
        const s = ensureRecord(sid, agent?.session?.header?.parentSession || null)
        s.turn = Number.isFinite(payload.turn) ? payload.turn : s.turn
        s.step = Number.isFinite(payload.step) ? payload.step : s.step
        s.stage = 2
        if (payload.modelSelection?.provider && payload.modelSelection?.model) {
          lastModelRoute = {
            provider: String(payload.modelSelection.provider),
            model: String(payload.modelSelection.model),
          }
        }
        broadcast({
          sid,
          parent: s.parent,
          kind: 'agent/pre-step',
          data: { turn: s.turn, step: s.step, summary: '组装上下文与工具' },
          t: Date.now(),
        })
      }
      return next()
    })

    listen('agent/request', (payload, next) => {
      const agent = payload?.agent
      const sid = String(agent?.session?.id || agent?.id || '')
      if (sid) {
        const s = ensureRecord(sid, agent?.session?.header?.parentSession || null)
        s.turn = Number.isFinite(payload.turn) ? payload.turn : s.turn
        s.step = Number.isFinite(payload.step) ? payload.step : s.step
        s.stage = 3
        s.tool = ''
        s.activity = `🧠 推理 · 步${s.step}`
        broadcast({
          sid,
          parent: s.parent,
          kind: 'agent/request',
          data: { turn: s.turn, step: s.step, summary: `第 ${s.step} 步推理` },
          t: Date.now(),
        })
      }
      return next()
    })

    listen('agent/request-error', (payload, next) => {
      const agent = payload?.agent
      const sid = String(agent?.session?.id || agent?.id || '')
      if (sid) {
        const s = ensureRecord(sid, agent?.session?.header?.parentSession || null)
        const code = safeSummary(payload?.failure?.code || payload?.failure?.message || 'REQUEST_ERROR', 40)
        s.stage = 3
        broadcast({
          sid,
          parent: s.parent,
          kind: 'agent/request-error',
          data: { turn: payload.turn, step: payload.step, summary: code },
          t: Date.now(),
        })
      }
      return next()
    })

    listen('approval/request', (req, next) => {
      const sid = String(req?.agent?.session?.id || req?.agent?.id || '')
      if (!sid) return next()
      const s = ensureRecord(sid, req?.agent?.session?.header?.parentSession || null)
      const target = safeSummary(req.reason || mapToolName(req.toolName || 'tool'), 44)
      s.waitingFor = 'approval'
      s.questionOpts = null
      s.stage = 4
      clearActiveTool(s)
      s.activity = `✋ 等批示: ${target}`
      broadcast({
        sid,
        parent: s.parent,
        kind: 'approval/wait',
        data: { id: req.callId || 'approval', target, summary: `等待批准：${target}` },
        t: Date.now(),
      })

      let settled = false
      let resolvePixel
      const pixelDecision = new Promise(resolve => { resolvePixel = resolve })
      const onAbort = () => cleanup('cancelled')
      const cleanup = (outcome) => {
        if (settled) return
        settled = true
        if (pendingApprovals.get(sid)?.id === entry.id) pendingApprovals.delete(sid)
        req.signal?.removeEventListener?.('abort', onAbort)
        if (s.waitingFor === 'approval') s.waitingFor = null
        resolvePixel(outcome)
      }
      const entry = {
        id: randomUUID(),
        resolve: (decision) => cleanup(decision),
        cleanup: () => cleanup('cancelled'),
      }
      pendingApprovals.set(sid, entry)
      if (req.signal?.aborted) {
        cleanup('cancelled')
      } else {
        req.signal?.addEventListener?.('abort', onAbort, { once: true })
      }

      const downstream = Promise.resolve().then(() => next()).then((outcome) => {
        if (outcome === 'unavailable' && sseSubscribers.size > 0 && !settled) {
          return pixelDecision
        }
        cleanup(outcome)
        return outcome
      })
      downstream.catch(() => {})
      return Promise.race([pixelDecision, downstream])
    })

    listen('user-questions/request', (req, next) => {
      const sid = String(req?.agent?.session?.id || req?.agent?.id || '')
      if (!sid) return next()
      const s = ensureRecord(sid, req?.agent?.session?.header?.parentSession || null)
      const firstQ = Array.isArray(req?.questions) ? req.questions[0] : null
      const qId = String(firstQ?.id || 'q0')
      const qText = safeSummary(firstQ?.question || '等你回答', 44)
      const opts = Array.isArray(firstQ?.options) && firstQ.options.length
        ? firstQ.options.slice(0, 4).map(o => safeSummary(o?.label || o, 20)).filter(Boolean)
        : ['继续', '跳过']

      s.waitingFor = 'question'
      s.questionOpts = opts
      s.stage = 4
      clearActiveTool(s)
      s.activity = `❓ ${qText}`
      broadcast({
        sid,
        parent: s.parent,
        kind: 'question/wait',
        data: { question: qText, options: opts, summary: `提问：${qText}` },
        t: Date.now(),
      })

      let settled = false
      let resolvePixel, rejectPixel
      const pixelPromise = new Promise((res, rej) => { resolvePixel = res; rejectPixel = rej })
      pixelPromise.catch(() => {})
      const onAbort = () => {
        if (settled) return
        settled = true
        if (pendingQuestions.get(sid)?.id === entry.id) pendingQuestions.delete(sid)
        if (s.waitingFor === 'question') { s.waitingFor = null; s.questionOpts = null }
        rejectPixel(new Error('question aborted'))
      }
      const cleanup = () => {
        if (settled) return
        settled = true
        if (pendingQuestions.get(sid)?.id === entry.id) pendingQuestions.delete(sid)
        req.signal?.removeEventListener?.('abort', onAbort)
        if (s.waitingFor === 'question') { s.waitingFor = null; s.questionOpts = null }
      }
      const entry = {
        id: randomUUID(),
        questionId: qId,
        question: qText,
        options: opts,
        resolve: (choice) => {
          if (settled) return
          cleanup()
          broadcast({
            sid,
            parent: s.parent,
            kind: 'question/answered',
            data: { choice: choice || opts[0], summary: `回答：${choice || opts[0]}` },
            t: Date.now(),
          })
          resolvePixel({ answers: [{ id: qId, selected: choice ? [choice] : [] }] })
        },
        cleanup: onAbort,
      }
      pendingQuestions.set(sid, entry)
      if (req.signal?.aborted) {
        onAbort()
      } else {
        req.signal?.addEventListener?.('abort', onAbort, { once: true })
      }

      const downstream = Promise.resolve().then(() => next()).then(
        (ans) => {
          if (!settled) {
            const picked = ans?.answers?.[0]?.selected?.[0] || ans?.answers?.[0]?.custom || '已回复'
            cleanup()
            broadcast({
              sid,
              parent: s.parent,
              kind: 'question/answered',
              data: { choice: safeSummary(String(picked), 20), summary: `已回答` },
              t: Date.now(),
            })
            resolvePixel(ans)
          }
          return ans
        },
        (err) => {
          if (sseSubscribers.size > 0 && !settled && !req.signal?.aborted) {
            return pixelPromise
          }
          cleanup()
          throw err
        },
      )
      downstream.catch(() => {})
      return Promise.race([pixelPromise, downstream])
    })

    listen('subagent/start', (info) => {
      if (!info?.id || !info?.parentSessionId) return
      const childId = String(info.id)
      const parentId = String(info.parentSessionId)
      activeSubagentRuns.set(childId, parentId)
      const par = ensureRecord(parentId)
      par.stage = 4
      par.tool = 'subagent'
      par.activity = '🤖 派子代理出动'
      const child = ensureRecord(childId, parentId)
      child.status = 'running'
      child.task = safeSummary(info.provider || '子代理任务', 32) || '子代理任务'
      broadcast({
        sid: parentId,
        parent: par.parent,
        kind: 'subagent/start',
        data: { child: childId, provider: safeSummary(info.provider || '', 24), summary: `派出子代理：${child.task}` },
        t: Date.now(),
      })
    })

    listen('subagent/end', (info) => {
      if (!info?.id || !info?.parentSessionId) return
      const childId = String(info.id)
      const parentId = String(info.parentSessionId)
      activeSubagentRuns.delete(childId)
      trackedSessions.delete(childId)
      const par = ensureRecord(parentId)
      par.activity = '📦 回收子代理成果'
      broadcast({
        sid: parentId,
        parent: par.parent,
        kind: 'subagent/end',
        data: {
          child: childId,
          stopReason: safeSummary(info.stopReason || 'completed', 20),
          summary: '回收子代理成果',
        },
        t: Date.now(),
      })
    })
  }

  registerCordisEvents()
  hydrateFromHost()

  const stallTimer = setInterval(() => {
    const now = Date.now()
    const threshold = getStallThresholdMs()
    for (const s of trackedSessions.values()) {
      if (s.status !== 'running' || s.waitingFor || !s.activeToolStartAt) continue
      const elapsed = now - s.activeToolStartAt
      if (elapsed >= threshold) {
        const sec = Math.round(elapsed / 1000)
        s.stalled = true
        s.stallSec = sec
        if (!s.stalledEmitted) {
          s.stalledEmitted = true
          const target = s.activeToolTarget || s.activeToolName || 'tool'
          s.activity = `⏱ 卡住 ${sec}s (${target})`
          broadcast({
            sid: s.sid,
            parent: s.parent,
            kind: 'agent/stalled',
            data: { target, sec, summary: `${target} 耗时 ${sec}s` },
            t: now,
          })
        }
      }
    }
  }, STALL_WATCH_MS)
  stallTimer.unref?.()

  function steerSession(sid, text, mode = 'steer') {
    const cleanSid = typeof sid === 'string' ? sid.trim() : ''
    const cleanText = typeof text === 'string' ? text.trim() : ''
    if (!cleanSid) return { ok: false, status: 400, error: 'sid is required' }
    if (!cleanText) return { ok: false, status: 400, error: 'text is required' }
    if (cleanText.length > 4000) return { ok: false, status: 400, error: 'text is too long' }

    const agent = resolveAgent(cleanSid)
    if (!agent) return { ok: false, status: 404, error: 'session not found or agent inactive' }

    const effectiveMode = mode === 'followup' ? 'followup' : 'steer'
    const msg = {
      id: randomUUID(),
      role: 'user',
      content: [{ type: 'text', text: cleanText }],
      source: { kind: 'user' },
      timestamp: Date.now(),
    }

    try {
      if (effectiveMode === 'followup' && typeof agent.followup === 'function') {
        agent.followup(msg)
      } else if (typeof agent.steer === 'function') {
        agent.steer(msg)
      } else {
        return { ok: false, status: 409, error: 'agent does not accept steering' }
      }
    } catch (err) {
      return { ok: false, status: 409, error: safeSummary(err?.message || 'steer failed', 64) }
    }
    return { ok: true, status: 200, mode: effectiveMode }
  }

  function cancelSession(sid) {
    const cleanSid = typeof sid === 'string' ? sid.trim() : ''
    if (!cleanSid) return { ok: false, status: 400, error: 'sid is required' }
    const agent = resolveAgent(cleanSid)
    if (!agent) return { ok: false, status: 404, error: 'session not found or agent inactive' }
    if (typeof agent.cancel !== 'function') return { ok: false, status: 409, error: 'agent cannot be cancelled' }
    try {
      agent.cancel({ kind: 'user' }, { keepInbox: true })
    } catch (err) {
      return { ok: false, status: 409, error: safeSummary(err?.message || 'cancel failed', 64) }
    }
    return { ok: true, status: 200 }
  }

  function resolveInteraction(sid, { kind, decision, choice } = {}) {
    const cleanSid = typeof sid === 'string' ? sid.trim() : ''
    if (!cleanSid) return { ok: false, status: 400, error: 'sid is required' }

    const approval = pendingApprovals.get(cleanSid)
    if ((kind === 'approval' || (!kind && approval)) && approval) {
      const outcome = decision === 'reject' ? 'rejected' : 'allowed-once'
      approval.resolve(outcome)
      return { ok: true, status: 200, kind: 'approval', outcome }
    }

    const question = pendingQuestions.get(cleanSid)
    if ((kind === 'question' || (!kind && question)) && question) {
      const picked = typeof choice === 'string' && choice.trim() ? choice.trim().slice(0, 120) : question.options[0]
      question.resolve(picked)
      return { ok: true, status: 200, kind: 'question', choice: picked }
    }

    const s = trackedSessions.get(cleanSid)
    if (kind === 'question' && choice) {
      return steerSession(cleanSid, String(choice), 'steer')
    }
    if (kind === 'stall' || s?.stalled) {
      if (s) clearActiveTool(s)
      if (decision === 'reject') return cancelSession(cleanSid)
      return { ok: true, status: 200, kind: 'stall', resumed: true }
    }
    if (decision === 'reject') {
      return cancelSession(cleanSid)
    }

    return { ok: false, status: 404, error: 'no pending interaction for session' }
  }

  function dispose() {
    clearInterval(stallTimer)
    for (const off of disposers.splice(0)) {
      try { off() } catch {}
    }
    for (const a of [...pendingApprovals.values()]) {
      try { a.cleanup() } catch {}
    }
    for (const q of [...pendingQuestions.values()]) {
      try { q.cleanup() } catch {}
    }
    pendingApprovals.clear()
    pendingQuestions.clear()
    sseSubscribers.clear()
  }

  return {
    trackedSessions,
    hydrateFromHost,
    buildSnapshotEvents,
    broadcastUiEvent,
    subscribeSSE,
    steerSession,
    cancelSession,
    resolveInteraction,
    getLastModelRoute: () => lastModelRoute,
    dispose,
  }
}
