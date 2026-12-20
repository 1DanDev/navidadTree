import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

/** Copos de nieve suaves que caen. */
export function Snow({ count = 140 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null)
  const { positions, speeds } = useMemo(() => {
    const positions = new Float32Array(count * 3), speeds = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 2.4
      positions[i * 3 + 1] = Math.random() * 1.6
      positions[i * 3 + 2] = (Math.random() - 0.5) * 2.4
      speeds[i] = 0.04 + Math.random() * 0.08
    }
    return { positions, speeds }
  }, [count])
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 32
    const g = c.getContext('2d')!, gr = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32)
    return new THREE.CanvasTexture(c)
  }, [])
  useFrame(({ clock }, dt) => {
    const p = ref.current?.geometry.attributes.position as THREE.BufferAttribute | undefined
    if (!p) return
    const t = clock.elapsedTime
    for (let i = 0; i < count; i++) {
      let y = p.getY(i) - speeds[i] * dt
      if (y < 0) y = 1.6
      p.setY(i, y)
      p.setX(i, p.getX(i) + Math.sin(t + i) * 0.0006)
    }
    p.needsUpdate = true
  })
  return (
    <points ref={ref}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
      <pointsMaterial map={tex} size={0.022} transparent depthWrite={false} opacity={0.8} color="#ffffff" sizeAttenuation />
    </points>
  )
}
