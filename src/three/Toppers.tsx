import { Billboard } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { TreeConfig } from '../lib/config'
import { textTexture } from './textures'

// Vértices de un icosaedro: donde van los parches negros del balón de fútbol.
const ICOSA = (() => {
  const pos = new THREE.IcosahedronGeometry(1, 0).attributes.position as THREE.BufferAttribute
  const seen = new Map<string, THREE.Vector3>()
  for (let i = 0; i < pos.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(pos, i).normalize()
    seen.set(v.toArray().map((n) => n.toFixed(3)).join(','), v)
  }
  return [...seen.values()]
})()

function starShape() {
  const s = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.07 : 0.03
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2
    const x = Math.cos(a) * r, y = Math.sin(a) * r
    if (i === 0) s.moveTo(x, y); else s.lineTo(x, y)
  }
  s.closePath()
  return s
}

/** Media luna: arco exterior de un círculo y arco interior de otro desplazado. */
function crescentShape() {
  const R = 0.065, r = 0.052, dx = 0.03
  // Puntos donde se cruzan los dos círculos.
  const x = (dx * dx + R * R - r * r) / (2 * dx), y = Math.sqrt(R * R - x * x)
  const a1 = Math.atan2(y, x), a2 = Math.atan2(y, x - dx)
  const s = new THREE.Shape()
  s.absarc(0, 0, R, a1, Math.PI * 2 - a1, false)
  s.absarc(dx, 0, r, Math.PI * 2 - a2, a2, true)
  s.closePath()
  return s
}

const FORMULAS: Record<string, string> = { math: 'a²+b²=c²', physics: 'E=mc²', code: '</>' }

