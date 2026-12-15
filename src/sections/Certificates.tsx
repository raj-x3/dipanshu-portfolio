import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Reveal, SplitText, Magnetic } from '../components/primitives';
import { certificates, type Certificate } from '../data/content';

type FilterKey =
  | 'all'
  | 'awards'
  | 'excellence'
  | 'hackathon-part'
  | 'competition-quiz'
  | 'technical'
  | 'physical';

const FILTERS: { key: FilterKey; label: string; match: (c: Certificate) => boolean }[] = [
  { key: 'all', label: 'All Certificates', match: () => true },
  { key: 'awards', label: 'Awards & Runner-Up', match: (c) => c.category === 'Winner' },
  { key: 'excellence', label: 'Certificates of Excellence', match: (c) => c.category === 'Excellence' },
  {
    key: 'hackathon-part',
    label: 'Hackathon Participation',
    match: (c) =>
      c.id === 'unstop-data-analytics-hackathon' ||
      c.id === 'unstop-portfolio-design-hackathon-2026' ||
      c.id === 'hack-the-hunt-3-cert',
  },
  {
    key: 'competition-quiz',
    label: 'Competitions & Quizzes',
    match: (c) =>
      c.id === 'unstop-building-india-case-study-2027' ||
      c.id === 'unstop-chatgpt-ai-quizoff-participation',
  },
  {
    key: 'technical',
    label: 'Technical Events',
    match: (c) => c.id === 'qiskit-fall-fest-2026' || c.id === 'game-on-night-imagine-the-impossible',
  },
  { key: 'physical', label: 'Physical Certificates', match: (c) => c.proofType === 'physical' },
];

function isPdf(path?: string) {
  return Boolean(path && path.toLowerCase().endsWith('.pdf'));
}

