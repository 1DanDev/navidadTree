const TITLE_FONT = "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace"

/**
 * Imagen vertical para la historia (1080×1920): fondo blanco, el árbol con su plataforma completa
 * y los textos repartidos (fecha arriba, días en la esquina, "Déjame un regalo" abajo a la izquierda).
 */
export async function storyImage(treeCanvas: HTMLCanvasElement, opts: { owner: string; url: string; days: number }) {
  try { await Promise.all([document.fonts.load(`700 80px ${TITLE_FONT}`), document.fonts.load(`400 30px ${TITLE_FONT}`)]) } catch { /* sin fuente, usa la de respaldo */ }
  const W = 1080, H = 1920
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H)

  const red = '#9b1c2c', dark = '#3a2a1a'

  // Arriba: fecha de apertura (izquierda) y días que faltan (esquina derecha, chiquito).
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillStyle = dark
  ctx.font = `400 34px ${TITLE_FONT}`
  ctx.fillText('Se abren el 25 de diciembre', 70, 120)
  const daysText = opts.days > 1 ? `Faltan ${opts.days} días` : opts.days === 1 ? 'Falta 1 día' : '¡Ya es Navidad!'
  ctx.font = `700 28px ${TITLE_FONT}`
  const dw = ctx.measureText(daysText).width + 44
  ctx.fillStyle = '#c0392b'
  roundRect(ctx, W - 70 - dw, 92, dw, 56, 28); ctx.fill()
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'
  ctx.fillText(daysText, W - 70 - dw / 2, 121)

  // Título en una sola tipografía.
  ctx.fillStyle = red
  ctx.textAlign = 'center'
  fitText(ctx, `El árbol de ${opts.owner}`, W / 2, 300, W - 120, 84, TITLE_FONT)

  // El árbol (canvas transparente, cuadrado), con la plataforma completa.
  const size = 1100
  ctx.drawImage(treeCanvas, (W - size) / 2, 390, size, size * (treeCanvas.height / treeCanvas.width))

  // Abajo a la izquierda: invitación y enlace.
  ctx.textAlign = 'left'
  ctx.fillStyle = red
  ctx.font = `700 64px ${TITLE_FONT}`
  ctx.fillText('Déjame un regalo aquí', 70, 1560, W - 140)
  // Botón gris "link": ahí va el sticker de enlace.
  ctx.fillStyle = '#9a9a9a'
  roundRect(ctx, 70, 1665, 210, 84, 42); ctx.fill()
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'
  ctx.font = `700 38px ${TITLE_FONT}`
  ctx.fillText('link', 175, 1709)

  ctx.textAlign = 'right'
  ctx.fillStyle = dark
  ctx.font = `400 30px ${TITLE_FONT}`
  ctx.globalAlpha = 0.8
  ctx.fillText('Danidad · by Richi', W - 70, 1850)
  ctx.globalAlpha = 1
  return new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'))
}

function fitText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, px: number, family: string) {
  let size = px
  ctx.font = `700 ${size}px ${family}`
  while (size > 50 && ctx.measureText(text).width > max) { size -= 6; ctx.font = `700 ${size}px ${family}` }
  ctx.fillText(text, x, y)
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
