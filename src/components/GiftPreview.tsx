import { Canvas, useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { Box } from '../three/Gifts'

function Spin({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.7 })
  return <group ref={ref}>{children}</group>
}

/** Vista previa en 3D de cómo se verá la caja bajo el árbol. */
export default function GiftPreview({ color, style, size }: { color: string; style: string; size: number }) {
  return (
    <div className="gift-preview" aria-label="Vista previa del regalo">
      <Canvas camera={{ position: [0, 0.07, 0.17], fov: 35 }} onCreated={({ camera }) => camera.lookAt(0, 0.03, 0)} gl={{ alpha: true }}>
        <hemisphereLight args={['#ffffff', '#887766', 1.4]} />
        <directionalLight position={[0.3, 0.6, 0.5]} intensity={1.6} />
        <Spin>
          <Box key={style + color} g={{ id: 'preview-' + style, wrap_color: color, sender_name: '', wrap_style: style, size }} />
        </Spin>
      </Canvas>
    </div>
  )
}
