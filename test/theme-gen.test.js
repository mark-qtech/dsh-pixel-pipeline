import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import { Config, createHandlers } from '../index.js'

function makeReq(bodyObj, { url = '/pixel-world/theme-gen', accept } = {}) {
  const req = new EventEmitter()
  req.url = url
  req.method = 'POST'
  req.headers = {
    'sec-fetch-site': 'same-origin',
    'x-dsh-pixel-world': '1',
    ...(accept ? { accept } : {}),
  }
  req.destroy = () => {}
  queueMicrotask(() => {
    req.emit('data', Buffer.from(JSON.stringify(bodyObj)))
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
    write(c) { chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(String(c))) },
    end(c) {
      if (c) this.write(c)
      this.writableEnded = true
      this.rawBody = Buffer.concat(chunks).toString('utf8')
      try { this.jsonBody = this.rawBody ? JSON.parse(this.rawBody) : null } catch { this.jsonBody = null }
    },
    on() {},
    removeListener() {},
  }
}

const SAMPLE_PACK = {
  format: 'dsh-pixel-world-theme@1',
  id: 'CyberNight',
  label: '🌃 赛博夜<script>alert(1)</script>市',
  summary: '霓虹雨夜拉面摊',
  tags: ['赛博', '夜市'],
  accent: '#00f5d4',
  places: ['霓虹门', '安检闸', '内存栈', '量子核', '义体坊', '全息屏', '加密库', '天台摊'],
  rooms: [
    { wall: { style: 'brick', c1: '#141830' }, floor: { style: 'metal' }, props: [{ type: 'sign', x: 30, y: 20, text: 'RAMEN' }, { type: 'evil_script_prop', x: 1, y: 1 }] },
    { wall: { style: 'invalid_wall' }, floor: { style: 'invalid_floor' }, props: [] },
  ],
  bgm: 'synth',
}

test('POST /pixel-world/theme-gen invokes DSH model, configures reasoningEffort safely, parses <think> + fenced JSON, and sanitizes', async () => {
  const preparedCalls = []
  const streamOptions = []

  const ctx = {
    connection: { admit: () => ({ peer: { principal: { kind: 'owner' } } }) },
    agentDefaultModel: {
      currentSelection: () => ({ provider: 'deepseek', model: 'deepseek-reasoner' }),
    },
    llm: {
      async prepareCall(cfg, _signal, configure) {
        const modelInfo = {
          defaultMaxTokens: 4096,
          maxOutputTokens: 32768,
          reasoning: { efforts: ['low', 'medium', 'high'] },
        }
        const finalCfg = typeof configure === 'function' ? configure({ ...cfg }, modelInfo) : cfg
        preparedCalls.push(finalCfg)
        return {
          config: finalCfg,
          async *stream(opts) {
            streamOptions.push(opts)
            const raw = '<think>规划8个房间...</think>\n```json\n' + JSON.stringify(SAMPLE_PACK).replace('"synth"}', '"synth",}') + '\n```'
            yield { type: 'text-delta', index: 0, text: raw.slice(0, 80) }
            yield { type: 'text-delta', index: 0, text: raw.slice(80) }
            yield { type: 'finish', reason: { kind: 'stop' } }
          },
        }
      },
    },
    get(k) { return this[k] },
    on() { return () => {} },
  }

  const handlers = createHandlers(ctx, Config({}))
  try {
    const res = makeRes()
    await handlers.prefixRoute(makeReq({ idea: '赛博朋克夜市' }), res)
    assert.equal(res.statusCode, 200)
    assert.equal(res.jsonBody.ok, true)
    assert.equal(res.jsonBody.model, 'deepseek/deepseek-reasoner')
    assert.equal(preparedCalls[0].provider, 'deepseek')
    assert.equal(preparedCalls[0].model, 'deepseek-reasoner')
    assert.equal(preparedCalls[0].reasoningEffort, 'low')
    assert.equal(preparedCalls[0].maxTokens, 16384)
    assert.equal(streamOptions[0].sessionId, 'dsh-pixel-world-theme-gen')
    assert.equal(streamOptions[0].purpose, 'pixel-world-theme-gen')

    const pack = res.jsonBody.pack
    assert.equal(pack.format, 'dsh-pixel-world-theme@1')
    assert.equal(pack.id, 'cybernight')
    assert.ok(!pack.label.includes('<script>'))
    assert.equal(pack.summary, '霓虹雨夜拉面摊')
    assert.deepEqual(pack.tags, ['赛博', '夜市'])
    assert.equal(pack.rooms.length, 8)
    assert.deepEqual(pack.rooms[0].props.map(p => p.type), ['sign'])
    assert.equal(pack.rooms[1].wall.style, 'brick')
    assert.equal(pack.rooms[1].floor.style, 'planks')
  } finally {
    handlers.dispose()
  }
})

