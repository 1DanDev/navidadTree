export const MAX_BYTES = 480 * 1024

async function canvasToBlob(c: HTMLCanvasElement, type: string, q: number) {
  return new Promise<Blob | null>((res) => c.toBlob(res, type, q))
}

/** Exporta un canvas como WebP (o JPEG si el navegador no sabe WebP) por debajo de 480 KB. */
export async function exportCanvas(c: HTMLCanvasElement): Promise<Blob> {
  for (const q of [0.82, 0.7, 0.55, 0.4]) {
    let b = await canvasToBlob(c, 'image/webp', q)
    if (!b || b.type !== 'image/webp') b = await canvasToBlob(c, 'image/jpeg', q)
    if (b && b.size <= MAX_BYTES) return b
  }
  throw new Error('La imagen quedó muy pesada, prueba con otra.')
}

/** Reduce una foto a 1080 px como máximo y la comprime. */
export async function compressPhoto(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions)
  const scale = Math.min(1, 1080 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale)
  c.height = Math.round(bmp.height * scale)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close()
  return exportCanvas(c)
}

export function extFor(type: string) {
  const t = type.split(';')[0]
  return ({ 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3' } as Record<string, string>)[t] ?? 'bin'
}
