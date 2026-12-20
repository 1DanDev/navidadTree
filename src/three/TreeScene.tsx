import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import { Suspense } from 'react'
import type { TreeConfig } from '../lib/config'
import { isLight } from '../lib/config'
import { Base, Lights, Ornaments, TopperObj } from './Decorations'
import { Gifts, type GiftBox } from './Gifts'
import { Pine, usePine } from './Pine'
import { Snow } from './Snow'

function Decorated({ cfg, seed }: { cfg: TreeConfig; seed: string }) {
  const { points } = usePine()
  return (
    <>
      <Pine treeColor={cfg.treeColor} trunkColor={cfg.trunkColor} />
      <Ornaments points={points} cfg={cfg} seed={seed} />
      <Lights points={points} cfg={cfg} seed={seed} />
    </>
  )
}

export interface TreeSceneProps {
  cfg: TreeConfig
  seed: string
  gifts?: GiftBox[]
  onPickGift?: (id: string) => void
  autoRotate?: boolean
}

export default function TreeScene({ cfg, seed, gifts = [], onPickGift, autoRotate = true }: TreeSceneProps) {
  const lowPower = typeof navigator !== 'undefined' && (navigator.hardwareConcurrency ?? 8) <= 4
  return (
    <Canvas
      shadows
      dpr={[1, lowPower ? 1.5 : 2]}
      camera={{ position: [0, 0.6, 2.25], fov: 34 }}
      gl={{ preserveDrawingBuffer: true, antialias: true }}
      onCreated={({ camera }) => camera.lookAt(0, 0.45, 0)}
    >
      <color attach="background" args={[cfg.bg]} />
      <hemisphereLight args={['#ffffff', '#334455', 1.1]} />
      <directionalLight position={[1.5, 2.5, 2]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
      <Suspense fallback={null}>
        <Environment resolution={64} environmentIntensity={0.6}>
          <Lightformer intensity={2} position={[0, 2, 2]} scale={[3, 1, 1]} />
          <Lightformer intensity={1} position={[-2, 1, -1]} scale={[1, 2, 1]} color="#ffe2b0" />
          <Lightformer intensity={1} position={[2, 0.5, -1]} scale={[1, 2, 1]} color="#b0d4ff" />
        </Environment>
        <group position={[0, 0.04, 0]}>
          <Decorated cfg={cfg} seed={seed} />
          <Base cfg={cfg} />
          <TopperObj cfg={cfg} />
          <Gifts gifts={gifts} onPick={onPickGift} />
        </group>
        <ContactShadows position={[0, -0.005, 0]} opacity={isLight(cfg.bg) ? 0.35 : 0.6} scale={2} blur={2.4} far={0.6} />
        <Snow />
        <EffectComposer>
          <Bloom intensity={1.1} luminanceThreshold={0.9} luminanceSmoothing={0.2} mipmapBlur />
        </EffectComposer>
      </Suspense>
      <OrbitControls
        target={[0, 0.45, 0]}
        enablePan={false}
        minDistance={1.2}
        maxDistance={3.2}
        minPolarAngle={0.9}
        maxPolarAngle={1.75}
        autoRotate={autoRotate}
        autoRotateSpeed={0.8}
      />
    </Canvas>
  )
}
