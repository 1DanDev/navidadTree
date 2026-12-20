/** Arma la imagen vertical para la historia (1080×1920) con el árbol y el enlace. */
export async function storyImage(sceneCanvas: HTMLCanvasElement, opts: { name: string; url: string; bg: string; light: boolean }) {
  const W = 1080, H = 1920
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const ctx = c.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, opts.bg); g.addColorStop(1, opts.light ? '#ffffff' : '#000000')
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)

  // El árbol, recortado al centro del canvas 3D.
  const sw = sceneCanvas.width, sh = sceneCanvas.height
  const side = Math.min(sw, sh * 0.85)
  const sx = (sw - side) / 2, sy = (sh - side * 1.15) / 2
  ctx.drawImage(sceneCanvas, sx, Math.max(0, sy), side, side * 1.15, 90, 330, 900, 1035)

  const fg = opts.light ? '#1a1a1a' : '#ffffff'
  ctx.fillStyle = fg
  ctx.textAlign = 'center'
  ctx.font = '700 84px system-ui, -apple-system, Segoe UI, sans-serif'
  wrap(ctx, opts.name, W / 2, 190, 960, 92)
  ctx.font = '600 64px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText('Déjame un regalo 🎁', W / 2, 1480)
  ctx.font = '400 44px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.globalAlpha = 0.85
  ctx.fillText('Se abre el 25 de diciembre', W / 2, 1550)
  ctx.globalAlpha = 1

  // Enlace impreso, por si no ponen el sticker.
  const pretty = opts.url.replace(/^https?:\/\//, '')
  ctx.font = '600 46px ui-monospace, Menlo, Consolas, monospace'
  const tw = ctx.measureText(pretty).width + 80
  ctx.fillStyle = opts.light ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.14)'
  roundRect(ctx, (W - tw) / 2, 1640, tw, 90, 45); ctx.fill()
  ctx.fillStyle = fg
  ctx.fillText(pretty, W / 2, 1702)
  ctx.font = '500 34px system-ui, sans-serif'
  ctx.globalAlpha = 0.6
  ctx.fillText('TreePass', W / 2, 1830)
  ctx.globalAlpha = 1
  return new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'))
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  const words = text.split(' ')
  let line = '', yy = y
  for (const w of words) {
    const test = line ? line + ' ' + w : w
    if (ctx.measureText(test).width > max && line) { ctx.fillText(line, x, yy); line = w; yy += lh } else line = test
  }
  ctx.fillText(line, x, yy)
}
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath()
}

export async function copyText(t: string) {
  try { await navigator.clipboard.writeText(t); return true } catch {
    const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select()
    const ok = document.execCommand('copy'); ta.remove(); return ok
  }
}
