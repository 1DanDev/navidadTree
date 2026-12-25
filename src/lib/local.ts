// Datos guardados en este celular: claves de dueño y un id anónimo de visitante.
const OWNER_KEY = 'treepass:owners'

function readOwners(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(OWNER_KEY) || '{}') } catch { return {} }
}
export function getOwnerSecret(slug: string): string | null {
  return readOwners()[slug] ?? null
}
export function saveOwnerSecret(slug: string, secret: string) {
  const o = readOwners(); o[slug] = secret
  localStorage.setItem(OWNER_KEY, JSON.stringify(o))
}
export function removeOwnerSecret(slug: string) {
  const o = readOwners(); delete o[slug]
  localStorage.setItem(OWNER_KEY, JSON.stringify(o))
}

// Nombre de cada árbol propio, para mostrarlo en "Mis árboles".
const NAMES_KEY = 'treepass:names'
function readNames(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(NAMES_KEY) || '{}') } catch { return {} }
}
export function saveTreeName(slug: string, name: string) {
  const n = readNames(); n[slug] = name
  localStorage.setItem(NAMES_KEY, JSON.stringify(n))
}
export function myTrees(): { slug: string; name: string | null }[] {
  const names = readNames()
  return Object.keys(readOwners()).map((slug) => ({ slug, name: names[slug] ?? null }))
}

/** Código de dueño: "slug-clave". Para entrar desde otro celular o compu. */
export function ownerCode(slug: string, secret: string) { return `${slug}-${secret}` }
/** Lee un enlace privado (…/slug#k=clave o …/t/slug#k=clave) o un código "slug-clave". */
export function parseOwnerCode(text: string): { slug: string; secret: string } | null {
  const t = text.trim()
  const m = t.match(/\/(?:t\/)?([a-z0-9-]{1,40})#k=([0-9a-f]{48})/i) || t.match(/^([a-z0-9-]{1,40})-([0-9a-f]{48})$/i)
  return m ? { slug: m[1].toLowerCase(), secret: m[2].toLowerCase() } : null
}
export function visitorId(): string {
  let v = localStorage.getItem('treepass:visitor')
  if (!v) { v = crypto.randomUUID(); localStorage.setItem('treepass:visitor', v) }
  return v
}
export function savedName(): string { return localStorage.getItem('treepass:name') || '' }
export function saveName(n: string) { localStorage.setItem('treepass:name', n) }

// Clave de creador de la app: deja ver antes del 25 los regalos de tus propios árboles.
const CREATOR_KEY = 'treepass:creator'
export function creatorKey(): string | null { return localStorage.getItem(CREATOR_KEY) }
export function saveCreatorKey(k: string) { localStorage.setItem(CREATOR_KEY, k) }
export function isCreatorCode(text: string) { return /^creador-[0-9a-f]{32}$/i.test(text.trim()) }
const CLAIMED_KEY = 'treepass:claimed'
export function wasClaimed(slug: string) {
  try { return (JSON.parse(localStorage.getItem(CLAIMED_KEY) || '[]') as string[]).includes(slug) } catch { return false }
}
export function markClaimed(slug: string) {
  let l: string[] = []
  try { l = JSON.parse(localStorage.getItem(CLAIMED_KEY) || '[]') } catch { /* vacío */ }
  localStorage.setItem(CLAIMED_KEY, JSON.stringify([...new Set([...l, slug])]))
}

/** Código corto de dueño: 12 letras/números. Se muestra como XXXX-XXXX-XXXX. */
export function normalizeCode(t: string) { return t.toUpperCase().replace(/[^0-9A-Z]/g, '') }
export function isShortCode(secret: string) { return /^[0-9A-Z]{12}$/.test(secret) }
export function formatCode(secret: string) { return isShortCode(secret) ? secret.match(/.{4}/g)!.join('-') : secret }

// Regalos que este navegador dejó, para poder borrarlos: { slug: [ids] }.
const SENT_KEY = 'treepass:sent'
function readSent(): Record<string, string[]> {
  try { return JSON.parse(localStorage.getItem(SENT_KEY) || '{}') } catch { return {} }
}
export function sentGifts(slug: string): string[] { return readSent()[slug] ?? [] }
export function saveSentGift(slug: string, id: string) {
  const all = readSent(); all[slug] = [...new Set([...(all[slug] ?? []), id])]
  localStorage.setItem(SENT_KEY, JSON.stringify(all))
}
export function removeSentGift(slug: string, id: string) {
  const all = readSent(); all[slug] = (all[slug] ?? []).filter((x) => x !== id)
  if (!all[slug].length) delete all[slug]
  localStorage.setItem(SENT_KEY, JSON.stringify(all))
}
