import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import { Config, createHandlers } from '../index.js'

function createMockHost() {
  const listeners = new Map()
  const sessions = new Map()
  const agents = new Map()
  const projections = new Map()

  const ctx = {
    connection: { admit: () => ({ peer: { principal: { kind: 'owner' } } }) },
    sessions: {
      list: () => [...sessions.values()],
      get: (id) => sessions.get(id),
    },
    agents: {
      list: () => [...agents.values()],
      get: (id) => agents.get(id),
    },
    sessionProjections: {
      snapshot: (session, keys) => {
        const vals = projections.get(session.id) || {}
        const out = {}
        for (const k of keys) out[k] = vals[k]
        return { values: out }
      },
    },
    get(name) { return this[name] },
    on(event, fn) {
      if (!listeners.has(event)) listeners.set(event, [])
      listeners.get(event).push(fn)
      return () => {
        const arr = listeners.get(event)
        if (arr) {
          const i = arr.indexOf(fn)
          if (i >= 0) arr.splice(i, 1)
        }
      }
    },
    emit(event, ...args) {
      for (const fn of [...(listeners.get(event) || [])]) fn(...args)
    },
    async waterfall(event, payload, fallback) {
      const fns = [...(listeners.get(event) || [])]
      let idx = 0
      const next = async () => {
        if (idx >= fns.length) return fallback()
        const fn = fns[idx++]
        return fn(payload, next)
      }
      return next()
    },
  }
  return { ctx, sessions, agents, projections }
}

function makeReq({ url, method = 'GET', headers = {}, body = '' } = {}) {
  const req = new EventEmitter()
  req.url = url
  req.method = method
  req.headers = { 'sec-fetch-site': 'same-origin', ...headers }
  req.destroy = () => { req.destroyed = true }
  queueMicrotask(() => {
    if (body) req.emit('data', Buffer.from(body))
    req.emit('end')
  })
  return req
}

function makeSseRes() {
  const res = new EventEmitter()
  res.statusCode = 200
  res.headers = {}
  res.writableEnded = false
  res.destroyed = false
  res.events = []
  res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v }
  res.write = (chunk) => {
    const s = String(chunk)
    for (const line of s.split('\n')) {
      if (line.startsWith('data: ')) {
        res.events.push(JSON.parse(line.slice(6)))
      }
    }
  }
  res.end = () => { res.writableEnded = true }
  return res
}

function makeJsonRes() {
  const headers = {}
  const chunks = []
  return {
    statusCode: 200,
    headers,
    writableEnded: false,
    setHeader(k, v) { headers[k.toLowerCase()] = v },
    write(c) { chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(String(c))) },
    end(c) {
      if (c) this.write(c)
      this.writableEnded = true
      const raw = Buffer.concat(chunks).toString('utf8')
      this.jsonBody = raw ? JSON.parse(raw) : null
    },
    on() {},
    removeListener() {},
  }
}

