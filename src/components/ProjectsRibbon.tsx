import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { prefersReducedMotion } from '../lib/motion';
import type { Project } from '../data/content';

/*
 * Vante-style 3D Scroll-Driven Ribbon -> Arranged Grid for ALL 8 Projects:
 * - Single normalized scroll progress p (0 -> 1), smoothed with p += (target - p) * 0.09.
 * - All 8 project cards travel together along the fixed CatmullRomCurve3 rail,
 *   then each card flies straight into its arranged 4x2 (desktop) / 2x4 (mobile) grid slot.
 */

const SAMPLES = 1200;
const PH0 = -1.5;
const PH1 = Math.PI * 2 + 1.35;
const CARD_W = 2.1;
const CARD_H = 1.32;
const GAP = 0.03;
const STEP = CARD_W + GAP;
const NX = 28;
const NY = 3;
const GZ = 8;
const RIB_A = 0.1;
const RIB_B = 0.62;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
const out = (t: number) => 1 - (1 - t) ** 3;
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

const vs = `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const fs = `uniform sampler2D map;uniform vec2 cover;uniform float aspect,ready,radius;varying vec2 vUv;
void main(){
  vec2 q=(abs(vUv-.5)-.5)*vec2(aspect,1.)+radius;
  float d=length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
  float px=fwidth(d),a=1.-smoothstep(-px,px,d);
  if(a<.01)discard;
  vec2 uv=vUv;if(!gl_FrontFacing)uv.x=1.-uv.x;
  vec3 c=mix(vec3(.937,.937,.922),texture2D(map,(uv-.5)*cover+.5).rgb,ready);
  float edge=smoothstep(-.014-px,-.014,d);
  gl_FragColor=vec4(mix(c,vec3(.09,.09,.09),edge*.14),a);
}`;

type GridRect = {
  x: number;
  y: number;
  w: number;
  h: number;
  vw: number;
  vh: number;
  c: number;
  r: number;
};

export function ProjectsRibbon({ projects }: { projects: Project[] }) {
  const [reduced] = useState(() => prefersReducedMotion());
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const l1Ref = useRef<HTMLDivElement>(null);
  const l2Ref = useRef<HTMLDivElement>(null);
  const capRef = useRef<HTMLDivElement>(null);
  const ruleRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced) return;
    const track = trackRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!track || !stage || !canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    const FOV = 35;
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);

    // Build fixed CatmullRomCurve3 ribbon rail
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 160; i++) {
      const t = i / 160;
      const ph = mix(PH0, PH1, t);
      const cs = Math.cos(ph);
      const u = 2 * t - 1;
      const depth = cs > 0 ? 7.6 + 16.4 * cs ** 0.9 : 7.6 + 2.2 * cs;
      const edge = 0.84 + 0.5 * span(0.14 - t, 0, 0.14) + 0.8 * span(t, 0.84, 1);
      pts.push(
        new THREE.Vector3(
          edge * Math.sin(ph) * depth * 0.561,
          0.5 * Math.sign(u) * Math.abs(u) ** 1.4 * depth * 0.63,
          -depth,
        ),
      );
    }
    const path = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    path.arcLengthDivisions = 1500;
    const PATH_L = path.getLength();
    const pathP: THREE.Vector3[] = [];
    const pathT: THREE.Vector3[] = [];
    for (let i = 0; i <= SAMPLES; i++) {
      const u = i / SAMPLES;
      pathP.push(path.getPointAt(u));
      pathT.push(path.getTangentAt(u));
    }

    const at = (s: number, op: THREE.Vector3, ot: THREE.Vector3) => {
      const f = clamp(s / PATH_L) * SAMPLES;
      const i = Math.min(SAMPLES - 1, Math.floor(f));
      const k = f - i;
      op.lerpVectors(pathP[i], pathP[i + 1], k);
      ot.lerpVectors(pathT[i], pathT[i + 1], k).normalize();
    };

    const loader = new THREE.TextureLoader();
    const cards = projects.map((proj, i) => {
      const geo = new THREE.PlaneGeometry(1, 1, NX, NY);
      const mat = new THREE.ShaderMaterial({
        vertexShader: vs,
        fragmentShader: fs,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          map: { value: null },
          cover: { value: new THREE.Vector2(1, 1) },
          aspect: { value: CARD_W / CARD_H },
          ready: { value: 0 },
          radius: { value: 0.02 },
        },
      });

      const src = proj.image ?? `/projects/${proj.slug}.png`;
      const tex = loader.load(src, (loaded) => {
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.minFilter = THREE.LinearFilter;
        loaded.magFilter = THREE.LinearFilter;
        loaded.generateMipmaps = false;
        const img = loaded.image as { width?: number; height?: number } | undefined;
        const va = (img?.width || 16) / (img?.height || 10);
        const ca = CARD_W / CARD_H;
        mat.uniforms.cover.value.set(va > ca ? ca / va : 1, va > ca ? 1 : va / ca);
        mat.uniforms.map.value = loaded;
        mat.uniforms.ready.value = 1;
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      scene.add(mesh);

      return { i, project: proj, tex, geo, mat, mesh, rect: null as GridRect | null };
    });

    let W = 1;
    let H = 1;
    let asp = 1;
    let cols = 4;
    let rows = 2;
    let tanH = 0.3153;

    const resize = () => {
      const r = stage.getBoundingClientRect();
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      asp = W / H;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(W, H, false);
      camera.aspect = asp;
      camera.fov = asp < 16 / 9 ? (Math.atan(0.561 / asp) * 360) / Math.PI : FOV;
      camera.updateProjectionMatrix();
      tanH = Math.tan((camera.fov * Math.PI) / 360);
      cols = asp < 0.88 ? 2 : 4;
      rows = Math.ceil(cards.length / cols);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    function grid(i: number): GridRect {
      const vh = 2 * GZ * tanH;
      const vw = vh * asp;
      const gw = vw * (cols === 4 ? 0.82 : 0.88);
      const gap = gw * 0.022;
      const cw = (gw - gap * (cols - 1)) / cols;
      const ch = Math.min(cw / (CARD_W / CARD_H), (vh * 0.72) / rows);
      const gh = ch * rows + gap * 1.5 * (rows - 1);
      const c = i % cols;
      const r = Math.floor(i / cols);
      return {
        x: -gw / 2 + cw / 2 + c * (cw + gap),
        y: gh / 2 - ch / 2 - r * (ch + gap * 1.5),
        w: cw,
        h: ch,
        vw,
        vh,
        c,
        r,
      };
    }

    let target = 0;
    let p = 0;
    let inView = false;

    const readScroll = () => {
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, track.offsetHeight - stage.offsetHeight);
      target = clamp(-rect.top / scrollable);
      inView = rect.bottom > -200 && rect.top < window.innerHeight + 200;
    };
    window.addEventListener('scroll', readScroll, { passive: true });
    readScroll();

    const op = new THREE.Vector3();
    const ot = new THREE.Vector3();
    const up = new THREE.Vector3();
    const Y = new THREE.Vector3(0, 1, 0);
    const vp = new THREE.Vector3();

    function poseRibbon(c: (typeof cards)[number], head: number) {
      const pos = c.geo.attributes.position;
      const centre = head - c.i * STEP;
      for (let iy = 0; iy <= NY; iy++) {
        for (let ix = 0; ix <= NX; ix++) {
          const k = iy * (NX + 1) + ix;
          const lu = ix / NX - 0.5;
          const lv = 0.5 - iy / NY;
          at(centre + lu * CARD_W, op, ot);
          up.copy(Y).addScaledVector(ot, -Y.dot(ot)).normalize();
          vp.copy(op).addScaledVector(up, lv * CARD_H);
          pos.setXYZ(k, vp.x, vp.y, vp.z);
        }
      }
      pos.needsUpdate = true;
    }

    function poseGrid(c: (typeof cards)[number], q: number) {
      const g = grid(c.i);
      const pos = c.geo.attributes.position;
      const dx = (g.c - (cols - 1) / 2) * 1.15;
      const dy = g.r < rows / 2 ? 1 : -1;
      const ox = dx * g.vw * 0.52 * (1 - q);
      const oy = dy * g.vh * 0.42 * (1 - q);
      const tilt = (1 - q) * 0.22 * (g.c - (cols - 1) / 2) * dy;
      const cs = Math.cos(tilt);
      const sn = Math.sin(tilt);
      for (let iy = 0; iy <= NY; iy++) {
        for (let ix = 0; ix <= NX; ix++) {
          const k = iy * (NX + 1) + ix;
          const x = (ix / NX - 0.5) * g.w;
          const y = (0.5 - iy / NY) * g.h;
          pos.setXYZ(
            k,
            g.x + ox + x * cs - y * sn,
            g.y + oy + x * sn + y * cs,
            -GZ - (1 - q) * 0.6 * Math.sin((ix / NX) * Math.PI),
          );
        }
      }
      pos.needsUpdate = true;
      c.rect = g;
    }

    let hoveredCard: (typeof cards)[number] | null = null;
    const onPointerMove = (e: PointerEvent) => {
      const pill = pillRef.current;
      if (!pill) return;
      const rect = stage.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      let hit: (typeof cards)[number] | null = null;
      if (p > 0.78) {
        const nx = lx / W - 0.5;
        const ny = 0.5 - ly / H;
        for (const c of cards) {
          const g = c.rect;
          if (!g) continue;
          const x = nx * g.vw;
          const y = ny * g.vh;
          if (Math.abs(x - g.x) < g.w / 2 && Math.abs(y - g.y) < g.h / 2) hit = c;
        }
      }
      hoveredCard = hit;
      stage.style.cursor = hit ? 'pointer' : '';
      pill.style.opacity = hit ? '1' : '0';
      if (hit) {
        pill.textContent = `${hit.project.title} ${hit.project.live ? '↗' : ''}`;
        pill.style.transform = `translate3d(${lx + 14}px, ${ly + 14}px, 0)`;
      }
    };

    const onStageClick = () => {
      if (hoveredCard && p > 0.78) {
        const url = hoveredCard.project.live ?? hoveredCard.project.github;
        if (url) window.open(url, '_blank', 'noopener,noreferrer');
      }
    };

    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('click', onStageClick);

    let raf = 0;
    const render = () => {
      const pp = p;
      const rise = 1 - out(span(pp, 0, 0.14));
      const run = mix(-32, 54, span(pp, 0, 0.56));
      if (l1Ref.current) l1Ref.current.style.transform = `translate3d(${run}vw, ${rise * 22}vh, 0)`;
      if (l2Ref.current) l2Ref.current.style.transform = `translate3d(${-run}vw, ${rise * 22}vh, 0)`;
      if (capRef.current) {
        capRef.current.style.opacity = String(1 - span(pp, 0.5, 0.56));
        capRef.current.style.transform = `translate(-50%, calc(-50% + ${rise * 22}vh))`;
      }
      if (ruleRef.current) {
        ruleRef.current.style.transform = `scaleX(${ease(span(pp, 0.7, 0.86))})`;
      }

      const pr = span(pp, RIB_A, RIB_B);
      const head = mix(0, PATH_L + cards.length * STEP, pr);
      for (const c of cards) {
        const s = head - c.i * STEP;
        const end = PATH_L - CARD_W;
        if (s < end) {
          c.mesh.visible = s > CARD_W;
          c.rect = null;
          if (c.mesh.visible) poseRibbon(c, head);
        } else {
          const st = mix(RIB_A, RIB_B, (end + c.i * STEP) / (PATH_L + cards.length * STEP));
          const q = out(span(pp, st, st + 0.14));
          c.mesh.visible = q > 0.001;
          if (c.mesh.visible) poseGrid(c, q);
        }
      }
      renderer.render(scene, camera);
    };

    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!inView && Math.abs(target - p) < 0.001) return;
      p += (target - p) * 0.09;
      if (Math.abs(target - p) < 0.00005) p = target;
      render();
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('scroll', readScroll);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('click', onStageClick);
      cards.forEach((c) => {
        c.tex.dispose();
        c.geo.dispose();
        c.mat.dispose();
      });
      renderer.dispose();
    };
  }, [projects, reduced]);

  if (reduced) {
    return null;
  }

  return (
    <div className="ribbon-track" ref={trackRef} aria-label="All projects scroll ribbon">
      <div className="ribbon-stage" ref={stageRef}>
        <div className="ribbon-hl ribbon-hl--1" ref={l1Ref} aria-hidden="true">
          <span>FEATURED</span>
        </div>
        <div className="ribbon-hl ribbon-hl--2" ref={l2Ref} aria-hidden="true">
          <span>PROJECTS</span>
        </div>
        <div className="ribbon-cap" ref={capRef}>
          Scroll to sweep all 8 projects into formation
        </div>
        <div className="ribbon-rule" ref={ruleRef} aria-hidden="true" />
        <canvas className="ribbon-gl" ref={canvasRef} aria-hidden="true" />
        <div className="ribbon-pill" ref={pillRef} aria-hidden="true" />
      </div>
    </div>
  );
}
