import * as THREE from 'three';
import { type TaggedTriangle } from './FacialGeometry';

/*
 * 3D Curly Hairstyle Geometry:
 * - Sculpted hair cap covering crown, temples, sides, and nape.
 * - Filters out front-face triangles below the natural hairline so hair never
 *   creases across the forehead or occludes the eyes.
 */

export function buildHairGeometry(detail: 'high' | 'medium' = 'high'): {
  scalpGeo: THREE.BufferGeometry;
  curlGeos: THREE.BufferGeometry[];
  triangles: TaggedTriangle[];
} {
  const segW = detail === 'high' ? 60 : 38;
  const segH = detail === 'high' ? 44 : 28;
  const rawGeo = new THREE.SphereGeometry(0.61, segW, segH);
  const pos = rawGeo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const ox = pos.getX(i);
    const oy = pos.getY(i);
    const oz = pos.getZ(i);

    let x = ox * 0.95;
    let y = oy * 1.14 + 0.16;
    let z = oz * 1.01 - 0.05;

    const topWeight = Math.max(0, oy / 0.61);
    y += topWeight * topWeight * 0.07;

    // Fine organic curl texture along the crown and sides
    const curlAmp = 0.01 + topWeight * 0.015;
    const wave =
      Math.sin(x * 24 + z * 19) * Math.cos(y * 26 - x * 14) * curlAmp +
      Math.sin(x * 38 - y * 31) * (curlAmp * 0.45);

    const len = Math.hypot(x, y - 0.16, z + 0.05) || 1;
    x += (x / len) * wave;
    y += ((y - 0.16) / len) * wave;
    z += ((z + 0.05) / len) * wave;

    pos.setXYZ(i, x, y, z);
  }

  // Filter out front-face triangles below the hairline + lower throat area
  const rawIndex = rawGeo.getIndex();
  const keptIndices: number[] = [];
  const triangles: TaggedTriangle[] = [];

  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const vc = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const cross = new THREE.Vector3();

  const isHairRegion = (p: THREE.Vector3) => {
    // Discard bottom opening of neck/jaw
    if (p.y < -0.22) return false;
    // Carve clean natural forehead hairline on the front (+Z)
    const hairlineY = 0.36 - Math.abs(p.x) * 0.24;
    if (p.z > 0.04 && p.y < hairlineY) return false;
    return true;
  };

  if (rawIndex) {
    for (let i = 0; i < rawIndex.count; i += 3) {
      const i0 = rawIndex.getX(i);
      const i1 = rawIndex.getX(i + 1);
      const i2 = rawIndex.getX(i + 2);
      va.fromBufferAttribute(pos, i0);
      vb.fromBufferAttribute(pos, i1);
      vc.fromBufferAttribute(pos, i2);

      const cx = (va.x + vb.x + vc.x) / 3;
      const cy = (va.y + vb.y + vc.y) / 3;
      const cz = (va.z + vb.z + vc.z) / 3;
      if (!isHairRegion(new THREE.Vector3(cx, cy, cz))) continue;

      keptIndices.push(i0, i1, i2);

      ab.subVectors(vb, va);
      ac.subVectors(vc, va);
      cross.crossVectors(ab, ac);
      const area = cross.length() * 0.5;
      if (area > 1e-7) {
        triangles.push({
          a: va.clone(),
          b: vb.clone(),
          c: vc.clone(),
          area,
          region: 'face',
        });
      }
    }
  }

  rawGeo.setIndex(keptIndices);
  rawGeo.computeVertexNormals();

  return { scalpGeo: rawGeo, curlGeos: [], triangles };
}