test('SSE hydration enforces 1:1 active sessions/subagents and normalizes + redacts live events', async () => {
  const { ctx, sessions, agents, projections } = createMockHost()
  sessions.set('ses_main', { id: 'ses_main', header: {}, firstLiveSeq: 0, seq: 0 })
  agents.set('ses_main', { id: 'ses_main', status: 'running', session: sessions.get('ses_main') })
  projections.set('ses_main', { title: '修复 OAuth 登录', sessionStats: { turns: 2, decodeTokens: 1200 } })

  // Finished subagent in store MUST NOT appear in snapshot (1:1 active subagent rule)
  sessions.set('ses_sub_old', { id: 'ses_sub_old', header: { origin: 'subagent', parentSession: 'ses_main' }, firstLiveSeq: 0, seq: 0 })
  // Running subagent MUST appear
  sessions.set('ses_sub_live', { id: 'ses_sub_live', header: { origin: 'subagent', parentSession: 'ses_main' }, firstLiveSeq: 0, seq: 0 })
  agents.set('ses_sub_live', { id: 'ses_sub_live', status: 'running', session: sessions.get('ses_sub_live') })

  const handlers = createHandlers(ctx, Config({}))
  const sseRes = makeSseRes()
  const sseReq = makeReq({ url: '/pixel-world/events' })

  try {
    await handlers.prefixRoute(sseReq, sseRes)
    assert.equal(sseRes.events[0].kind, 'dsh/hello')
    const snapshots = sseRes.events.filter(e => e.kind === 'session/snapshot')
    assert.deepEqual(snapshots.map(s => s.sid), ['ses_main', 'ses_sub_live'])
    assert.equal(snapshots[0].data.task, '修复 OAuth 登录')
    assert.equal(snapshots[1].parent, 'ses_main')

    const mainSes = sessions.get('ses_main')
    sseRes.events.length = 0

    ctx.emit('session/event', mainSes, { type: 'turn/start', seq: 1, time: 1000, data: { turn: 3 } })
    ctx.emit('session/event', mainSes, {
      type: 'tool/call',
      seq: 2,
      time: 1001,
      data: {
        turn: 3,
        step: 1,
        callId: 'c1',
        name: 'ops_bash',
        arguments: JSON.stringify({ command: 'curl -H "Authorization: Bearer sk-verysecret1234567" https://api.example.com/v1?token=secret999' }),
      },
    })
    ctx.emit('session/event', mainSes, {
      type: 'tool/call',
      seq: 3,
      time: 1002,
      data: {
        turn: 3,
        step: 1,
        callId: 'c2',
        name: 'edit_file',
        arguments: JSON.stringify({
          path: '/repo/src/auth/callback.ts',
          old_str: 'API_KEY=do_not_leak_this_code_content',
          new_str: 'fixed()',
        }),
      },
    })
    ctx.emit('session/event', mainSes, {
      type: 'compaction/start',
      seq: 4,
      time: 1003,
      data: { compactionId: 'cmp1', turn: 3 },
    })
    ctx.emit('session/event', mainSes, {
      type: 'compaction/end',
      seq: 5,
      time: 1004,
      data: { compactionId: 'cmp1', turn: 3 },
    })
    ctx.emit('session/event', mainSes, {
      type: 'turn/end',
      seq: 6,
      time: 1005,
      data: { turn: 3, reason: { kind: 'completed' } },
    })

    const kinds = sseRes.events.map(e => e.kind)
    assert.deepEqual(kinds, ['turn/start', 'tool/call', 'tool/call', 'compaction/start', 'compaction/end', 'turn/end'])

    const bashEv = sseRes.events[1]
    assert.equal(bashEv.data.name, 'bash')
    assert.ok(!bashEv.data.target.includes('sk-verysecret'))
    assert.ok(!bashEv.data.target.includes('secret999'))
    assert.match(bashEv.data.target, /\[REDACTED\]/)

    const editEv = sseRes.events[2]
    assert.equal(editEv.data.name, 'fs.edit')
    assert.equal(editEv.data.target, 'auth/callback.ts')
    assert.ok(!JSON.stringify(editEv).includes('do_not_leak_this_code_content'))

    // Subagent end removes child from subsequent snapshots
    ctx.emit('subagent/end', { runId: 'r1', provider: 'spawn', parentSessionId: 'ses_main', id: 'ses_sub_live', stopReason: 'completed' })
    assert.equal(sseRes.events.at(-1).kind, 'subagent/end')
    agents.get('ses_sub_live').status = 'idle'
    const nextSnap = handlers.adapter.buildSnapshotEvents().filter(e => e.kind === 'session/snapshot')
    assert.deepEqual(nextSnap.map(s => s.sid), ['ses_main'])

    // Session disposed removes main session
    sessions.delete('ses_main')
    ctx.emit('session/disposed', mainSes)
    assert.equal(sseRes.events.at(-1).kind, 'session/disposed')
    assert.equal(handlers.adapter.buildSnapshotEvents().filter(e => e.kind === 'session/snapshot').length, 0)
  } finally {
    sseReq.emit('close')
    handlers.dispose()
  }
})

