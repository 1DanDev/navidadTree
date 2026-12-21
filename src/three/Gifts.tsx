import { Html } from '@react-three/drei'
import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { GIFT_SHAPES, type GiftShape, type WrapStyle } from '../lib/config'
import { seeded } from './rng'
import { canvasTexture } from './textures'

export interface GiftBox { id: string; wrap_color: string; sender_name: string; wrap_style?: string; size?: number; shape?: string; ribbon_color?: string }

function wrapTexture(style: WrapStyle, color: string) {
  if (style === 'solid') return null
  return canvasTexture(`wrap:${style}:${color}`, 256, 256, (g) => {
    if (style === 'kraft') {
      g.fillStyle = '#c49a6c'; g.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 1800; i++) { g.fillStyle = i % 2 ? 'rgba(90,60,30,0.12)' : 'rgba(255,240,210,0.12)'; g.fillRect((i * 97) % 256, (i * 53) % 256, 2, 1) }
      return
    }
    g.fillStyle = color; g.fillRect(0, 0, 256, 256)
    const light = new THREE.Color(color).getHSL({ h: 0, s: 0, l: 0 }).l > 0.6
    g.fillStyle = light ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.85)'
    if (style === 'stripes') {
      g.save(); g.translate(128, 128); g.rotate(Math.PI / 4); for (let x = -260; x < 260; x += 48) g.fillRect(x, -260, 18, 520); g.restore()
    } else if (style === 'dots') {
      for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { g.beginPath(); g.arc(x * 56 + (y % 2) * 28 + 14, y * 56 + 14, 9, 0, Math.PI * 2); g.fill() }
    } else if (style === 'ugly') {
      // Papel arrugado y con manchas.
      g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2
      for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo((i * 71) % 256, (i * 37) % 256); g.lineTo((i * 113) % 256, (i * 89) % 256); g.stroke() }
      g.fillStyle = 'rgba(255,255,255,0.15)'
      for (let i = 0; i < 6; i++) { g.beginPath(); g.arc((i * 83) % 256, (i * 131) % 256, 22, 0, Math.PI * 2); g.fill() }
    }
  })
}

type V3 = [number, number, number]
const ZERO: V3 = [0, 0, 0], ONE: V3 = [1, 1, 1]
type Mat = 'paper' | 'ribbon' | 'tissue' | 'tape'
interface Part { geo: THREE.BufferGeometry; m: Mat; p?: V3; r?: V3; s?: V3 }

/** Mueve los vértices (los repetidos igual) para que el papel se vea arrugado. */
function crumple(geo: THREE.BufferGeometry, k: number, seed: string) {
  const r = seeded(seed)
  geo.computeBoundingBox()
  const sz = geo.boundingBox!.getSize(new THREE.Vector3())
  const amt = Math.min(sz.x, sz.y, sz.z) * k
  const pos = geo.attributes.position as THREE.BufferAttribute
  const moved = new Map<string, V3>()
  for (let i = 0; i < pos.count; i++) {
    const k = `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`
    if (!moved.has(k)) moved.set(k, [(r() - 0.5) * amt, (r() - 0.5) * amt, (r() - 0.5) * amt])
    const d = moved.get(k)!
    pos.setXYZ(i, pos.getX(i) + d[0], pos.getY(i) + d[1], pos.getZ(i) + d[2])
  }
  geo.computeVertexNormals()
  return geo
}

function heartGeo(w: number, depth: number) {
  const sh = new THREE.Shape()
  sh.moveTo(0, -0.5)
  sh.bezierCurveTo(-0.15, -0.35, -0.55, -0.1, -0.5, 0.18)
  sh.bezierCurveTo(-0.45, 0.48, -0.08, 0.5, 0, 0.25)
  sh.bezierCurveTo(0.08, 0.5, 0.45, 0.48, 0.5, 0.18)
  sh.bezierCurveTo(0.55, -0.1, 0.15, -0.35, 0, -0.5)
  const g = new THREE.ExtrudeGeometry(sh, { depth: depth / w, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 16 })
  // De pie, con la punta abajo apoyada en y = 0 y centrado en z.
  g.scale(w, w, w); g.translate(0, w * 0.52, -depth / 2)
  return g
}

