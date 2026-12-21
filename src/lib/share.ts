/** Imagen vertical para la historia (1080×1920): fondo amarillo, el árbol solo y los textos repartidos. */
export async function storyImage(treeCanvas: HTMLCanvasElement, opts: { owner: string; url: string; days: number }) {
  const W = 1080, H = 1920
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const ctx = c.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#ffe58f'); g.addColorStop(1, '#ffd25e')
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  // Copos suaves de adorno.
  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc((i * 263) % W, (i * 467) % H, 4 + (i % 4) * 3, 0, Math.PI * 2); ctx.fill() }

  const font = (w: number, px: number) => `${w} ${px}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`
  ctx.textAlign = 'center'
  ctx.fillStyle = '#5a3a00'
  ctx.font = font(500, 54)
  ctx.fillText('El árbol de', W / 2, 170)
  ctx.fillStyle = '#7a1f2b'
  ctx.font = font(800, 120)
  fitText(ctx, opts.owner, W / 2, 300, 960, 120)

  // El árbol (canvas transparente), sin recuadro.
  const tw = treeCanvas.width, th = treeCanvas.height
  const boxW = 960, boxH = 1000
  const k = Math.min(boxW / tw, boxH / th)
  ctx.drawImage(treeCanvas, (W - tw * k) / 2, 360 + (boxH - th * k) / 2, tw * k, th * k)

  ctx.fillStyle = '#7a1f2b'
  ctx.font = font(800, 76)
  ctx.fillText('Déjame un regalo aquí', W / 2, 1450)
  ctx.fillStyle = '#5a3a00'
  ctx.font = font(500, 48)
  ctx.fillText('Se abren el 25 de diciembre', W / 2, 1525)

  const daysText = opts.days > 1 ? `Faltan ${opts.days} días` : opts.days === 1 ? '¡Ya casi! Falta 1 día' : '¡Ya es Navidad!'
  ctx.font = font(800, 56)
  const dw = ctx.measureText(daysText).width + 90
  ctx.fillStyle = '#c0392b'
  roundRect(ctx, (W - dw) / 2, 1575, dw, 96, 48); ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.fillText(daysText, W / 2, 1642)

  // Enlace impreso por si no ponen el sticker.
  const pretty = opts.url.replace(/^https?:\/\//, '')
  ctx.font = `600 40px ui-monospace, Menlo, Consolas, monospace`
  const lw = Math.min(W - 60, ctx.measureText(pretty).width + 70)
  ctx.fillStyle = 'rgba(122,31,43,0.1)'
  roundRect(ctx, (W - lw) / 2, 1715, lw, 78, 39); ctx.fill()
  ctx.fillStyle = '#5a3a00'
  ctx.fillText(pretty, W / 2, 1767, W - 100)
  ctx.font = font(600, 32)
  ctx.globalAlpha = 0.7
  ctx.fillText('Danidad · by Richi', W / 2, 1865)
  ctx.globalAlpha = 1
  return new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'))
}

function fitText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, px: number) {
  let size = px
  while (size > 50 && ctx.measureText(text).width > max) { size -= 6; ctx.font = ctx.font.replace(/\d+px/, `${size}px`) }
  ctx.fillText(text, x, y, max)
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
