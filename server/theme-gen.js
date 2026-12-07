import { buildThemePrompt, mergePartialTheme, sanitizeThemePack } from './theme-schema.js'

const MAX_INFLIGHT = 2
const GEN_TIMEOUT_MS = 180_000
const MAX_IDEA_CHARS = 240
const FULL_MAX_TOKENS = 16_384
const PARTIAL_MAX_TOKENS = 4_096

function getService(ctx, name) {
  for (const target of [ctx, ctx?.root]) {
    if (!target) continue
    try {
      const svc = target.get?.(name)
      if (svc !== undefined) return svc
    } catch {}
    if (target[name] !== undefined) return target[name]
  }
  return undefined
}

function addCandidate(list, seen, provider, model) {
  const p = typeof provider === 'string' ? provider.trim() : ''
  const m = typeof model === 'string' ? model.trim() : ''
  if (!p || !m) return
  const key = `${p}\0${m}`
  if (seen.has(key)) return
  seen.add(key)
  list.push({ provider: p, model: m })
}

export async function resolveModelCandidates(ctx, config, adapter) {
  const list = []
  const seen = new Set()

  const cfgProvider = typeof config?.themeGenProvider?.get === 'function'
    ? config.themeGenProvider.get()
    : config?.themeGenProvider
  const cfgModel = typeof config?.themeGenModel?.get === 'function'
    ? config.themeGenModel.get()
    : config?.themeGenModel
  addCandidate(list, seen, cfgProvider, cfgModel)

  const defaultModelSvc = getService(ctx, 'agentDefaultModel')
  if (typeof defaultModelSvc?.currentSelection === 'function') {
    try {
      const sel = defaultModelSvc.currentSelection()
      addCandidate(list, seen, sel?.provider, sel?.model)
    } catch {}
  }

  const recent = adapter?.getLastModelRoute?.()
  addCandidate(list, seen, recent?.provider, recent?.model)

  const llm = getService(ctx, 'llm')
  if (llm && typeof llm.listModels === 'function') {
    // 优先遍历已实际激活注册的 provider（listProviders）
    if (typeof llm.listProviders === 'function') {
      try {
        const providers = llm.listProviders() || []
        for (const entry of providers) {
          const pid = typeof entry === 'string' ? entry : (entry?.id || entry?.provider)
          if (!pid) continue
          const models = await llm.listModels(pid).catch(() => [])
          if (Array.isArray(models)) {
            for (const m of models) {
              if (m?.id) addCandidate(list, seen, pid, m.id)
            }
          }
        }
      } catch {}
    }

    // 兼容旧版或仅暴露 listConfigurableProviders 的宿主
    if (list.length === 0 && typeof llm.listConfigurableProviders === 'function') {
      try {
        const providers = llm.listConfigurableProviders() || []
        for (const entry of providers) {
          const pid = entry?.provider || entry?.id
          if (!pid) continue
          const models = await llm.listModels(pid).catch(() => [])
          if (Array.isArray(models) && models.length && models[0]?.id) {
            addCandidate(list, seen, pid, models[0].id)
          }
        }
      } catch {}
    }
  }

  return list
}

export async function resolveModelRoute(ctx, config, adapter) {
  const candidates = await resolveModelCandidates(ctx, config, adapter)
  return candidates[0] || null
}

function createAbortSignal(timeoutMs, externalSignal) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new Error('theme generation timed out')), timeoutMs)
  timer.unref?.()
  const onExternal = () => controller.abort(externalSignal?.reason || new Error('aborted'))
  if (externalSignal) {
    if (externalSignal.aborted) onExternal()
    else externalSignal.addEventListener('abort', onExternal, { once: true })
  }
  return {
    signal: controller.signal,
    cleanup() {
      clearTimeout(timer)
      externalSignal?.removeEventListener?.('abort', onExternal)
    },
  }
}

function selectLowestReasoningEffort(modelInfo) {
  const efforts = modelInfo?.reasoning?.efforts
  if (!Array.isArray(efforts) || efforts.length === 0) return undefined
  const ids = efforts.map(e => (typeof e === 'string' ? e : e?.id)).filter(Boolean)
  for (const preferred of ['off', 'none', 'minimal', 'low']) {
    if (ids.includes(preferred)) return preferred
  }
  return undefined
}

async function prepareFirstWorkingCall(llm, candidates, maxTokens, signal) {
  let lastError = null
  for (const route of candidates) {
    try {
      const call = await llm.prepareCall(
        {
          provider: route.provider,
          model: route.model,
          maxTokens,
        },
        signal,
        (controls, modelInfo) => {
          const next = { ...controls }
          const effort = selectLowestReasoningEffort(modelInfo)
          if (effort !== undefined) next.reasoningEffort = effort
          const maxOut = Number.isInteger(modelInfo?.maxOutputTokens) && modelInfo.maxOutputTokens > 0
            ? modelInfo.maxOutputTokens
            : (Number.isInteger(modelInfo?.limit?.output) && modelInfo.limit.output > 0 ? modelInfo.limit.output : 0)
          if (maxOut > 0 && maxOut < next.maxTokens) {
            next.maxTokens = maxOut
          }
          return next
        },
      )
      return { call, route }
    } catch (err) {
      lastError = err
      if (signal.aborted) throw err
    }
  }
  throw lastError || new Error('未找到可用的模型路由')
}