/** Moño: dos lazos y un nudo. */
function bow(y: number, k: number, z = 0, big = false): Part[] {
  const loop = new THREE.TorusGeometry(k * (big ? 0.55 : 0.4), k * 0.12, 8, 18)
  return [
    { geo: loop, m: 'ribbon', p: [-k * (big ? 0.5 : 0.38), y + k * 0.25, z], r: [0, 0.3, 0.7], s: [1, 0.75, 1] },
    { geo: loop, m: 'ribbon', p: [k * (big ? 0.5 : 0.38), y + k * 0.25, z], r: [0, -0.3, -0.7], s: [1, 0.75, 1] },
    { geo: new THREE.SphereGeometry(k * 0.2, 10, 8), m: 'ribbon', p: [0, y + k * 0.1, z] },
  ]
}

/** Cinta en cruz sobre una caja de w×h×d. */
function bands(w: number, h: number, d: number, thin: number, off: number, y0 = 0): Part[] {
  return [
    { geo: new THREE.BoxGeometry(w * 1.03, h * 1.02, d * thin), m: 'ribbon', p: [0, y0 + h / 2, off] },
    { geo: new THREE.BoxGeometry(w * thin, h * 1.02, d * 1.03), m: 'ribbon', p: [-off, y0 + h / 2, 0] },
  ]
}

const sph = (r: number) => new THREE.SphereGeometry(r, 18, 14)

