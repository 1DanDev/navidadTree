import * as THREE from 'three'

const cache = new Map<string, THREE.Texture>()

/** Crea (y guarda) una textura dibujada en un canvas. */
export function canvasTexture(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const hit = cache.get(key)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat) }
  cache.set(key, t)
  return t
}

function noise(g: CanvasRenderingContext2D, w: number, h: number, n: number, colors: string[], size: [number, number]) {
  let s = 7
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[Math.floor(r() * colors.length)]
    g.fillRect(r() * w, r() * h, size[0] + r() * size[1], size[0] + r() * size[1])
  }
}

export const woodTexture = () => canvasTexture('wood', 512, 512, (g) => {
  g.fillStyle = '#b07a4a'; g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 8; i++) {
    g.fillStyle = ['#a8703f', '#b9844f', '#9f6a3a', '#c08c58'][i % 4]
    g.fillRect(0, i * 64, 512, 62)
    g.fillStyle = 'rgba(60,30,10,0.35)'; g.fillRect(0, i * 64 + 62, 512, 2)
    g.strokeStyle = 'rgba(80,45,20,0.18)'
    for (let k = 0; k < 6; k++) {
      g.beginPath(); const y = i * 64 + 8 + k * 9
      g.moveTo(0, y); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 40 + i + k) * 2.5); g.stroke()
    }
    g.fillStyle = 'rgba(60,30,10,0.35)'; g.fillRect(((i * 197) % 400) + 50, i * 64, 2, 62)
  }
}, [3, 3])

export const grassTexture = () => canvasTexture('grass', 512, 512, (g) => {
  g.fillStyle = '#4f8f3a'; g.fillRect(0, 0, 512, 512)
  noise(g, 512, 512, 9000, ['#5fa244', '#447d32', '#6db34f', '#3d7029'], [1, 3])
}, [4, 4])

export const snowTexture = () => canvasTexture('snow', 512, 512, (g) => {
  g.fillStyle = '#f4f8ff'; g.fillRect(0, 0, 512, 512)
  noise(g, 512, 512, 4000, ['#e3ecf8', '#ffffff', '#dfe8f5'], [1, 4])
}, [3, 3])

/** Una etiqueta de texto (fórmulas, código) como textura. */
export function textTexture(text: string, color: string) {
  return canvasTexture('txt:' + text + color, 512, 256, (g) => {
    g.clearRect(0, 0, 512, 256)
    g.font = '700 110px Georgia, "Times New Roman", serif'
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.lineWidth = 14; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.strokeText(text, 256, 132)
    g.fillStyle = color; g.fillText(text, 256, 132)
  })
}
