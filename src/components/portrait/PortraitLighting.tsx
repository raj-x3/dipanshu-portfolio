export function PortraitLighting() {
  return (
    <>
      <div className="portrait-grid-bg" aria-hidden="true" />
      <div className="portrait-glow" aria-hidden="true" />
      <svg
        className="portrait-orbit-svg"
        viewBox="0 0 420 460"
        aria-hidden="true"
      >
        <ellipse
          cx="210"
          cy="210"
          rx="185"
          ry="58"
          transform="rotate(-14 210 210)"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth="1"
        />
        <circle cx="388" cy="166" r="3" fill="var(--accent)" />
        <circle cx="34" cy="252" r="2.2" fill="currentColor" fillOpacity="0.45" />
      </svg>
      <div className="portrait-markers" aria-hidden="true">
        <span className="portrait-marker portrait-marker--tl">+</span>
        <span className="portrait-marker portrait-marker--tr">+</span>
        <span className="portrait-marker portrait-marker--bl">+</span>
        <span className="portrait-marker portrait-marker--br">+</span>
      </div>
    </>
  );
}
