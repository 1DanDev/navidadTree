import { Canvas, useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import type { GiftShape } from '../lib/config'
import { Box, giftHeight } from '../three/Gifts'

function Spin({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.7 })
  return <group ref={ref}>{children}</group>
}

/** Aleja la cámara según la altura de la forma para que quepa completa. */
function Frame({ h }: { h: number }) {
  useFrame(({ camera }) => {
    const d = 0.09 + h * 1.8
    camera.position.set(0, h * 0.5 + d * 0.3, d)
    camera.lookAt(0, h * 0.5, 0)
  })
  return null
}

/** Vista previa en 3D de cómo se verá la caja bajo el árbol. */
export default function GiftPreview({ color, style, size, shape, ribbon }: { color: string; style: string; size: number; shape: GiftShape; ribbon: string }) {
  return (
    <div className="gift-preview" aria-label="Vista previa del regalo">
      <Canvas camera={{ position: [0, 0.07, 0.17], fov: 35, near: 0.01 }} gl={{ alpha: true }}>
        <hemisphereLight args={['#ffffff', '#887766', 1.4]} />
        <directionalLight position={[0.3, 0.6, 0.5]} intensity={1.6} />
        <Frame h={giftHeight(shape, size)} />
        <Spin>
          <Box g={{ id: 'preview-' + style + shape, wrap_color: color, sender_name: '', wrap_style: style, size, shape, ribbon_color: ribbon }} />
        </Spin>
      </Canvas>
    </div>
  )
}
