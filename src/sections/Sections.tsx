import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { Reveal, SplitText, Magnetic } from '../components/primitives';
import {
  profile,
  skillGroups,
  projects,
  journey,
  education,
  educationList,
  type Project,
} from '../data/content';
import { hasFinePointer, prefersReducedMotion } from '../lib/motion';
import { WorksWheel, type WheelItem } from '../components/WorksWheel';
import { ProjectsRibbon } from '../components/ProjectsRibbon';

/* ----------------------------- About ----------------------------- */

function Orbit() {
  // Abstract technical illustration: concentric rings and nodes, CSS-only motion.
  return (
    <svg className="orbit" viewBox="0 0 400 400" role="img" aria-label="Abstract orbital diagram">
      <g fill="none" stroke="currentColor" strokeOpacity="0.22">
        <circle cx="200" cy="200" r="190" />
        <circle cx="200" cy="200" r="140" strokeDasharray="2 6" />
      </g>
      <g className="orbit-rings" fill="none" stroke="currentColor" strokeOpacity="0.5">
        <ellipse cx="200" cy="200" rx="170" ry="60" />
        <ellipse cx="200" cy="200" rx="60" ry="170" strokeOpacity="0.3" />
      </g>
      <g className="orbit-rings orbit-rings--reverse" fill="none" stroke="currentColor" strokeOpacity="0.35">
        <circle cx="200" cy="200" r="104" strokeDasharray="1 8" />
      </g>
      <circle cx="200" cy="200" r="5" fill="currentColor" />
      <circle cx="370" cy="200" r="4" fill="#8b8cff" />
      <circle cx="104" cy="82" r="3" fill="currentColor" fillOpacity="0.7" />
    </svg>
  );
}