export function Certificates() {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [selected, setSelected] = useState<Certificate | null>(null);

  const activeFilter = FILTERS.find((f) => f.key === filter) ?? FILTERS[0];
  const visible = certificates.filter(activeFilter.match);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  return (
    <section id="certificates" className="section" aria-labelledby="certificates-title">
      <Reveal>
        <p className="kicker">05 — Certificates &amp; Awards</p>
      </Reveal>
      <Reveal delay={60}>
        <h2 id="certificates-title" className="display-2">
          <SplitText text="Verified credentials." />
        </h2>
      </Reveal>

      <Reveal delay={100}>
        <div className="cert-tabs" role="tablist" aria-label="Certificate categories">
          {FILTERS.map((f) => {
            const count = certificates.filter(f.match).length;
            return (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={filter === f.key}
                className={`cert-tab${filter === f.key ? ' is-active' : ''}`}
                onClick={() => setFilter(f.key)}
              >
                <span>{f.label}</span>
                <span className="cert-tab-count">{count}</span>
              </button>
            );
          })}
        </div>
      </Reveal>

      {visible.length === 0 ? (
        <Reveal>
          <div className="cert-empty">
            <p className="cert-empty-title">No certificates in {activeFilter.label.toLowerCase()} yet.</p>
            <p className="cert-empty-note">
              Original certificate files and verification links can be added to{' '}
              <code>src/data/content.ts</code> as they are supplied.
            </p>
          </div>
        </Reveal>
      ) : (
        <div className="cert-grid">
          {visible.map((cert, i) => (
            <Reveal key={cert.id} delay={i * 70}>
              <article className="cert-card">
                <button
                  type="button"
                  className="cert-preview-btn"
                  onClick={() => setSelected(cert)}
                  aria-label={`View ${cert.title} certificate`}
                >
                  {cert.image && !isPdf(cert.image) ? (
                    <img
                      src={cert.image}
                      alt={`${cert.title} — ${cert.issuer}`}
                      className="cert-preview-img"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div className="cert-placeholder">
                      <span className="cert-placeholder-cat">
                        {cert.proofType === 'physical'
                          ? `Physical Certificate · ${cert.subcategory ?? cert.category}`
                          : cert.achievement}
                      </span>
                      <span className="cert-placeholder-title">{cert.title}</span>
                      <span className="cert-placeholder-note">
                        {isPdf(cert.image)
                          ? 'PDF certificate attached · Click to view'
                          : cert.proofType === 'physical'
                            ? `${cert.issuer}${cert.date ? ` · ${cert.date}` : ''} · Click to view`
                            : cert.credentialId
                              ? `Credential ID: ${cert.credentialId}`
                              : 'Click for details'}
                      </span>
                    </div>
                  )}
                </button>

                <div className="cert-body">
                  <div className="cert-meta-row">
                    <div className="cert-badges">
                      <span
                        className={`status-badge ${
                          cert.category === 'Winner'
                            ? 'status-badge--winner'
                            : 'status-badge--accent'
                        }`}
                      >
                        {cert.category}
                      </span>
                      {cert.proofType === 'physical' && (
                        <span className="status-badge status-badge--physical">
                          Physical Certificate
                        </span>
                      )}
                    </div>
                    {cert.date && <span className="cert-date">{cert.date}</span>}
                  </div>

                  <h3>{cert.title}</h3>
                  <p className="cert-issuer">
                    {cert.issuer}
                    {cert.hostedBy ? ` · Hosted by ${cert.hostedBy}` : ''}
                    {cert.team ? ` · Team ${cert.team}` : ''}
                  </p>
                  <p className="cert-achievement-line">
                    {cert.achievement}
                    {cert.subcategory && cert.subcategory !== cert.achievement
                      ? ` · ${cert.subcategory}`
                      : ''}
                  </p>
                  <p className="cert-desc">{cert.description}</p>

                  {cert.credentialId && (
                    <p className="cert-cred-id">ID: {cert.credentialId}</p>
                  )}

                  {cert.skills && cert.skills.length > 0 && (
                    <ul className="tech-list cert-skills" aria-label={`${cert.title} skills`}>
                      {cert.skills.map((skill) => (
                        <li key={skill}>{skill}</li>
                      ))}
                    </ul>
                  )}

                  <div className="cert-actions">
                    <button
                      type="button"
                      className="text-link cert-open-btn"
                      onClick={() => setSelected(cert)}
                      data-cursor
                    >
                      View Certificate
                    </button>
                    {cert.verificationUrl && (
                      <a
                        className="text-link"
                        href={cert.verificationUrl}
                        target="_blank"
                        rel="noreferrer"
                        data-cursor
                      >
                        Verify Certificate ↗
                      </a>
                    )}
                    {cert.image && (
                      <a
                        className="text-link"
                        href={cert.image}
                        target="_blank"
                        rel="noreferrer"
                        data-cursor
                      >
                        Open original ↗
                      </a>
                    )}
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      )}

      {selected &&
        createPortal(
          <div
            className="cert-modal-backdrop"
            data-lenis-prevent
            role="presentation"
            onClick={() => setSelected(null)}
          >
            <div
              className="cert-modal"
              data-lenis-prevent
              role="dialog"
              aria-modal="true"
              aria-labelledby="cert-modal-title"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="cert-modal-head">
                <div>
                  <p className="project-kicker">
                    {selected.proofType === 'physical' ? 'Physical Certificate' : selected.category} ·{' '}
                    {selected.issuer}
                    {selected.hostedBy ? ` · Hosted by ${selected.hostedBy}` : ''}
                  </p>
                  <h3 id="cert-modal-title">{selected.title}</h3>
                </div>
                <button
                  type="button"
                  className="btn cert-modal-close"
                  onClick={() => setSelected(null)}
                  aria-label="Close certificate preview"
                  data-cursor
                >
                  Close ✕
                </button>
              </div>

              <div className="cert-modal-media">
                {selected.image && !isPdf(selected.image) ? (
                  <img src={selected.image} alt={`${selected.title} — ${selected.issuer}`} />
                ) : selected.image && isPdf(selected.image) ? (
                  <iframe
                    src={selected.image}
                    title={`${selected.title} PDF`}
                    className="cert-modal-pdf"
                  />
                ) : (
                  <div className="cert-placeholder cert-placeholder--large">
                    <span className="cert-placeholder-cat">
                      {selected.proofType === 'physical'
                        ? `Physical Certificate · ${selected.achievement}`
                        : selected.achievement}
                    </span>
                    <span className="cert-placeholder-title">{selected.title}</span>
                    <span className="cert-placeholder-note">
                      {selected.proofType === 'physical'
                        ? `Issued physically by ${selected.issuer}${selected.date ? ` (${selected.date})` : ''}. Original scan/photo can be placed in public/certificates/ and linked in src/data/content.ts.`
                        : `Issued by ${selected.issuer}${selected.credentialId ? ` · Credential ID: ${selected.credentialId}` : ''}.`}
                    </span>
                  </div>
                )}
              </div>

              <div className="cert-modal-foot">
                <div className="cert-modal-info">
                  <p className="cert-modal-achievement">
                    {selected.achievement}
                    {selected.date ? ` · ${selected.date}` : ''}
                    {selected.team ? ` · Team ${selected.team}` : ''}
                  </p>
                  <p className="cert-modal-desc">{selected.description}</p>
                  {selected.credentialId && (
                    <p className="cert-cred-id">Credential ID: {selected.credentialId}</p>
                  )}
                </div>
                <div className="cert-modal-links">
                  {selected.verificationUrl && (
                    <Magnetic>
                      <a
                        className="btn btn--primary"
                        href={selected.verificationUrl}
                        target="_blank"
                        rel="noreferrer"
                        data-cursor
                      >
                        Verify Certificate ↗
                      </a>
                    </Magnetic>
                  )}
                  {selected.image && (
                    <a className="btn" href={selected.image} target="_blank" rel="noreferrer" data-cursor>
                      Open original file ↗
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
