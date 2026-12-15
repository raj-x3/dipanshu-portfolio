import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createMouseInteraction } from './portrait/MouseInteraction';
import { PortraitLighting } from './portrait/PortraitLighting';

interface InteractivePortraitProps {
  className?: string;
  ready?: boolean;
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

  attribute float aSize;
  attribute float aAlpha;
  attribute float aSeed;
  attribute vec3 aColor;
  attribute vec3 aScatter;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vScan;

  void main() {
    float easeAssemble = 1.0 - pow(1.0 - clamp(uAssemble, 0.0, 1.0), 3.0);
    vec3 pos = mix(aScatter, position, easeAssemble);

    // Subtle organic breathing motion
    pos.y += sin(uTime * 1.15 + aSeed * 14.0) * 0.0025;

    // Subtle scanline sweep
    float scanDist = abs(pos.y - uScanY);
    float scanBand = smoothstep(0.14, 0.0, scanDist);

    // Click-triggered dispersion & smooth restoration
    if (uBurst > 0.001) {
      vec3 burstDir = normalize(position + vec3(0.0, 0.0, 0.25) + aScatter * 0.22);
      pos += burstDir * uBurst * (0.4 + aSeed * 0.5);
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vec4 clipPos = projectionMatrix * mvPos;
    vec2 ndc = clipPos.xy / max(0.0001, clipPos.w);
    float distToCursor = length(ndc - uMouse);
    float cursorInfluence = smoothstep(0.32, 0.0, distToCursor) * uHover;
    vec2 pushDir = normalize(ndc - uMouse + vec2(0.0001));
    mvPos.xy += pushDir * cursorInfluence * 0.024;
    mvPos.z += cursorInfluence * 0.025;

    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = clamp(aSize * uScalePx * uPixelRatio * 0.0044, 1.35, 6.0 * uPixelRatio);

    vColor = aColor;
    vAlpha = aAlpha * (0.2 + 0.8 * easeAssemble) * (1.0 - uBurst * 0.18);
    vScan = scanBand;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vScan;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float core = smoothstep(0.5, 0.08, d);
    vec3 col = mix(vColor, vec3(0.43, 0.16, 0.85), vScan * 0.22);
    float alpha = vAlpha * core;
    if (alpha < 0.02) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

function loadPortraitPixels(url: string): Promise<ImageData> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('2D canvas unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0);
      resolve(ctx.getImageData(0, 0, canvas.width, canvas.height));
    };
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

export const InteractivePortrait: React.FC<InteractivePortraitProps> = ({
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webglSupported, setWebglSupported] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglSupported(false);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
    camera.position.set(0, 0, 3.05);

    const root = new THREE.Group();
    scene.add(root);

    let disposed = false;
    let rafId = 0;
    let burstStrength = 0;
    let assembleProgress = prefersReducedMotion ? 1 : 0;

    const mouseCtrl = createMouseInteraction(container);

    const onClick = () => {
      if (!prefersReducedMotion) {
        burstStrength = 1;
      }
    };
    container.addEventListener('click', onClick);

    const resize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    let geometry: THREE.BufferGeometry | null = null;
    let material: THREE.ShaderMaterial | null = null;

    (async () => {
      try {
        const imgData = await loadPortraitPixels('/assets/portrait-motionsites.png');
        if (disposed) return;

        const { width, height, data } = imgData;
        const isMobile = window.innerWidth < 768;
        const step = isMobile ? 2 : 1;

        const posArr: number[] = [];
        const colArr: number[] = [];
        const sizeArr: number[] = [];
        const alphaArr: number[] = [];
        const seedArr: number[] = [];
        const scatterArr: number[] = [];

        const aspect = width / height;
        const worldH = 1.72;
        const worldW = worldH * aspect;

        for (let py = 0; py < height; py += step) {
          for (let px = 0; px < width; px += step) {
            const idx = (py * width + px) * 4;
            const a = data[idx + 3] / 255;
            if (a < 0.06) continue;

            const r = data[idx] / 255;
            const g = data[idx + 1] / 255;
            const b = data[idx + 2] / 255;
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;

            const nx = (px / width) * 2 - 1;
            const ny = 1 - (py / height) * 2;
            const x = nx * (worldW * 0.5);
            const y = ny * (worldH * 0.5);

            // Conservative 2.5D facial depth relief for natural mouse parallax
            const faceDist = Math.hypot(nx * 1.15, (ny - 0.12) * 1.1);
            const z = Math.max(0, 1 - faceDist * 0.85) * 0.18 + (1 - lum) * 0.035;

            const seed = ((px * 73856093) ^ (py * 19349663)) % 1000 / 1000;

            posArr.push(x, y, z);
            colArr.push(r, g, b);
            sizeArr.push((step === 2 ? 1.55 : 0.95) + (1 - lum) * 0.45);
            alphaArr.push(Math.min(1, a * 1.08));
            seedArr.push(Math.abs(seed));

            const angle = seed * Math.PI * 2;
            const spread = 0.55 + Math.abs(seed) * 0.85;
            scatterArr.push(
              x + Math.cos(angle) * spread,
              y + Math.sin(angle) * spread * 0.7,
              z + (seed - 0.5) * 0.9
            );
          }
        }

        geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
        geometry.setAttribute('aColor', new THREE.Float32BufferAttribute(colArr, 3));
        geometry.setAttribute('aSize', new THREE.Float32BufferAttribute(sizeArr, 1));
        geometry.setAttribute('aAlpha', new THREE.Float32BufferAttribute(alphaArr, 1));
        geometry.setAttribute('aSeed', new THREE.Float32BufferAttribute(seedArr, 1));
        geometry.setAttribute('aScatter', new THREE.Float32BufferAttribute(scatterArr, 3));

        material = new THREE.ShaderMaterial({
          vertexShader: VERTEX_SHADER,
          fragmentShader: FRAGMENT_SHADER,
          transparent: true,
          depthWrite: false,
          blending: THREE.NormalBlending,
          uniforms: {
            uTime: { value: 0 },
            uPixelRatio: { value: dpr },
            uScalePx: { value: Math.max(320, container.clientHeight) },
            uAssemble: { value: assembleProgress },
            uMouse: { value: new THREE.Vector2(0, 0) },
            uHover: { value: 0 },
            uBurst: { value: 0 },
            uScanY: { value: 1.2 },
          },
        });

        const points = new THREE.Points(geometry, material);
        points.frustumCulled = false;
        root.add(points);
        setReady(true);

        const clock = new THREE.Clock();

        const animate = () => {
          if (disposed || !material) return;
          rafId = requestAnimationFrame(animate);

          const dt = Math.min(clock.getDelta(), 0.05);
          const elapsed = clock.getElapsedTime();

          if (!prefersReducedMotion && assembleProgress < 1) {
            assembleProgress = Math.min(1, assembleProgress + dt * 1.15);
          }
          if (burstStrength > 0.001) {
            burstStrength *= Math.exp(-3.6 * dt);
            if (burstStrength < 0.002) burstStrength = 0;
          }

          mouseCtrl.step(dt);

          // Restrained ~6.5 deg mouse-following 2.5D rotation
          root.rotation.y = mouseCtrl.state.currentYaw * 0.55;
          root.rotation.x = mouseCtrl.state.currentPitch * 0.55;
          root.position.y = prefersReducedMotion ? 0 : Math.sin(elapsed * 1.1) * 0.012;

          material.uniforms.uTime.value = prefersReducedMotion ? 0 : elapsed;
          material.uniforms.uAssemble.value = assembleProgress;
          material.uniforms.uMouse.value.set(mouseCtrl.state.ndcX, mouseCtrl.state.ndcY);
          material.uniforms.uHover.value = mouseCtrl.state.hover;
          material.uniforms.uBurst.value = burstStrength;
          material.uniforms.uScanY.value = prefersReducedMotion
            ? 2.0
            : 0.95 - ((elapsed * 0.38) % 2.0);
          material.uniforms.uScalePx.value = Math.max(320, container.clientHeight);
          material.uniforms.uPixelRatio.value = dpr;

          renderer.render(scene, camera);
        };

        animate();
      } catch {
        if (!disposed) {
          setWebglSupported(false);
        }
      }
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      container.removeEventListener('click', onClick);
      mouseCtrl.dispose();
      geometry?.dispose();
      material?.dispose();
      renderer.dispose();
    };
  }, []);

  if (!webglSupported) {
    return (
      <div className={`portrait-stage ${className}`}>
        <PortraitLighting />
        <img
          src="/assets/portrait-motionsites.png"
          alt="Dipanshu Raj"
          className="portrait-fallback-img"
          style={{ objectFit: 'contain' }}
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`portrait-stage ${ready ? 'is-ready' : ''} ${className}`}
      aria-label="Interactive particle portrait of Dipanshu Raj"
    >
      <PortraitLighting />
      <canvas ref={canvasRef} className="portrait-canvas" />
    </div>
  );
};
