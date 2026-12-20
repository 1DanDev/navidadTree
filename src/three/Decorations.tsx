import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { LightMode, TreeConfig } from '../lib/config'
import { seeded } from './rng'
import type { SurfacePoint } from './Pine'

/** Elige puntos separados entre sí (para que no se amontonen). */
function spread(points: SurfacePoint[], count: number, minDist: number, rand: () => number) {
  const shuffled = [...points]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  const out: SurfacePoint[] = []
  for (const s of shuffled) {
    if (out.length >= count) break
    if (out.every((o) => o.p.distanceTo(s.p) > minDist)) out.push(s)
  }
  return out
}

export function Ornaments({ points, cfg, seed }: { points: SurfacePoint[]; cfg: TreeConfig; seed: string }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const chosen = useMemo(() => spread(points, cfg.ornamentCount, 0.075, seeded(seed + 'o')), [points, cfg.ornamentCount, seed])
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const d = new THREE.Object3D(), c = new THREE.Color()
    chosen.forEach((s, i) => {
      d.position.copy(s.p).addScaledVector(s.n, 0.012).add(new THREE.Vector3(0, -0.012, 0))
      const k = 0.85 + ((i * 37) % 10) / 30
      d.scale.setScalar(k)
      d.updateMatrix()
      m.setMatrixAt(i, d.matrix)
      m.setColorAt(i, c.set(cfg.ornamentColors[i % cfg.ornamentColors.length]))
    })
    m.count = chosen.length
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [chosen, cfg.ornamentColors])
  const gloss = cfg.ornamentFinish === 'gloss'
  return (
    <instancedMesh key={chosen.length} ref={ref} args={[undefined, undefined, Math.max(1, chosen.length)]} castShadow>
      <sphereGeometry args={[0.022, 20, 14]} />
      <meshStandardMaterial metalness={gloss ? 0.55 : 0} roughness={gloss ? 0.12 : 0.75} envMapIntensity={gloss ? 1.4 : 0.5} />
    </instancedMesh>
  )
}

export function Lights({ points, cfg, seed }: { points: SurfacePoint[]; cfg: TreeConfig; seed: string }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const chosen = useMemo(() => spread(points, cfg.lightCount, 0.04, seeded(seed + 'l')), [points, cfg.lightCount, seed])
  const base = useMemo(() => chosen.map((_, i) => new THREE.Color(cfg.lightColors[i % cfg.lightColors.length])), [chosen, cfg.lightColors])
  const phases = useMemo(() => { const r = seeded(seed + 'p'); return chosen.map(() => r() * Math.PI * 2) }, [chosen, seed])

  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const d = new THREE.Object3D()
    chosen.forEach((s, i) => {
      d.position.copy(s.p).addScaledVector(s.n, 0.006)
      d.updateMatrix()
      m.setMatrixAt(i, d.matrix)
      m.setColorAt(i, base[i].clone().multiplyScalar(3))
    })
    m.count = chosen.length
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [chosen, base])

  const tmp = useMemo(() => new THREE.Color(), [])
  useFrame(({ clock }) => {
    const m = ref.current
    const mode: LightMode = cfg.lightMode
    if (!m || mode === 'steady' || !m.instanceColor) return
    const t = clock.elapsedTime
    for (let i = 0; i < chosen.length; i++) {
      const k = mode === 'blink'
        ? 0.6 + 2.6 * Math.max(0, Math.sin(t * 2.2 + phases[i]))
        : 0.6 + 2.6 * (0.5 + 0.5 * Math.sin(t * 3 - chosen[i].p.y * 14))
      m.setColorAt(i, tmp.copy(base[i]).multiplyScalar(k))
    }
    m.instanceColor.needsUpdate = true
  })

  return (
    <instancedMesh key={chosen.length} ref={ref} args={[undefined, undefined, Math.max(1, chosen.length)]}>
      <sphereGeometry args={[0.0075, 8, 6]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  )
}

export function Base({ cfg }: { cfg: TreeConfig }) {
  const mat = <meshStandardMaterial color={cfg.baseColor} roughness={0.6} />
  if (cfg.base === 'pot')
    return (
      <group>
        <mesh position={[0, 0.0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.12, 0.09, 0.13, 32]} />{mat}
        </mesh>
        <mesh position={[0, 0.068, 0]}>
          <cylinderGeometry args={[0.128, 0.128, 0.02, 32]} />{mat}
        </mesh>
        <mesh position={[0, 0.07, 0]}>
          <cylinderGeometry args={[0.112, 0.112, 0.012, 32]} />
          <meshStandardMaterial color="#3b2616" roughness={1} />
        </mesh>
      </group>
    )
  if (cfg.base === 'box')
    return (
      <group>
        <mesh position={[0, 0.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.2, 0.13, 0.2]} />{mat}
        </mesh>
        {[-0.07, 0, 0.07].map((x) => (
          <mesh key={x} position={[x, 0.0, 0.101]}>
            <boxGeometry args={[0.012, 0.13, 0.004]} />
            <meshStandardMaterial color="#000" transparent opacity={0.18} />
          </mesh>
        ))}
      </group>
    )
  return (
    <group>
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <cylinderGeometry args={[0.24, 0.3, 0.02, 10]} />{mat}
      </mesh>
      <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.285, 0.012, 8, 40]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </mesh>
    </group>
  )
}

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

export function TopperObj({ cfg }: { cfg: TreeConfig }) {
  const ref = useRef<THREE.Group>(null)
  const shape = useMemo(starShape, [])
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.8 })
  if (cfg.topper === 'none') return null
  const color = new THREE.Color(cfg.topperColor)
  if (cfg.topper === 'star')
    return (
      <group ref={ref} position={[0, 1.04, 0]}>
        <mesh position={[0, 0, -0.008]}>
          <extrudeGeometry args={[shape, { depth: 0.016, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4} metalness={0.4} roughness={0.3} toneMapped={false} />
        </mesh>
      </group>
    )
  return (
    <group position={[0, 1.0, 0]}>
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 0.04, 0.01, 0]} rotation={[0, 0, sd * 0.5]} scale={[1, 0.6, 0.5]}>
          <torusGeometry args={[0.035, 0.014, 10, 24]} />
          <meshStandardMaterial color={color} roughness={0.4} />
        </mesh>
      ))}
      <mesh><sphereGeometry args={[0.018, 12, 10]} /><meshStandardMaterial color={color} roughness={0.4} /></mesh>
    </group>
  )
}
