import { FiAward } from 'react-icons/fi';
import { Reveal, SplitText } from '../components/primitives';
import { achievements } from '../data/content';

export function Achievements() {
  return (
    <section id="achievements" className="section" aria-labelledby="achievements-title">
      <Reveal>
        <p className="kicker">03 — Achievements &amp; Recognition</p>
      </Reveal>
      <Reveal delay={60}>
        <h2 id="achievements-title" className="display-2">
          <SplitText text="Milestones & recognition." />
        </h2>
      </Reveal>

      <div className="achievement-grid">
        {achievements.map((item, i) => {
          const isCompact = !item.image;
          return (
            <Reveal
              key={item.id}
              delay={i * 80}
              className={isCompact ? 'achievement-span-full' : undefined}
            >
              <article
                className={`achievement-card${item.featured ? ' achievement-card--featured' : ''}${
                  isCompact ? ' achievement-card--compact' : ''
                }`}
              >
              <div className="achievement-head">
                <div className="achievement-badge-row">
                  <span
                    className={`status-badge ${
                      item.featured ? 'status-badge--winner' : 'status-badge--accent'
                    }`}
                  >
                    {item.status}
                  </span>
                  {item.featured && (
                    <span className="achievement-medal" aria-hidden="true">
                      <FiAward />
                    </span>
                  )}
                </div>
                <p className="achievement-context">{item.context}</p>
              </div>
              <h3>{item.title}</h3>
              {item.image && (
                <a
                  href={item.image}
                  target="_blank"
                  rel="noreferrer"
                  className="achievement-thumb"
                  aria-label={`Open ${item.title} image`}
                >
                  <img src={item.image} alt={item.title} loading="lazy" decoding="async" />
                </a>
              )}
              <ul className="achievement-points">
                {item.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
              {item.credentialId && (
                <p className="cert-cred-id">Credential ID: {item.credentialId}</p>
              )}
              {(item.verificationUrl || item.image) && (
                <div className="achievement-links">
                  {item.verificationUrl && (
                    <a
                      className="text-link"
                      href={item.verificationUrl}
                      target="_blank"
                      rel="noreferrer"
                      data-cursor
                    >
                      {item.verifyLabel ?? 'Verify credential'} ↗
                    </a>
                  )}
                  {item.image && (
                    <a
                      className="text-link"
                      href={item.image}
                      target="_blank"
                      rel="noreferrer"
                      data-cursor
                    >
                      View certificate ↗
                    </a>
                  )}
                </div>
              )}
            </article>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