test('waterfall listeners delegate via next() and control routes call real agent.steer / followup / cancel / resolve', async () => {
  const { ctx, sessions, agents } = createMockHost()
  const calls = { steer: [], followup: [], cancel: [] }
  const ses = { id: 'ses_1', header: {}, firstLiveSeq: 0, seq: 0 }
  const agent = {
    id: 'ses_1',
    status: 'running',
    session: ses,
    steer(msg) { calls.steer.push(msg) },
    followup(msg) { calls.followup.push(msg) },
    cancel(cause, opts) { calls.cancel.push({ cause, opts }) },
  }
  sessions.set('ses_1', ses)
  agents.set('ses_1', agent)

  let preStepReached = false
  let requestReached = false
  ctx.on('agent/pre-step', (_p, next) => { preStepReached = true; return next() })
  ctx.on('agent/request', (_p, next) => { requestReached = true; return next() })

  const handlers = createHandlers(ctx, Config({}))
  const sseRes = makeSseRes()
  const sseReq = makeReq({ url: '/pixel-world/events' })

  try {
    await handlers.prefixRoute(sseReq, sseRes)

    const preDecision = await ctx.waterfall('agent/pre-step', { agent, turn: 1, step: 1, messages: [], modelSelection: { provider: 'deepseek', model: 'deepseek-chat' } }, () => ({ kind: 'enter', messages: [] }))
    assert.equal(preStepReached, true)
    assert.equal(preDecision.kind, 'enter')

    const reqCfg = await ctx.waterfall('agent/request', { agent, turn: 1, step: 1 }, () => ({ provider: 'deepseek', model: 'deepseek-chat' }))
    assert.equal(requestReached, true)
    assert.equal(reqCfg.model, 'deepseek-chat')

    // Steer and followup
    const steerRes = makeJsonRes()
    await handlers.prefixRoute(makeReq({
      url: '/pixel-world/steer',
      method: 'POST',
      headers: { 'x-dsh-pixel-world': '1' },
      body: JSON.stringify({ sid: 'ses_1', text: '先跑单元测试', mode: 'steer' }),
    }), steerRes)
    assert.equal(steerRes.statusCode, 200)
    assert.equal(calls.steer.length, 1)
    assert.equal(calls.steer[0].content[0].text, '先跑单元测试')

    const followRes = makeJsonRes()
    await handlers.prefixRoute(makeReq({
      url: '/pixel-world/steer',
      method: 'POST',
      headers: { 'x-dsh-pixel-world': '1' },
      body: JSON.stringify({ sid: 'ses_1', text: '再检查 lint', mode: 'followup' }),
    }), followRes)
    assert.equal(followRes.statusCode, 200)
    assert.equal(calls.followup.length, 1)
    assert.equal(calls.followup[0].content[0].text, '再检查 lint')

    // Approval waterfall resolved from Pixel World
    const approvalPromise = ctx.waterfall(
      'approval/request',
      { agent, toolName: 'ops_bash', callId: 'call_1', reason: 'run rm' },
      () => 'unavailable',
    )
    const resolveAprRes = makeJsonRes()
    await handlers.prefixRoute(makeReq({
      url: '/pixel-world/resolve',
      method: 'POST',
      headers: { 'x-dsh-pixel-world': '1' },
      body: JSON.stringify({ sid: 'ses_1', kind: 'approval', decision: 'approve' }),
    }), resolveAprRes)
    assert.equal(resolveAprRes.statusCode, 200)
    assert.equal(await approvalPromise, 'allowed-once')

    // User-questions waterfall resolved from Pixel World
    const questionPromise = ctx.waterfall(
      'user-questions/request',
      { agent, questions: [{ id: 'q1', question: '存哪里？', options: [{ label: 'SQLite' }, { label: 'YAML' }] }] },
      () => Promise.reject(new Error('no downstream ui')),
    )
    const resolveQRes = makeJsonRes()
    await handlers.prefixRoute(makeReq({
      url: '/pixel-world/resolve',
      method: 'POST',
      headers: { 'x-dsh-pixel-world': '1' },
      body: JSON.stringify({ sid: 'ses_1', kind: 'question', choice: 'SQLite' }),
    }), resolveQRes)
    assert.equal(resolveQRes.statusCode, 200)
    assert.deepEqual(await questionPromise, { answers: [{ id: 'q1', selected: ['SQLite'] }] })

    // Cancel
    const cancelRes = makeJsonRes()
    await handlers.prefixRoute(makeReq({
      url: '/pixel-world/cancel',
      method: 'POST',
      headers: { 'x-dsh-pixel-world': '1' },
      body: JSON.stringify({ sid: 'ses_1' }),
    }), cancelRes)
    assert.equal(cancelRes.statusCode, 200)
    assert.deepEqual(calls.cancel, [{ cause: { kind: 'user' }, opts: { keepInbox: true } }])
  } finally {
    sseReq.emit('close')
    handlers.dispose()
  }
})