function Shape({ cfg }: { cfg: TreeConfig }) {
  const color = useMemo(() => new THREE.Color(cfg.topperColor), [cfg.topperColor])
  const glow = <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} metalness={0.3} roughness={0.35} toneMapped={false} />
  const plain = (c: string, r = 0.5, m = 0) => <meshStandardMaterial color={c} roughness={r} metalness={m} />
  const star = useMemo(starShape, [])
  const crescent = useMemo(crescentShape, [])
  const flaskProfile = useMemo(() => [
    [0, 0], [0.05, 0], [0.055, 0.008], [0.02, 0.07], [0.016, 0.075], [0.016, 0.1], [0.02, 0.105], [0, 0.105],
  ].map(([x, y]) => new THREE.Vector2(x, y)), [])
  const liquidProfile = useMemo(() => [[0, 0.004], [0.047, 0.004], [0.034, 0.03], [0, 0.03]].map(([x, y]) => new THREE.Vector2(x, y)), [])
  const batProfile = useMemo(() => [[0, 0], [0.012, 0], [0.012, 0.01], [0.008, 0.014], [0.008, 0.08], [0.018, 0.16], [0.02, 0.2], [0, 0.205]].map(([x, y]) => new THREE.Vector2(x, y)), [])

  switch (cfg.topper) {
    case 'star':
      return <mesh position={[0, 0, -0.008]}><extrudeGeometry args={[star, { depth: 0.016, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }]} />{glow}</mesh>
    case 'bow':
      return (
        <group position={[0, -0.03, 0]}>
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * 0.04, 0.01, 0]} rotation={[0, 0, sd * 0.5]} scale={[1, 0.6, 0.5]}>
              <torusGeometry args={[0.035, 0.014, 10, 24]} />{plain(cfg.topperColor, 0.4)}
            </mesh>
          ))}
          <mesh><sphereGeometry args={[0.018, 12, 10]} />{plain(cfg.topperColor, 0.4)}</mesh>
        </group>
      )
    case 'moon':
      return <mesh position={[0, 0, -0.01]} rotation={[0, 0, -0.35]}><extrudeGeometry args={[crescent, { depth: 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 4, curveSegments: 32 }]} />{glow}</mesh>
    case 'saturn':
      return (
        <group rotation={[0.5, 0, 0.35]}>
          <mesh><sphereGeometry args={[0.045, 32, 20]} /><meshStandardMaterial color="#e4c58f" roughness={0.6} /></mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.06, 0.09, 48]} /><meshStandardMaterial color={cfg.topperColor} side={THREE.DoubleSide} roughness={0.5} transparent opacity={0.9} /></mesh>
        </group>
      )
    case 'basketball':
      return (
        <group rotation={[0.35, 0.4, 0.15]}>
          <mesh><sphereGeometry args={[0.06, 40, 28]} /><meshStandardMaterial color="#d9661f" roughness={0.85} /></mesh>
          {/* Costuras: ecuador, meridiano y las dos curvas laterales. */}
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.0602, 0.0016, 6, 64]} />{plain('#1a1a1a', 0.7)}</mesh>
          <mesh><torusGeometry args={[0.0602, 0.0016, 6, 64]} />{plain('#1a1a1a', 0.7)}</mesh>
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * 0.036, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.0482, 0.0016, 6, 64]} />{plain('#1a1a1a', 0.7)}
            </mesh>
          ))}
        </group>
      )
    case 'soccer':
      return (
        <group>
          <mesh><sphereGeometry args={[0.055, 32, 20]} />{plain('#ffffff', 0.45)}</mesh>
          {ICOSA.map((v, i) => (
            <mesh key={i} position={[v.x * 0.05, v.y * 0.05, v.z * 0.05]}><sphereGeometry args={[0.016, 5, 3]} />{plain('#111111', 0.5)}</mesh>
          ))}
        </group>
      )
    case 'bat':
      return <mesh position={[0.03, -0.05, 0]} rotation={[0, 0, -0.6]}><latheGeometry args={[batProfile, 20]} />{plain('#c8955a', 0.45)}</mesh>
    case 'coffee':
      return (
        <group position={[0, -0.03, 0]}>
          <mesh><cylinderGeometry args={[0.04, 0.032, 0.07, 28, 1, true]} /><meshStandardMaterial color={cfg.topperColor} side={THREE.DoubleSide} roughness={0.3} /></mesh>
          <mesh position={[0, -0.035, 0]}><cylinderGeometry args={[0.032, 0.032, 0.004, 28]} />{plain(cfg.topperColor, 0.3)}</mesh>
          <mesh position={[0, 0.028, 0]}><cylinderGeometry args={[0.038, 0.038, 0.004, 28]} />{plain('#4a2a14', 0.2)}</mesh>
          <mesh position={[0.045, 0, 0]}><torusGeometry args={[0.018, 0.006, 8, 20]} />{plain(cfg.topperColor, 0.3)}</mesh>
        </group>
      )
    case 'helmet':
      return (
        <group position={[0, -0.03, 0]}>
          <mesh><sphereGeometry args={[0.055, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />{plain('#f6c400', 0.35)}</mesh>
          <mesh><cylinderGeometry args={[0.07, 0.07, 0.006, 32]} />{plain('#f6c400', 0.35)}</mesh>
          <mesh position={[0, 0.03, 0]}><boxGeometry args={[0.014, 0.06, 0.11]} />{plain('#e0b200', 0.35)}</mesh>
        </group>
      )
    case 'book':
      return (
        <group rotation={[0.2, 0.5, 0.15]}>
          <mesh><boxGeometry args={[0.1, 0.13, 0.03]} />{plain(cfg.topperColor, 0.6)}</mesh>
          <mesh position={[0.006, 0, 0]}><boxGeometry args={[0.092, 0.122, 0.032]} />{plain('#fbf6ea', 0.9)}</mesh>
        </group>
      )
    case 'palette':
      return (
        <group rotation={[0.3, 0, 0.2]}>
          <mesh scale={[1, 0.75, 1]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.07, 0.07, 0.008, 32]} />{plain('#d6a76a', 0.6)}</mesh>
          {['#d62839', '#1e88e5', '#f4c430', '#2e8b57', '#ffffff'].map((c, i) => {
            const a = 0.6 + i * 0.75
            return <mesh key={c} position={[Math.cos(a) * 0.045, Math.sin(a) * 0.033, 0.006]}><sphereGeometry args={[0.011, 10, 8]} />{plain(c, 0.3)}</mesh>
          })}
          <mesh position={[-0.03, -0.02, 0.005]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.01, 0.01, 0.01, 16]} />{plain('#3b2616')}</mesh>
        </group>
      )
    case 'flask':
      return (
        <group position={[0, -0.05, 0]}>
          <mesh><latheGeometry args={[flaskProfile, 28]} /><meshPhysicalMaterial color="#ffffff" transmission={0.9} roughness={0.05} thickness={0.01} transparent opacity={0.45} side={THREE.DoubleSide} /></mesh>
          <mesh><latheGeometry args={[liquidProfile, 28]} /><meshStandardMaterial color={cfg.topperColor} emissive={cfg.topperColor} emissiveIntensity={0.8} toneMapped={false} /></mesh>
        </group>
      )
    case 'math':
    case 'physics':
    case 'code':
      return (
        <Billboard>
          <mesh position={[0, 0.03, 0]}><planeGeometry args={[0.4, 0.2]} /><meshBasicMaterial map={textTexture(FORMULAS[cfg.topper], cfg.topperColor)} transparent toneMapped={false} /></mesh>
        </Billboard>
      )
    default:
      return null
  }
}

// Las que flotan un poco arriba de la punta.
const FLOATING = ['basketball', 'soccer', 'saturn', 'moon']

export function TopperObj({ cfg }: { cfg: TreeConfig }) {
  const ref = useRef<THREE.Group>(null)
  const spin = !['math', 'physics', 'code'].includes(cfg.topper)
  const floats = FLOATING.includes(cfg.topper)
  useFrame(({ clock }, dt) => {
    if (!ref.current) return
    if (spin) ref.current.rotation.y += dt * 0.8
    ref.current.position.y = 1.04 + (floats ? 0.05 + Math.sin(clock.elapsedTime * 1.6) * 0.012 : 0)
  })
  if (cfg.topper === 'none') return null
  return <group ref={ref} position={[0, floats ? 1.09 : 1.04, 0]}><Shape cfg={cfg} /></group>
}