test('theme-gen leaves reasoningEffort untouched when modelInfo declares no efforts and falls back across listProviders', async () => {
  const seen = []
  const ctx = {
    connection: { admit: () => ({ peer: { principal: { kind: 'owner' } } }) },
    llm: {
      listProviders: () => [{ id: 'broken-prov' }, { id: 'good-prov' }],
      listModels: async (pid) => [{ id: pid === 'broken-prov' ? 'bad-m' : 'good-m' }],
      async prepareCall(cfg, _signal, configure) {
        if (cfg.provider === 'broken-prov') throw new Error('missing api key')
        const finalCfg = configure({ ...cfg }, { maxOutputTokens: 8192 })
        seen.push(finalCfg)
        return {
          config: finalCfg,
          async *stream() {
            yield { type: 'text-delta', text: JSON.stringify(SAMPLE_PACK) }
            yield { type: 'finish', reason: { kind: 'stop' } }
          },
        }
      },
    },
    get(k) { return this[k] },
    on() { return () => {} },
  }

  const handlers = createHandlers(ctx, Config({}))
  try {
    const res = makeRes()
    await handlers.prefixRoute(makeReq({ idea: '太空茶馆' }), res)
    assert.equal(res.statusCode, 200)
    assert.equal(res.jsonBody.ok, true)
    assert.equal(res.jsonBody.model, 'good-prov/good-m')
    assert.equal('reasoningEffort' in seen[0], false)
    assert.equal(seen[0].maxTokens, 8192)
  } finally {
    handlers.dispose()
  }
})

test('POST /pixel-world/theme-gen?stream=1 streams NDJSON progress and supports partial palette/room regeneration', async () => {
  let lastMode = ''
  const ctx = {
    connection: { admit: () => ({ peer: { principal: { kind: 'owner' } } }) },
    agentDefaultModel: {
      currentSelection: () => ({ provider: 'deepseek', model: 'deepseek-chat' }),
    },
    llm: {
      async prepareCall(cfg) {
        return {
          config: cfg,
          async *stream(opts) {
            const prompt = opts.messages[0].content[0].text
            if (prompt.includes('重新设计一套全新配色方案')) {
              lastMode = 'palette'
              yield { type: 'reasoning-delta', text: '选择暖琥珀色调' }
              yield {
                type: 'text-delta',
                text: JSON.stringify({
                  accent: '#ff8800',
                  ui: { bg: '#1a120a', hi: '#ff8800' },
                  roomColors: Array.from({ length: 8 }, () => ({ wallC1: '#2a1e12', floorC1: '#4a3220' })),
                }),
              }
            } else {
              lastMode = 'room'
              yield {
                type: 'text-delta',
                text: JSON.stringify({
                  place: '猫抓板角',
                  desc: '猫咪磨爪区',
                  room: {
                    wall: { style: 'wood', c1: '#5a3a22' },
                    floor: { style: 'planks', c1: '#8a6240' },
                    useDefaults: false,
                    props: [{ type: 'sofa', x: 30, y: 108, w: 50, c: '#d87a4a' }],
                  },
                }),
              }
            }
            yield { type: 'finish', reason: { kind: 'stop' } }
          },
        }
      },
    },
    get(k) { return this[k] },
    on() { return () => {} },
  }

  const handlers = createHandlers(ctx, Config({}))
  try {
    const res1 = makeRes()
    await handlers.prefixRoute(
      makeReq(
        { idea: '暖琥珀深夜风', mode: 'palette', currentPack: SAMPLE_PACK },
        { url: '/pixel-world/theme-gen?stream=1', accept: 'application/x-ndjson' },
      ),
      res1,
    )
    assert.equal(lastMode, 'palette')
    assert.match(res1.headers['content-type'], /^application\/x-ndjson/)
    const lines = res1.rawBody.trim().split('\n').map(l => JSON.parse(l))
    assert.equal(lines[0].type, 'start')
    assert.ok(lines.some(l => l.type === 'progress'))
    const done = lines.at(-1)
    assert.equal(done.type, 'done')
    assert.equal(done.ok, true)
    assert.equal(done.pack.accent, '#ff8800')
    assert.equal(done.pack.rooms[0].wall.c1, '#2a1e12')
    assert.equal(done.pack.rooms[0].props[0].type, 'sign')

    const res2 = makeRes()
    await handlers.prefixRoute(
      makeReq({ idea: '把休息区改成猫咖角', mode: 'room', roomIndex: 7, currentPack: SAMPLE_PACK }),
      res2,
    )
    assert.equal(lastMode, 'room')
    assert.equal(res2.statusCode, 200)
    assert.equal(res2.jsonBody.ok, true)
    assert.equal(res2.jsonBody.pack.places[7], '猫抓板角')
    assert.equal(res2.jsonBody.pack.rooms[7].props[0].type, 'sofa')
    assert.equal(res2.jsonBody.pack.places[0], '霓虹门')
  } finally {
    handlers.dispose()
  }
})

