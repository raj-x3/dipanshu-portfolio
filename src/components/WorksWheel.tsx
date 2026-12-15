import { useEffect, useRef, useState } from 'react';
import { FiArrowLeft, FiArrowRight } from 'react-icons/fi';
import { hasFinePointer, prefersReducedMotion } from '../lib/motion';

/*
 * 3D Perspective Project Gallery:
 * - Horizontally arranged floating project screens along a curved 3D axis
 *   (translate3d + rotateY + scale + depth-based opacity & zIndex).
 * - Physically draggable with mouse/touch, inertial coasting, and spring snap-to-center.
 * - Never hijacks vertical page scrolling (touch-action: pan-y).
 * - Pointer-based subtle parallax on fine-pointer devices + reversible scroll approach.
 */

const OMEGA = 6.2; // critically damped spring stiffness for responsive yet silky snap
const DRAG_PX_PER_CARD = 320;

const clampN = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Signed distance from slot i to current position, wrapped for seamless infinite loop. */
function wrapD(d: number, n: number): number {
  let x = ((d % n) + n) % n;
  if (x >= n / 2) x -= n;
  return x;
}

export type WheelItem = {
  slug: string;
  title: string;
  kicker: string;
  shortDesc: string;
  tech: string[];
  featured: boolean;
  image?: string;
  live?: string;
  github?: string;
};

function WheelImage({ image, slug, title, kicker }: { image?: string; slug: string; title: string; kicker: string }) {
  const [broken, setBroken] = useState(false);
  const src = image ?? `/projects/${slug}.png`;
  if (broken) {
    return (
      <div className="wheel-fallback" aria-label={`${title} preview`}>
        <span className="wheel-fallback-kicker">{kicker}</span>
        <span className="wheel-fallback-title">{title}</span>
        <span className="wheel-fallback-note">Preview pending</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={`Preview of ${title}`}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setBroken(true)}
    />
  );
}