/** Piezas de cada forma; la base queda en y = 0. Devuelve también la altura y el frente para la cinta adhesiva. */
export function buildShape(shape: GiftShape, s: number, rnd: () => number, kraft: boolean, ugly: boolean) {
  const thin = kraft ? 0.06 : 0.18
  const off = ugly ? (rnd() - 0.5) * s * 0.4 : 0
  const parts: Part[] = []
  let h = s, front = s / 2
  const boxy = (w: number, hh: number, d: number) => {
    parts.push({ geo: new THREE.BoxGeometry(w, hh, d, 4, 4, 4), m: 'paper', p: [0, hh / 2, 0] }, ...bands(w, hh, d, thin, off))
    h = hh; front = d / 2
  }
  switch (shape) {
    case 'tall': boxy(s * 0.72, s * 1.75, s * 0.72); parts.push(...bow(h, s * 0.3)); break
    case 'flat': boxy(s * 1.45, s * 0.38, s * 1.25); parts.push(...bow(h, s * 0.32)); break
    case 'fancy': {
      const w = s * 1.05, body = s * 0.62, lid = s * 0.24
      parts.push({ geo: new THREE.BoxGeometry(w, body, w, 4, 4, 4), m: 'paper', p: [0, body / 2, 0] })
      parts.push({ geo: new THREE.BoxGeometry(w * 1.1, lid, w * 1.1, 4, 2, 4), m: 'paper', p: [0, body + lid / 2 - s * 0.03, 0] })
      parts.push(...bands(w * 1.1, body + lid - s * 0.03, w * 1.1, thin, off))
      h = body + lid - s * 0.03; front = w * 0.55
      parts.push(...bow(h, s * 0.42, 0, true))
      // Colas del moño.
      parts.push({ geo: new THREE.BoxGeometry(s * 0.1, s * 0.35, s * 0.015), m: 'ribbon', p: [-s * 0.12, h - s * 0.05, front + 0.002], r: [0, 0, 0.35] })
      parts.push({ geo: new THREE.BoxGeometry(s * 0.1, s * 0.35, s * 0.015), m: 'ribbon', p: [s * 0.12, h - s * 0.05, front + 0.002], r: [0, 0, -0.35] })
      break
    }
    case 'round': {
      const r = s * 0.55, body = s * 0.62, lid = s * 0.2
      parts.push({ geo: new THREE.CylinderGeometry(r, r, body, 28, 3), m: 'paper', p: [0, body / 2, 0] })
      parts.push({ geo: new THREE.CylinderGeometry(r * 1.07, r * 1.07, lid, 28, 1), m: 'paper', p: [0, body + lid / 2 - s * 0.03, 0] })
      parts.push({ geo: new THREE.TorusGeometry(r * 1.01, s * 0.03, 6, 36), m: 'ribbon', p: [0, body * 0.45, 0], r: [Math.PI / 2, 0, 0] })
      h = body + lid - s * 0.03; front = r
      parts.push(...bow(h, s * 0.32))
      break
    }
    case 'heart': {
      const w = s * 1.3, depth = s * 0.3, lid = s * 0.08
      parts.push({ geo: heartGeo(w, depth), m: 'paper' })
      // Tapa al frente, un poco más grande.
      parts.push({ geo: heartGeo(w * 1.04, lid), m: 'paper', p: [0, -w * 0.02, depth / 2 + lid / 2] })
      h = w * 1.02; front = depth / 2 + lid
      parts.push({ geo: new THREE.BoxGeometry(w * 0.14, w * 0.95, depth + lid * 2.2), m: 'ribbon', p: [0, w * 0.5, lid / 2] })
      parts.push(...bow(w * 0.78, s * 0.3, front + 0.004))
      break
    }
    case 'bag': {
      const w = s * 1.0, hh = s * 1.2, d = s * 0.6
      const geo = new THREE.BoxGeometry(w, hh, d, 3, 4, 2)
      // Más angosta arriba, como bolsa de papel.
      const pos = geo.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) pos.setX(i, pos.getX(i) * 0.9)
      geo.computeVertexNormals()
      parts.push({ geo, m: 'paper', p: [0, hh / 2, 0] })
      const handle = new THREE.TorusGeometry(w * 0.2, s * 0.018, 6, 18, Math.PI)
      parts.push({ geo: handle, m: 'ribbon', p: [0, hh, d * 0.3] }, { geo: handle, m: 'ribbon', p: [0, hh, -d * 0.3] })
      const tissue = new THREE.ConeGeometry(s * 0.14, s * 0.32, 5, 1, true)
      for (let i = 0; i < 4; i++) parts.push({ geo: tissue, m: 'tissue', p: [(i - 1.5) * w * 0.2, hh + s * 0.08, (i % 2 ? 1 : -1) * d * 0.12], r: [(rnd() - 0.5) * 0.6, rnd() * 3, (i - 1.5) * 0.35] })
      h = hh; front = d / 2
      break
    }
    case 'guitar': {
      parts.push({ geo: sph(s * 0.55), m: 'paper', p: [0, s * 0.55, 0], s: [1, 0.95, 0.36] })
      parts.push({ geo: sph(s * 0.4), m: 'paper', p: [0, s * 1.08, 0], s: [1, 0.95, 0.36] })
      parts.push({ geo: new THREE.BoxGeometry(s * 0.16, s * 1.1, s * 0.09, 1, 4, 1), m: 'paper', p: [0, s * 1.85, 0] })
      parts.push({ geo: new THREE.BoxGeometry(s * 0.26, s * 0.3, s * 0.1, 2, 2, 1), m: 'paper', p: [0, s * 2.5, 0] })
      parts.push({ geo: new THREE.TorusGeometry(s * 0.1, s * 0.025, 6, 16), m: 'ribbon', p: [0, s * 1.42, 0], r: [Math.PI / 2, 0, 0] })
      parts.push(...bow(s * 1.38, s * 0.26, s * 0.12))
      h = s * 2.65; front = s * 0.19
      break
    }
    case 'bear': {
      parts.push({ geo: sph(s * 0.42), m: 'paper', p: [0, s * 0.5, 0], s: [1, 1.12, 0.9] })
      parts.push({ geo: sph(s * 0.32), m: 'paper', p: [0, s * 1.14, 0] })
      parts.push({ geo: sph(s * 0.12), m: 'paper', p: [-s * 0.24, s * 1.4, 0] }, { geo: sph(s * 0.12), m: 'paper', p: [s * 0.24, s * 1.4, 0] })
      parts.push({ geo: sph(s * 0.13), m: 'paper', p: [0, s * 1.06, s * 0.28], s: [1, 0.8, 0.7] })
      parts.push({ geo: sph(s * 0.17), m: 'paper', p: [-s * 0.24, s * 0.14, s * 0.24] }, { geo: sph(s * 0.17), m: 'paper', p: [s * 0.24, s * 0.14, s * 0.24] })
      parts.push({ geo: sph(s * 0.13), m: 'paper', p: [-s * 0.42, s * 0.62, s * 0.08], r: [0, 0, 0.5], s: [1, 1.6, 1] })
      parts.push({ geo: sph(s * 0.13), m: 'paper', p: [s * 0.42, s * 0.62, s * 0.08], r: [0, 0, -0.5], s: [1, 1.6, 1] })
      parts.push({ geo: new THREE.TorusGeometry(s * 0.25, s * 0.03, 6, 24), m: 'ribbon', p: [0, s * 0.9, 0], r: [Math.PI / 2, 0, 0] })
      parts.push(...bow(s * 0.86, s * 0.26, s * 0.27))
      h = s * 1.52; front = s * 0.38
      break
    }
    case 'ball': {
      const r = s * 0.6
      parts.push({ geo: sph(r), m: 'paper', p: [0, r * 0.97, 0] })
      // Papel juntado arriba y amarrado.
      parts.push({ geo: new THREE.ConeGeometry(s * 0.2, s * 0.3, 10, 2, true), m: 'paper', p: [0, r * 1.95 + s * 0.08, 0], r: [Math.PI, 0, 0] })
      parts.push({ geo: new THREE.TorusGeometry(s * 0.07, s * 0.025, 6, 14), m: 'ribbon', p: [0, r * 1.95 - s * 0.02, 0], r: [Math.PI / 2, 0, 0] })
      parts.push(...bow(r * 1.95 - s * 0.05, s * 0.24, s * 0.07))
      h = r * 1.95 + s * 0.22; front = r
      break
    }
    default: {
      const hh = s * (0.7 + rnd() * 0.45)
      boxy(s, hh, s)
      parts.push({ geo: new THREE.TorusKnotGeometry(s * 0.12, s * 0.04, 32, 6, 2, 3), m: 'ribbon', p: [0, hh + 0.008, 0], s: [1, 0.6, 1] })
    }
  }
  if (ugly) {
    for (const pt of parts) if (pt.m === 'paper') pt.geo = crumple(pt.geo.clone(), 0.12, String(rnd()))
    // Cinta adhesiva por todos lados.
    const tape = new THREE.PlaneGeometry(s * 0.45, s * 0.12)
    parts.push({ geo: tape, m: 'tape', p: [-s * 0.15, h * 0.55, front + 0.003], r: [0, 0, 0.7] })
    parts.push({ geo: tape, m: 'tape', p: [s * 0.2, h * 0.3, front + 0.003], r: [0, 0, -0.4] })
    if (shape === 'box' || shape === 'tall' || shape === 'flat' || shape === 'fancy' || shape === 'bag')
      parts.push({ geo: tape, m: 'tape', p: [0, h + 0.002, 0], r: [-Math.PI / 2, 0, 1.1] })
  }
  return { parts, h }
}

