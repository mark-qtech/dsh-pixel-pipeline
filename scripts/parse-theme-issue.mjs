import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { deflateRawSync, inflateRawSync } from 'node:zlib'
import { extractJsonObject, sanitizeThemePack } from '../server/theme-schema.js'

const PAGES_BASE = 'https://mark-qtech.github.io/dsh-pixel-world'

export function decodeSharePack(text) {
  if (typeof text !== 'string') return null
  const trimmed = text.trim()
  const m = trimmed.match(/(?:^|[#?&\s`])pack=([zj][A-Za-z0-9_-]{16,})(?:$|[\s)\]>'"`])/)
    || (!trimmed.includes('{') ? trimmed.match(/^([zj][A-Za-z0-9_-]{24,})$/) : null)
  if (!m) return null
  const code = m[1]
  const kind = code[0]
  const buf = Buffer.from(code.slice(1), 'base64url')
  if (buf.length > 260_000) throw new Error('压缩主题包超出大小上限')
  const rawBytes = kind === 'z'
    ? inflateRawSync(buf, { maxOutputLength: 300_000 })
    : buf
  const parsed = JSON.parse(rawBytes.toString('utf8'))
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
  return parsed
}

export function encodeSharePack(pack) {
  const buf = deflateRawSync(Buffer.from(JSON.stringify(pack), 'utf8'))
  return 'z' + buf.toString('base64url')
}

function parseIssueFormSections(body) {
  const sections = {}
  const lines = String(body || '').replace(/\r\n/g, '\n').split('\n')
  let curKey = ''
  let curLines = []
  const flush = () => {
    if (!curKey) return
    const val = curLines.join('\n').trim()
    sections[curKey] = val === '_No response_' ? '' : val
  }
  for (const line of lines) {
    const h = line.match(/^###\s+(.+?)\s*$/)
    if (h) {
      flush()
      curKey = h[1]
      curLines = []
    } else if (curKey) {
      curLines.push(line)
    }
  }
  flush()
  return sections
}

function pickSection(sections, patterns) {
  for (const [k, v] of Object.entries(sections)) {
    if (patterns.some(re => re.test(k))) return v
  }
  return ''
}

export function parseThemeIssueBody(body, { issueAuthor = '' } = {}) {
  const sections = parseIssueFormSections(body)
  const rawSlug = pickSection(sections, [/slug/i, /英文短/])
  const rawSummary = pickSection(sections, [/一句话介绍/, /summary/i])
  const rawTags = pickSection(sections, [/分类标签/, /tags/i])
  const rawAuthor = pickSection(sections, [/作者署名/, /author/i])
  const rawPayload = pickSection(sections, [/主题数据包/, /主题 JSON/, /json/i]) || String(body || '')

  let rawObj = null
  let sourceKind = 'json'
  try {
    rawObj = decodeSharePack(rawPayload)
    if (rawObj) sourceKind = 'pack'
  } catch (err) {
    return { ok: false, errors: [`主题压缩包解压失败：${err?.message || String(err)}`] }
  }
  if (!rawObj) {
    rawObj = extractJsonObject(rawPayload)
    sourceKind = 'json'
  }
  if (!rawObj) {
    return { ok: false, errors: ['未在投稿内容中识别到有效的 #pack=... 试玩链接或 dsh-pixel-world-theme@1 JSON'] }
  }

  const cleanSlug = (rawSlug || rawObj.id || '')
    .replace(/^u_/, '')
    .replace(/_/g, '-')
    .replace(/[^a-z0-9-]/gi, '')
    .toLowerCase()
    .slice(0, 32)
  if (!cleanSlug || cleanSlug.length < 2) {
    return { ok: false, errors: ['slug 无效：请提供 2~32 位小写字母/数字/短横线英文短 ID'] }
  }

  const merged = { ...rawObj, id: cleanSlug }
  if (rawSummary) merged.summary = rawSummary
  if (rawTags) {
    const parsedTags = rawTags.split(/[,，、\s]+/).map(s => s.replace(/^#/, '').trim()).filter(Boolean)
    if (parsedTags.length) merged.tags = parsedTags
  }
  const handle = rawAuthor || (issueAuthor ? `@${issueAuthor.replace(/^@/, '')}` : '')
  if (handle) merged.author = handle
  if (issueAuthor && /^[a-z0-9-]+$/i.test(issueAuthor)) {
    merged.authorUrl = `https://github.com/${issueAuthor}`
  }

  const sanitized = sanitizeThemePack(merged)
  if (!sanitized.ok) {
    return { ok: false, errors: sanitized.errors }
  }
  const pack = sanitized.pack
  const propCount = pack.rooms.reduce((sum, r) => sum + (Array.isArray(r.props) ? r.props.length : 0), 0)
  const shareUrl = `${PAGES_BASE}/#pack=${encodeSharePack(pack)}`

  return {
    ok: true,
    slug: cleanSlug,
    sourceKind,
    pack,
    propCount,
    warnings: sanitized.errors,
    shareUrl,
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2)
  const body = process.env.ISSUE_BODY || ''
  const issueAuthor = process.env.ISSUE_AUTHOR || ''
  const res = parseThemeIssueBody(body, { issueAuthor })

  if (args.includes('--write')) {
    if (!res.ok) {
      console.error(res.errors.join('\n'))
      process.exit(1)
    }
    const ROOT = resolve(import.meta.dirname, '..')
    const outPath = resolve(ROOT, 'community', 'themes', `${res.slug}.json`)
    writeFileSync(outPath, JSON.stringify(res.pack, null, 2) + '\n', 'utf8')
    console.log(`Wrote ${outPath} (${res.pack.label}, ${res.propCount} props)`)
    process.exit(0)
  }

  if (args.includes('--validate')) {
    console.log(JSON.stringify(res))
    process.exit(0)
  }
}
