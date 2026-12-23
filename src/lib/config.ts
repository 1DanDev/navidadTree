export type BaseKind = 'pot' | 'box' | 'skirt'
export const ORNAMENT_SHAPES = ['sphere', 'cup', 'rubik', 'note', 'basket', 'gamepad', 'mouse', 'keyboard', 'cat', 'paw'] as const
export type OrnamentShape = (typeof ORNAMENT_SHAPES)[number]
export const ORNAMENT_SHAPE_LABELS: Record<OrnamentShape, string> = {
  sphere: 'Esferas', cup: 'Tazas de café', rubik: 'Cubos de Rubik', note: 'Notas musicales',
  basket: 'Balones de básquet', gamepad: 'Controles', mouse: 'Mouse', keyboard: 'Teclados',
  cat: 'Cabezas de gato', paw: 'Patitas de gato',
}

export const TOPPERS = ['star', 'bow', 'moon', 'saturn', 'basketball', 'soccer', 'bat', 'coffee', 'helmet', 'book', 'palette', 'flask', 'math', 'physics', 'code', 'none'] as const
export type Topper = (typeof TOPPERS)[number]
export const TOPPER_CATEGORIES: { label: string; items: [Topper, string][] }[] = [
  { label: 'Clásicos', items: [['star', 'Estrella'], ['bow', 'Moño'], ['none', 'Nada']] },
  { label: 'Espacio', items: [['moon', 'Luna'], ['saturn', 'Saturno']] },
  { label: 'Deportes', items: [['basketball', 'Básquet'], ['soccer', 'Fútbol'], ['bat', 'Bat de béisbol']] },
  { label: 'Estudio y oficio', items: [['coffee', 'Taza de café'], ['helmet', 'Casco de ingeniero'], ['book', 'Libro'], ['palette', 'Paleta de pintura'], ['flask', 'Matraz']] },
  { label: 'Ciencia y dev', items: [['math', 'Fórmula matemática'], ['physics', 'Fórmula física'], ['code', 'Código </>']] },
]
export type Platform = 'wood' | 'grass' | 'snow' | 'solid'
export const LIGHT_MODES = ['steady', 'blink', 'twinkle', 'wave', 'chase', 'alternate', 'fade', 'cycle'] as const
export type LightMode = (typeof LIGHT_MODES)[number]
export const LIGHT_MODE_LABELS: Record<LightMode, string> = {
  steady: 'Fijas', blink: 'Parpadeo', twinkle: 'Destellos', wave: 'Ondas', chase: 'Persecución',
  alternate: 'Alternadas', fade: 'Respiración', cycle: 'Cambian de color',
}

export interface TreeConfig {
  treeColor: string
  trunkColor: string
  ornamentColors: string[]
  ornamentCount: number
  ornamentFinish: 'gloss' | 'matte'
  ornamentShapes: OrnamentShape[]
  lightColors: string[]
  lightCount: number
  lightMode: LightMode
  base: BaseKind
  baseColor: string
  topper: Topper
  topperColor: string
  platform: Platform
  platformColor: string
  /** Color fijo (#rrggbb) o 'auto' para cambiar según la hora del día. */
  bg: string
}

export const DEFAULT_CONFIG: TreeConfig = {
  treeColor: '#2e8b57',
  trunkColor: '#7a4a2e',
  ornamentColors: ['#d62839', '#f4c430'],
  ornamentCount: 28,
  ornamentFinish: 'gloss',
  ornamentShapes: ['sphere'],
  lightColors: ['#ffd27a'],
  lightCount: 60,
  lightMode: 'blink',
  base: 'pot',
  baseColor: '#b23a3a',
  topper: 'star',
  topperColor: '#ffd700',
  platform: 'wood',
  platformColor: '#e8e2d6',
  bg: 'auto',
}