/** Altura aproximada de cada forma (para encuadrar la vista previa). */
export function giftHeight(shape: GiftShape, size = 0.5) {
  const s = 0.05 + size * 0.06
  return s * ({ box: 1.05, tall: 1.9, flat: 0.6, round: 1.0, fancy: 1.15, heart: 1.35, bag: 1.5, guitar: 2.65, bear: 1.55, ball: 1.4 }[shape] ?? 1.1)
}

export function Box({ g, onPick }: { g: GiftBox; onPick?: (id: string) => void }) {
  const [hover, setHover] = useState(false)
  const style = (g.wrap_style ?? 'solid') as WrapStyle
  const shape = (GIFT_SHAPES.some(([k]) => k === g.shape) ? g.shape : 'box') as GiftShape
  const ugly = style === 'ugly'
  const kraft = style === 'kraft'
  const lean = !ugly && (shape === 'guitar' || shape === 'heart')
  const map = wrapTexture(style, g.wrap_color)
  const d = useMemo(() => {
    const r = seeded(g.id)
    const size = 0.05 + (g.size ?? 0.5) * 0.06
    // Sin color de listón guardado: kraft usaba el color elegido; las demás, dorado o blanco.
    const ribbon = g.ribbon_color ?? (kraft ? g.wrap_color : r() > 0.5 ? '#f4c430' : '#ffffff')
    const rot = r() * Math.PI
    const tilt = ugly ? (r() - 0.5) * 0.35 : shape === 'guitar' || shape === 'heart' ? -0.12 : 0
    const { parts } = buildShape(shape, size, r, kraft, ugly)
    return { parts, ribbon, rot, tilt }
  }, [g.id, g.size, g.wrap_color, g.ribbon_color, shape, kraft, ugly])
  const mats = useMemo(() => ({
    paper: new THREE.MeshStandardMaterial({ color: map ? '#ffffff' : g.wrap_color, map, roughness: ugly ? 0.9 : 0.5 }),
    ribbon: new THREE.MeshStandardMaterial({ color: d.ribbon, roughness: 0.35, metalness: kraft ? 0 : 0.3 }),
    tissue: new THREE.MeshStandardMaterial({ color: '#fbf6ee', roughness: 0.8, side: THREE.DoubleSide }),
    tape: new THREE.MeshStandardMaterial({ color: '#f3ecd2', transparent: true, opacity: 0.7, roughness: 0.2, side: THREE.DoubleSide }),
  }), [map, g.wrap_color, d.ribbon, ugly, kraft])
  return (
    <group
      position={[0, hover ? 0.02 : 0, 0]}
      rotation={[lean ? d.tilt : d.tilt * 0.4, d.rot, lean ? 0 : d.tilt]}
      onClick={(e) => { e.stopPropagation(); onPick?.(g.id) }}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = '' }}
    >
      {d.parts.map((pt, i) => (
        <mesh key={shape + i} geometry={pt.geo} material={mats[pt.m]} position={pt.p ?? ZERO} rotation={pt.r ?? ZERO} scale={pt.s ?? ONE} castShadow={pt.m === 'paper'} receiveShadow={pt.m === 'paper'} />
      ))}
    </group>
  )
}