test('adapter auto-detects sanitized Pixel World themes & patches from user DS assistant/message and ignores normal replies', async () => {
  const { ctx } = createMockHost()
  const handlers = createHandlers(ctx, Config({}))
  const sseReq = makeReq({ url: '/pixel-world/events' })
  const sseRes = makeSseRes()
  await handlers.prefixRoute(sseReq, sseRes)

  try {
    const sess = { id: 'ses_ds', parentSessionId: null }

    // Normal assistant chat must NOT emit dsh/theme-ready
    ctx.emit('session/event', sess, {
      type: 'assistant/message',
      time: 1000,
      data: { turn: 1, step: 1, message: { content: [{ type: 'text', text: '普通对话回复，不应泄露内容' }] } },
    })
    assert.equal(sseRes.events.some(e => e.kind === 'dsh/theme-ready'), false)

    // Full theme JSON in DS reply emits sanitized dsh/theme-ready
    const themeJson = JSON.stringify({
      format: 'dsh-pixel-world-theme@1',
      id: 'ds_hotpot',
      label: '🍲 重庆<script>x</script>火锅',
      accent: '#ff4422',
      rooms: [{ wall: { style: 'wood' }, floor: { style: 'planks' }, props: [{ type: 'fire', x: 40, y: 90 }] }],
    })
    ctx.emit('session/event', sess, {
      type: 'assistant/message',
      time: 2000,
      data: { turn: 1, step: 2, message: { content: [{ type: 'text', text: '```json\n' + themeJson + '\n```' }] } },
    })
    const themeEvs = sseRes.events.filter(e => e.kind === 'dsh/theme-ready')
    assert.equal(themeEvs.length, 1)
    assert.equal(themeEvs[0].data.isPatch, false)
    assert.equal(themeEvs[0].data.pack.id, 'ds_hotpot')
    assert.ok(!themeEvs[0].data.pack.label.includes('<script>'))

    // Follow-up patch JSON in DS reply emits sanitized patch
    const patchJson = JSON.stringify({
      pixelWorldPatch: true,
      mode: 'refine',
      accent: '#ff88cc',
      evilKey: 'should_drop',
      mascot: { name: '🐶 柴<b>犬</b>' },
    })
    ctx.emit('session/event', sess, {
      type: 'assistant/message',
      time: 3000,
      data: { turn: 2, step: 1, message: { content: [{ type: 'text', text: patchJson }] } },
    })
    const patchEvs = sseRes.events.filter(e => e.kind === 'dsh/theme-ready' && e.data.isPatch)
    assert.equal(patchEvs.length, 1)
    assert.equal(patchEvs[0].data.patch.accent, '#ff88cc')
    assert.equal(patchEvs[0].data.patch.evilKey, undefined)
    assert.ok(!patchEvs[0].data.patch.mascot.name.includes('<b>'))

    // Multi-turn follow-up in a known theme session still detects JSON patch even if DS omits pixelWorldPatch
    ctx.emit('session/event', sess, {
      type: 'assistant/message',
      time: 4000,
      data: {
        turn: 3,
        step: 1,
        message: { content: [{ type: 'text', text: '```json\n{"accent":"#00f5d4","label":"🌸 樱花夜市","evil":1}\n```' }] },
      },
    })
    const patchEvs2 = sseRes.events.filter(e => e.kind === 'dsh/theme-ready' && e.data.isPatch)
    assert.equal(patchEvs2.length, 2)
    assert.equal(patchEvs2[1].data.patch.accent, '#00f5d4')
    assert.equal(patchEvs2[1].data.patch.evil, undefined)

    // Unrelated JSON in a theme session produces no event, and session/disposed clears themeSessionIds
    ctx.emit('session/event', sess, {
      type: 'assistant/message',
      time: 4500,
      data: { turn: 4, step: 1, message: { content: [{ type: 'text', text: '{"unrelated": true}' }] } },
    })
    assert.equal(sseRes.events.filter(e => e.kind === 'dsh/theme-ready').length, 3)

    ctx.emit('session/disposed', sess)
    ctx.emit('session/event', sess, {
      type: 'assistant/message',
      time: 5000,
      data: { turn: 5, step: 1, message: { content: [{ type: 'text', text: '{"accent":"#112233"}' }] } },
    })
    assert.equal(sseRes.events.filter(e => e.kind === 'dsh/theme-ready').length, 3)
  } finally {
    sseReq.emit('close')
    handlers.dispose()
  }
})

test('workspace summarization strips user directory prefixes and secrets and subagents inherit workspace', async () => {
  const { summarizeWorkspace } = await import('../server/sanitize.js')
  assert.equal(summarizeWorkspace('/Users/alice/secret-dir/dsh-pixel-world/'), 'dsh-pixel-world')
  assert.equal(summarizeWorkspace('C:\\Users\\Bob\\Repos\\payment-api'), 'payment-api')
  assert.equal(summarizeWorkspace('C:\\'), '')
  assert.equal(summarizeWorkspace('/home/dev/sk_live_1234567890abcdef'), '')

  const { ctx, sessions } = createMockHost()
  sessions.set('ses_ws', { id: 'ses_ws', header: { cwd: '/Users/alice/work/core-engine' }, seq: 0, snapshotEvents: () => [] })
  const handlers = createHandlers(ctx, Config({}))
  const sseReq = makeReq({ url: '/pixel-world/events' })
  const sseRes = makeSseRes()
  await handlers.prefixRoute(sseReq, sseRes)
  try {
    const snap = sseRes.events.find(e => e.kind === 'session/snapshot' && e.sid === 'ses_ws')
    assert.ok(snap)
    assert.equal(snap.data.workspace, 'core-engine')
    assert.equal(JSON.stringify(snap).includes('alice'), false)

    ctx.emit('subagent/start', { id: 'sub_ws', parentSessionId: 'ses_ws', provider: 'researcher' })
    ctx.emit('session/created', { id: 'sub_ws', header: { origin: 'subagent', parentSession: 'ses_ws' } })
    const subCreated = sseRes.events.find(e => e.kind === 'session/created' && e.sid === 'sub_ws')
    assert.equal(subCreated?.data?.workspace, 'core-engine')
  } finally {
    sseReq.emit('close')
    handlers.dispose()
  }
})