export function createThemeGenerator(ctx, config, adapter) {
  let inflight = 0

  return async function generateThemePack(input, externalSignal, onProgress) {
    const reqObj = (input && typeof input === 'object')
      ? input
      : { idea: input, mode: 'full' }
    const mode = ['full', 'palette', 'quips', 'room', 'character', 'refine'].includes(reqObj.mode) ? reqObj.mode : 'full'
    const idea = typeof reqObj.idea === 'string'
      ? reqObj.idea.replace(/\s+/g, ' ').trim().slice(0, MAX_IDEA_CHARS)
      : ''
    const currentPack = reqObj.currentPack && typeof reqObj.currentPack === 'object' ? reqObj.currentPack : null
    const roomIndex = Math.max(0, Math.min(7, Number(reqObj.roomIndex) || 0))
    const rules = reqObj.rules && typeof reqObj.rules === 'object' ? reqObj.rules : null
    const lang = reqObj.lang === 'en' ? 'en' : 'zh'

    if (!idea && (mode === 'full' || mode === 'refine')) {
      return { ok: false, status: 400, error: mode === 'refine' ? '请告诉 AI 你想怎么修改' : '请输入主题创意描述（idea）' }
    }
    if (mode !== 'full' && !currentPack) {
      return { ok: false, status: 400, error: '局部重生成需要提供当前主题包' }
    }
    if (inflight >= MAX_INFLIGHT) {
      return { ok: false, status: 429, error: '主题生成队列繁忙，请稍后再试' }
    }

    const llm = getService(ctx, 'llm')
    if (!llm || typeof llm.prepareCall !== 'function') {
      return { ok: false, status: 503, error: 'DSH 模型服务（ctx.llm）当前未就绪，请改用复制提示词手动导入' }
    }

    const candidates = await resolveModelCandidates(ctx, config, adapter)
    if (candidates.length === 0) {
      return { ok: false, status: 503, error: '未检测到可用的 DSH 模型配置，请先在 DSH 设置中登录或配置 API Key' }
    }

    inflight++
    const { signal, cleanup } = createAbortSignal(GEN_TIMEOUT_MS, externalSignal)
    const emit = (payload) => {
      try { onProgress?.(payload) } catch {}
    }

    try {
      const targetMaxTokens = mode === 'full' ? FULL_MAX_TOKENS : (mode === 'refine' ? 8_192 : PARTIAL_MAX_TOKENS)
      const { call, route } = await prepareFirstWorkingCall(llm, candidates, targetMaxTokens, signal)
      const modelLabel = `${route.provider}/${route.model}`
      emit({ type: 'start', model: modelLabel, mode })

      const prompt = buildThemePrompt(idea || currentPack?.label || (lang === 'en' ? 'Pixel World' : '像素世界'), { mode, currentPack, roomIndex, rules, lang })
      const options = {
        ...call.config,
        system: 'You are a 16-bit pixel-art theme designer for dsh-pixel-world. Output strictly one compact valid JSON object with zero markdown fences, zero comments, and zero extra prose.',
        messages: [
          {
            role: 'user',
            content: [{ type: 'text', text: prompt }],
          },
        ],
        sessionId: 'dsh-pixel-world-theme-gen',
        purpose: 'pixel-world-theme-gen',
        signal,
      }

      let rawText = ''
      let endBlocksText = ''
      let reasoningChars = 0
      let lastProgressAt = 0
      let finish = null

      for await (const chunk of call.stream(options)) {
        if (signal.aborted) break
        if (chunk?.type === 'reasoning-delta' && typeof chunk.text === 'string') {
          reasoningChars += chunk.text.length
          const now = Date.now()
          if (now - lastProgressAt >= 280) {
            lastProgressAt = now
            emit({ type: 'progress', phase: 'thinking', chars: reasoningChars, model: modelLabel })
          }
        } else if (chunk?.type === 'text-delta' && typeof chunk.text === 'string') {
          rawText += chunk.text
          const now = Date.now()
          if (now - lastProgressAt >= 220) {
            lastProgressAt = now
            emit({ type: 'progress', phase: 'writing', chars: rawText.length, model: modelLabel })
          }
        } else if (chunk?.type === 'block-end' && chunk.block?.type === 'text' && typeof chunk.block.text === 'string') {
          endBlocksText += chunk.block.text
        } else if (chunk?.type === 'finish') {
          finish = chunk.reason
        }
      }

      if (finish && (finish.kind === 'error' || finish.kind === 'aborted')) {
        const msg = finish.failure?.message || finish.failure?.code || finish.kind
        return {
          ok: false,
          status: 502,
          error: `模型生成失败（${modelLabel}）：${msg}`,
        }
      }

      const candidate = rawText.trim() || endBlocksText.trim()
      if (!candidate && finish?.kind === 'max-tokens') {
        return {
          ok: false,
          status: 502,
          error: `模型（${modelLabel}）思考消耗完输出上限，未返回 JSON；请重试或切换更快的对话模型`,
        }
      }

      const result = mode === 'full'
        ? sanitizeThemePack(candidate)
        : mergePartialTheme(mode, currentPack, candidate, roomIndex)

      if (!result.ok) {
        const extra = finish?.kind === 'max-tokens'
          ? '（模型输出达到长度上限被截断，请重试或精简创意描述）'
          : ''
        return {
          ok: false,
          status: 422,
          error: result.errors.join('；') + extra,
        }
      }

      return {
        ok: true,
        status: 200,
        pack: result.pack,
        warnings: result.errors,
        model: modelLabel,
        mode,
      }
    } catch (err) {
      return {
        ok: false,
        status: err?.name === 'AbortError' || signal.aborted ? 504 : 502,
        error: `主题生成异常：${err?.message || String(err)}`,
      }
    } finally {
      cleanup()
      inflight = Math.max(0, inflight - 1)
    }
  }
}
