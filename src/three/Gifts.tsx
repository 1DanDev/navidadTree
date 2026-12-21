import { useMemo, useState } from 'react'
import * as THREE from 'three'
import type { WrapStyle } from '../lib/config'
import { seeded } from './rng'
import { canvasTexture } from './textures'

export interface GiftBox { id: string; wrap_color: string; sender_name: string; wrap_style?: string; size?: number }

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

/** Caja con los vértices movidos para que se vea mal envuelta. */
function crumpledBox(w: number, h: number, seed: string) {
  const geo = new THREE.BoxGeometry(w, h, w, 4, 4, 4)
  const r = seeded(seed + 'c')
  const pos = geo.attributes.position as THREE.BufferAttribute
  const moved = new Map<string, [number, number, number]>()
  for (let i = 0; i < pos.count; i++) {
    const k = `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`
    if (!moved.has(k)) moved.set(k, [(r() - 0.5) * w * 0.12, (r() - 0.5) * h * 0.1, (r() - 0.5) * w * 0.12])
    const d = moved.get(k)!
    pos.setXYZ(i, pos.getX(i) + d[0], pos.getY(i) + d[1] + (pos.getY(i) > 0 ? h * 0.04 * (r() - 0.3) : 0), pos.getZ(i) + d[2])
  }
  geo.computeVertexNormals()
  return geo
}

export function Box({ g, onPick }: { g: GiftBox; onPick?: (id: string) => void }) {
  const [hover, setHover] = useState(false)
  const style = (g.wrap_style ?? 'solid') as WrapStyle
  const ugly = style === 'ugly'
  const d = useMemo(() => {
    const r = seeded(g.id)
    const size = 0.05 + (g.size ?? 0.5) * 0.06
    const h = size * (0.7 + r() * 0.45)
    const ribbon = style === 'kraft' ? g.wrap_color : r() > 0.5 ? '#f4c430' : '#ffffff'
    return { size, h, ribbon, rot: r() * Math.PI, tilt: ugly ? (r() - 0.5) * 0.35 : 0, off: ugly ? (r() - 0.5) * size * 0.5 : 0, geo: ugly ? crumpledBox(size, h, g.id) : null }
  }, [g.id, g.size, g.wrap_color, style, ugly])
  const map = wrapTexture(style, g.wrap_color)
  const { size, h, ribbon } = d
  const ribbonMat = <meshStandardMaterial color={ribbon} roughness={0.35} metalness={style === 'kraft' ? 0 : 0.3} />
  return (
    <group
      position={[0, h / 2 + (hover ? 0.02 : 0), 0]}
      rotation={[d.tilt * 0.4, d.rot, d.tilt]}
      onClick={(e) => { e.stopPropagation(); onPick?.(g.id) }}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = '' }}
    >
      <mesh castShadow receiveShadow geometry={d.geo ?? undefined}>
        {!d.geo && <boxGeometry args={[size, h, size]} />}
        <meshStandardMaterial color={map ? '#ffffff' : g.wrap_color} map={map} roughness={ugly ? 0.9 : 0.5} />
      </mesh>
      <mesh position={[d.off, 0, 0]} rotation={[0, ugly ? 0.25 : 0, 0]}><boxGeometry args={[size * 1.03, h * 1.03, size * (style === 'kraft' ? 0.06 : 0.18)]} />{ribbonMat}</mesh>
      <mesh position={[0, 0, -d.off]}><boxGeometry args={[size * (style === 'kraft' ? 0.06 : 0.18), h * 1.03, size * 1.03]} />{ribbonMat}</mesh>
      {ugly ? (
        // Parches de cinta adhesiva y un moño aplastado.
        <>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[(i - 1) * size * 0.35, h / 2 + 0.002, (i % 2 ? 1 : -1) * size * 0.3]} rotation={[-Math.PI / 2, 0, i * 0.9]}>
              <planeGeometry args={[size * 0.45, size * 0.12]} />
              <meshStandardMaterial color="#f3ecd2" transparent opacity={0.7} roughness={0.2} />
            </mesh>
          ))}
          <mesh position={[size * 0.25, h / 2 + 0.006, size * 0.2]} scale={[1.4, 0.35, 0.8]}><sphereGeometry args={[size * 0.14, 10, 8]} />{ribbonMat}</mesh>
        </>
      ) : (
        <mesh position={[0, h / 2 + 0.008, 0]} scale={[1, 0.6, 1]}>
          <torusKnotGeometry args={[size * 0.12, size * 0.04, 32, 6, 2, 3]} />{ribbonMat}
        </mesh>
      )}
    </group>
  )
}

/** Cajas de regalo sobre la plataforma, alrededor del árbol (más hacia el frente). */
export function Gifts({ gifts, onPick }: { gifts: GiftBox[]; onPick?: (id: string) => void }) {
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
      {layout.map(({ g, pos }) => <group key={g.id} position={pos}><Box g={g} onPick={onPick} /></group>)}
    </group>
  )
}
