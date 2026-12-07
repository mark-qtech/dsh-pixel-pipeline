import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { sanitizeThemePack } from '../server/theme-schema.js'

const ROOT = resolve(import.meta.dirname, '..')
const THEMES_DIR = resolve(ROOT, 'community', 'themes')
const INDEX_PATH = resolve(ROOT, 'community', 'index.json')

const files = readdirSync(THEMES_DIR).filter(f => f.endsWith('.json')).sort()
const items = []

for (const file of files) {
  const fullPath = resolve(THEMES_DIR, file)
  const raw = readFileSync(fullPath, 'utf8')
  const res = sanitizeThemePack(raw)
  if (!res.ok) {
    throw new Error(`Invalid community theme ${file}: ${res.errors.join('; ')}`)
  }
  const slug = basename(file, '.json')
  const pk = res.pack
  items.push({
    slug,
    id: pk.id,
    label: pk.label,
    author: pk.author || 'community',
    ...(pk.authorUrl ? { authorUrl: pk.authorUrl } : {}),
    summary: pk.summary || pk.descs?.[0] || '',
    tags: pk.tags && pk.tags.length ? pk.tags : ['社区投稿'],
    ...(pk.basedOn ? { basedOn: pk.basedOn } : {}),
    accent: pk.accent || '#ffcc4d',
    bgm: typeof pk.bgm === 'string' ? pk.bgm : 'chiptune',
    file: `community/themes/${file}`,
  })
}

const output = JSON.stringify({
  schemaVersion: 1,
  count: items.length,
  themes: items,
}, null, 2) + '\n'

if (process.argv.includes('--check')) {
  const existing = readFileSync(INDEX_PATH, 'utf8')
  if (existing !== output) {
    throw new Error('community/index.json is stale; run node scripts/build-community-index.mjs')
  }
} else {
  writeFileSync(INDEX_PATH, output, 'utf8')
  console.log(`Generated community/index.json (${items.length} themes)`)
}
