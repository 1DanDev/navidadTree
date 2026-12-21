import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'

const COLORS = ['#111111', '#d62839', '#2e8b57', '#1e88e5', '#f4c430', '#ff7eb6', '#8e44ad', '#ffffff']
export interface DrawingHandle { canvas: () => HTMLCanvasElement | null; isEmpty: () => boolean; inkRatio: () => number }

export const DrawingPad = forwardRef<DrawingHandle>(function DrawingPad(_, ref) {
  const cv = useRef<HTMLCanvasElement>(null)
  const [color, setColor] = useState(COLORS[1])
  const [size, setSize] = useState(8)
  const history = useRef<ImageData[]>([])
  const drawing = useRef(false)
  const dirty = useRef(false)

  useImperativeHandle(ref, () => ({
    canvas: () => cv.current,
    isEmpty: () => !dirty.current,
    // Qué tanto del lienzo está pintado (0 a 1), para el tamaño de la caja.
    inkRatio: () => {
      const c = cv.current
      if (!c) return 0
      const small = document.createElement('canvas'); small.width = small.height = 64
      const g = small.getContext('2d')!; g.drawImage(c, 0, 0, 64, 64)
      const d = g.getImageData(0, 0, 64, 64).data
      let ink = 0
      for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 255) + Math.abs(d[i + 1] - 250) + Math.abs(d[i + 2] - 240) > 60) ink++
      return ink / (64 * 64)
    },
  }))

  const clear = () => {
    const c = cv.current!, ctx = c.getContext('2d')!
    ctx.fillStyle = '#fffaf0'; ctx.fillRect(0, 0, c.width, c.height)
    dirty.current = false; history.current = []
  }
  useEffect(clear, [])

  const pos = (e: React.PointerEvent) => {
    const r = cv.current!.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * cv.current!.width, ((e.clientY - r.top) / r.height) * cv.current!.height]
  }
  const down = (e: React.PointerEvent) => {
    const ctx = cv.current!.getContext('2d')!
    history.current.push(ctx.getImageData(0, 0, cv.current!.width, cv.current!.height))
    if (history.current.length > 20) history.current.shift()
    drawing.current = true
    cv.current!.setPointerCapture(e.pointerId)
    const [x, y] = pos(e)
    ctx.strokeStyle = color; ctx.lineWidth = size; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 0.1, y); ctx.stroke()
    dirty.current = true
  }
  const move = (e: React.PointerEvent) => {
    if (!drawing.current) return
    const ctx = cv.current!.getContext('2d')!
    const [x, y] = pos(e)
    ctx.lineTo(x, y); ctx.stroke()
  }
  const undo = () => {
    const last = history.current.pop()
    if (last) cv.current!.getContext('2d')!.putImageData(last, 0, 0)
  }

  return (
    <div className="drawpad">
      <canvas
        ref={cv} width={720} height={720}
        onPointerDown={down} onPointerMove={move}
        onPointerUp={() => (drawing.current = false)} onPointerCancel={() => (drawing.current = false)}
        style={{ touchAction: 'none' }}
      />
      <div className="draw-tools">
        {COLORS.map((c) => (
          <button key={c} type="button" className={'swatch sm' + (c === color ? ' on' : '')} style={{ background: c }} onClick={() => setColor(c)} aria-label={c} />
        ))}
        <select value={size} onChange={(e) => setSize(+e.target.value)} aria-label="Grosor">
          <option value={4}>Fino</option><option value={8}>Medio</option><option value={18}>Grueso</option>
        </select>
        <button type="button" className="ghost" onClick={undo} aria-label="Deshacer">↶</button>
        <button type="button" className="ghost" onClick={clear}>Borrar</button>
      </div>
    </div>
  )
})
