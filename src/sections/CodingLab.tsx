import { useMemo, useState } from 'react';
import { FiRefreshCw, FiExternalLink } from 'react-icons/fi';
import { Reveal, SplitText } from '../components/primitives';
import { useCodingStats, type CodeforcesContest } from '../hooks/useCodingStats';

function formatShortDate(unixSec: number) {
  return new Date(unixSec * 1000).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatSyncTime(iso?: string) {
  if (!iso) return 'Pending sync';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Pending sync';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function RatingChart({ contests }: { contests: CodeforcesContest[] }) {
  const [period, setPeriod] = useState<'all' | 'recent'>('all');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const data = useMemo(
    () => (period === 'recent' && contests.length > 5 ? contests.slice(-5) : contests),
    [contests, period],
  );

  const W = 640;
  const H = 220;
  const PAD_L = 44;
  const PAD_R = 18;
  const PAD_T = 22;
  const PAD_B = 34;

  const { points, pathD, areaD, minR, maxR } = useMemo(() => {
    if (data.length === 0) {
      return { points: [], pathD: '', areaD: '', minR: 0, maxR: 1500 };
    }
    const ratings = data.map((c) => c.newRating);
    const lo = Math.max(0, Math.floor((Math.min(...ratings) - 120) / 100) * 100);
    const hi = Math.ceil((Math.max(...ratings) + 120) / 100) * 100;
    const span = Math.max(200, hi - lo);
    const innerW = W - PAD_L - PAD_R;
    const innerH = H - PAD_T - PAD_B;

    const pts = data.map((c, i) => {
      const x = data.length === 1 ? PAD_L + innerW / 2 : PAD_L + (i / (data.length - 1)) * innerW;
      const y = PAD_T + innerH - ((c.newRating - lo) / span) * innerH;
      return { x, y, contest: c };
    });

    // Smooth cubic bezier curve through points
    let d = '';
    if (pts.length === 1) {
      d = `M ${pts[0].x} ${pts[0].y}`;
    } else {
      d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const cx = (p0.x + p1.x) / 2;
        d += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
      }
    }

    const baseLine = PAD_T + innerH;
    const area =
      pts.length > 1
        ? `${d} L ${pts[pts.length - 1].x.toFixed(1)} ${baseLine} L ${pts[0].x.toFixed(1)} ${baseLine} Z`
        : '';

    return { points: pts, pathD: d, areaD: area, minR: lo, maxR: hi };
  }, [data]);

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];
  const gridSteps = 4;

  return (
    <div className="lab-chart-wrap">
      <div className="lab-chart-toolbar">
        <div className="lab-filter-group" role="group" aria-label="Rating history range">
          <button
            type="button"
            className={`lab-pill-btn${period === 'all' ? ' is-active' : ''}`}
            onClick={() => {
              setPeriod('all');
              setHoveredIdx(null);
            }}
          >
            All ({contests.length})
          </button>
          <button
            type="button"
            className={`lab-pill-btn${period === 'recent' ? ' is-active' : ''}`}
            onClick={() => {
              setPeriod('recent');
              setHoveredIdx(null);
            }}
          >
            Recent 5
          </button>
        </div>
        {activePoint && (
          <div className="lab-tooltip-bar" aria-live="polite">
            <span className="lab-tooltip-name">{activePoint.contest.contestName}</span>
            <span className="lab-tooltip-meta">
              {formatShortDate(activePoint.contest.timestamp)} · Rank #{activePoint.contest.rank} ·{' '}
              <strong>{activePoint.contest.newRating}</strong> (
              {activePoint.contest.delta >= 0 ? `+${activePoint.contest.delta}` : activePoint.contest.delta})
            </span>
          </div>
        )}
      </div>

      <svg
        className="lab-svg-chart"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Codeforces rating history chart"
      >
        <defs>
          <linearGradient id="cf-area-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.16" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {Array.from({ length: gridSteps + 1 }).map((_, idx) => {
          const t = idx / gridSteps;
          const y = PAD_T + t * (H - PAD_T - PAD_B);
          const val = Math.round(maxR - t * (maxR - minR));
          return (
            <g key={val}>
              <line x1={PAD_L} y1={y} x2={W - PAD_R} y2={y} className="lab-grid-line" />
              <text x={PAD_L - 8} y={y + 4} textAnchor="end" className="lab-axis-label">
                {val}
              </text>
            </g>
          );
        })}

        {areaD && <path d={areaD} fill="url(#cf-area-grad)" />}
        {pathD && <path d={pathD} fill="none" className="lab-rating-line" />}

        {points.map((pt, i) => {
          const isCurrent = hoveredIdx === i || (hoveredIdx === null && i === points.length - 1);
          return (
            <g key={pt.contest.contestId}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isCurrent ? 5.5 : 3.5}
                className={`lab-marker${isCurrent ? ' is-active' : ''}`}
              />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={14}
                fill="transparent"
                className="lab-hit"
                tabIndex={0}
                aria-label={`${pt.contest.contestName}: rating ${pt.contest.newRating}`}
                onMouseEnter={() => setHoveredIdx(i)}
                onFocus={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function ActivityHeatmap({
  lcCalendar,
  cfDaily,
}: {
  lcCalendar: Record<string, number>;
  cfDaily: Record<string, number>;
}) {
  const [hovered, setHovered] = useState<{ date: string; total: number; lc: number; cf: number } | null>(
    null,
  );

  // Build 32 weeks (224 days) ending at the latest recorded activity or today
  const weeks = useMemo(() => {
    const allKeys = [...Object.keys(lcCalendar), ...Object.keys(cfDaily)].map(Number).filter(Boolean);
    const latestDay = allKeys.length > 0 ? Math.max(...allKeys) : Math.floor(Date.now() / 86400000) * 86400;
    const totalDays = 28 * 7; // 28 weeks for clean mobile-to-desktop proportion
    const endDay = Math.floor(latestDay / 86400) * 86400;
    const startDay = endDay - (totalDays - 1) * 86400;

    // Normalize both calendars to UTC day buckets
    const lcByDay: Record<number, number> = {};
    for (const [k, v] of Object.entries(lcCalendar)) {
      const d = Math.floor(Number(k) / 86400) * 86400;
      lcByDay[d] = (lcByDay[d] ?? 0) + Number(v);
    }
    const cfByDay: Record<number, number> = {};
    for (const [k, v] of Object.entries(cfDaily)) {
      const d = Math.floor(Number(k) / 86400) * 86400;
      cfByDay[d] = (cfByDay[d] ?? 0) + Number(v);
    }

    const cols: { day: number; date: string; total: number; lc: number; cf: number; level: number }[][] = [];
    let currentCol: { day: number; date: string; total: number; lc: number; cf: number; level: number }[] = [];

    for (let i = 0; i < totalDays; i++) {
      const day = startDay + i * 86400;
      const lc = lcByDay[day] ?? 0;
      const cf = cfByDay[day] ?? 0;
      const total = lc + cf;
      const level = total === 0 ? 0 : total <= 2 ? 1 : total <= 6 ? 2 : total <= 14 ? 3 : 4;
      currentCol.push({
        day,
        date: formatShortDate(day),
        total,
        lc,
        cf,
        level,
      });
      if (currentCol.length === 7) {
        cols.push(currentCol);
        currentCol = [];
      }
    }
    if (currentCol.length > 0) cols.push(currentCol);
    return cols;
  }, [lcCalendar, cfDaily]);

  return (
    <div className="lab-heatmap-wrap">
      <div className="lab-heatmap-top">
        <p className="lab-heatmap-status" aria-live="polite">
          {hovered
            ? `${hovered.date}: ${hovered.total} submissions (LC ${hovered.lc} · CF ${hovered.cf})`
            : 'Hover any cell to inspect daily LeetCode + Codeforces submissions'}
        </p>
        <div className="lab-legend" aria-hidden="true">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <i key={lvl} className={`lab-cell lab-cell--${lvl}`} />
          ))}
          <span>More</span>
        </div>
      </div>

      <div className="lab-heatmap-grid" role="grid" aria-label="Combined coding submission heatmap">
        {weeks.map((col, ci) => (
          <div key={ci} className="lab-heatmap-col" role="row">
            {col.map((cell) => (
              <button
                key={cell.day}
                type="button"
                className={`lab-cell lab-cell--${cell.level}`}
                aria-label={`${cell.date}: ${cell.total} submissions`}
                onMouseEnter={() => setHovered(cell)}
                onFocus={() => setHovered(cell)}
                onMouseLeave={() => setHovered(null)}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CodingLab() {
  const { stats, syncState, refresh } = useCodingStats();

  const cf = stats?.codeforces;
  const lc = stats?.leetcode;
  const totalSolved = lc?.totalSolved ?? 0;
  const easyPct = totalSolved > 0 ? ((lc?.easySolved ?? 0) / totalSolved) * 100 : 0;
  const medPct = totalSolved > 0 ? ((lc?.mediumSolved ?? 0) / totalSolved) * 100 : 0;
  const hardPct = totalSolved > 0 ? ((lc?.hardSolved ?? 0) / totalSolved) * 100 : 0;

  return (
    <section id="coding-lab" className="section" aria-labelledby="coding-lab-title">
      <Reveal>
        <div className="lab-header-row">
          <div>
            <p className="kicker">03 — Coding Lab</p>
            <h2 id="coding-lab-title" className="display-2 lab-title">
              <SplitText text="Algorithms in practice." />
            </h2>
          </div>

          <div className="lab-sync-bar">
            <span className={`status-badge ${syncState === 'LIVE' ? 'status-badge--accent' : ''}`}>
              {syncState === 'LIVE'
                ? 'LIVE / RECENTLY SYNCED'
                : syncState === 'SYNCING'
                  ? 'SYNCING...'
                  : syncState === 'UPDATE_FAILED'
                    ? 'CACHED SNAPSHOT'
                    : 'CACHED'}
            </span>
            <span className="lab-sync-time">Synced {formatSyncTime(stats?.lastSyncedAt)}</span>
            <button
              type="button"
              className="lab-refresh-btn"
              onClick={refresh}
              disabled={syncState === 'SYNCING'}
              aria-label="Refresh live coding statistics"
            >
              <FiRefreshCw className={syncState === 'SYNCING' ? 'is-spinning' : ''} aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </Reveal>

      <div className="lab-bento">
        {/* Panel 1: Codeforces Rating (Wide) */}
        <Reveal className="lab-span-2">
          <article className="lab-panel">
            <div className="lab-panel-head">
              <div>
                <p className="lab-mono-label">Codeforces // {cf?.handle ?? 'raj_oops'}</p>
                <h3>Competitive Rating Progression</h3>
              </div>
              <a
                className="text-link lab-ext"
                href="https://codeforces.com/profile/raj_oops"
                target="_blank"
                rel="noreferrer"
                data-cursor
              >
                Profile <FiExternalLink aria-hidden="true" />
              </a>
            </div>

            <div className="cf-rank-spotlight" aria-label={`Codeforces rank: ${cf?.rank ?? 'pupil'}`}>
              <span className="cf-rank-badge">
                <span className="cf-rank-dot" aria-hidden="true" />
                <span className="cf-rank-title">
                  {(cf?.rank ?? 'pupil').replace(/\b\w/g, (c) => c.toUpperCase())}
                </span>
              </span>
              <span className="cf-rank-meta">
                Current Codeforces Rank · {cf?.rating ?? 1267} Rating · {cf?.uniqueAcceptedSampled ?? 0} Solved
              </span>
            </div>

            <div className="lab-kpi-row lab-kpi-row--cf">
              <div className="lab-kpi">
                <span className="lab-kpi-val">{cf?.rating ?? '—'}</span>
                <span className="lab-kpi-lbl">Current rating ({cf?.rank ?? '—'})</span>
              </div>
              <div className="lab-kpi">
                <span className="lab-kpi-val">{cf?.maxRating ?? '—'}</span>
                <span className="lab-kpi-lbl">Peak rating ({cf?.maxRank ?? '—'})</span>
              </div>
              <div className="lab-kpi">
                <span className="lab-kpi-val">{cf?.contestsCount ?? '—'}</span>
                <span className="lab-kpi-lbl">Rated contests</span>
              </div>
              <div className="lab-kpi">
                <span className="lab-kpi-val">{cf?.currentStreak ?? 0}d</span>
                <span className="lab-kpi-lbl">Daily streak</span>
              </div>
              <div className="lab-kpi">
                <span className="lab-kpi-val">{cf?.maxStreak ?? 0}d</span>
                <span className="lab-kpi-lbl">Max streak</span>
              </div>
              <div className="lab-kpi">
                <span className="lab-kpi-val">{cf?.uniqueAcceptedSampled ?? 0}</span>
                <span className="lab-kpi-lbl">Questions solved</span>
              </div>
              <div className="lab-kpi">
                <span className="lab-kpi-val">
                  {cf?.highestRatedSolved ? cf.highestRatedSolved.rating : '—'}
                </span>
                <span className="lab-kpi-lbl">
                  {cf?.highestRatedSolved ? (
                    cf.highestRatedSolved.contestId ? (
                      <a
                        className="lab-kpi-link"
                        href={`https://codeforces.com/contest/${cf.highestRatedSolved.contestId}/problem/${cf.highestRatedSolved.index}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Highest: {cf.highestRatedSolved.name} ↗
                      </a>
                    ) : (
                      `Highest: ${cf.highestRatedSolved.name}`
                    )
                  ) : (
                    'Highest rated solved'
                  )}
                </span>
              </div>
            </div>

            <RatingChart contests={cf?.contests ?? []} />
          </article>
        </Reveal>

        {/* Panel 2: LeetCode Solved Breakdown & Streak */}
        <Reveal delay={80}>
          <article className="lab-panel">
            <div className="lab-panel-head">
              <div>
                <p className="lab-mono-label">LeetCode // {lc?.username ?? 'raj_oops'}</p>
                <h3>Problem Solving &amp; Streak</h3>
              </div>
              <a
                className="text-link lab-ext"
                href="https://leetcode.com/u/raj_oops/"
                target="_blank"
                rel="noreferrer"
                data-cursor
              >
                Profile <FiExternalLink aria-hidden="true" />
              </a>
            </div>

            <div className="lab-lc-total">
              <span className="lab-lc-num">{lc?.totalSolved ?? '—'}</span>
              <span className="lab-lc-sub">
                Problems solved · {lc?.acceptedSubmissions ?? '—'} accepted submissions
              </span>
            </div>

            <div className="lab-diff-bar" aria-label="Difficulty breakdown">
              <span style={{ width: `${easyPct}%` }} className="lab-bar-easy" />
              <span style={{ width: `${medPct}%` }} className="lab-bar-med" />
              <span style={{ width: `${hardPct}%` }} className="lab-bar-hard" />
            </div>

            <div className="lab-diff-grid">
              <div className="lab-diff-item">
                <span className="lab-diff-dot lab-bar-easy" />
                <span>Easy</span>
                <strong>{lc?.easySolved ?? '—'}</strong>
              </div>
              <div className="lab-diff-item">
                <span className="lab-diff-dot lab-bar-med" />
                <span>Medium</span>
                <strong>{lc?.mediumSolved ?? '—'}</strong>
              </div>
              <div className="lab-diff-item">
                <span className="lab-diff-dot lab-bar-hard" />
                <span>Hard</span>
                <strong>{lc?.hardSolved ?? '—'}</strong>
              </div>
            </div>

            {lc?.topSolved && lc.topSolved.length > 0 && (
              <div className="lab-lc-solved">
                <p className="lab-mono-label">Notable Solved</p>
                <ul className="lab-recent-list lab-lc-list">
                  {lc.topSolved.slice(0, 4).map((q) => (
                    <li key={q.titleSlug}>
                      <a
                        className="lab-recent-name"
                        href={`https://leetcode.com/problems/${q.titleSlug}/`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {q.title} ↗
                      </a>
                      <span
                        className={`lab-diff-tag lab-diff-tag--${q.difficulty.toLowerCase()}`}
                      >
                        {q.difficulty}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="lab-streak-row">
              <div>
                <span className="lab-streak-val">{lc?.streak ?? '—'}d</span>
                <span className="lab-kpi-lbl">Current streak</span>
              </div>
              <div>
                <span className="lab-streak-val">{lc?.longestStreak ?? '—'}d</span>
                <span className="lab-kpi-lbl">Longest streak</span>
              </div>
              <div>
                <span className="lab-streak-val">{lc?.totalActiveDays ?? '—'}d</span>
                <span className="lab-kpi-lbl">Active days</span>
              </div>
            </div>
          </article>
        </Reveal>

        {/* Panel 3: Recent Accepted & Contests */}
        <Reveal delay={120}>
          <article className="lab-panel">
            <div className="lab-panel-head">
              <div>
                <p className="lab-mono-label">Recent Activity // Telemetry</p>
                <h3>Recent Accepted Solutions</h3>
              </div>
              <span className="lab-mono-label">
                {cf?.uniqueAcceptedSampled ?? 0} AC / {cf?.totalSubmissionsSampled ?? 0} subs
              </span>
            </div>

            <ul className="lab-recent-list">
              {(cf?.recentAccepted ?? []).slice(0, 6).map((sub) => (
                <li key={`${sub.contestId}-${sub.index}-${sub.timestamp}`}>
                  <div className="lab-recent-main">
                    <span className="lab-recent-idx">
                      {sub.contestId}
                      {sub.index}
                    </span>
                    <span className="lab-recent-name">{sub.name}</span>
                  </div>
                  <div className="lab-recent-meta">
                    {sub.rating && <span>{sub.rating}</span>}
                    <span>{formatShortDate(sub.timestamp)}</span>
                  </div>
                </li>
              ))}
              {(!cf?.recentAccepted || cf.recentAccepted.length === 0) && (
                <li className="lab-recent-empty">Recent Codeforces submissions will appear after sync.</li>
              )}
            </ul>
          </article>
        </Reveal>

        {/* Panel 4: Combined Submission Heatmap (Wide) */}
        <Reveal delay={160} className="lab-span-2">
          <article className="lab-panel">
            <div className="lab-panel-head">
              <div>
                <p className="lab-mono-label">Combined Calendar // LeetCode + Codeforces</p>
                <h3>Submission Consistency Heatmap</h3>
              </div>
              <span className="lab-mono-label">
                {(lc?.totalCalendarSubmissions ?? 0) + (cf?.totalSubmissionsSampled ?? 0)} tracked submissions
              </span>
            </div>

            <ActivityHeatmap
              lcCalendar={lc?.submissionCalendar ?? {}}
              cfDaily={cf?.dailySubmissions ?? {}}
            />
          </article>
        </Reveal>
      </div>
    </section>
  );
}
