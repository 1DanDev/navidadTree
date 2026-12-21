import * as THREE from 'three'

let cached: THREE.MeshStandardMaterial | null = null

/**
 * Balón de básquet dibujado en el shader (sin texturas): naranja con grano y costuras negras.
 * Costuras: una horizontal, una vertical y dos curvas a los lados ")|(" como un balón real.
 * Funciona en cualquier esfera centrada en su origen, también en InstancedMesh.
 */
export function basketballMaterial() {
  if (cached) return cached
  const m = new THREE.MeshStandardMaterial({ color: '#d4621c', roughness: 0.72, metalness: 0, emissive: '#5a1e00', emissiveIntensity: 0.35 })
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBall;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBall = normalize(position);')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBall;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 bp = normalize(vBall);
        float sd = min(min(abs(bp.y), abs(bp.x)), abs(abs(bp.x) - 0.62));
        float seam = 1.0 - smoothstep(0.018, 0.03, sd);
        vec3 cell = floor(bp * 140.0);
        float grain = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        diffuseColor.rgb *= 0.88 + 0.16 * grain;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.04, 0.03, 0.03), seam);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance *= 1.0 - seam;`)
  }
  m.customProgramCacheKey = () => 'basketball-v1'
  cached = m
  return m
}
