const CONTROL_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\p{Bidi_Control}\p{Cs}\u00ad\u200b\u2060-\u206f\ufffc]/gu
const SENSITIVE_QUERY_RE = /([?&](?:token|key|api_?key|secret|password|passwd|auth|access_token|refresh_token|sig|signature|code|session)=)[^&#\s]+/gi
const AUTH_HEADER_RE = /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{6,}/gi
const KEY_PREFIX_RE = /\b(?:(?:sk|pk|rk|ak|xoxb|xoxp|xoxa|xoxr|glpat)[_-]|(?:ghp|gho|ghu|ghs|ghr|github_pat|hf|npm|dsh)_)[A-Za-z0-9._-]{8,}\b/g
const GOOGLE_KEY_RE = /\bAIza[A-Za-z0-9_-]{12,}\b/g
const JWT_RE = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}(?:\.[A-Za-z0-9_-]*)?/g
const ENV_ASSIGN_RE = /([A-Za-z0-9_.-]*(?:API[_-]?KEY|SECRET|TOKEN|PASSWORD|PASSWD|AUTH(?:ORIZATION)?|COOKIE|CREDENTIAL|PRIVATE[_-]?KEY)[A-Za-z0-9_.-]*)\s*([=:]|\s+)\s*["']?([^\s"',;}{]{4,})["']?/gi
const CLI_FLAG_RE = /(--?(?:token|api-?key|secret|password|passwd|auth)\s*[=\s]\s*)["']?([^\s"']{4,})["']?/gi

export function redactSecrets(input) {
  if (typeof input !== 'string' || !input) return ''
  return input
    .replace(CONTROL_RE, '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(SENSITIVE_QUERY_RE, '$1[REDACTED]')
    .replace(AUTH_HEADER_RE, '$1 [REDACTED]')
    .replace(JWT_RE, '[REDACTED]')
    .replace(KEY_PREFIX_RE, '[REDACTED]')
    .replace(GOOGLE_KEY_RE, '[REDACTED]')
    .replace(ENV_ASSIGN_RE, '$1$2[REDACTED]')
    .replace(CLI_FLAG_RE, '$1[REDACTED]')
}

export function truncateClean(input, maxLen = 64) {
  const s = String(input ?? '').replace(/\s+/gu, ' ').trim()
  if (s.length <= maxLen) return s
  if (maxLen <= 1) return s.slice(0, maxLen)
  const slice = s.slice(0, maxLen - 1).replace(/[\ud800-\udbff]$/, '').trimEnd()
  return slice + '…'
}

export function safeSummary(input, maxLen = 64) {
  return truncateClean(redactSecrets(typeof input === 'string' ? input : ''), maxLen)
}

export function compactPath(rawPath) {
  if (typeof rawPath !== 'string' || !rawPath.trim()) return ''
  const cleaned = redactSecrets(rawPath).replace(/\\/g, '/').trim()
  const parts = cleaned.split('/').filter(Boolean)
  const tail = parts.length > 2 ? parts.slice(-2).join('/') : parts.join('/')
  return truncateClean(tail, 40)
}

export function summarizeWorkspace(rawPath) {
  if (typeof rawPath !== 'string' || !rawPath.trim()) return ''
  const parts = rawPath.replace(/\\/g, '/').replace(/\/+$/, '').trim().split('/').filter(Boolean)
  const rawBase = parts.length ? parts[parts.length - 1] : ''
  const base = redactSecrets(rawBase).trim()
  if (!base || base === '.' || base === '..' || /^[A-Za-z]:$/.test(base) || base.includes('[REDACTED]')) return ''
  return truncateClean(base, 20)
}

export function compactUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return ''
  try {
    const u = new URL(rawUrl.trim())
    const path = u.pathname === '/' ? '' : u.pathname
    return truncateClean(`${u.host}${redactSecrets(path)}`, 44)
  } catch {
    return safeSummary(rawUrl, 40)
  }
}

