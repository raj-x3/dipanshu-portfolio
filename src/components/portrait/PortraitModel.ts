import * as THREE from 'three';

/*
 * 3D Volumetric Head + Neck + Shoulders Particle Model:
 * - Front surface projects high-density pixels sampled from /assets/portrait-reference-white.jpg
 *   onto a sculpted 3D facial topology (brow, eyes, nose bridge/tip, cheekbones, jaw, neck, collar).
 * - Side, ear, crown, and back surfaces reconstruct a complete 360-degree 3D head, hair volume,
 *   neck, and upper shoulders so rotating 360° reveals a continuous, closed 3D character.
 */

export const PORTRAIT_SRC = '/assets/portrait-reference-white.jpg';

function hash(a: number, b: number): number {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/** Smooth 2D Gaussian bump helper for anatomical facial relief. */
function bump(x: number, y: number, cx: number, cy: number, sx: number, sy: number): number {
  const dx = (x - cx) / sx;
  const dy = (y - cy) / sy;
  return Math.exp(-(dx * dx + dy * dy));
}

export function buildPortraitGeometry(img: HTMLImageElement, isMobile: boolean): THREE.BufferGeometry {
  const cols = isMobile ? 105 : 148;
  const rows = isMobile ? 124 : 172;

  const off = document.createElement('canvas');
  off.width = cols;
  off.height = rows;
  const ctx = off.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');

  // Crop cleanly around the center face, hair, neck, and shoulders (excluding side text)
  const sx = img.width * 0.275;
  const sy = img.height * 0.04;
  const sw = img.width * 0.46;
  const sh = img.height * 0.94;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);

  const pixels = ctx.getImageData(0, 0, cols, rows).data;

  const positions: number[] = [];
  const colors: number[] = [];
  const sizes: number[] = [];
  const alphas: number[] = [];
  const seeds: number[] = [];

  // Light-theme restrained indigo/violet/purple palette (high contrast on #F7F7F4 / #FFFFFF)
  const cDarkIndigo = new THREE.Color('#181336');
  const cIndigo = new THREE.Color('#4338ca');
  const cViolet = new THREE.Color('#6d28d9');
  const cSoftPurple = new THREE.Color('#8b5cf6');
  const tmp = new THREE.Color();

  const spanW = 1.92;
  const spanH = 2.25;

  // 1. Front 3D facial + hair + neck + shoulders surface from actual photograph
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const idx = (y * cols + x) * 4;
      const r = pixels[idx] / 255;
      const g = pixels[idx + 1] / 255;
      const b = pixels[idx + 2] / 255;

      // On white background, particle density is proportional to darkness (1 - luminance)
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const darkness = 1 - lum;
      if (darkness < 0.09) continue;

      const nx = (x / (cols - 1)) * 2 - 1; // -1..1
      const ny = 1 - (y / (rows - 1)) * 2; // -1..1

      // Soft radial edge fade so shoulders/hair dissolve naturally into white
      const edgeX = Math.max(0, Math.abs(nx) - 0.72) / 0.28;
      const edgeY = Math.max(0, -ny - 0.72) / 0.28;
      const edgeFade = Math.max(0, 1 - (edgeX * edgeX + edgeY * edgeY));
      if (edgeFade <= 0.04) continue;

      // Sculpted 3D anatomical Z depth for head, face features, neck, and shoulders
      const isShoulder = ny < -0.44;
      let z = 0;
      if (isShoulder) {
        // Broad curved upper torso / collar
        const torsoArc = Math.max(0, 1 - nx * nx * 0.72);
        z = 0.08 + torsoArc * 0.34;
      } else if (ny < -0.22 && Math.abs(nx) < 0.34) {
        // Cylindrical neck
        const neckArc = Math.sqrt(Math.max(0, 1 - (nx / 0.36) ** 2));
        z = 0.12 + neckArc * 0.34;
      } else {
        // Cranium + facial topology
        const headEllipsoid = Math.sqrt(Math.max(0, 1 - (nx * nx * 1.15 + (ny - 0.16) ** 2 * 0.85)));
        const noseBridge = bump(nx, ny, 0.03, 0.08, 0.08, 0.17) * 0.22;
        const noseTip = bump(nx, ny, 0.04, -0.02, 0.07, 0.07) * 0.18;
        const brow = bump(nx, ny, 0.0, 0.26, 0.28, 0.07) * 0.09;
        const chin = bump(nx, ny, 0.0, -0.22, 0.16, 0.1) * 0.1;
        const hairVol = ny > 0.36 ? Math.max(0, 1 - nx * nx * 1.1) * 0.12 : 0;
        z = headEllipsoid * 0.56 + noseBridge + noseTip + brow + chin + hairVol;
      }

      const seed = hash(x, y);
      // Slight micro-jitter for organic stippled particle feel
      const px = nx * (spanW / 2) + (seed - 0.5) * 0.008;
      const py = ny * (spanH / 2) + (hash(y, x) - 0.5) * 0.008;
      const pz = z - 0.06;

      positions.push(px, py, pz);

      // Map darkness to deep indigo / violet / soft purple
      if (darkness > 0.62) {
        tmp.copy(cDarkIndigo).lerp(cIndigo, (1 - darkness) / 0.38);
      } else if (darkness > 0.32) {
        tmp.copy(cIndigo).lerp(cViolet, (0.62 - darkness) / 0.3);
      } else {
        tmp.copy(cViolet).lerp(cSoftPurple, (0.32 - darkness) / 0.23);
      }
      colors.push(tmp.r, tmp.g, tmp.b);

      sizes.push(1.6 + darkness * 2.1);
      alphas.push(Math.min(1, (0.28 + darkness * 0.82) * edgeFade));
      seeds.push(seed);
    }
  }

  // 2. Complete 360° Volumetric Back & Side Head + Hair Crown + Ears + Neck + Shoulders
  const backCount = isMobile ? 3400 : 6200;
  for (let i = 0; i < backCount; i++) {
    const s1 = hash(i, 1.37);
    const s2 = hash(i, 7.91);
    const s3 = hash(i, 13.53);

    // Distribute across back & side azimuths (theta in [0.42*PI .. 1.58*PI], avoiding front face)
    const theta = 0.42 * Math.PI + s1 * 1.16 * Math.PI;
    const region = s2;

    let x = 0;
    let y = 0;
    let z = 0;
    let isHair = false;

    if (region < 0.62) {
      // Back & sides of cranium + voluminous curly hair
      const phi = (s3 - 0.38) * Math.PI * 0.92; // vertical angle
      const rx = 0.56;
      const ry = 0.68;
      const rz = 0.64;
      isHair = phi > -0.15;
      const hairBump = isHair ? 0.04 + hash(i, 29.1) * 0.075 : 0;
      x = Math.sin(theta) * Math.cos(phi) * (rx + hairBump);
      y = 0.22 + Math.sin(phi) * (ry + hairBump);
      z = -0.08 + Math.cos(theta) * Math.cos(phi) * (rz + hairBump);
    } else if (region < 0.72) {
      // Left & right ear silhouettes (±90° profile detail)
      const side = s3 < 0.5 ? -1 : 1;
      const eAng = hash(i, 41.2) * Math.PI * 2;
      const eRad = 0.04 + hash(i, 53.7) * 0.08;
      x = side * (0.54 + Math.cos(eAng) * 0.03);
      y = 0.06 + Math.sin(eAng) * eRad * 1.35;
      z = -0.06 + Math.cos(eAng) * eRad * 0.85;
    } else if (region < 0.84) {
      // Back & sides of neck
      const ny = -0.62 + s3 * 0.42;
      const neckR = 0.28 + (-0.2 - ny) * 0.12;
      x = Math.sin(theta) * neckR;
      y = ny;
      z = -0.08 + Math.cos(theta) * neckR;
    } else {
      // Back & sides of upper shoulders / collar
      const ny = -1.06 + s3 * 0.46;
      const widthScale = 0.52 + (-0.6 - ny) * 0.92;
      x = Math.sin(theta) * widthScale;
      y = ny;
      z = -0.06 + Math.cos(theta) * 0.38;
    }

    positions.push(x, y, z);
    if (isHair) {
      tmp.copy(cDarkIndigo).lerp(cIndigo, s3 * 0.45);
    } else {
      tmp.copy(cIndigo).lerp(cSoftPurple, s3 * 0.65);
    }
    colors.push(tmp.r, tmp.g, tmp.b);
    sizes.push(isHair ? 2.1 + s3 * 1.5 : 1.5 + s3 * 1.4);
    alphas.push(isHair ? 0.78 : 0.52);
    seeds.push(s1);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
  geometry.setAttribute('aAlpha', new THREE.Float32BufferAttribute(alphas, 1));
  geometry.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1));
  geometry.computeBoundingSphere();

  return geometry;
}