export function WorksWheel({ items, label = "Works '26" }: { items: WheelItem[]; label?: string }) {
  const [reduced] = useState(() => prefersReducedMotion());

  if (reduced) {
    return (
      <ul className="wheel-static" aria-label={label}>
        {items.map((item) => (
          <li key={item.slug} className="wheel-static-item">
            <div className="wheel-static-media">
              <WheelImage image={item.image} slug={item.slug} title={item.title} kicker={item.kicker} />
            </div>
            <div>
              <p className="project-kicker">{item.kicker}</p>
              <h3>{item.title}</h3>
              <p className="wheel-static-desc">{item.shortDesc}</p>
              <div className="wheel-static-links">
                {item.live && (
                  <a className="btn btn--primary btn--sm" href={item.live} target="_blank" rel="noreferrer">
                    Live demo ↗
                  </a>
                )}
                {item.github && (
                  <a className="text-link" href={item.github} target="_blank" rel="noreferrer">
                    GitHub ↗
                  </a>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return <PerspectiveCarousel items={items} label={label} />;
}

type Controls = {
  goto: (i: number) => void;
  stepBy: (dir: number) => void;
};

function PerspectiveCarousel({ items, label }: { items: WheelItem[]; label: string }) {
  const [active, setActive] = useState(0);
  const [dragging, setDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const drumRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const controls = useRef<Controls | null>(null);

  const count = items.length;

  useEffect(() => {
    const stage = stageRef.current;
    const drum = drumRef.current;
    const cards = cardRefs.current
      .slice(0, count)
      .filter((c): c is HTMLDivElement => c !== null);
    if (!stage || !drum || cards.length !== count) return;

    let metrics = computeMetrics(stage.clientWidth || 1000, stage.clientHeight || 540);

    const applyMetrics = () => {
      metrics = computeMetrics(stage.clientWidth || 1000, stage.clientHeight || 540);
      stage.style.perspective = `${metrics.perspective}px`;
      cards.forEach((card) => {
        card.style.width = `${metrics.cardW}px`;
        card.style.height = `${metrics.cardH}px`;
        card.style.marginLeft = `${-metrics.cardW / 2}px`;
        card.style.marginTop = `${-metrics.cardH / 2}px`;
      });
    };
    applyMetrics();

    const ro = new ResizeObserver(applyMetrics);
    ro.observe(stage);

    let pos = 0;
    let target = 0;
    let vel = 0;
    let lastTime = performance.now();
    let activeIdx = 0;

    // Pointer drag + parallax state
    let isPointerDown = false;
    let pointerId = -1;
    let startX = 0;
    let lastX = 0;
    let startPos = 0;
    let dragDist = 0;
    let dragVel = 0;
    let lastMoveTime = 0;
    let parallaxX = 0;
    let parallaxY = 0;
    let targetParallaxX = 0;
    let targetParallaxY = 0;
    let scrollEntrance = 0;

    const updateScrollApproach = () => {
      const r = stage.getBoundingClientRect();
      const enterProgress = clampN((window.innerHeight - r.top) / (window.innerHeight * 0.72), 0, 1);
      const eased = 1 - Math.pow(1 - enterProgress, 3);
      scrollEntrance = 1 - eased;
    };
    window.addEventListener('scroll', updateScrollApproach, { passive: true });
    updateScrollApproach();

    const goto = (i: number) => {
      const nearest = Math.round(target);
      target = nearest + wrapD(i - nearest, count);
    };

    const stepBy = (dir: number) => {
      target = Math.round(target) + dir;
    };

    controls.current = { goto, stepBy };

    const isInteractiveTarget = (el: EventTarget | null) =>
      el instanceof Element && Boolean(el.closest('a, button'));

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || isInteractiveTarget(e.target)) return;
      isPointerDown = true;
      pointerId = e.pointerId;
      startX = e.clientX;
      lastX = e.clientX;
      startPos = pos;
      dragDist = 0;
      dragVel = 0;
      lastMoveTime = performance.now();
      setDragging(true);
      try {
        stage.setPointerCapture(pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (isPointerDown && e.pointerId === pointerId) {
        const dx = e.clientX - startX;
        const stepDx = e.clientX - lastX;
        const dtMs = Math.max(8, now - lastMoveTime);
        dragDist = Math.max(dragDist, Math.abs(dx));
        dragVel = (-stepDx / DRAG_PX_PER_CARD) / (dtMs / 1000);
        lastX = e.clientX;
        lastMoveTime = now;

        const nextPos = startPos - dx / DRAG_PX_PER_CARD;
        pos = nextPos;
        target = nextPos;
        vel = 0;
        return;
      }

      if (e.pointerType === 'mouse' && hasFinePointer()) {
        const r = stage.getBoundingClientRect();
        const nx = (e.clientX - r.left) / Math.max(r.width, 1) - 0.5;
        const ny = (e.clientY - r.top) / Math.max(r.height, 1) - 0.5;
        targetParallaxY = clampN(nx * 4.2, -2.5, 2.5);
        targetParallaxX = clampN(-ny * 3.2, -2, 2);
      }
    };

    const finishDrag = (e: PointerEvent) => {
      if (!isPointerDown || e.pointerId !== pointerId) return;
      isPointerDown = false;
      setDragging(false);
      try {
        if (stage.hasPointerCapture(pointerId)) stage.releasePointerCapture(pointerId);
      } catch {
        // Ignore
      }

      const inertia = clampN(dragVel * 0.24, -1.6, 1.6);
      target = Math.round(pos + inertia);
      vel = clampN(dragVel * 0.6, -4, 4);
    };

    const onPointerLeave = () => {
      targetParallaxX = 0;
      targetParallaxY = 0;
    };

    const onStageKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepBy(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepBy(-1);
      }
    };

    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', finishDrag);
    stage.addEventListener('pointercancel', finishDrag);
    stage.addEventListener('pointerleave', onPointerLeave);
    stage.addEventListener('keydown', onStageKey);

    const cardClicks = cards.map((card, i) => {
      const handler = (e: MouseEvent) => {
        if (dragDist > 8 || isInteractiveTarget(e.target)) return;
        const near = ((Math.round(target) % count) + count) % count;
        if (i !== near) {
          goto(i);
        }
      };
      card.addEventListener('click', handler);
      return { card, handler };
    });

    let frame = 0;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!isPointerDown) {
        const diff = pos - target;
        const exp = Math.exp(-OMEGA * dt);
        const nextPos = target + (diff + (vel + OMEGA * diff) * dt) * exp;
        vel = (vel - OMEGA * (vel + OMEGA * diff) * dt) * exp;
        pos = nextPos;
      }

      parallaxX += (targetParallaxX - parallaxX) * Math.min(1, dt * 8);
      parallaxY += (targetParallaxY - parallaxY) * Math.min(1, dt * 8);
      const approachZ = -scrollEntrance * 220;
      const approachRotY = scrollEntrance * 10;
      drum.style.transform = `translate3d(0, 0, ${approachZ.toFixed(1)}px) rotateX(${parallaxX.toFixed(2)}deg) rotateY(${(parallaxY + approachRotY).toFixed(2)}deg)`;

      for (let i = 0; i < count; i++) {
        const d = wrapD(i - pos, count);
        const absD = Math.abs(d);
        const visible = absD < 2.85;

        if (!visible) {
          cards[i].style.opacity = '0';
          cards[i].style.pointerEvents = 'none';
          continue;
        }

        const x = d * metrics.spacing;
        const z = metrics.centerZ - Math.pow(absD, 1.08) * metrics.depthStep;
        const rotY = clampN(-d * metrics.sideAngle, -34, 34);
        const scale = Math.max(0.66, 1 - absD * 0.14);
        const opacity = clampN(1 - Math.max(0, absD - 0.5) * 0.28, 0.22, 1);

        cards[i].style.transform =
          `translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) ` +
          `rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        cards[i].style.opacity = opacity.toFixed(3);
        cards[i].style.zIndex = String(Math.round(100 - absD * 15));
        cards[i].style.pointerEvents = absD < 1.8 ? 'auto' : 'none';
      }

      const near = ((Math.round(pos) % count) + count) % count;
      if (near !== activeIdx) {
        activeIdx = near;
        setActive(near);
      }
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener('scroll', updateScrollApproach);
      stage.removeEventListener('pointerdown', onPointerDown);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerup', finishDrag);
      stage.removeEventListener('pointercancel', finishDrag);
      stage.removeEventListener('pointerleave', onPointerLeave);
      stage.removeEventListener('keydown', onStageKey);
      cardClicks.forEach(({ card, handler }) => card.removeEventListener('click', handler));
      controls.current = null;
    };
  }, [count]);

  const pad = (n: number) => String(n).padStart(2, '0');
  const current = items[active] ?? items[0];

  return (
    <div className="wheel-shell">
      <div
        className={`wheel${dragging ? ' is-dragging' : ''}`}
        ref={stageRef}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label={label}
      >
        <div className="wheel-drum" ref={drumRef}>
          {items.map((item, i) => {
            const isActive = i === active;
            return (
              <div
                key={item.slug}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${count}: ${item.title}`}
                aria-current={isActive ? 'true' : undefined}
                className={`wheel-card${isActive ? ' is-active' : ''}`}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
              >
                <article className="wheel-face">
                  <div className="wheel-media">
                    {item.live && isActive ? (
                      <a
                        href={item.live}
                        target="_blank"
                        rel="noreferrer"
                        className="wheel-media-link"
                        aria-label={`Open ${item.title} live website`}
                        onClick={(e) => {
                          if (dragging) e.preventDefault();
                        }}
                      >
                        <WheelImage image={item.image} slug={item.slug} title={item.title} kicker={item.kicker} />
                      </a>
                    ) : (
                      <WheelImage image={item.image} slug={item.slug} title={item.title} kicker={item.kicker} />
                    )}
                    {item.featured && <span className="wheel-badge">Featured</span>}
                  </div>
                  <div className="wheel-body">
                    <p className="wheel-kicker">{item.kicker}</p>
                    <h3 className="wheel-card-title">{item.title}</h3>
                    <p className="wheel-card-desc">{item.shortDesc}</p>
                    <ul className="wheel-tech" aria-label={`${item.title} stack`}>
                      {item.tech.slice(0, 4).map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                      {item.tech.length > 4 && <li>+{item.tech.length - 4}</li>}
                    </ul>
                    <div className="wheel-links">
                      {item.live && (
                        <a
                          className="btn btn--primary btn--sm"
                          href={item.live}
                          target="_blank"
                          rel="noreferrer"
                          data-cursor
                        >
                          Live demo ↗
                        </a>
                      )}
                      {item.github && (
                        <a
                          className="text-link"
                          href={item.github}
                          target="_blank"
                          rel="noreferrer"
                          data-cursor
                        >
                          GitHub ↗
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      </div>

      <div className="wheel-controls" aria-label="Project navigation">
        <div className="wheel-counter-group">
          <span className="wheel-counter" aria-live="polite">
            <strong>{pad(active + 1)}</strong> / {pad(count)}
          </span>
          <span className="wheel-active-name">{current?.title}</span>
        </div>

        <div className="wheel-progress" role="tablist" aria-label="Select project">
          {items.map((item, i) => (
            <button
              key={item.slug}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Show ${item.title}`}
              className={`wheel-dot${i === active ? ' is-active' : ''}`}
              onClick={() => controls.current?.goto(i)}
            />
          ))}
        </div>

        <div className="wheel-nav-btns">
          <span className="wheel-drag-hint">Drag, swipe, or ← →</span>
          <button
            type="button"
            className="wheel-nav-btn"
            aria-label="Previous project"
            onClick={() => controls.current?.stepBy(-1)}
          >
            <FiArrowLeft aria-hidden="true" />
          </button>
          <button
            type="button"
            className="wheel-nav-btn"
            aria-label="Next project"
            onClick={() => controls.current?.stepBy(1)}
          >
            <FiArrowRight aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

function computeMetrics(w: number, h: number) {
  const mobile = w < 640;
  const tablet = w < 960;
  const cardW = mobile
    ? Math.min(w * 0.82, 340)
    : tablet
      ? Math.min(w * 0.62, 420)
      : Math.min(w * 0.42, 480);
  const cardH = mobile
    ? Math.min(h * 0.9, 460)
    : Math.min(h * 0.88, 500);
  return {
    cardW,
    cardH,
    spacing: cardW * (mobile ? 0.92 : tablet ? 0.88 : 0.84),
    centerZ: mobile ? 40 : 80,
    depthStep: mobile ? 95 : 155,
    sideAngle: mobile ? 16 : 22,
    perspective: mobile ? 950 : 1450,
  };
}