const TOOL_MAP = new Map([
  ['bash', 'bash'],
  ['ops_bash', 'bash'],
  ['shell', 'bash'],
  ['pwsh', 'bash'],
  ['ops_pwsh', 'bash'],
  ['terminal', 'bash'],
  ['job_output', 'bash'],
  ['job_list', 'bash'],
  ['job_kill', 'bash'],
  ['subagent', 'subagent'],
  ['subagent_fork', 'subagent'],
  ['spawn_teammate', 'subagent'],
  ['send_message', 'subagent'],
  ['wait_agent', 'subagent'],
  ['list_agents', 'subagent'],
  ['interrupt_agent', 'subagent'],
  ['workflow', 'subagent'],
  ['fs.read', 'fs.read'],
  ['read_file', 'fs.read'],
  ['ops_inspect_local_file', 'fs.read'],
  ['read_image', 'fs.read'],
  ['read_original_image', 'fs.read'],
  ['skill', 'fs.read'],
  ['present', 'fs.read'],
  ['fs.glob', 'fs.glob'],
  ['glob', 'fs.glob'],
  ['ops_glob', 'fs.glob'],
  ['grep', 'fs.glob'],
  ['ops_grep', 'fs.glob'],
  ['list_dir', 'fs.glob'],
  ['list_files', 'fs.glob'],
  ['lsp', 'fs.glob'],
  ['todo.write', 'todo.write'],
  ['todo_write', 'todo.write'],
  ['create_goal', 'todo.write'],
  ['update_goal', 'todo.write'],
  ['team_task_create', 'todo.write'],
  ['team_task_update', 'todo.write'],
  ['team_task_list', 'todo.write'],
  ['fs.edit', 'fs.edit'],
  ['edit_file', 'fs.edit'],
  ['edit', 'fs.edit'],
  ['write_file', 'fs.edit'],
  ['write', 'fs.edit'],
  ['ops_replace', 'fs.edit'],
  ['str_replace_editor', 'fs.edit'],
  ['web.search', 'web.search'],
  ['web_search', 'web.search'],
  ['web.fetch', 'web.fetch'],
  ['web_fetch', 'web.fetch'],
  ['browser_use', 'web.fetch'],
])

export function mapToolName(rawName) {
  const clean = safeSummary(String(rawName || 'tool'), 32).toLowerCase()
  return TOOL_MAP.get(clean) || safeSummary(String(rawName || 'tool'), 24)
}

function parseArgsObject(rawArgs) {
  if (!rawArgs) return null
  if (typeof rawArgs === 'object' && !Array.isArray(rawArgs)) return rawArgs
  if (typeof rawArgs === 'string') {
    const trimmed = rawArgs.trim()
    if (!trimmed.startsWith('{')) return null
    try {
      const parsed = JSON.parse(trimmed)
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null
    } catch {
      return null
    }
  }
  return null
}

export function summarizeToolTarget(rawName, rawArgs) {
  const mapped = mapToolName(rawName)
  const args = parseArgsObject(rawArgs)
  if (!args) return ''

  if (mapped === 'bash') {
    const cmd = args.command ?? args.cmd ?? args.script ?? ''
    if (typeof cmd === 'string' && cmd.trim()) {
      const firstLine = cmd.split(/[\r\n]/)[0]
      return safeSummary(firstLine, 38)
    }
    return ''
  }

  if (mapped === 'web.fetch') {
    const url = args.url ?? args.uri ?? ''
    if (typeof url === 'string' && url.trim()) return compactUrl(url)
    return ''
  }

  if (mapped === 'web.search') {
    const q = args.query ?? args.q ?? args.queries?.[0] ?? ''
    return safeSummary(String(q || ''), 36)
  }

  if (mapped === 'todo.write') {
    const todos = Array.isArray(args.todos) ? args.todos : Array.isArray(args.items) ? args.items : null
    if (todos) return `${todos.length} 项任务`
    if (typeof args.title === 'string') return safeSummary(args.title, 32)
    return ''
  }

  if (mapped === 'subagent') {
    const desc = args.description ?? args.role ?? args.name ?? args.task ?? ''
    return safeSummary(String(desc || ''), 32)
  }

  const filePath = args.path ?? args.file_path ?? args.filePath ?? args.target_file ?? args.target ?? args.directory ?? args.dir ?? ''
  if (typeof filePath === 'string' && filePath.trim()) return compactPath(filePath)

  const pattern = args.pattern ?? args.glob ?? args.query ?? args.symbol ?? ''
  if (typeof pattern === 'string' && pattern.trim()) return safeSummary(pattern, 34)

  const skillName = args.name ?? args.skill ?? ''
  if (typeof skillName === 'string' && skillName.trim()) return safeSummary(skillName, 32)

  return ''
}

export function extractMessageText(message) {
  if (!message) return ''
  if (typeof message === 'string') return message
  const content = message.content
  if (typeof content === 'string') return content
  if (Array.isArray(content)) {
    for (const block of content) {
      if (block && block.type === 'text' && typeof block.text === 'string' && block.text.trim()) {
        return block.text
      }
    }
  }
  return ''
}

export function summarizeUserMessage(message) {
  const txt = extractMessageText(message)
  return safeSummary(txt, 36)
}
