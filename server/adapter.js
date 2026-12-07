import { randomUUID } from 'node:crypto'
import { mapToolName, safeSummary, summarizeToolTarget, summarizeUserMessage, summarizeWorkspace } from './sanitize.js'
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

const safe = (fn, fallback = undefined) => { try { return fn() } catch { return fallback } }
const rawWorkspaceOf = (session) => (
  session?.header?.cwd || session?.header?.workspace || session?.header?.project || session?.cwd || session?.workspace || ''
)
const sessionMeta = (session) => ({
  sid: String(session?.id || ''),
  isSub: session?.header?.origin === 'subagent',
  parent: session?.header?.parentSession ? String(session.header.parentSession) : null,
  workspace: summarizeWorkspace(rawWorkspaceOf(session)),
})
const agentMeta = (agent) => {
  const m = sessionMeta(agent?.session)
  return { sid: m.sid || String(agent?.id || ''), isSub: m.isSub, parent: m.parent, workspace: m.workspace, session: agent?.session }
}

export function createRuntimeAdapter(ctx, { stallThresholdMs = 20_000 } = {}) {
  const trackedSessions = new Map()
  const activeSubagentRuns = new Map()
  const disposedSids = new Set()
  const themeSessionIds = new Set()
  const pendingApprovals = new Map()
  const pendingQuestions = new Map()
  const sseSubscribers = new Set()
  const disposers = []
  let lastModelRoute = null

  const getStallThresholdMs = () => {
    const v = typeof stallThresholdMs === 'function' ? stallThresholdMs() : stallThresholdMs
    return Number.isFinite(v) && v >= 5000 ? v : 20_000
  }

  function broadcast(ev) {
    for (const fn of [...sseSubscribers]) {
      try { fn(ev) } catch {}
    }
  }
  const emitRec = (s, kind, data = {}, t = Date.now()) => broadcast({ sid: s.sid, parent: s.parent, kind, data, t })

  function ensureRecord(sid, parent = null) {
    const resolvedParent = parent || activeSubagentRuns.get(sid) || null
    let s = trackedSessions.get(sid)
    if (!s) {
      s = {
        sid,
        parent: resolvedParent,
        workspace: (resolvedParent && trackedSessions.get(resolvedParent)?.workspace) || '',
        task: resolvedParent ? '执行子任务' : '等待任务',
        status: resolvedParent ? 'running' : 'idle',
        stage: resolvedParent ? 4 : 7,
        turn: 0, step: 0, tokens: 0,
        ctxPct: resolvedParent ? 16 : 22,
        contextWindow: DEFAULT_CONTEXT_WINDOW,
        tool: '', toolTarget: '', toolsUsed: {},
        waitingFor: null, questionOpts: null,
        stalled: false, stallSec: 0,
        activity: resolvedParent ? '🤖 启动中' : '☕ 待机',
        activeToolCallId: null, activeToolStartAt: 0, activeToolName: '', activeToolTarget: '',
        stalledEmitted: false, lastStreamEmitAt: 0, pendingStreamTokens: 0, compacting: false,
      }
      trackedSessions.set(sid, s)
    } else if (parent && !s.parent) {
      s.parent = parent
      if (!s.workspace) s.workspace = trackedSessions.get(parent)?.workspace || ''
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
    return (agents && typeof agents.get === 'function' ? safe(() => agents.get(sid), null) : null) || null
  }

  function updateContextPct(s, inputTokens) {
    if (!Number.isFinite(inputTokens) || inputTokens <= 0) return
    const win = s.contextWindow > 0 ? s.contextWindow : DEFAULT_CONTEXT_WINDOW
    s.ctxPct = Math.max(5, Math.min(98, Math.round((inputTokens / win) * 100)))
  }

  const countToolCalls = (msg) => Array.isArray(msg?.content) ? msg.content.reduce((n, b) => n + (b?.type === 'tool-call' ? 1 : 0), 0) : 0
  const extractText = (c) => typeof c === 'string' ? c : (Array.isArray(c) ? c.filter(b => b?.type === 'text' && typeof b.text === 'string').map(b => b.text).join('\n') : '')

  function detectAndEmitUserDsTheme(s, msg, time) {
    const replyText = extractText(msg?.content)
    if (!replyText) return
    const hasMarker = replyText.includes('dsh-pixel-world-theme@1') || replyText.includes('dsh-pixel-theme@1') || replyText.includes('pixelWorldPatch')
    if (!hasMarker && !(themeSessionIds.has(s.sid) && replyText.includes('{'))) return
    const rawObj = extractJsonObject(replyText)
    if (!rawObj) return
    const isFull = rawObj.format === 'dsh-pixel-world-theme@1' || rawObj.format === 'dsh-pixel-theme@1' || Array.isArray(rawObj.rooms)
    if (rawObj.pixelWorldPatch === true || (!isFull && themeSessionIds.has(s.sid))) {
      const patch = sanitizeThemePatch(rawObj)
      if (patch) {
        themeSessionIds.add(s.sid)
        emitRec(s, 'dsh/theme-ready', { sid: s.sid, isPatch: true, mode: typeof patch.mode === 'string' ? patch.mode : 'refine', patch }, time)
      }
    } else if (isFull) {
      const res = sanitizeThemePack(rawObj)
      if (res.ok) {
        themeSessionIds.add(s.sid)
        emitRec(s, 'dsh/theme-ready', { sid: s.sid, isPatch: false, pack: res.pack, warnings: res.errors }, time)
      }
    }
  }

  function applySessionEventToRecord(s, event, { emit = true, time = Date.now() } = {}) {
    if (!event || typeof event !== 'object') return
    const type = event.type
    const d = event.data && typeof event.data === 'object' ? event.data : {}
    if (type !== 'session/end-seed' && type !== 'request/context' && type !== 'request/header') {
      s.stalled = false
      s.stallSec = 0
    }

    switch (type) {
      case 'session/end-seed':
        return
      case 'session/title': {
        const title = safeSummary(d.title, 40)
        if (title) { s.task = title; if (emit) emitRec(s, 'session/title', { title }, time) }
        return
      }
      case 'agent/inbox/spliced': {
        const inserted = Array.isArray(d.inserted) ? d.inserted : []
        if (!inserted.length) return
        const msgSummary = summarizeUserMessage(inserted[0])
        if (msgSummary) s.task = msgSummary
        Object.assign(s, { status: 'running', stage: 0, tool: '', waitingFor: null, questionOpts: null, activity: `💬 ${s.task}` })
        if (emit) emitRec(s, 'agent/inbox/spliced', { task: s.task, summary: s.task }, time)
        return
      }
      case 'user/message': {
        const rawUser = extractText(d.message?.content ?? d.content ?? d.text)
        if (rawUser && (rawUser.includes('dsh-pixel-world-theme@1') || rawUser.includes('pixelWorldPatch'))) themeSessionIds.add(s.sid)
        const msgSummary = summarizeUserMessage(d)
        if (msgSummary && (s.task === '等待任务' || s.task === '执行子任务')) {
          s.task = msgSummary
          if (emit) emitRec(s, 'session/title', { title: msgSummary }, time)
        }
        return
      }
      case 'turn/start': {
        s.turn = Number.isFinite(d.turn) ? d.turn : (s.turn + 1)
        Object.assign(s, { step: 0, status: 'running', stage: 1, waitingFor: null, questionOpts: null, activity: `🛂 预处理 · 第${s.turn}轮` })
        clearActiveTool(s)
        if (emit) emitRec(s, 'turn/start', { turn: s.turn, summary: `开启第 ${s.turn} 轮` }, time)
        return
      }
      case 'request/header': {
        const cfg = d.header?.config
        if (cfg?.provider && cfg?.model) lastModelRoute = { provider: String(cfg.provider), model: String(cfg.model) }
        s.stage = 2
        if (emit) emitRec(s, 'request/header', { summary: safeSummary(String(d.reason || 'step'), 32) }, time)
        return
      }
      case 'request/context': {
        if (Number.isFinite(d.contextWindow) && d.contextWindow > 0) s.contextWindow = d.contextWindow
        if (d.provider && d.model) lastModelRoute = { provider: String(d.provider), model: String(d.model) }
        const ws = summarizeWorkspace(d.cwd || d.workspace || d.project || '')
        if (ws) s.workspace = ws
        return
      }
      case 'compaction/start': {
        Object.assign(s, { compacting: true, stage: 2, activity: '🗜 压缩上下文中' })
        if (emit) emitRec(s, 'compaction/start', { turn: d.turn ?? s.turn, summary: '上下文超限，启动压缩' }, time)
        return
      }
      case 'compaction/summary': {
        const saved = Number(d.shadowedTokenCount) || 0
        if (emit) emitRec(s, 'compaction/summary', { savedTokens: saved, summary: saved > 0 ? `压缩摘要完成（-${(saved / 1000).toFixed(1)}k tok）` : '压缩摘要完成' }, time)
        return
      }
      case 'compaction/end': {
        s.compacting = false
        s.ctxPct = Math.min(s.ctxPct, 28)
        s.activity = d.error ? '⚠ 压缩未完成' : '✨ 浓缩完成！'
        if (emit) emitRec(s, 'compaction/end', { turn: d.turn ?? s.turn, summary: d.error ? safeSummary(d.error, 40) : '压缩完成' }, time)
        return
      }
      case 'llm/retry':
      case 'llm/retry-started': {
        Object.assign(s, { stage: 3, activity: '⚡ 模型限流重试' })
        if (emit) emitRec(s, 'llm/retry', { summary: safeSummary(d.error?.message || d.reason || '限流/重试中', 48) }, time)
        return
      }
      case 'assistant/message': {
        const msg = d.message, toolCalls = countToolCalls(msg), usage = d.usage
        const addTokens = Number(usage?.outputTokens) || 0
        if (addTokens > 0) s.tokens += addTokens
        if (Number.isFinite(usage?.inputTokens)) updateContextPct(s, usage.inputTokens)
        else s.ctxPct = Math.min(96, s.ctxPct + 2)
        if (Number.isFinite(d.step)) s.step = d.step
        s.stage = toolCalls > 0 ? 3 : 5
        s.activity = toolCalls > 0 ? `💡 调 ${toolCalls} 个工具` : '🖨 排版最终回复'
        if (emit) {
          emitRec(s, 'assistant/message', {
            turn: d.turn ?? s.turn, step: s.step, toolCalls, tokens: addTokens, ctxPct: s.ctxPct,
            summary: toolCalls > 0 ? `调用 ${toolCalls} 个工具` : '输出最终答复',
          }, time)
          detectAndEmitUserDsTheme(s, msg, time)
        }
        return
      }
      case 'tool/call': {
        const rawName = String(d.name || 'tool'), mapped = mapToolName(rawName)
        const target = summarizeToolTarget(rawName, d.arguments ?? d.args ?? d.input)
        Object.assign(s, { stage: 4, tool: mapped, toolTarget: target, ctxPct: Math.min(96, s.ctxPct + 3), activity: `🔧 ${mapped}${target ? ' ' + target : ''}` })
        s.toolsUsed[mapped] = (s.toolsUsed[mapped] || 0) + 1
        if (mapped !== 'subagent' && rawName !== 'ask_user_question') {
          Object.assign(s, { activeToolCallId: d.callId || null, activeToolStartAt: Date.now(), activeToolName: mapped, activeToolTarget: target, stalledEmitted: false })
        } else {
          clearActiveTool(s)
        }
        if (emit) emitRec(s, 'tool/call', { turn: d.turn ?? s.turn, step: d.step ?? s.step, name: mapped, rawName: safeSummary(rawName, 24), target, summary: `${mapped}${target ? ' ' + target : ''}` }, time)
        return
      }
      case 'tool/result': {
        const msg = d.message, rawName = String(msg?.toolName || s.tool || 'tool'), mapped = mapToolName(rawName)
        const target = s.activeToolTarget || s.toolTarget || mapped, isError = Boolean(msg?.isError)
        clearActiveTool(s)
        Object.assign(s, { stage: 4, activity: isError ? `⚠ ${target} 异常` : `✓ ${target} 完成` })
        if (emit) emitRec(s, 'tool/result', { turn: d.turn ?? s.turn, step: d.step ?? s.step, name: mapped, target, isError, summary: isError ? `${target} ✗` : `${target} ✓` }, time)
        return
      }
      case 'todo/write': {
        const todos = Array.isArray(d.todos) ? d.todos : []
        const done = todos.filter(x => x?.status === 'completed').length
        const summary = todos.length ? `${done}/${todos.length} 项待办` : '更新待办'
        Object.assign(s, { tool: 'todo.write', activity: `📋 ${summary}` })
        if (emit) emitRec(s, 'todo/write', { total: todos.length, completed: done, summary }, time)
        return
      }
      case 'approval/asked': {
        const toolName = mapToolName(d.toolName || 'tool'), target = safeSummary(d.reason || toolName, 44) || toolName
        clearActiveTool(s)
        Object.assign(s, { waitingFor: 'approval', questionOpts: null, stage: 4, activity: `✋ 等批示: ${target}` })
        if (emit) emitRec(s, 'approval/wait', { id: d.id, target, summary: `等待批准：${target}` }, time)
        return
      }
      case 'approval/decided': {
        const outcome = String(d.outcome || 'allowed-once')
        Object.assign(s, { waitingFor: null, activity: outcome === 'allowed-once' ? '🫡 已批准' : '✋ 已拒绝' })
        if (emit) emitRec(s, 'approval/resolved', { id: d.id, outcome, summary: `审批结果：${outcome}` }, time)
        return
      }
      case 'turn/end': {
        clearActiveTool(s)
        const rawKind = d.reason?.kind || 'completed'
        const normKind = rawKind === 'completed' ? 'completed' : rawKind === 'blocked' ? 'blocked' : 'aborted'
        Object.assign(s, { waitingFor: null, questionOpts: null, stage: 6, activity: normKind === 'completed' ? '💾 写入档案' : '🛑 本轮中断' })
        if (emit) emitRec(s, 'turn/end', { turn: d.turn ?? s.turn, reason: { kind: normKind }, summary: normKind === 'completed' ? '本轮完成' : `轮次结束 (${normKind})` }, time)
        return
      }
    }
  }

  function hydrateSession(session) {
    if (!session || typeof session !== 'object') return
    const { sid, isSub, parent, workspace } = sessionMeta(session)
    if (!sid || disposedSids.has(sid)) return
    const agent = resolveAgent(sid)
    const isRunning = agent?.status === 'running' || activeSubagentRuns.has(sid)
    if (isSub && !isRunning) return

    const alreadyTracked = trackedSessions.has(sid)
    const s = ensureRecord(sid, isSub ? parent : null)
    if (workspace) s.workspace = workspace
    s.status = isRunning ? 'running' : s.status

    const projections = getService(ctx, 'sessionProjections')
    if (projections && typeof projections.snapshot === 'function') {
      const vals = safe(() => projections.snapshot(session, ['title', 'sessionStats', 'modelSelection', 'cwd', 'workspace'])?.values, null)
      if (vals) {
        if (typeof vals.title === 'string' && vals.title.trim()) s.task = safeSummary(vals.title, 40)
        const pWs = summarizeWorkspace(vals.cwd || vals.workspace || '')
        if (pWs) s.workspace = pWs
        const st = vals.sessionStats
        if (st && typeof st === 'object') {
          if (Number.isFinite(st.turns) && st.turns > s.turn) s.turn = st.turns
          if (Number.isFinite(st.decodeTokens) && st.decodeTokens > s.tokens) s.tokens = Math.round(st.decodeTokens)
        }
        const sel = vals.modelSelection?.lastUsed ?? vals.modelSelection?.next
        if (sel?.provider && sel?.model) lastModelRoute = { provider: String(sel.provider), model: String(sel.model) }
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
      s.waitingFor = 'approval'; s.stage = 4
    } else if (pendingQuestions.has(sid)) {
      const q = pendingQuestions.get(sid)
      s.waitingFor = 'question'; s.questionOpts = q.options; s.stage = 4
    } else if (!isRunning && !s.parent) {
      s.status = 'idle'; s.stage = 7; s.activity = '☕ 待机'
    }
  }

  function hydrateFromHost() {
    const list = safe(() => getService(ctx, 'sessions')?.list?.(), null)
    const listedIds = new Set()
    if (Array.isArray(list)) {
      for (const session of list) {
        const sid = String(session?.id || '')
        if (sid) listedIds.add(sid)
        hydrateSession(session)
      }
    }
    const agentList = safe(() => getService(ctx, 'agents')?.list?.(), null)
    if (Array.isArray(agentList)) {
      for (const agent of agentList) {
        const sid = String(agent?.session?.id || agent?.id || '')
        if (sid && agent?.session && (listedIds.has(sid) || agent.status === 'running')) hydrateSession(agent.session)
      }
    }
  }

  const broadcastUiEvent = (kind, data) => broadcast({ sid: '—', parent: null, kind, data: data && typeof data === 'object' ? data : {}, t: Date.now() })
  const subscribeSSE = (sendFn) => { sseSubscribers.add(sendFn); return () => { sseSubscribers.delete(sendFn) } }

  function buildSnapshotEvents({ bridgeOnly = false, pinOpen = false } = {}) {
    const now = Date.now()
    if (!bridgeOnly) hydrateFromHost()
    const events = [
      { sid: '—', parent: null, kind: 'dsh/hello', data: { live: true, sessions: trackedSessions.size, summary: '已接入真实 DSH 运行时' }, t: now },
      { sid: '—', parent: null, kind: 'dsh/pin-status', data: { open: Boolean(pinOpen) }, t: now },
    ]
    if (bridgeOnly) return events
    const all = [...trackedSessions.values()]
    for (const s of [...all.filter(x => !x.parent), ...all.filter(x => !!x.parent)]) {
      events.push({
        sid: s.sid, parent: s.parent, kind: 'session/snapshot', t: now,
        data: {
          task: s.task, workspace: s.workspace, status: s.status, stage: s.stage, turn: s.turn, step: s.step, tokens: s.tokens, ctxPct: s.ctxPct,
          tool: s.tool, toolTarget: s.toolTarget, toolsUsed: { ...s.toolsUsed },
          waitingFor: s.waitingFor, questionOpts: s.questionOpts, stalled: s.stalled, stallSec: s.stallSec, activity: s.activity,
        },
      })
    }
    return events
  }

  function registerCordisEvents() {
    if (typeof ctx?.on !== 'function') return
    const listen = (event, handler) => {
      const off = ctx.on(event, handler, { global: true })
      if (typeof off === 'function') disposers.push(off)
    }

    listen('session/created', (session) => {
      const { sid, isSub, parent } = sessionMeta(session)
      if (!sid || (isSub && !parent && !activeSubagentRuns.has(sid))) return
      disposedSids.delete(sid)
      const s = ensureRecord(sid, isSub ? parent : null)
      hydrateSession(session)
      emitRec(s, 'session/created', { task: s.task, workspace: s.workspace, summary: s.parent ? '子代理上线' : '新建会话' })
    })

    listen('session/disposed', (session) => {
      const { sid, parent: hdrParent } = sessionMeta(session)
      if (!sid) return
      disposedSids.add(sid)
      const parent = trackedSessions.get(sid)?.parent || hdrParent
      pendingApprovals.get(sid)?.cleanup?.()
      pendingQuestions.get(sid)?.cleanup?.()
      trackedSessions.delete(sid)
      activeSubagentRuns.delete(sid)
      themeSessionIds.delete(sid)
      broadcast({ sid, parent, kind: 'session/disposed', data: { summary: '会话已关闭' }, t: Date.now() })
    })

    listen('session/flush', (session) => {
      const s = trackedSessions.get(String(session?.id || ''))
      if (!s) return
      s.stage = 6; s.activity = `💾 落盘 · ${(s.tokens / 1000).toFixed(1)}k`
      emitRec(s, 'session/flush', { summary: '会话日志 & 记忆落盘' })
    })

    listen('session/event', (session, event) => {
      const { sid, isSub, parent, workspace } = sessionMeta(session)
      if (!sid || !event) return
      const firstLive = Number(session.firstLiveSeq) || 0
      if (Number.isFinite(event.seq) && event.seq < firstLive) return
      const s = ensureRecord(sid, isSub ? parent : null)
      if (workspace && !s.workspace) s.workspace = workspace
      applySessionEventToRecord(s, event, { emit: true, time: event.time || Date.now() })
    })

    listen('agent/created', ({ agent }) => {
      const { sid, isSub, parent } = agentMeta(agent)
      if (!sid) return
      ensureRecord(sid, isSub ? parent : null).status = agent.status === 'running' ? 'running' : 'idle'
    })

    listen('agent/status', ({ agent, status }) => {
      const { sid, isSub, parent } = agentMeta(agent)
      if (!sid) return
      const s = ensureRecord(sid, isSub ? parent : null)
      s.status = status === 'running' ? 'running' : 'idle'
      if (s.status === 'idle') {
        Object.assign(s, { tool: '', waitingFor: null, questionOpts: null, stage: s.parent ? s.stage : 7, activity: '☕ 待机' })
        clearActiveTool(s)
      }
      emitRec(s, 'agent/status', { status: s.status, summary: s.status === 'idle' ? '进入待机' : '开始运行' })
    })

    listen('agent/disposed', ({ agent }) => {
      const { sid } = agentMeta(agent)
      const s = sid ? trackedSessions.get(sid) : null
      if (!s) return
      if (s.parent) {
        trackedSessions.delete(sid); activeSubagentRuns.delete(sid)
        emitRec(s, 'agent/disposed')
        return
      }
      if (!safe(() => getService(ctx, 'sessions')?.get?.(sid), null)) {
        trackedSessions.delete(sid)
        broadcast({ sid, parent: null, kind: 'session/disposed', data: {}, t: Date.now() })
      } else {
        s.status = 'idle'; s.stage = 7; clearActiveTool(s)
        broadcast({ sid, parent: null, kind: 'agent/status', data: { status: 'idle', summary: '进入待机' }, t: Date.now() })
      }
    })

    listen('agent/inbox/claimed', ({ agent, turn }) => {
      const s = trackedSessions.get(agentMeta(agent).sid)
      if (!s) return
      if (Number.isFinite(turn)) s.turn = turn
      s.status = 'running'; s.stage = 1
      emitRec(s, 'agent/inbox/claimed', { turn: s.turn, summary: `认领任务 · 第${s.turn}轮` })
    })

    listen('agent/inbox/discarded', ({ agent }) => {
      const s = trackedSessions.get(agentMeta(agent).sid)
      if (s) emitRec(s, 'agent/inbox/discarded', { summary: '丢弃待处理消息' })
    })

    listen('agent/turn-stopping', ({ agent, turn }) => {
      const s = trackedSessions.get(agentMeta(agent).sid)
      if (!s) return
      s.stage = 5; s.activity = '🖨 收束本轮回复'
      emitRec(s, 'agent/turn-stopping', { turn, summary: '准备结束本轮' })
    })

    listen('agent/assistant-stream', ({ agent, frame }) => {
      const { sid, parent } = agentMeta(agent)
      if (!sid || frame?.type !== 'chunk') return
      const s = ensureRecord(sid, parent), chunk = frame.chunk
      const chars = (chunk?.type === 'text-delta' || chunk?.type === 'reasoning-delta') ? String(chunk.text || '').length
        : chunk?.type === 'tool-call-delta' ? String(chunk.argumentsDelta || '').length : 0
      s.pendingStreamTokens += Math.max(1, Math.round(chars / 3.5))
      const now = Date.now()
      if (now - s.lastStreamEmitAt >= STREAM_THROTTLE_MS) {
        const emitTok = s.pendingStreamTokens
        Object.assign(s, { pendingStreamTokens: 0, lastStreamEmitAt: now, tokens: s.tokens + emitTok, stage: 3, activity: `🧠 生成中 +${emitTok}tok` })
        emitRec(s, 'llm/stream', { tokens: emitTok, summary: `流式输出 +${emitTok}tok` }, now)
      }
    })

    listen('agent/error', ({ agent, turn, step, error }) => {
      const { sid, parent } = agentMeta(agent)
      if (!sid) return
      const s = ensureRecord(sid, parent)
      const msg = safeSummary(error instanceof Error ? error.message : String(error || '请求错误'), 48) || '请求异常'
      s.stage = 3; s.activity = `❌ ${msg}`
      emitRec(s, 'agent/request-error', { turn, step, summary: msg })
    })

    // Waterfall listeners MUST always delegate via next()
    listen('agent/pre-step', (payload, next) => {
      const { sid, parent } = agentMeta(payload?.agent)
      if (sid) {
        const s = ensureRecord(sid, parent)
        if (Number.isFinite(payload.turn)) s.turn = payload.turn
        if (Number.isFinite(payload.step)) s.step = payload.step
        s.stage = 2
        if (payload.modelSelection?.provider && payload.modelSelection?.model) {
          lastModelRoute = { provider: String(payload.modelSelection.provider), model: String(payload.modelSelection.model) }
        }
        emitRec(s, 'agent/pre-step', { turn: s.turn, step: s.step, summary: '组装上下文与工具' })
      }
      return next()
    })

    listen('agent/request', (payload, next) => {
      const { sid, parent } = agentMeta(payload?.agent)
      if (sid) {
        const s = ensureRecord(sid, parent)
        if (Number.isFinite(payload.turn)) s.turn = payload.turn
        if (Number.isFinite(payload.step)) s.step = payload.step
        Object.assign(s, { stage: 3, tool: '', activity: `🧠 推理 · 步${s.step}` })
        emitRec(s, 'agent/request', { turn: s.turn, step: s.step, summary: `第 ${s.step} 步推理` })
      }
      return next()
    })

    listen('agent/request-error', (payload, next) => {
      const { sid, parent } = agentMeta(payload?.agent)
      if (sid) {
        const s = ensureRecord(sid, parent)
        s.stage = 3
        emitRec(s, 'agent/request-error', { turn: payload.turn, step: payload.step, summary: safeSummary(payload?.failure?.code || payload?.failure?.message || 'REQUEST_ERROR', 40) })
      }
      return next()
    })

    listen('approval/request', (req, next) => {
      const { sid, parent } = agentMeta(req?.agent)
      if (!sid) return next()
      const s = ensureRecord(sid, parent)
      const target = safeSummary(req.reason || mapToolName(req.toolName || 'tool'), 44)
      clearActiveTool(s)
      Object.assign(s, { waitingFor: 'approval', questionOpts: null, stage: 4, activity: `✋ 等批示: ${target}` })
      emitRec(s, 'approval/wait', { id: req.callId || 'approval', target, summary: `等待批准：${target}` })

      let settled = false, resolvePixel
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
      const entry = { id: randomUUID(), resolve: cleanup, cleanup: onAbort }
      pendingApprovals.set(sid, entry)
      if (req.signal?.aborted) onAbort()
      else req.signal?.addEventListener?.('abort', onAbort, { once: true })

      const downstream = Promise.resolve().then(() => next()).then((outcome) => {
        if (outcome === 'unavailable' && sseSubscribers.size > 0 && !settled) return pixelDecision
        cleanup(outcome)
        return outcome
      })
      downstream.catch(() => {})
      return Promise.race([pixelDecision, downstream])
    })

    listen('user-questions/request', (req, next) => {
      const { sid, parent } = agentMeta(req?.agent)
      if (!sid) return next()
      const s = ensureRecord(sid, parent)
      const firstQ = Array.isArray(req?.questions) ? req.questions[0] : null
      const qId = String(firstQ?.id || 'q0')
      const qText = safeSummary(firstQ?.question || '等你回答', 44)
      const opts = Array.isArray(firstQ?.options) && firstQ.options.length
        ? firstQ.options.slice(0, 4).map(o => safeSummary(o?.label || o, 20)).filter(Boolean)
        : ['继续', '跳过']

      clearActiveTool(s)
      Object.assign(s, { waitingFor: 'question', questionOpts: opts, stage: 4, activity: `❓ ${qText}` })
      emitRec(s, 'question/wait', { question: qText, options: opts, summary: `提问：${qText}` })

      let settled = false, resolvePixel, rejectPixel
      const pixelPromise = new Promise((res, rej) => { resolvePixel = res; rejectPixel = rej })
      pixelPromise.catch(() => {})
      const cleanup = () => {
        if (settled) return
        settled = true
        if (pendingQuestions.get(sid)?.id === entry.id) pendingQuestions.delete(sid)
        req.signal?.removeEventListener?.('abort', onAbort)
        if (s.waitingFor === 'question') { s.waitingFor = null; s.questionOpts = null }
      }
      const onAbort = () => { if (!settled) { cleanup(); rejectPixel(new Error('question aborted')) } }
      const entry = {
        id: randomUUID(), questionId: qId, question: qText, options: opts,
        resolve: (choice) => {
          if (settled) return
          cleanup()
          const picked = choice || opts[0]
          emitRec(s, 'question/answered', { choice: picked, summary: `回答：${picked}` })
          resolvePixel({ answers: [{ id: qId, selected: choice ? [choice] : [] }] })
        },
        cleanup: onAbort,
      }
      pendingQuestions.set(sid, entry)
      if (req.signal?.aborted) onAbort()
      else req.signal?.addEventListener?.('abort', onAbort, { once: true })

      const downstream = Promise.resolve().then(() => next()).then(
        (ans) => {
          if (!settled) {
            const picked = ans?.answers?.[0]?.selected?.[0] || ans?.answers?.[0]?.custom || '已回复'
            cleanup()
            emitRec(s, 'question/answered', { choice: safeSummary(String(picked), 20), summary: '已回答' })
            resolvePixel(ans)
          }
          return ans
        },
        (err) => {
          if (sseSubscribers.size > 0 && !settled && !req.signal?.aborted) return pixelPromise
          cleanup()
          throw err
        },
      )
      downstream.catch(() => {})
      return Promise.race([pixelPromise, downstream])
    })

    listen('subagent/start', (info) => {
      if (!info?.id || !info?.parentSessionId) return
      const childId = String(info.id), parentId = String(info.parentSessionId)
      activeSubagentRuns.set(childId, parentId)
      const par = ensureRecord(parentId)
      Object.assign(par, { stage: 4, tool: 'subagent', activity: '🤖 派子代理出动' })
      const child = ensureRecord(childId, parentId)
      child.status = 'running'
      child.task = safeSummary(info.provider || '子代理任务', 32) || '子代理任务'
      emitRec(par, 'subagent/start', { child: childId, provider: safeSummary(info.provider || '', 24), summary: `派出子代理：${child.task}` })
    })

    listen('subagent/end', (info) => {
      if (!info?.id || !info?.parentSessionId) return
      const childId = String(info.id), parentId = String(info.parentSessionId)
      activeSubagentRuns.delete(childId)
      trackedSessions.delete(childId)
      const par = ensureRecord(parentId)
      par.activity = '📦 回收子代理成果'
      emitRec(par, 'subagent/end', { child: childId, stopReason: safeSummary(info.stopReason || 'completed', 20), summary: '回收子代理成果' })
    })
  }

  registerCordisEvents()
  hydrateFromHost()

  const stallTimer = setInterval(() => {
    const now = Date.now(), threshold = getStallThresholdMs()
    for (const s of trackedSessions.values()) {
      if (s.status !== 'running' || s.waitingFor || !s.activeToolStartAt) continue
      const elapsed = now - s.activeToolStartAt
      if (elapsed >= threshold) {
        const sec = Math.round(elapsed / 1000)
        s.stalled = true; s.stallSec = sec
        if (!s.stalledEmitted) {
          s.stalledEmitted = true
          const target = s.activeToolTarget || s.activeToolName || 'tool'
          s.activity = `⏱ 卡住 ${sec}s (${target})`
          emitRec(s, 'agent/stalled', { target, sec, summary: `${target} 耗时 ${sec}s` }, now)
        }
      }
    }
  }, STALL_WATCH_MS)
  stallTimer.unref?.()

  function steerSession(sid, text, mode = 'steer') {
    const cleanSid = typeof sid === 'string' ? sid.trim() : '', cleanText = typeof text === 'string' ? text.trim() : ''
    if (!cleanSid) return { ok: false, status: 400, error: 'sid is required' }
    if (!cleanText) return { ok: false, status: 400, error: 'text is required' }
    if (cleanText.length > 4000) return { ok: false, status: 400, error: 'text is too long' }
    const agent = resolveAgent(cleanSid)
    if (!agent) return { ok: false, status: 404, error: 'session not found or agent inactive' }

    const effectiveMode = mode === 'followup' ? 'followup' : 'steer'
    const msg = { id: randomUUID(), role: 'user', content: [{ type: 'text', text: cleanText }], source: { kind: 'user' }, timestamp: Date.now() }
    try {
      if (effectiveMode === 'followup' && typeof agent.followup === 'function') agent.followup(msg)
      else if (typeof agent.steer === 'function') agent.steer(msg)
      else return { ok: false, status: 409, error: 'agent does not accept steering' }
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
    try { agent.cancel({ kind: 'user' }, { keepInbox: true }) }
    catch (err) { return { ok: false, status: 409, error: safeSummary(err?.message || 'cancel failed', 64) } }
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
    if (kind === 'question' && choice) return steerSession(cleanSid, String(choice), 'steer')
    if (kind === 'stall' || s?.stalled) {
      if (s) clearActiveTool(s)
      return decision === 'reject' ? cancelSession(cleanSid) : { ok: true, status: 200, kind: 'stall', resumed: true }
    }
    if (decision === 'reject') return cancelSession(cleanSid)
    return { ok: false, status: 404, error: 'no pending interaction for session' }
  }

  function dispose() {
    clearInterval(stallTimer)
    for (const off of disposers.splice(0)) { try { off() } catch {} }
    for (const a of [...pendingApprovals.values()]) { try { a.cleanup() } catch {} }
    for (const q of [...pendingQuestions.values()]) { try { q.cleanup() } catch {} }
    pendingApprovals.clear(); pendingQuestions.clear(); sseSubscribers.clear()
  }

  return {
    trackedSessions, hydrateFromHost, buildSnapshotEvents, broadcastUiEvent, subscribeSSE,
    steerSession, cancelSession, resolveInteraction, getLastModelRoute: () => lastModelRoute, dispose,
  }
}
