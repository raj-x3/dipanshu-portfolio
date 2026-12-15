import * as THREE from 'three';

/*
 * Parametric 3D Human Head, Face, Ears, Neck & Upper Shoulders:
 * - Configurable FACIAL_LANDMARKS object so proportions can be tuned cleanly.
 * - Sculpted 3D anatomical topology: forehead, brow ridge, recessed eye sockets,
 *   eyelids/eyeballs, nose bridge/tip/nostrils, cheekbones, lips, jawline, chin,
 *   both ears, cranium, neck, and upper shoulders.
 * - Tags each triangle with a region weight ('landmarks' | 'face' | 'ears' | 'body')
 *   for dense area-weighted particle sampling.
 */

export const FACIAL_LANDMARKS = {
  headWidth: 0.56,
  headHeight: 0.72,
  headDepth: 0.64,
  foreheadSlope: 0.06,
  browY: 0.24,
  eyeY: 0.14,
  eyeSepX: 0.2,
  eyeSocketDepth: -0.055,
  eyeballProtrude: 0.032,
  cheekY: 0.01,
  cheekX: 0.27,
  noseTopY: 0.16,
  noseTipY: -0.03,
  noseTipZ: 0.21,
  mouthY: -0.19,
  jawY: -0.34,
  chinY: -0.44,
  chinZ: 0.06,
  neckRadius: 0.27,
  shoulderWidth: 1.08,
} as const;

export type MeshRegion = 'landmarks' | 'face' | 'ears' | 'body';

export type TaggedTriangle = {
  a: THREE.Vector3;
  b: THREE.Vector3;
  c: THREE.Vector3;
  area: number;
  region: MeshRegion;
};

function gaussian2D(x: number, y: number, cx: number, cy: number, sx: number, sy: number): number {
  const dx = (x - cx) / sx;
  const dy = (y - cy) / sy;
  return Math.exp(-(dx * dx + dy * dy));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Evaluates sculpted 3D head/neck/shoulder vertex position from spherical-cylindrical params. */
function evalHeadPoint(u: number, v: number): { pos: THREE.Vector3; region: MeshRegion } {
  // u in [0, 1] -> azimuth theta in [-PI, PI] (0 = front +Z)
  // v in [0, 1] -> vertical profile from shoulders (-1.12) to crown (+0.86)
  const theta = (u - 0.5) * Math.PI * 2;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const frontness = Math.max(0, cosT);

  const L = FACIAL_LANDMARKS;
  let y = 0;
  let rx: number = L.headWidth;
  let rz: number = L.headDepth;
  let region: MeshRegion = 'body';

  if (v < 0.24) {
    // Upper shoulders & collar (v: 0 -> 0.24 maps y: -1.08 -> -0.68)
    const t = v / 0.24;
    y = -1.08 + t * 0.4;
    const taper = smoothstep(0, 1, t);
    rx = THREE.MathUtils.lerp(L.shoulderWidth, L.neckRadius * 1.18, taper * taper);
    rz = THREE.MathUtils.lerp(0.42, L.neckRadius * 1.05, taper);
    region = 'body';
  } else if (v < 0.38) {
    // Neck (v: 0.24 -> 0.38 maps y: -0.68 -> -0.44)
    const t = (v - 0.24) / 0.14;
    y = -0.68 + t * 0.24;
    rx = L.neckRadius * (1.06 - t * 0.08);
    rz = L.neckRadius * (1.02 - t * 0.06);
    region = 'body';
  } else {
    // Head & Cranium (v: 0.38 -> 1.0 maps phi: -PI/2 -> +PI/2)
    const t = (v - 0.38) / 0.62;
    const phi = (t - 0.48) * Math.PI * 0.98;
    const cosP = Math.cos(phi);
    const sinP = Math.sin(phi);

    y = 0.1 + sinP * L.headHeight;

    // Taper jaw smoothly below cheek level, fuller cranium above
    const jawTaper = sinP < 0 ? 1 - Math.abs(sinP) * 0.32 : 1 + Math.sin(t * Math.PI) * 0.06;
    rx = L.headWidth * cosP * jawTaper;
    rz = L.headDepth * cosP * (cosT < 0 ? 1.04 : 0.96);

    region = frontness > 0.35 && sinP < 0.52 ? 'face' : 'body';
  }

  let x = sinT * rx;
  let z = cosT * rz;

  // Apply sculpted anatomical facial features on front-facing head vertices
  if (v >= 0.38 && frontness > 0.2) {
    const fn = smoothstep(0.2, 0.72, frontness);

    // Forehead slight backward slope
    if (y > L.browY) {
      z -= (y - L.browY) * L.foreheadSlope * fn;
    }

    // Brow ridge
    z += gaussian2D(x, y, 0, L.browY, 0.28, 0.055) * 0.045 * fn;

    // Recessed eye sockets + eyelids/eyeballs
    const leftEye = gaussian2D(x, y, -L.eyeSepX, L.eyeY, 0.11, 0.065);
    const rightEye = gaussian2D(x, y, L.eyeSepX, L.eyeY, 0.11, 0.065);
    const socket = leftEye + rightEye;
    z += socket * L.eyeSocketDepth * fn;

    const eyeball =
      gaussian2D(x, y, -L.eyeSepX, L.eyeY, 0.055, 0.04) +
      gaussian2D(x, y, L.eyeSepX, L.eyeY, 0.055, 0.04);
    z += eyeball * L.eyeballProtrude * fn;

    // Cheekbones
    const cheeks =
      gaussian2D(x, y, -L.cheekX, L.cheekY, 0.14, 0.11) +
      gaussian2D(x, y, L.cheekX, L.cheekY, 0.14, 0.11);
    z += cheeks * 0.055 * fn;

    // Nose bridge, protruding tip, and subtle nostrils
    const noseBridge = gaussian2D(x, y, 0, (L.noseTopY + L.noseTipY) * 0.5, 0.055, 0.12) * 0.13;
    const noseTip = gaussian2D(x, y, 0, L.noseTipY, 0.06, 0.055) * L.noseTipZ;
    const nostrils =
      (gaussian2D(x, y, -0.055, L.noseTipY - 0.02, 0.032, 0.028) +
        gaussian2D(x, y, 0.055, L.noseTipY - 0.02, 0.032, 0.028)) *
      0.045;
    z += (noseBridge + noseTip + nostrils) * fn;

    // Upper & lower lips + philtrum
    const upperLip = gaussian2D(x, y, 0, L.mouthY + 0.025, 0.11, 0.028) * 0.045;
    const lowerLip = gaussian2D(x, y, 0, L.mouthY - 0.022, 0.095, 0.03) * 0.04;
    z += (upperLip + lowerLip) * fn;

    // Chin prominence & natural jaw definition
    const chin = gaussian2D(x, y, 0, L.chinY, 0.14, 0.09) * L.chinZ;
    z += chin * fn;

    // Mark high-density landmark zone (eyes, nose, lips, eyebrows)
    if (
      frontness > 0.55 &&
      (socket > 0.18 || noseBridge + noseTip > 0.05 || upperLip + lowerLip > 0.015)
    ) {
      region = 'landmarks';
    }
  }

  return { pos: new THREE.Vector3(x, y, z), region };
}

/** Builds a sculpted ear mesh on the left (-1) or right (+1) side of the head. */
function buildEarGeometry(side: -1 | 1): { geo: THREE.BufferGeometry; triangles: TaggedTriangle[] } {
  const geo = new THREE.SphereGeometry(0.11, 14, 12);
  geo.scale(0.32, 1.15, 0.72);
  // Subtle helix ridge
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const rim = Math.sqrt(y * y + z * z);
    pos.setX(i, x + side * rim * 0.14);
  }
  geo.rotateY(side * 0.22);
  geo.rotateZ(side * -0.08);
  geo.translate(side * (FACIAL_LANDMARKS.headWidth * 0.96), 0.04, -0.05);
  geo.computeVertexNormals();

  const triangles = extractTriangles(geo, 'ears');
  return { geo, triangles };
}