export const TREE_COLORS = ['#2e8b57', '#1f5f3f', '#3fa34d', '#7fb3a6', '#f2f2f2', '#e8a1c4', '#9b7fd1', '#1b3b6f', '#c9a227', '#c0392b', '#222222']
export const ORNAMENT_COLORS = ['#d62839', '#f4c430', '#c0c0c0', '#1e88e5', '#8e44ad', '#ff7eb6', '#ffffff', '#2ecc71', '#ff8c00', '#111111']
export const LIGHT_COLORS = ['#ffd27a', '#ffffff', '#7ec8ff', '#ff6b6b', '#7dff8a', '#d58bff', '#ffb3e6']
export const BASE_COLORS = ['#b23a3a', '#8b5a2b', '#f2f2f2', '#2c3e50', '#c9a227', '#2e8b57', '#e8a1c4']
export const BG_COLORS = ['#0d1b2a', '#2b0f1f', '#0f2b1d', '#1a1033', '#f6efe6', '#7a1f2b']
export const PLATFORM_COLORS = ['#e8e2d6', '#c0392b', '#1b3b6f', '#2e8b57', '#f4c430', '#e8a1c4', '#222222']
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
    ornamentShapes: (() => {
      const v = Array.isArray(r.ornamentShapes) ? (r.ornamentShapes as unknown[]).filter((x): x is OrnamentShape => ORNAMENT_SHAPES.includes(x as OrnamentShape)) : []
      return v.length ? [...new Set(v)] : d.ornamentShapes
    })(),
    lightColors: hexList(r.lightColors, d.lightColors),
    lightCount: num(r.lightCount, 0, 150, d.lightCount),
    lightMode: pick(r.lightMode, LIGHT_MODES, d.lightMode),
    base: pick(r.base, ['pot', 'box', 'skirt'] as const, d.base),
    baseColor: hex(r.baseColor, d.baseColor),
    topper: pick(r.topper, TOPPERS, d.topper),
    topperColor: hex(r.topperColor, d.topperColor),
    platform: pick(r.platform, ['wood', 'grass', 'snow', 'solid'] as const, d.platform),
    platformColor: hex(r.platformColor, d.platformColor),
    bg: r.bg === 'auto' ? 'auto' : hex(r.bg, d.bg),
  }
}

/** Fondo claro u oscuro, para elegir color de texto. */
export function isLight(hexColor: string) {
  const n = parseInt(hexColor.slice(1), 16)
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
  return 0.299 * r + 0.587 * g + 0.114 * b > 150
}

export type WrapStyle = 'solid' | 'stripes' | 'dots' | 'kraft' | 'ugly'
export const WRAP_STYLES: [WrapStyle, string][] = [['solid', 'Lisa'], ['stripes', 'Rayas'], ['dots', 'Lunares'], ['kraft', 'Papel kraft'], ['ugly', 'Mal envuelto']]

export type GiftShape = 'box' | 'tall' | 'flat' | 'round' | 'fancy' | 'heart' | 'bag' | 'guitar' | 'bear' | 'ball'
export const GIFT_SHAPES: [GiftShape, string][] = [
  ['box', 'Caja'], ['tall', 'Alta'], ['flat', 'Baja'], ['round', 'Redonda'], ['fancy', 'Caja bonita'], ['heart', 'Corazón'],
  ['bag', 'Bolsa'], ['guitar', 'Guitarra'], ['bear', 'Oso'], ['ball', 'Pelota'],
]
export const RIBBON_COLORS = ['#f4c430', '#ffffff', '#c0392b', '#2e8b57', '#1e88e5', '#ff7eb6', '#8e44ad', '#111111']

/** Cielo según la hora local de quien ve el árbol. */
export function skyFor(bg: string, date = new Date()): { css: string; light: boolean; key: string } {
  if (bg !== 'auto') return { css: bg, light: isLight(bg), key: bg }
  const h = date.getHours() + date.getMinutes() / 60
  if (h >= 6 && h < 11) return { css: 'linear-gradient(#7ec0f0, #d9efff)', light: true, key: 'manana' }
  if (h >= 11 && h < 17) return { css: 'linear-gradient(#5aa9e6, #cfe9ff)', light: true, key: 'tarde' }
  if (h >= 17 && h < 19.5) return { css: 'linear-gradient(#3b2a5c, #c4606b 60%, #f6b26b)', light: false, key: 'atardecer' }
  return { css: 'linear-gradient(#050b16, #0d1b2a 55%, #1b2a44)', light: false, key: 'noche' }
}

/** Nombre del dueño para "El árbol de …" (quita el prefijo si alguien ya lo escribió). */
export function ownerName(name: string) {
  return name.replace(/^\s*(el\s+)?[áa]rbol\s+de\s+/i, '').trim() || name
}
