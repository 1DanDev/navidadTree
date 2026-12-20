export type BaseKind = 'pot' | 'box' | 'skirt'
export type Topper = 'star' | 'bow' | 'none'
export type LightMode = 'steady' | 'blink' | 'wave'

export interface TreeConfig {
  treeColor: string
  trunkColor: string
  ornamentColors: string[]
  ornamentCount: number
  ornamentFinish: 'gloss' | 'matte'
  lightColors: string[]
  lightCount: number
  lightMode: LightMode
  base: BaseKind
  baseColor: string
  topper: Topper
  topperColor: string
  bg: string
}

export const DEFAULT_CONFIG: TreeConfig = {
  treeColor: '#2e8b57',
  trunkColor: '#7a4a2e',
  ornamentColors: ['#d62839', '#f4c430'],
  ornamentCount: 28,
  ornamentFinish: 'gloss',
  lightColors: ['#ffd27a'],
  lightCount: 60,
  lightMode: 'blink',
  base: 'pot',
  baseColor: '#b23a3a',
  topper: 'star',
  topperColor: '#ffd700',
  bg: '#0d1b2a',
}

export const TREE_COLORS = ['#2e8b57', '#1f5f3f', '#3fa34d', '#7fb3a6', '#f2f2f2', '#e8a1c4', '#9b7fd1', '#1b3b6f', '#c9a227', '#c0392b', '#222222']
export const ORNAMENT_COLORS = ['#d62839', '#f4c430', '#c0c0c0', '#1e88e5', '#8e44ad', '#ff7eb6', '#ffffff', '#2ecc71', '#ff8c00', '#111111']
export const LIGHT_COLORS = ['#ffd27a', '#ffffff', '#7ec8ff', '#ff6b6b', '#7dff8a', '#d58bff', '#ffb3e6']
export const BASE_COLORS = ['#b23a3a', '#8b5a2b', '#f2f2f2', '#2c3e50', '#c9a227', '#2e8b57', '#e8a1c4']
export const BG_COLORS = ['#0d1b2a', '#2b0f1f', '#0f2b1d', '#1a1033', '#f6efe6', '#7a1f2b']
export const WRAP_COLORS = ['#c0392b', '#1e88e5', '#2e8b57', '#8e44ad', '#f4c430', '#ff7eb6', '#ecf0f1', '#111111']

const hex = (v: unknown, d: string) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : d)
const hexList = (v: unknown, d: string[]) => {
  if (!Array.isArray(v)) return d
  const out = v.filter((x) => typeof x === 'string' && /^#[0-9a-fA-F]{6}$/.test(x)).slice(0, 6)
  return out.length ? out : d
}
const pick = <T extends string>(v: unknown, opts: readonly T[], d: T): T => (opts.includes(v as T) ? (v as T) : d)
const num = (v: unknown, min: number, max: number, d: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : d

/** Normaliza una configuración que viene del servidor o de la URL. */
export function normalizeConfig(raw: unknown): TreeConfig {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const d = DEFAULT_CONFIG
  return {
    treeColor: hex(r.treeColor, d.treeColor),
    trunkColor: hex(r.trunkColor, d.trunkColor),
    ornamentColors: hexList(r.ornamentColors, d.ornamentColors),
    ornamentCount: num(r.ornamentCount, 0, 60, d.ornamentCount),
    ornamentFinish: pick(r.ornamentFinish, ['gloss', 'matte'] as const, d.ornamentFinish),
    lightColors: hexList(r.lightColors, d.lightColors),
    lightCount: num(r.lightCount, 0, 150, d.lightCount),
    lightMode: pick(r.lightMode, ['steady', 'blink', 'wave'] as const, d.lightMode),
    base: pick(r.base, ['pot', 'box', 'skirt'] as const, d.base),
    baseColor: hex(r.baseColor, d.baseColor),
    topper: pick(r.topper, ['star', 'bow', 'none'] as const, d.topper),
    topperColor: hex(r.topperColor, d.topperColor),
    bg: hex(r.bg, d.bg),
  }
}

/** Fondo claro u oscuro, para elegir color de texto. */
export function isLight(hexColor: string) {
  const n = parseInt(hexColor.slice(1), 16)
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
  return 0.299 * r + 0.587 * g + 0.114 * b > 150
}
