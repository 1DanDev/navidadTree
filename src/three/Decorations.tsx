import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { basketballMaterial } from './basketball'
import type { LightMode, OrnamentShape, TreeConfig } from '../lib/config'
import { seeded } from './rng'
import { ornamentGeometry } from './ornamentShapes'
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

function OrnamentGroup({ shape, points, cfg, offset }: { shape: OrnamentShape; points: SurfacePoint[]; cfg: TreeConfig; offset: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const { geo, tint } = useMemo(() => ornamentGeometry(shape), [shape])
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const d = new THREE.Object3D(), c = new THREE.Color()
    points.forEach((s, i) => {
      const out = new THREE.Vector3(s.n.x, 0, s.n.z).normalize()
      d.position.copy(s.p).addScaledVector(out, shape === 'sphere' ? 0.014 : 0.02).add(new THREE.Vector3(0, -0.012, 0))
      // Que miren hacia afuera del árbol, con un poquito de giro.
      d.lookAt(d.position.clone().add(out))
      d.rotateZ((((i * 37) % 10) / 10 - 0.5) * 0.6)
      d.scale.setScalar((shape === 'sphere' ? 1 : 1.55) * (0.85 + ((i * 37) % 10) / 30))
      d.updateMatrix()
      m.setMatrixAt(i, d.matrix)
      m.setColorAt(i, tint ? c.set(cfg.ornamentColors[(i + offset) % cfg.ornamentColors.length]) : c.set('#ffffff'))
    })
    m.count = points.length
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [points, cfg.ornamentColors, tint, shape, offset])
  const gloss = cfg.ornamentFinish === 'gloss' && (shape === 'sphere' || shape === 'cup')
  if (!points.length) return null
  return (
    <instancedMesh key={points.length} ref={ref} args={[geo, undefined, points.length]} castShadow>
      {shape === 'basket'
        ? <primitive object={basketballMaterial()} attach="material" dispose={null} />
        : <meshStandardMaterial vertexColors metalness={gloss ? 0.55 : 0.05} roughness={gloss ? 0.12 : 0.55} envMapIntensity={gloss ? 1.4 : 0.6} />}
    </instancedMesh>
  )
}

export function Ornaments({ points, cfg, seed }: { points: SurfacePoint[]; cfg: TreeConfig; seed: string }) {
  const chosen = useMemo(() => spread(points, cfg.ornamentCount, 0.075, seeded(seed + 'o')), [points, cfg.ornamentCount, seed])
  const shapes = cfg.ornamentShapes
  // Reparte los puntos entre las figuras elegidas.
  const groups = useMemo(() => shapes.map((_, k) => chosen.filter((_, i) => i % shapes.length === k)), [chosen, shapes])
  return <>{shapes.map((sh, k) => <OrnamentGroup key={sh} shape={sh} points={groups[k]} cfg={cfg} offset={k} />)}</>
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
  const palette = useMemo(() => cfg.lightColors.map((c) => new THREE.Color(c)), [cfg.lightColors])
  // Orden de "persecución": de abajo hacia arriba dando vueltas.
  const order = useMemo(() => {
    const idx = chosen.map((s, i) => ({ i, k: s.p.y * 12 + (Math.atan2(s.p.z, s.p.x) + Math.PI) / (Math.PI * 2) }))
    idx.sort((a, b) => a.k - b.k)
    const o = new Array(chosen.length); idx.forEach((x, rank) => (o[x.i] = rank / Math.max(1, chosen.length)))
    return o as number[]
  }, [chosen])
  useFrame(({ clock }) => {
    const m = ref.current
    const mode: LightMode = cfg.lightMode
    if (!m || mode === 'steady' || !m.instanceColor) return
    const t = clock.elapsedTime
    for (let i = 0; i < chosen.length; i++) {
      let k = 3
      let col = base[i]
      switch (mode) {
        case 'blink': k = 0.6 + 2.6 * Math.max(0, Math.sin(t * 2.2 + phases[i])); break
        case 'twinkle': { const s = Math.sin(t * 5 + phases[i] * 7); k = s > 0.92 ? 6 : 1.2; break }
        case 'wave': k = 0.6 + 2.6 * (0.5 + 0.5 * Math.sin(t * 3 - chosen[i].p.y * 14)); break
        case 'chase': { const d = (order[i] - (t * 0.35) % 1 + 1) % 1; k = d < 0.12 ? 4 : 0.5; break }
        case 'alternate': k = (i % 2 === 0) === (Math.floor(t * 1.5) % 2 === 0) ? 3.4 : 0.4; break
        case 'fade': k = 0.5 + 2.8 * (0.5 + 0.5 * Math.sin(t * 1.4)); break
        case 'cycle': {
          if (palette.length > 1) {
            const f = (t * 0.5 + i / palette.length) % palette.length
            const a = palette[Math.floor(f) % palette.length], b = palette[(Math.floor(f) + 1) % palette.length]
            col = tmp.copy(a).lerp(b, f % 1).clone()
          } else col = tmp.setHSL((t * 0.12 + order[i]) % 1, 1, 0.6).clone()
          k = 3
          break
        }
      }
      m.setColorAt(i, tmp.copy(col).multiplyScalar(k))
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
      <mesh position={[0, -0.03, 0]} receiveShadow>
        <cylinderGeometry args={[0.24, 0.3, 0.02, 10]} />{mat}
      </mesh>
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.285, 0.012, 8, 40]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </mesh>
    </group>
  )
}