export function extractTriangles(geo: THREE.BufferGeometry, fixedRegion?: MeshRegion): TaggedTriangle[] {
  const pos = geo.attributes.position;
  const idx = geo.index;
  const tris: TaggedTriangle[] = [];
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const cross = new THREE.Vector3();

  const count = idx ? idx.count : pos.count;
  for (let i = 0; i < count; i += 3) {
    const ia = idx ? idx.getX(i) : i;
    const ib = idx ? idx.getX(i + 1) : i + 1;
    const ic = idx ? idx.getX(i + 2) : i + 2;
    const a = new THREE.Vector3().fromBufferAttribute(pos, ia);
    const b = new THREE.Vector3().fromBufferAttribute(pos, ib);
    const c = new THREE.Vector3().fromBufferAttribute(pos, ic);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    const area = cross.crossVectors(ab, ac).length() * 0.5;
    if (area > 1e-7) {
      tris.push({ a, b, c, area, region: fixedRegion ?? 'face' });
    }
  }
  return tris;
}

export function buildFacialHeadGeometry(detail: 'high' | 'medium' = 'high'): {
  headGeo: THREE.BufferGeometry;
  leftEarGeo: THREE.BufferGeometry;
  rightEarGeo: THREE.BufferGeometry;
  triangles: TaggedTriangle[];
} {
  const segU = detail === 'high' ? 88 : 60;
  const segV = detail === 'high' ? 76 : 52;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const gridRegions: MeshRegion[][] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const rowRegions: MeshRegion[] = [];
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const { pos, region } = evalHeadPoint(u, v);
      positions.push(pos.x, pos.y, pos.z);
      uvs.push(u, v);
      rowRegions.push(region);
    }
    gridRegions.push(rowRegions);
  }

  const headGeo = new THREE.BufferGeometry();
  const triangles: TaggedTriangle[] = [];
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const cross = new THREE.Vector3();

  const getVert = (iu: number, iv: number) => {
    const idx = (iv * (segU + 1) + iu) * 3;
    return new THREE.Vector3(positions[idx], positions[idx + 1], positions[idx + 2]);
  };

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = (iv + 1) * (segU + 1) + iu;
      const d = c + 1;

      indices.push(a, b, d);
      indices.push(a, d, c);

      const va = getVert(iu, iv);
      const vb = getVert(iu + 1, iv);
      const vc = getVert(iu, iv + 1);
      const vd = getVert(iu + 1, iv + 1);
      const reg = gridRegions[iv][iu];

      ab.subVectors(vb, va);
      ac.subVectors(vd, va);
      const area1 = cross.crossVectors(ab, ac).length() * 0.5;
      if (area1 > 1e-7) triangles.push({ a: va, b: vb, c: vd, area: area1, region: reg });

      ab.subVectors(vd, va);
      ac.subVectors(vc, va);
      const area2 = cross.crossVectors(ab, ac).length() * 0.5;
      if (area2 > 1e-7) triangles.push({ a: va, b: vd, c: vc, area: area2, region: reg });
    }
  }

  headGeo.setIndex(indices);
  headGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  headGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  headGeo.computeVertexNormals();

  const leftEar = buildEarGeometry(-1);
  const rightEar = buildEarGeometry(1);
  triangles.push(...leftEar.triangles, ...rightEar.triangles);

  return {
    headGeo,
    leftEarGeo: leftEar.geo,
    rightEarGeo: rightEar.geo,
    triangles,
  };
}
