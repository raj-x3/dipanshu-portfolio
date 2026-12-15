import * as THREE from 'three';

/*
 * Multi-View Portrait Texture Sampler:
 * - Loads the 6 approved turnaround views (front, left 3/4, left profile,
 *   right 3/4, right profile, back) into offscreen 2D canvases.
 * - For any 3D surface point (x, y, z), computes its azimuth angle and projects
 *   it onto the nearest two camera views, blending their real pixel colours
 *   smoothly across 360 degrees.
 */

type ViewSample = {
  angle: number; // radians, 0 = front (+Z), +PI/2 = right (+X), -PI/2 = left (-X), ±PI = back (-Z)
  data: Uint8ClampedArray;
  width: number;
  height: number;
};

const VIEW_URLS: { file: string; angle: number }[] = [
  { file: '/assets/portrait-views/front.png', angle: 0 },
  { file: '/assets/portrait-views/left-three-quarter.png', angle: -Math.PI * 0.25 },
  { file: '/assets/portrait-views/left-profile.png', angle: -Math.PI * 0.5 },
  { file: '/assets/portrait-views/right-three-quarter.png', angle: Math.PI * 0.25 },
  { file: '/assets/portrait-views/right-profile.png', angle: Math.PI * 0.5 },
  { file: '/assets/portrait-views/back.png', angle: Math.PI },
];

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

function angleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

export type MultiViewSampler = {
  sampleRGB: (pos: THREE.Vector3) => { r: number; g: number; b: number; lum: number };
};

export async function createMultiViewSampler(): Promise<MultiViewSampler> {
  const views: ViewSample[] = await Promise.all(
    VIEW_URLS.map(async ({ file, angle }) => {
      const img = await loadImage(file);
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d');
      if (!ctx) throw new Error('2D canvas unavailable');
      ctx.drawImage(img, 0, 0);
      return {
        angle,
        data: ctx.getImageData(0, 0, c.width, c.height).data,
        width: c.width,
        height: c.height,
      };
    }),
  );

  function sampleView(view: ViewSample, pos: THREE.Vector3): { r: number; g: number; b: number; valid: boolean } {
    // Project 3D point onto the camera plane rotated by view.angle around Y
    const cosA = Math.cos(-view.angle);
    const sinA = Math.sin(-view.angle);
    const rx = pos.x * cosA - pos.z * sinA;

    // Map 3D head+shoulders bounds (rx in [-0.95..0.95], y in [-1.08..0.92]) -> view UV
    const u = rx / 1.85 + 0.5;
    const v = 1 - (pos.y + 1.08) / 2.02;

    if (u < 0.02 || u > 0.98 || v < 0.02 || v > 0.98) {
      return { r: 0.92, g: 0.92, b: 0.92, valid: false };
    }

    const px = Math.min(view.width - 1, Math.max(0, Math.round(u * (view.width - 1))));
    const py = Math.min(view.height - 1, Math.max(0, Math.round(v * (view.height - 1))));
    const idx = (py * view.width + px) * 4;
    const r = view.data[idx] / 255;
    const g = view.data[idx + 1] / 255;
    const b = view.data[idx + 2] / 255;

    // Reject pure white studio background pixels in the turnaround crop
    const isWhiteBg = r > 0.92 && g > 0.92 && b > 0.92;
    return { r, g, b, valid: !isWhiteBg };
  }

  return {
    sampleRGB(pos: THREE.Vector3) {
      const theta = Math.atan2(pos.x, pos.z);

      // Rank views by angular proximity to this 3D point's azimuth
      const ranked = views
        .map((v) => ({ view: v, dist: angleDiff(theta, v.angle) }))
        .sort((a, b) => a.dist - b.dist);

      let wSum = 0;
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;

      for (let i = 0; i < 3; i++) {
        const { view, dist } = ranked[i];
        const sample = sampleView(view, pos);
        if (!sample.valid) continue;
        // Sharp angular falloff preserves crisp front facial features without multi-view blur
        const w = Math.exp(-dist * dist * 9.5);
        wSum += w;
        rSum += sample.r * w;
        gSum += sample.g * w;
        bSum += sample.b * w;
      }

      if (wSum < 0.001) {
        // Fallback coherent tone if near outer white collar/hair edge
        const isHairZone = pos.y > 0.34;
        const base = isHairZone ? 0.14 : 0.72;
        return { r: base, g: base * 0.96, b: base * 0.94, lum: base };
      }

      const r = rSum / wSum;
      const g = gSum / wSum;
      const b = bSum / wSum;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      return { r, g, b, lum };
    },
  };
}

/** Applies multi-view photographic vertex colors onto a BufferGeometry for solid validation. */
export function applyVertexColors(geo: THREE.BufferGeometry, sampler: MultiViewSampler): void {
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const { r, g, b } = sampler.sampleRGB(v);
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

const C_DEEP_INDIGO = new THREE.Color('#130f38');
const C_ELECTRIC_VIOLET = new THREE.Color('#3b1778');
const C_RICH_PURPLE = new THREE.Color('#6d28d9');
const C_BLUE_ACCENT = new THREE.Color('#4f46e5');
const C_HIGHLIGHT = new THREE.Color('#c4b5fd');

/** Maps real sampled luminance to high-contrast light-theme indigo/violet/purple particle colour. */
export function mapToParticleColor(lum: number, seed: number, out: THREE.Color): THREE.Color {
  const d = Math.max(0, Math.min(1, 1 - lum));
  if (d > 0.65) {
    out.copy(C_DEEP_INDIGO).lerp(C_ELECTRIC_VIOLET, (1 - d) / 0.35);
  } else if (d > 0.38) {
    out.copy(C_ELECTRIC_VIOLET).lerp(C_BLUE_ACCENT, (0.65 - d) / 0.27);
  } else if (d > 0.18) {
    out.copy(C_BLUE_ACCENT).lerp(C_RICH_PURPLE, (0.38 - d) / 0.2);
  } else {
    out.copy(C_RICH_PURPLE).lerp(C_HIGHLIGHT, Math.min(0.85, (0.18 - d) * 4.5));
  }

  if (seed > 0.86 && d < 0.5) {
    out.lerp(C_BLUE_ACCENT, 0.25);
  }
  return out;
}
