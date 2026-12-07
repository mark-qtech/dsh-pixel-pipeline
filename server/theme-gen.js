import { buildThemePrompt, sanitizeThemePack } from './theme-schema.js'

const MAX_INFLIGHT = 2
const GEN_TIMEOUT_MS = 60_000
const MAX_IDEA_CHARS = 200

function getService(ctx, name) {
  try {
    const svc = ctx?.get?.(name)
    if (svc !== undefined) return svc
  } catch {}
  return ctx?.[name]
}

export async function resolveModelRoute(ctx, config, adapter) {
  const cfgProvider = typeof config?.themeGenProvider?.get === 'function'
    ? config.themeGenProvider.get()
    : config?.themeGenProvider
  const cfgModel = typeof config?.themeGenModel?.get === 'function'
    ? config.themeGenModel.get()
    : config?.themeGenModel
  if (typeof cfgProvider === 'string' && cfgProvider.trim() && typeof cfgModel === 'string' && cfgModel.trim()) {
    return { provider: cfgProvider.trim(), model: cfgModel.trim() }
  }

  const defaultModelSvc = getService(ctx, 'agentDefaultModel')
  if (typeof defaultModelSvc?.currentSelection === 'function') {
    try {
      const sel = defaultModelSvc.currentSelection()
      if (sel?.provider && sel?.model) return { provider: sel.provider, model: sel.model }
    } catch {}
  }

  const recent = adapter?.getLastModelRoute?.()
  if (recent?.provider && recent?.model) return recent

  const llm = getService(ctx, 'llm')
  if (llm && typeof llm.listConfigurableProviders === 'function' && typeof llm.listModels === 'function') {
    try {
      const providers = llm.listConfigurableProviders() || []
      for (const entry of providers) {
        const pid = entry?.provider
        if (!pid) continue
        const models = await llm.listModels(pid).catch(() => [])
        if (Array.isArray(models) && models.length && models[0]?.id) {
          return { provider: pid, model: models[0].id }
        }
      }
    } catch {}
  }

  return null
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

export function createThemeGenerator(ctx, config, adapter) {
  let inflight = 0

  return async function generateThemePack(ideaRaw, externalSignal) {
    const idea = typeof ideaRaw === 'string' ? ideaRaw.replace(/\s+/g, ' ').trim().slice(0, MAX_IDEA_CHARS) : ''
    if (!idea) {
      return { ok: false, status: 400, error: '请输入主题创意描述（idea）' }
    }
    if (inflight >= MAX_INFLIGHT) {
      return { ok: false, status: 429, error: '主题生成队列繁忙，请稍后再试' }
    }

    const llm = getService(ctx, 'llm')
    if (!llm || typeof llm.prepareCall !== 'function') {
      return { ok: false, status: 503, error: 'DSH 模型服务（ctx.llm）当前未就绪，请改用复制提示词手动导入' }
    }

    const route = await resolveModelRoute(ctx, config, adapter)
    if (!route?.provider || !route?.model) {
      return { ok: false, status: 503, error: '未检测到可用的 DSH 默认模型配置，请先在设置中配置模型' }
    }

    inflight++
    const { signal, cleanup } = createAbortSignal(GEN_TIMEOUT_MS, externalSignal)
    try {
      const prompt = buildThemePrompt(idea)
      const call = await llm.prepareCall({
        provider: route.provider,
        model: route.model,
        maxTokens: 4096,
      }, signal)

      const options = {
        ...call.config,
        system: 'You are a 16-bit pixel-art theme designer for dsh-pixel-world. Output strictly one valid JSON object matching dsh-pixel-world-theme@1 with zero markdown or prose.',
        messages: [
          {
            role: 'user',
            content: [{ type: 'text', text: prompt }],
          },
        ],
        signal,
      }

      let rawText = ''
      let endBlocksText = ''
      let finish = null
      for await (const chunk of call.stream(options)) {
        if (signal.aborted) break
        if (chunk?.type === 'text-delta' && typeof chunk.text === 'string') {
          rawText += chunk.text
        } else if (chunk?.type === 'block-end' && chunk.block?.type === 'text' && typeof chunk.block.text === 'string') {
          endBlocksText += chunk.block.text
        } else if (chunk?.type === 'finish') {
          finish = chunk.reason
        }
      }

      if (finish && (finish.kind === 'error' || finish.kind === 'aborted')) {
        return {
          ok: false,
          status: 502,
          error: `模型生成失败：${finish.failure?.message || finish.kind}`,
        }
      }

      const candidate = rawText.trim() || endBlocksText.trim()
      const result = sanitizeThemePack(candidate)
      if (!result.ok) {
        return {
          ok: false,
          status: 422,
          error: result.errors.join('；'),
        }
      }

      return {
        ok: true,
        status: 200,
        pack: result.pack,
        warnings: result.errors,
        model: `${route.provider}/${route.model}`,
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
