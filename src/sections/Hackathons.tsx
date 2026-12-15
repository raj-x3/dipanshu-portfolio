import { useState, type CSSProperties } from 'react';
import { Reveal, SplitText, Magnetic } from '../components/primitives';
import { hackathons, type Hackathon, type HackathonStatus } from '../data/content';

const STATUS_CLASS: Record<HackathonStatus, string> = {
  QUALIFIED: 'status-badge--qualified',
  WINNER: 'status-badge--winner',
  SUBMITTED: 'status-badge--submitted',
  PARTICIPATED: 'status-badge--participated',
  'IN DEVELOPMENT': 'status-badge--dev',
  LEARNED: 'status-badge--learned',
};

function HackathonItem({ item, index }: { item: Hackathon; index: number }) {
  const [expanded, setExpanded] = useState(index === 0);

  return (
    <li className="timeline-item hack-item" style={{ '--i': index } as CSSProperties}>
      <article className="hack-card">
        <div className="hack-top">
          <p className="hack-meta">
            <span>{item.year}</span>
            <span aria-hidden="true">·</span>
            <span>{item.organiser}</span>
            {item.track && (
              <>
                <span aria-hidden="true">·</span>
                <span>{item.track}</span>
              </>
            )}
          </p>
          <span className={`status-badge ${STATUS_CLASS[item.status]}`}>{item.statusDetail}</span>
        </div>

        <h3 className="hack-title">{item.event}</h3>

        {(item.project || item.team) && (
          <p className="hack-sub">
            {item.project && <span>Project: {item.project}</span>}
            {item.project && item.team && <span aria-hidden="true"> · </span>}
            {item.team && <span>Team: {item.team}</span>}
          </p>
        )}

        <p className="hack-desc">{item.description}</p>

        {item.technologies.length > 0 && (
          <ul className="tech-list" aria-label={`${item.event} technologies`}>
            {item.technologies.map((tech) => (
              <li key={tech}>{tech}</li>
            ))}
          </ul>
        )}

        <div className="hack-actions">
          <button
            type="button"
            className="hack-toggle"
            aria-expanded={expanded}
            aria-controls={`hack-details-${item.id}`}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? 'Hide details −' : 'Contribution & learnings +'}
          </button>

          <div className="hack-links">
            {item.liveUrl && (
              <Magnetic>
                <a className="btn btn--primary btn--sm" href={item.liveUrl} target="_blank" rel="noreferrer" data-cursor>
                  Live project ↗
                </a>
              </Magnetic>
            )}
            {item.repoUrl && (
              <a className="text-link" href={item.repoUrl} target="_blank" rel="noreferrer" data-cursor>
                GitHub ↗
              </a>
            )}
            {item.certificateUrl && (
              <a className="text-link" href={item.certificateUrl} target="_blank" rel="noreferrer" data-cursor>
                Proof / Certificate ↗
              </a>
            )}
          </div>
        </div>

        {expanded && (
          <div id={`hack-details-${item.id}`} className="hack-details">
            <div className="hack-detail-block">
              <p className="hack-detail-label">My contribution</p>
              <p>{item.contribution}</p>
            </div>
            <div className="hack-detail-block">
              <p className="hack-detail-label">What I learned</p>
              <p>{item.learned}</p>
            </div>
          </div>
        )}
      </article>
    </li>
  );
}

export function Hackathons() {
  return (
    <section id="hackathons" className="section" aria-labelledby="hackathons-title">
      <Reveal>
        <p className="kicker">04 — Hackathons &amp; Competitions</p>
      </Reveal>
      <Reveal delay={60}>
        <h2 id="hackathons-title" className="display-2">
          <SplitText text="Built under pressure." />
        </h2>
      </Reveal>
      <Reveal delay={100}>
        <p className="lede hack-lede">
          From internal selections and open-source AI sprints to cybersecurity hunts — every event sharpened how I build, debug, and collaborate.
        </p>
      </Reveal>

      <Reveal delay={140}>
        <ol className="timeline hack-timeline">
          <span className="timeline-line" aria-hidden="true" />
          {hackathons.map((item, i) => (
            <HackathonItem key={item.id} item={item} index={i} />
          ))}
        </ol>
      </Reveal>
    </section>
  );
}
