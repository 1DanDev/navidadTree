/** Milisegundos que faltan para el 25 de diciembre a las 00:00 en la zona horaria del árbol. */
export function msUntilChristmas(tz: string, now = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(now)
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value)
  const localNow = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))
  let target = Date.UTC(get('year'), 11, 25)
  // Del 26 de diciembre en adelante ya pasó: cuenta como abierto.
  if (localNow >= target + 86400000) return 0
  return Math.max(0, target - localNow)
}

export function formatCountdown(ms: number) {
  const s = Math.floor(ms / 1000)
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60
  return { d, h, m, s: sec }
}

export function userTz() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Mexico_City' } catch { return 'America/Mexico_City' }
}
