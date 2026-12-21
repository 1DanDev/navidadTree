import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import { Suspense, useRef } from 'react'
import type { TreeConfig } from '../lib/config'
import { Base, Lights, Ornaments } from './Decorations'
import { Gifts, type GiftBox } from './Gifts'
import { Pine, usePine } from './Pine'
import { Platform } from './Platform'
import { Snow } from './Snow'
import { TopperObj } from './Toppers'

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

/** Avisa cuando ya se dibujaron algunos cuadros (para tomar la foto de la historia). */
function ReadySignal({ onReady }: { onReady: (c: HTMLCanvasElement) => void }) {
  const frames = useRef(0)
  const done = useRef(false)
  useFrame(({ gl }) => {
    frames.current++
    if (!done.current && frames.current > 20) { done.current = true; onReady(gl.domElement) }
  })
  return null
}

export interface TreeSceneProps {
  cfg: TreeConfig
  seed: string
  gifts?: GiftBox[]
  onPickGift?: (id: string) => void
  autoRotate?: boolean
  /** Modo foto: fondo transparente, sin nieve ni controles. */
  story?: boolean
  onReady?: (c: HTMLCanvasElement) => void
}

export default function TreeScene({ cfg, seed, gifts = [], onPickGift, autoRotate = true, story, onReady }: TreeSceneProps) {
  const lowPower = typeof navigator !== 'undefined' && (navigator.hardwareConcurrency ?? 8) <= 4
  return (
    <Canvas
      shadows
      dpr={story ? 2 : [1, lowPower ? 1.5 : 2]}
      camera={{ position: [0, story ? 0.72 : 0.7, story ? 2.85 : 2.55], fov: 34 }}
      gl={{ preserveDrawingBuffer: true, antialias: true, alpha: true }}
      onCreated={({ camera }) => camera.lookAt(0, story ? 0.38 : 0.42, 0)}
    >
      <hemisphereLight args={['#ffffff', '#334455', 1.1]} />
      <directionalLight position={[1.5, 2.5, 2]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
      <Suspense fallback={null}>
        <Environment resolution={64} environmentIntensity={0.6}>
          <Lightformer intensity={2} position={[0, 2, 2]} scale={[3, 1, 1]} />
          <Lightformer intensity={1} position={[-2, 1, -1]} scale={[1, 2, 1]} color="#ffe2b0" />
          <Lightformer intensity={1} position={[2, 0.5, -1]} scale={[1, 2, 1]} color="#b0d4ff" />
        </Environment>
        <Platform cfg={cfg} />
        <group position={[0, 0.04, 0]}>
          <Decorated cfg={cfg} seed={seed} />
          <Base cfg={cfg} />
          <TopperObj cfg={cfg} />
        </group>
        <Gifts gifts={gifts} onPick={onPickGift} />
        <ContactShadows position={[0, 0.002, 0]} opacity={0.45} scale={1.6} blur={2.4} far={0.6} />
        {!story && <Snow />}
        {!story && (
          <EffectComposer>
            <Bloom intensity={1.1} luminanceThreshold={0.9} luminanceSmoothing={0.2} mipmapBlur />
          </EffectComposer>
        )}
        {onReady && <ReadySignal onReady={onReady} />}
      </Suspense>
      {!story && (
        <OrbitControls
          target={[0, 0.42, 0]}
          enablePan={false}
          minDistance={1.3}
          maxDistance={3.4}
          minPolarAngle={0.9}
          maxPolarAngle={1.6}
          autoRotate={autoRotate}
          autoRotateSpeed={0.8}
        />
      )}
    </Canvas>
  )
}
