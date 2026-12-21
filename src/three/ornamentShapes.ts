import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { OrnamentShape } from '../lib/config'

interface Part { geo: THREE.BufferGeometry; color: string; at?: [number, number, number]; rot?: [number, number, number]; scale?: [number, number, number] }

/** Une piezas en una sola geometría con colores por vértice (sin índices, para poder mezclar). */
function build(parts: Part[]) {
  const geos = parts.map(({ geo, color, at, rot, scale }) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone()
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...(at ?? [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot ?? [0, 0, 0]))),
      new THREE.Vector3(...(scale ?? [1, 1, 1])),
    )
    g.applyMatrix4(m)
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
    const c = new THREE.Color(color)
    const cols = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < cols.length; i += 3) { cols[i] = c.r; cols[i + 1] = c.g; cols[i + 2] = c.b }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3))
    return g
  })
  const merged = mergeGeometries(geos)!
  merged.computeBoundingSphere()
  return merged
}

function rubik() {
  const faces: Record<string, string> = { px: '#d62839', nx: '#ff8c00', py: '#ffffff', ny: '#f4c430', pz: '#2e8b57', nz: '#1e88e5' }
  const s = 0.0095, gap = 0.0105
  const geos: THREE.BufferGeometry[] = []
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    const g = new THREE.BoxGeometry(s, s, s).toNonIndexed()
    g.translate(x * gap, y * gap, z * gap)
    const n = g.attributes.normal as THREE.BufferAttribute
    const cols = new Float32Array(n.count * 3)
    const c = new THREE.Color()
    for (let i = 0; i < n.count; i++) {
      const nx = Math.round(n.getX(i)), ny = Math.round(n.getY(i)), nz = Math.round(n.getZ(i))
      const key = nx === 1 && x === 1 ? 'px' : nx === -1 && x === -1 ? 'nx' : ny === 1 && y === 1 ? 'py' : ny === -1 && y === -1 ? 'ny' : nz === 1 && z === 1 ? 'pz' : nz === -1 && z === -1 ? 'nz' : ''
      c.set(key ? faces[key] : '#111111')
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3))
    geos.push(g)
  }
  return mergeGeometries(geos)!
}

/** Geometría de cada adorno (unos 4 cm) y si se tiñe con el color elegido. */
export function ornamentGeometry(shape: OrnamentShape): { geo: THREE.BufferGeometry; tint: boolean } {
  const W = '#ffffff', K = '#1a1a1a', G = '#d4af37'
  switch (shape) {
    case 'sphere':
      return { tint: true, geo: build([
        { geo: new THREE.SphereGeometry(0.022, 20, 14), color: W },
        { geo: new THREE.CylinderGeometry(0.006, 0.006, 0.008, 10), color: G, at: [0, 0.023, 0] },
      ]) }
    case 'cup':
      return { tint: true, geo: build([
        { geo: new THREE.CylinderGeometry(0.016, 0.013, 0.026, 18), color: W },
        { geo: new THREE.TorusGeometry(0.008, 0.0028, 6, 14), color: W, at: [0.018, 0.001, 0] },
        { geo: new THREE.CylinderGeometry(0.0145, 0.0145, 0.002, 18), color: '#4a2a14', at: [0, 0.0125, 0] },
      ]) }
    case 'rubik':
      return { tint: false, geo: rubik() }
    case 'note':
      return { tint: true, geo: build([
        { geo: new THREE.SphereGeometry(0.009, 14, 10), color: W, at: [0, -0.014, 0], scale: [1.3, 0.9, 0.7], rot: [0, 0, 0.4] },
        { geo: new THREE.CylinderGeometry(0.0018, 0.0018, 0.032, 6), color: W, at: [0.0095, 0.002, 0] },
        { geo: new THREE.BoxGeometry(0.012, 0.004, 0.003), color: W, at: [0.015, 0.015, 0], rot: [0, 0, -0.6] },
      ]) }
    case 'basket':
      return { tint: false, geo: build([
        { geo: new THREE.SphereGeometry(0.02, 18, 12), color: '#d9661f' },
        { geo: new THREE.TorusGeometry(0.0202, 0.0009, 4, 32), color: K, rot: [Math.PI / 2, 0, 0] },
        { geo: new THREE.TorusGeometry(0.0202, 0.0009, 4, 32), color: K },
        { geo: new THREE.TorusGeometry(0.016, 0.0009, 4, 32), color: K, at: [0.012, 0, 0], rot: [0, Math.PI / 2, 0] },
        { geo: new THREE.TorusGeometry(0.016, 0.0009, 4, 32), color: K, at: [-0.012, 0, 0], rot: [0, Math.PI / 2, 0] },
      ]) }
    case 'gamepad':
      return { tint: true, geo: build([
        { geo: new THREE.BoxGeometry(0.036, 0.016, 0.01), color: W },
        { geo: new THREE.CylinderGeometry(0.0085, 0.0085, 0.01, 14), color: W, at: [-0.017, -0.004, 0], rot: [Math.PI / 2, 0, 0] },
        { geo: new THREE.CylinderGeometry(0.0085, 0.0085, 0.01, 14), color: W, at: [0.017, -0.004, 0], rot: [Math.PI / 2, 0, 0] },
        { geo: new THREE.BoxGeometry(0.009, 0.003, 0.003), color: K, at: [-0.012, 0.001, 0.0055] },
        { geo: new THREE.BoxGeometry(0.003, 0.009, 0.003), color: K, at: [-0.012, 0.001, 0.0055] },
        { geo: new THREE.SphereGeometry(0.0022, 8, 6), color: '#d62839', at: [0.014, 0.003, 0.0055] },
        { geo: new THREE.SphereGeometry(0.0022, 8, 6), color: '#2e8b57', at: [0.009, -0.001, 0.0055] },
        { geo: new THREE.SphereGeometry(0.0022, 8, 6), color: '#1e88e5', at: [0.019, -0.001, 0.0055] },
      ]) }
    case 'mouse':
      return { tint: true, geo: build([
        { geo: new THREE.SphereGeometry(0.013, 18, 12), color: W, scale: [0.85, 1.4, 0.55] },
        { geo: new THREE.BoxGeometry(0.0008, 0.012, 0.004), color: K, at: [0, 0.009, 0.007] },
        { geo: new THREE.CylinderGeometry(0.0022, 0.0022, 0.002, 10), color: K, at: [0, 0.009, 0.0075], rot: [0, 0, Math.PI / 2] },
      ]) }
    case 'keyboard': {
      const keys: Part[] = []
      for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) keys.push({ geo: new THREE.BoxGeometry(0.004, 0.004, 0.002), color: '#f2f2f2', at: [-0.0175 + c * 0.005, 0.005 - r * 0.005, 0.003] })
      keys.push({ geo: new THREE.BoxGeometry(0.024, 0.004, 0.002), color: '#f2f2f2', at: [0, -0.0105, 0.003] })
      return { tint: true, geo: build([{ geo: new THREE.BoxGeometry(0.044, 0.028, 0.004), color: W }, ...keys]) }
    }
  }
}
