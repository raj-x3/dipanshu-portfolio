import * as THREE from 'three';
import type { MeshRegion, TaggedTriangle } from './FacialGeometry';
import { mapToParticleColor, type MultiViewSampler } from './PortraitTexture';

export type GeometryParticleSystem = {
  points: THREE.Points;
  material: THREE.ShaderMaterial;
  count: number;
  updateUniforms: (params: {
    time: number;
    assemble: number;
    mouseX: number;
    mouseY: number;
    hover: number;
    burst: number;
    scanY: number;
    glitch: number;
    heightPx: number;
    dpr: number;
  }) => void;
  dispose: () => void;
};

const REGION_WEIGHTS: Record<MeshRegion, number> = {
  landmarks: 6.0,
  face: 2.3,
  ears: 1.8,
  body: 0.85,
};

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uScalePx;
  uniform float uAssemble;
  uniform vec2 uMouse;
  uniform float uHover;
  uniform float uBurst;
  uniform float uScanY;
  uniform float uGlitch;

  attribute float aSize;
  attribute float aAlpha;
  attribute float aSeed;
  attribute vec3 aColor;
  attribute vec3 aScatter;
  attribute float aRegion;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vSeed;
  varying float vScan;

  void main() {
    float easeAssemble = 1.0 - pow(1.0 - clamp(uAssemble, 0.0, 1.0), 3.0);

    vec3 pos = mix(aScatter, position, easeAssemble);

    // Subtle organic breathing motion on outer/ambient particles
    float ambientWeight = smoothstep(0.5, 1.0, aRegion);
    float breath = sin(uTime * 1.15 + aSeed * 18.0) * 0.006 * (0.35 + ambientWeight);
    pos.x += cos(uTime * 0.85 + aSeed * 12.0) * 0.004 * ambientWeight;
    pos.y += breath;

    // Restrained scanline sweep
    float scanDist = abs(pos.y - uScanY);
    float scanBand = smoothstep(0.16, 0.0, scanDist);
    pos.x += uGlitch * scanBand * sin(aSeed * 43.0 + uTime * 22.0) * 0.025;

    // Click-triggered burst dispersion & smooth restoration
    if (uBurst > 0.001) {
      vec3 burstDir = normalize(position + vec3(0.0, -0.05, 0.15) + aScatter * 0.25);
      float swirl = sin(aSeed * 25.0 + uTime * 4.0) * 0.18;
      pos += burstDir * uBurst * (0.45 + aSeed * 0.55);
      pos.x += swirl * uBurst;
    }

    // Cursor proximity subtle displacement (preserves facial structure)
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vec4 clipPos = projectionMatrix * mvPos;
    vec2 ndc = clipPos.xy / max(0.0001, clipPos.w);
    float distToCursor = length(ndc - uMouse);
    float cursorInfluence = smoothstep(0.38, 0.0, distToCursor) * uHover;
    vec2 pushDir = normalize(ndc - uMouse + vec2(0.0001));
    // Landmarks stay tightly anchored; hair/body respond more
    float anchor = mix(0.28, 1.0, aRegion);
    mvPos.xy += pushDir * cursorInfluence * 0.032 * anchor;
    mvPos.z += cursorInfluence * 0.028 * anchor;

    gl_Position = projectionMatrix * mvPos;

    float depthScale = clamp(3.2 / max(0.8, -mvPos.z), 0.55, 1.75);
    float scanSize = 1.0 + scanBand * 0.25;
    gl_PointSize = clamp(aSize * uScalePx * uPixelRatio * depthScale * scanSize * 0.0038, 1.15, 7.5 * uPixelRatio);

    vColor = aColor;
    vAlpha = aAlpha * (0.25 + 0.75 * easeAssemble) * (1.0 - uBurst * 0.22);
    vSeed = aSeed;
    vScan = scanBand;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vSeed;
  varying float vScan;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Crisp digital particle core with subtle edge falloff
    float core = smoothstep(0.5, 0.12, d);
    float rim = smoothstep(0.5, 0.28, d);
    vec3 col = vColor;

    // Subtle scan highlight toward electric violet
    col = mix(col, vec3(0.42, 0.22, 0.88), vScan * 0.35);

    // Slight crispness boost at particle center for contrast on #F7F7F4
    col *= mix(1.0, 0.88, (1.0 - rim) * 0.5);

    float alpha = vAlpha * core;
    if (alpha < 0.02) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

export function createGeometryParticleSystem(
  triangles: TaggedTriangle[],
  sampler: MultiViewSampler,
  targetCount: number,
  heightPx: number,
  dpr: number
): GeometryParticleSystem {
  const rand = mulberry32(20260417);
  const ambientCount = Math.max(400, Math.round(targetCount * 0.045));
  const surfaceCount = Math.max(1000, targetCount - ambientCount);
  const totalCount = surfaceCount + ambientCount;

  // Build cumulative distribution weighted by triangle area * region weight
  const cdf = new Float64Array(triangles.length);
  let totalWeight = 0;
  for (let i = 0; i < triangles.length; i++) {
    const tri = triangles[i];
    const w = tri.area * REGION_WEIGHTS[tri.region];
    totalWeight += w;
    cdf[i] = totalWeight;
  }

  const positions = new Float32Array(totalCount * 3);
  const colors = new Float32Array(totalCount * 3);
  const sizes = new Float32Array(totalCount);
  const alphas = new Float32Array(totalCount);
  const seeds = new Float32Array(totalCount);
  const scatters = new Float32Array(totalCount * 3);
  const regions = new Float32Array(totalCount);

  const tmpPos = new THREE.Vector3();
  const tmpColor = new THREE.Color();

  const findTriangleIndex = (target: number): number => {
    let lo = 0;
    let hi = cdf.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (cdf[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };

  for (let i = 0; i < surfaceCount; i++) {
    const r = rand() * totalWeight;
    const tri = triangles[findTriangleIndex(r)];

    // Uniform barycentric sampling on triangle
    let u = rand();
    let v = rand();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    const w = 1 - u - v;

    tmpPos.set(
      tri.a.x * w + tri.b.x * u + tri.c.x * v,
      tri.a.y * w + tri.b.y * u + tri.c.y * v,
      tri.a.z * w + tri.b.z * u + tri.c.z * v
    );

    const i3 = i * 3;
    positions[i3] = tmpPos.x;
    positions[i3 + 1] = tmpPos.y;
    positions[i3 + 2] = tmpPos.z;

    const sample = sampler.sampleRGB(tmpPos);
    const seed = rand();
    seeds[i] = seed;

    // Calibrated luminance-to-darkness curve:
    // - Bright skin highlights (lum > 0.52) -> airy, light lavender dots
    // - Mid skin contours (lum 0.30..0.52) -> sculpted violet shading
    // - Deep facial features (eyes, brows, nostrils, lips, moustache, hair, lum < 0.30) -> crisp deep indigo
    const normalizedLum = Math.max(0, Math.min(1, (sample.lum - 0.1) / 0.62));
    const dark = Math.pow(1 - normalizedLum, 1.35);

    mapToParticleColor(1 - dark, seed, tmpColor);

    if (tri.region === 'landmarks' || tri.region === 'face') {
      tmpColor.lerp(
        new THREE.Color(
          sample.r * 0.42 + 0.08 * dark,
          sample.g * 0.22 + 0.04 * dark,
          sample.b * 0.65 + 0.32 * (1 - dark * 0.5)
        ),
        tri.region === 'landmarks' ? 0.26 : 0.14
      );
    }

    colors[i3] = tmpColor.r;
    colors[i3 + 1] = tmpColor.g;
    colors[i3 + 2] = tmpColor.b;

    if (tri.region === 'landmarks') {
      sizes[i] = 0.8 + dark * 1.05 + rand() * 0.25;
      alphas[i] = 0.16 + dark * 0.82;
      regions[i] = 0.05;
    } else if (tri.region === 'face') {
      sizes[i] = 0.65 + dark * 1.1 + rand() * 0.28;
      alphas[i] = 0.08 + dark * 0.86;
      regions[i] = 0.28;
    } else if (tri.region === 'ears') {
      sizes[i] = 0.68 + dark * 0.95 + rand() * 0.28;
      alphas[i] = 0.1 + dark * 0.78;
      regions[i] = 0.45;
    } else {
      sizes[i] = 0.62 + dark * 1.05 + rand() * 0.32;
      alphas[i] = 0.06 + dark * 0.78;
      regions[i] = 0.68;
    }

    // Initial assembly scatter position
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const rad = 1.1 + rand() * 1.4;
    scatters[i3] = tmpPos.x + Math.sin(phi) * Math.cos(theta) * rad;
    scatters[i3 + 1] = tmpPos.y + Math.cos(phi) * rad * 0.75;
    scatters[i3 + 2] = tmpPos.z + Math.sin(phi) * Math.sin(theta) * rad;
  }

  // Delicate surrounding orbital particles
  for (let i = surfaceCount; i < totalCount; i++) {
    const i3 = i * 3;
    const angle = rand() * Math.PI * 2;
    const radius = 0.92 + rand() * 0.75;
    const y = (rand() - 0.5) * 1.9;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius * 0.85;

    positions[i3] = x;
    positions[i3 + 1] = y;
    positions[i3 + 2] = z;

    scatters[i3] = x * 1.8;
    scatters[i3 + 1] = y * 1.5;
    scatters[i3 + 2] = z * 1.8;

    const seed = rand();
    seeds[i] = seed;
    mapToParticleColor(0.45 + rand() * 0.4, seed, tmpColor);
    colors[i3] = tmpColor.r;
    colors[i3 + 1] = tmpColor.g;
    colors[i3 + 2] = tmpColor.b;

    sizes[i] = 0.85 + rand() * 0.85;
    alphas[i] = 0.26 + rand() * 0.28;
    regions[i] = 1.0;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geometry.setAttribute('aScatter', new THREE.BufferAttribute(scatters, 3));
  geometry.setAttribute('aRegion', new THREE.BufferAttribute(regions, 1));

  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uScalePx: { value: heightPx },
      uAssemble: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uHover: { value: 0 },
      uBurst: { value: 0 },
      uScanY: { value: 1.5 },
      uGlitch: { value: 0 },
    },
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;

  return {
    points,
    material,
    count: totalCount,
    updateUniforms: ({
      time,
      assemble,
      mouseX,
      mouseY,
      hover,
      burst,
      scanY,
      glitch,
      heightPx: h,
      dpr: pixelRatio,
    }) => {
      material.uniforms.uTime.value = time;
      material.uniforms.uAssemble.value = assemble;
      material.uniforms.uMouse.value.set(mouseX, mouseY);
      material.uniforms.uHover.value = hover;
      material.uniforms.uBurst.value = burst;
      material.uniforms.uScanY.value = scanY;
      material.uniforms.uGlitch.value = glitch;
      material.uniforms.uScalePx.value = h;
      material.uniforms.uPixelRatio.value = pixelRatio;
    },
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}
