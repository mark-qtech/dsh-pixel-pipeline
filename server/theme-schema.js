import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import vm from 'node:vm'

const sandbox = {
  Math, Date, JSON, Object, Array, Number, String, Boolean, Set, Map, RegExp, Uint8Array, Error, isFinite,
  crypto: globalThis.crypto,
}
sandbox.globalThis = sandbox
sandbox.window = sandbox
vm.runInNewContext(readFileSync(resolve(import.meta.dirname, '..', 'themekit.js'), 'utf8'), sandbox, { filename: 'themekit.js' })

export const {
  FORMAT,
  WALL_STYLES,
  FLOOR_STYLES,
  PROP_TYPES,
  BGM_PRESETS,
  UI_KEYS,
  isShortId,
  generateShortId,
  extractJsonObject,
  sanitizeThemePack,
  sanitizeThemePatch,
  mergePartialTheme,
  buildThemePrompt,
} = sandbox.PixelThemeCore