/** Cajas de regalo sobre la plataforma, alrededor del árbol (más hacia el frente). */
export function Gifts({ gifts, onPick }: { gifts: GiftBox[]; onPick?: (id: string) => void }) {
  const [tag, setTag] = useState<string | null>(null)
  useEffect(() => { if (!tag) return; const t = setTimeout(() => setTag(null), 3500); return () => clearTimeout(t) }, [tag])
  const layout = useMemo(() => gifts.map((g, i) => {
    const r = seeded(g.id + 'p')
    const ringIdx = i < 9 ? 0 : i < 22 ? 1 : 2
    const ring = [0.32, 0.46, 0.6][ringIdx] + r() * 0.04
    const idx = ringIdx === 0 ? i : ringIdx === 1 ? i - 9 : i - 22
    const step = [0.62, 0.42, 0.24][ringIdx]
    // Del frente hacia los lados: 0, +1, -1, +2, -2…
    const off = (idx % 2 ? 1 : -1) * Math.ceil(idx / 2) + (ringIdx === 1 ? 0.5 : 0)
    const a = Math.PI / 2 + off * step + (r() - 0.5) * 0.12
    return { g, pos: [Math.cos(a) * ring, 0, Math.sin(a) * ring] as [number, number, number] }
  }), [gifts])
  return (
    <group>
      {layout.map(({ g, pos }) => (
        <group key={g.id} position={pos}>
          <Box g={g} onPick={(id) => { setTag(id); onPick?.(id) }} />
          {tag === g.id && g.sender_name && (
            // Etiqueta "De: …" arriba del regalo que tocaron.
            <Html position={[0, giftHeight((g.shape ?? 'box') as GiftShape, g.size) + 0.03, 0]} center zIndexRange={[20, 0]}>
              <div className="gift-tag">De: {g.sender_name}</div>
            </Html>
          )}
        </group>
      ))}
    </group>
  )
}