export function About() {
  return (
    <section id="about" className="section" aria-labelledby="about-title">
      <Reveal>
        <p className="kicker">01 — About</p>
      </Reveal>
      <Reveal delay={60}>
        <h2 id="about-title" className="display-2">
          <SplitText text="A little about me." />
        </h2>
      </Reveal>
      <div className="about-grid">
        <div className="about-copy">
          {profile.about.map((line, i) => (
            <Reveal key={line} delay={i * 90}>
              <p>{line}</p>
            </Reveal>
          ))}
          <Reveal delay={260}>
            <ul className="interest-list" aria-label="Interests">
              {profile.interests.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Reveal>
        </div>
        <Reveal delay={120}>
          <Orbit />
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------- Skills ----------------------------- */

export function Skills() {
  return (
    <section id="skills" className="section" aria-labelledby="skills-title">
      <Reveal>
        <p className="kicker">07 — Skills</p>
      </Reveal>
      <Reveal delay={60}>
        <h2 id="skills-title" className="display-2">
          <SplitText text="Tools I build with." />
        </h2>
      </Reveal>

      <div className="skill-bento">
        {skillGroups.map((group, i) => (
          <Reveal key={group.category} delay={i * 60}>
            <article className="skill-card skill-card--group">
              <div className="skill-group-head">
                <span className="lab-mono-label">{group.code}</span>
                <h3>{group.category}</h3>
              </div>
              <ul className="tech-list skill-tags" aria-label={`${group.category} skills`}>
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p>{group.note}</p>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ----------------------------- Projects ----------------------------- */

function ProjectMedia({
  image,
  slug,
  title,
  hasLive,
}: {
  image?: string;
  slug: string;
  title: string;
  hasLive: boolean;
}) {
  const [broken, setBroken] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const src = image ?? `/projects/${slug}.png`;

  // Reveal the preview once, when it first enters view.
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add('is-revealed');
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="project-media" ref={ref}>
      {!broken && (
        <img
          src={src}
          alt={`Preview of ${title}`}
          loading="lazy"
          decoding="async"
          onError={() => setBroken(true)}
        />
      )}
      {broken && (
        <div className="project-media-fallback" aria-label={`${title} preview`}>
          <small>{hasLive ? 'Live project' : 'GitHub project'}</small>
          <span>{title}</span>
        </div>
      )}
    </div>
  );
}

function ProjectCard({ project, index }: { project: Project; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const hoverRef = useRef({ rx: 0, ry: 0, scale: 1 });

  // Scroll-driven 3D ribbon-arc entrance -> settles flat into arranged .project-list slot
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    let current = 1;
    let target = 1;
    let raf = 0;

    const computeTarget = () => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const center = r.top + r.height / 2;
      const raw = (center - vh * 0.56) / (vh * 0.52);
      target = Math.max(-1.2, Math.min(1.2, raw));
    };

    const tick = () => {
      raf = requestAnimationFrame(tick);
      computeTarget();
      current += (target - current) * 0.09;
      if (Math.abs(target - current) < 0.0005) current = target;

      const enter = Math.max(0, current);
      const exit = Math.max(0, -current - 0.35);
      const dir = index % 2 === 0 ? 1 : -1;
      const tx = enter * dir * 90;
      const ty = enter * 42;
      const tz = -enter * 180 - exit * 60;
      const ry = -enter * dir * 18 + hoverRef.current.ry;
      const rx = enter * 6 + hoverRef.current.rx;
      const sc = (1 - enter * 0.14 - exit * 0.03) * hoverRef.current.scale;
      const op = Math.max(0.15, Math.min(1, 1 - Math.max(0, enter - 0.45) * 0.9));

      el.style.transform =
        `perspective(1200px) translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, ${tz.toFixed(1)}px) ` +
        `rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      el.style.opacity = op.toFixed(3);
    };

    computeTarget();
    current = target;
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      el.style.transform = '';
      el.style.opacity = '';
    };
  }, [index]);

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!hasFinePointer() || prefersReducedMotion()) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    hoverRef.current = { rx: -y * 3, ry: x * 4, scale: 1.015 };
  };
  const onLeave = () => {
    hoverRef.current = { rx: 0, ry: 0, scale: 1 };
  };

  return (
    <article className="project-card" ref={ref} onPointerMove={onMove} onPointerLeave={onLeave}>
      <ProjectMedia image={project.image} slug={project.slug} title={project.title} hasLive={Boolean(project.live)} />
      <div className="project-body">
        <p className="project-kicker">{project.kicker}</p>
        <h3>{project.title}</h3>
        {project.paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
        {project.tech.length > 0 && (
          <ul className="tech-list" aria-label={`${project.title} technologies`}>
            {project.tech.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
        {(project.live || project.github) && (
          <div className="project-links">
            {project.live && (
              <Magnetic>
                <a className="btn btn--primary" href={project.live} target="_blank" rel="noreferrer" data-cursor>
                  Live demo ↗
                </a>
              </Magnetic>
            )}
            {project.github && (
              <a className="text-link" href={project.github} target="_blank" rel="noreferrer" data-cursor>
                Source on GitHub
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

const featuredProjects = projects.filter((p) => p.featured);
const otherProjects = projects.filter((p) => !p.featured);

const wheelItems: WheelItem[] = projects.map((p) => ({
  slug: p.slug,
  title: p.title,
  kicker: p.kicker,
  shortDesc: p.shortDesc,
  tech: p.tech,
  featured: p.featured,
  image: p.image,
  live: p.live,
  github: p.github,
}));

export function Projects() {
  return (
    <section id="projects" className="section" aria-labelledby="projects-title">
      <Reveal>
        <p className="kicker">02 — Projects</p>
      </Reveal>
      <Reveal delay={60}>
        <h2 id="projects-title" className="display-2">
          <SplitText text="Things I've built." />
        </h2>
      </Reveal>
      <WorksWheel items={wheelItems} label="Selected Works" />

      <ProjectsRibbon projects={projects} />

      <div className="projects-group">
        <Reveal>
          <p className="skills-label">Featured Projects</p>
        </Reveal>
        <div className="project-list">
          {featuredProjects.map((p, i) => (
            <ProjectCard key={p.slug} project={p} index={i} />
          ))}
        </div>
      </div>

      <div className="projects-group">
        <Reveal>
          <p className="skills-label">Other Projects</p>
        </Reveal>
        <div className="project-list">
          {otherProjects.map((p, i) => (
            <ProjectCard key={p.slug} project={p} index={featuredProjects.length + i} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------- Journey ----------------------------- */

export function Journey() {
  return (
    <section id="journey" className="section" aria-labelledby="journey-title">
      <Reveal>
        <p className="kicker">07 — Journey</p>
      </Reveal>
      <Reveal delay={60}>
        <h2 id="journey-title" className="display-2">
          <SplitText text="Learning by building." />
        </h2>
      </Reveal>
      <Reveal>
        <TimelineList />
      </Reveal>
    </section>
  );
}

function TimelineList() {
  // Wrapper gets .is-in from Reveal; the line grows when it does.
  return (
    <ol className="timeline">
      <span className="timeline-line" aria-hidden="true" />
      {journey.map((item, i) => (
        <li
          key={`${item.year}-${i}`}
          className="timeline-item"
          style={{ '--i': i } as CSSProperties}
        >
          <p className="timeline-year">{item.year}</p>
          <p className="timeline-text">{item.text}</p>
        </li>
      ))}
    </ol>
  );
}

/* ----------------------------- Education ----------------------------- */

export function Education() {
  return (
    <section id="education" className="section" aria-labelledby="education-title">
      <Reveal>
        <p className="kicker">08 — Education</p>
      </Reveal>
      <div className="edu-list">
        {educationList.map((item, i) => (
          <Reveal key={item.institution} delay={60 * (i + 1)}>
            <div className="edu-card">
              <p className="edu-years">{item.years}</p>
              <div className="edu-body">
                <h3 id={i === 0 ? 'education-title' : undefined}>{item.institution}</h3>
                {item.affiliation && <p className="edu-affiliation">{item.affiliation}</p>}
                <p>
                  {item.degree}
                  <br />
                  {item.detail}
                </p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