test('theme-gen returns clear diagnostic error when thinking exhausts max-tokens', async () => {
  const ctx = {
    connection: { admit: () => ({ peer: { principal: { kind: 'owner' } } }) },
    agentDefaultModel: { currentSelection: () => ({ provider: 'deepseek', model: 'deepseek-reasoner' }) },
    llm: {
      async prepareCall(cfg) {
        return {
          config: cfg,
          async *stream() {
            yield { type: 'reasoning-delta', text: '思考很久...' }
            yield { type: 'finish', reason: { kind: 'max-tokens' } }
          },
        }
      },
    },
    get(k) { return this[k] },
    on() { return () => {} },
  }

  const handlers = createHandlers(ctx, Config({}))
  try {
    const res = makeRes()
    await handlers.prefixRoute(makeReq({ idea: '魔法学院' }), res)
    assert.equal(res.statusCode, 502)
    assert.equal(res.jsonBody.ok, false)
    assert.match(res.jsonBody.error, /输出上限/)
  } finally {
    handlers.dispose()
  }
})

test('theme-gen supports style rules presets, character redesign, and freeform refine patches', async () => {
  const seenPrompts = []
  const ctx = {
    connection: { admit: () => ({ peer: { principal: { kind: 'owner' } } }) },
    agentDefaultModel: { currentSelection: () => ({ provider: 'deepseek', model: 'deepseek-chat' }) },
    llm: {
      async prepareCall(cfg) {
        return {
          config: cfg,
          async *stream(opts) {
            const prompt = opts.messages[0].content[0].text
            seenPrompts.push(prompt)
            if (prompt.includes('用户的修改要求')) {
              yield {
                type: 'text-delta',
                text: JSON.stringify({
                  label: '🌸 樱花夜市',
                  accent: '#ff88cc',
                  mascot: { name: '🐶 柴犬', petMsgs: ['汪！'], sound: 'poke' },
                  roomPatches: {
                    '3': {
                      place: '樱花核心',
                      room: {
                        wall: { style: 'wood', c1: '#4a2b36' },
                        floor: { style: 'planks', c1: '#704450' },
                        useDefaults: false,
                        props: [{ type: 'core', x: 74, y: 78, r: 16, c: '#ff88cc', c2: '#ffddee' }],
                      },
                    },
                  },
                }),
              }
            } else if (prompt.includes('重新设计一套全新主角穿搭')) {
              yield {
                type: 'text-delta',
                text: JSON.stringify({
                  character: { shape: 'cutout', outfit: 'hoodie', hat: 'beanie' },
                  subagent: { style: 'blob', c1: '#ff88cc' },
                  mascot: { name: '🦊 小狐狸', petMsgs: ['呜~'], sound: 'meow' },
                }),
              }
            } else {
              yield { type: 'text-delta', text: JSON.stringify(SAMPLE_PACK) }
            }
            yield { type: 'finish', reason: { kind: 'stop' } }
          },
        }
      },
    },
    get(k) { return this[k] },
    on() { return () => {} },
  }

  const handlers = createHandlers(ctx, Config({}))
  try {
    // 1. Rules preset injected into full generation prompt
    const rRules = makeRes()
    await handlers.prefixRoute(
      makeReq({ idea: '雪山温泉', rules: { mood: 'winter', shape: 'cutout', bgm: 'jazz' } }),
      rRules,
    )
    assert.equal(rRules.statusCode, 200)
    assert.match(seenPrompts[0], /冬日童话雪景风/)
    assert.match(seenPrompts[0], /cutout/)
    assert.match(seenPrompts[0], /"jazz"/)

    // 2. Conversational refine incremental patch
    const rRefine = makeRes()
    await handlers.prefixRoute(
      makeReq({ idea: '改成樱花粉、吉祥物换柴犬、第4间房换樱花核心', mode: 'refine', currentPack: SAMPLE_PACK }),
      rRefine,
    )
    assert.equal(rRefine.statusCode, 200)
    assert.equal(rRefine.jsonBody.ok, true)
    assert.equal(rRefine.jsonBody.pack.label, '🌸 樱花夜市')
    assert.equal(rRefine.jsonBody.pack.accent, '#ff88cc')
    assert.equal(rRefine.jsonBody.pack.mascot.name, '🐶 柴犬')
    assert.equal(rRefine.jsonBody.pack.places[3], '樱花核心')
    assert.equal(rRefine.jsonBody.pack.rooms[3].props[0].type, 'core')
    assert.equal(rRefine.jsonBody.pack.rooms[0].props[0].type, 'sign')

    // 3. Character + mascot redesign mode
    const rChar = makeRes()
    await handlers.prefixRoute(
      makeReq({ idea: '可爱风', mode: 'character', currentPack: SAMPLE_PACK }),
      rChar,
    )
    assert.equal(rChar.statusCode, 200)
    assert.equal(rChar.jsonBody.pack.character.shape, 'cutout')
    assert.equal(rChar.jsonBody.pack.subagent.style, 'blob')
    assert.equal(rChar.jsonBody.pack.mascot.name, '🦊 小狐狸')

    // 4. Empty refine idea returns 400
    const rEmptyRefine = makeRes()
    await handlers.prefixRoute(makeReq({ idea: '  ', mode: 'refine', currentPack: SAMPLE_PACK }), rEmptyRefine)
    assert.equal(rEmptyRefine.statusCode, 400)

    // 5. English lang='en' prompt generation
    const rEn = makeRes()
    await handlers.prefixRoute(
      makeReq({ idea: 'Cyberpunk ramen alley', lang: 'en', rules: { mood: 'cyber', shape: 'normal', bgm: 'synth' } }),
      rEn,
    )
    assert.equal(rEn.statusCode, 200)
    assert.match(seenPrompts[seenPrompts.length - 1], /You are a 16-bit pixel-art designer/)
    assert.match(seenPrompts[seenPrompts.length - 1], /Cyberpunk neon night/)
  } finally {
    handlers.dispose()
  }
})

test('POST /pixel-world/theme-gen returns 400 on empty idea and 503 when llm is absent', async () => {
  const ctx = {
    connection: { admit: () => ({ peer: { principal: { kind: 'owner' } } }) },
    get() { return undefined },
    on() { return () => {} },
  }
  const handlers = createHandlers(ctx, Config({}))
  try {
    const rEmpty = makeRes()
    await handlers.prefixRoute(makeReq({ idea: '   ' }), rEmpty)
    assert.equal(rEmpty.statusCode, 400)

    const rNoLlm = makeRes()
    await handlers.prefixRoute(makeReq({ idea: '太空火锅店' }), rNoLlm)
    assert.equal(rNoLlm.statusCode, 503)
  } finally {
    handlers.dispose()
  }
})
