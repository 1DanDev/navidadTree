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
export function myTrees(): string[] {
  return Object.keys(readOwners())
}
export function visitorId(): string {
  let v = localStorage.getItem('treepass:visitor')
  if (!v) { v = crypto.randomUUID(); localStorage.setItem('treepass:visitor', v) }
  return v
}
export function savedName(): string { return localStorage.getItem('treepass:name') || '' }
export function saveName(n: string) { localStorage.setItem('treepass:name', n) }
