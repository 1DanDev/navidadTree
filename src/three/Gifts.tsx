import { useMemo, useState } from 'react'
import * as THREE from 'three'
import { seeded } from './rng'

export interface GiftBox { id: string; wrap_color: string; sender_name: string }

/** Cajas de regalo alrededor de la base. */
export function Gifts({ gifts, onPick }: { gifts: GiftBox[]; onPick?: (id: string) => void }) {
  const layout = useMemo(() => {
    const golden = 2.399963
    return gifts.map((g, i) => {
      const r = seeded(g.id)
      // Más cerca del frente (hacia la cámara) para que se vean.
      const ring = 0.24 + 0.07 * Math.floor(i / 10) + r() * 0.04
      const a = Math.PI / 2 + Math.sin(i * golden) * (i < 10 ? 1.5 : 2.6)
      const size = 0.055 + r() * 0.035
      return {
        g, size, h: size * (0.75 + r() * 0.5),
        pos: new THREE.Vector3(Math.cos(a) * ring, 0, Math.sin(a) * ring),
        rot: r() * Math.PI,
        ribbon: r() > 0.5 ? '#f4c430' : '#ffffff',
      }
    })
  }, [gifts])
  const [hover, setHover] = useState<string | null>(null)

  return (
    <group position={[0, -0.04, 0]}>
      {layout.map(({ g, size, h, pos, rot, ribbon }) => (
        <group
          key={g.id}
          position={[pos.x, h / 2 + (hover === g.id ? 0.02 : 0), pos.z]}
          rotation={[0, rot, 0]}
          onClick={(e) => { e.stopPropagation(); onPick?.(g.id) }}
          onPointerOver={(e) => { e.stopPropagation(); setHover(g.id); document.body.style.cursor = 'pointer' }}
          onPointerOut={() => { setHover(null); document.body.style.cursor = '' }}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry args={[size, h, size]} />
            <meshStandardMaterial color={g.wrap_color} roughness={0.5} />
          </mesh>
          <mesh><boxGeometry args={[size * 1.01, h * 1.01, size * 0.18]} /><meshStandardMaterial color={ribbon} roughness={0.35} metalness={0.3} /></mesh>
          <mesh><boxGeometry args={[size * 0.18, h * 1.01, size * 1.01]} /><meshStandardMaterial color={ribbon} roughness={0.35} metalness={0.3} /></mesh>
          <mesh position={[0, h / 2 + 0.008, 0]} scale={[1, 0.6, 1]}>
            <torusKnotGeometry args={[size * 0.12, size * 0.04, 32, 6, 2, 3]} />
            <meshStandardMaterial color={ribbon} roughness={0.35} metalness={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
