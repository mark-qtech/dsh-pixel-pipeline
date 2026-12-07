import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import { Config, createHandlers } from '../index.js'

function makeReq(bodyObj) {
  const req = new EventEmitter()
  req.url = '/pixel-world/theme-gen'
  req.method = 'POST'
  req.headers = { 'sec-fetch-site': 'same-origin', 'x-dsh-pixel-world': '1' }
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
    setHeader(k, v) { headers[k.toLowerCase()] = v },
    write(c) { chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(String(c))) },
    end(c) {
      if (c) this.write(c)
      const raw = Buffer.concat(chunks).toString('utf8')
      this.jsonBody = raw ? JSON.parse(raw) : null
    },
    on() {},
    removeListener() {},
  }
}

test('POST /pixel-world/theme-gen invokes DSH model, parses fenced JSON, and sanitizes unsafe content', async () => {
  const preparedCalls = []
  const fakePack = {
    format: 'dsh-pixel-world-theme@1',
    id: 'CyberNight',
    label: '🌃 赛博夜<script>alert(1)</script>市',
    accent: '#00f5d4',
    places: ['霓虹门', '安检闸', '内存栈', '量子核', '义体坊', '全息屏', '加密库', '天台摊'],
    rooms: [
      { wall: { style: 'brick', c1: '#141830' }, floor: { style: 'metal' }, props: [{ type: 'sign', x: 30, y: 20, text: 'RAMEN' }, { type: 'evil_script_prop', x: 1, y: 1 }] },
      { wall: { style: 'invalid_wall' }, floor: { style: 'invalid_floor' }, props: [] },
    ],
    bgm: 'synth',
  }

  const ctx = {
    connection: { admit: () => ({ peer: { principal: { kind: 'owner' } } }) },
    agentDefaultModel: {
      currentSelection: () => ({ provider: 'deepseek', model: 'deepseek-chat' }),
    },
    llm: {
      async prepareCall(cfg) {
        preparedCalls.push(cfg)
        return {
          config: cfg,
          async *stream() {
            const fenced = '```json\n' + JSON.stringify(fakePack) + '\n```'
            yield { type: 'text-delta', index: 0, text: fenced.slice(0, 60) }
            yield { type: 'text-delta', index: 0, text: fenced.slice(60) }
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
    assert.equal(res.jsonBody.model, 'deepseek/deepseek-chat')
    assert.equal(preparedCalls[0].provider, 'deepseek')
    assert.equal(preparedCalls[0].model, 'deepseek-chat')

    const pack = res.jsonBody.pack
    assert.equal(pack.format, 'dsh-pixel-world-theme@1')
    assert.equal(pack.id, 'cybernight')
    assert.ok(!pack.label.includes('<script>'))
    assert.equal(pack.rooms.length, 8)
    assert.deepEqual(pack.rooms[0].props.map(p => p.type), ['sign'])
    assert.equal(pack.rooms[1].wall.style, 'brick')
    assert.equal(pack.rooms[1].floor.style, 'planks')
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
