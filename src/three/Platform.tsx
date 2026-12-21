import type { TreeConfig } from '../lib/config'
import { grassTexture, snowTexture, woodTexture } from './textures'

export const PLATFORM_RADIUS = 0.72

/** Plataforma redonda grande donde está el árbol y van los regalos. */
export function Platform({ cfg }: { cfg: TreeConfig }) {
  const map = cfg.platform === 'wood' ? woodTexture() : cfg.platform === 'grass' ? grassTexture() : cfg.platform === 'snow' ? snowTexture() : null
  const side = cfg.platform === 'wood' ? '#8a5a32' : cfg.platform === 'grass' ? '#6b4a2e' : cfg.platform === 'snow' ? '#dfe8f5' : cfg.platformColor
  return (
    <group>
      <mesh position={[0, -0.018, 0]} receiveShadow>
        <cylinderGeometry args={[PLATFORM_RADIUS, PLATFORM_RADIUS * 1.01, 0.036, 64]} />
        <meshStandardMaterial attach="material-0" color={side} roughness={0.8} />
        {map
          ? <meshStandardMaterial attach="material-1" map={map} roughness={cfg.platform === 'snow' ? 0.6 : 0.85} />
          : <meshStandardMaterial attach="material-1" color={cfg.platformColor} roughness={0.7} />}
        <meshStandardMaterial attach="material-2" color={side} roughness={0.8} />
      </mesh>
    </group>
  )
}
