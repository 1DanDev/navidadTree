import { useGLTF } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

export const MODEL_URL = '/models/pino.glb'

export interface SurfacePoint { p: THREE.Vector3; n: THREE.Vector3 }

/** Puntos en la parte de afuera del follaje, donde se cuelgan esferas y luces. */
function outerPoints(mesh: THREE.Mesh, count: number): SurfacePoint[] {
  mesh.updateWorldMatrix(true, false)
  const sampler = new MeshSurfaceSampler(mesh)
  let a = 12345
  ;(sampler as unknown as { setRandomGenerator: (f: () => number) => void }).setRandomGenerator(() => ((a = (a * 16807) % 2147483647) / 2147483647))
  sampler.build()
  const normalMat = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld)
  const raw: SurfacePoint[] = []
  const p = new THREE.Vector3(), n = new THREE.Vector3()
  for (let i = 0; i < count; i++) {
    sampler.sample(p, n)
    const wp = p.clone().applyMatrix4(mesh.matrixWorld)
    const wn = n.clone().applyMatrix3(normalMat).normalize()
    if (wp.y < 0.17 || wp.y > 0.9) continue
    const radial = new THREE.Vector2(wp.x, wp.z)
    if (radial.length() < 0.02) continue
    const out = new THREE.Vector2(wn.x, wn.z).dot(radial.normalize())
    if (out < 0.35 || wn.y < -0.5) continue
    raw.push({ p: wp, n: wn })
  }
  // Quedarse con los puntos más alejados del centro en cada altura (la silueta).
  const bins = 24
  const maxR = new Array(bins).fill(0)
  const bin = (y: number) => Math.min(bins - 1, Math.floor(((y - 0.17) / 0.73) * bins))
  for (const s of raw) maxR[bin(s.p.y)] = Math.max(maxR[bin(s.p.y)], Math.hypot(s.p.x, s.p.z))
  return raw.filter((s) => Math.hypot(s.p.x, s.p.z) >= 0.78 * maxR[bin(s.p.y)])
}

export function usePine() {
  const gltf = useGLTF(MODEL_URL, true, true, (loader) => loader.setMeshoptDecoder(MeshoptDecoder))
  const mesh = useMemo(() => {
    let m: THREE.Mesh | null = null
    gltf.scene.traverse((o) => { if (!m && (o as THREE.Mesh).isMesh) m = o as THREE.Mesh })
    return m as unknown as THREE.Mesh
  }, [gltf])
  const points = useMemo(() => outerPoints(mesh, 9000), [mesh])
  return { mesh, points }
}

/** El pino con su textura original, teñido con un shader que respeta las sombras. */
export function Pine({ treeColor, trunkColor }: { treeColor: string; trunkColor: string }) {
  const { mesh } = usePine()
  const { geometry, material, uniforms } = useMemo(() => {
    const src = mesh.material as THREE.MeshStandardMaterial
    const uniforms = { uTreeColor: { value: new THREE.Color() }, uTrunkColor: { value: new THREE.Color() } }
    const material = new THREE.MeshStandardMaterial({ map: src.map, roughness: 0.85, metalness: 0 })
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uTreeColor;\nuniform vec3 uTrunkColor;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          float gmask = smoothstep(0.0, 0.05, diffuseColor.g - diffuseColor.r);
          float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          vec3 fol = uTreeColor * clamp(lum / 0.36, 0.3, 1.5);
          vec3 trk = uTrunkColor * clamp(lum / 0.08, 0.5, 1.5);
          diffuseColor.rgb = mix(trk, fol, gmask);`,
        )
    }
    const geometry = mesh.geometry
    return { geometry, material, uniforms }
  }, [mesh])

  useEffect(() => {
    uniforms.uTreeColor.value.set(treeColor)
    uniforms.uTrunkColor.value.set(trunkColor)
  }, [treeColor, trunkColor, uniforms])

  mesh.updateWorldMatrix(true, false)
  return (
    <mesh geometry={geometry} material={material} castShadow matrixAutoUpdate={false} matrix={mesh.matrixWorld} />
  )
}

useGLTF.preload(MODEL_URL, true, true, (loader) => loader.setMeshoptDecoder(MeshoptDecoder))
