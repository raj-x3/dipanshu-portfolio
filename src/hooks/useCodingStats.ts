import { useCallback, useEffect, useState } from 'react';

export type CodeforcesContest = {
  contestId: number;
  contestName: string;
  rank: number;
  oldRating: number;
  newRating: number;
  delta: number;
  timestamp: number;
};

export type CodeforcesSubmission = {
  name: string;
  index: string;
  contestId?: number;
  rating: number | null;
  language: string;
  timestamp: number;
};

export type CodeforcesData = {
  status: 'LIVE' | 'CACHED' | 'PROFILE_UNAVAILABLE';
  handle: string;
  rating?: number;
  maxRating?: number;
  rank?: string;
  maxRank?: string;
  contestsCount?: number;
  contests?: CodeforcesContest[];
  currentStreak?: number;
  maxStreak?: number;
  highestRatedSolved?: {
    name: string;
    index: string;
    contestId: number | null;
    rating: number;
  } | null;
  uniqueAcceptedSampled?: number;
  totalSubmissionsSampled?: number;
  dailySubmissions?: Record<string, number>;
  recentAccepted?: CodeforcesSubmission[];
};

export type LeetCodeData = {
  status: 'LIVE' | 'CACHED' | 'PROFILE_UNAVAILABLE';
  username: string;
  ranking?: number | null;
  totalSolved?: number;
  easySolved?: number;
  mediumSolved?: number;
  hardSolved?: number;
  acceptedSubmissions?: number;
  totalCalendarSubmissions?: number;
  streak?: number;
  longestStreak?: number;
  totalActiveDays?: number;
  activeYears?: number[];
  submissionCalendar?: Record<string, number>;
  topSolved?: {
    title: string;
    titleSlug: string;
    difficulty: string;
    timestamp: number;
  }[];
  contest?: {
    attended: number;
    rating: number;
    globalRanking: number;
  } | null;
};

export type CodingStatsPayload = {
  lastSyncedAt: string;
  syncIntervalHours: number;
  codeforces: CodeforcesData;
  leetcode: LeetCodeData;
};

export type SyncState = 'LIVE' | 'CACHED' | 'SYNCING' | 'UPDATE_FAILED';

const STORAGE_KEY = 'dipanshu_coding_stats_v1';
const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
const CF_HANDLE = 'raj_oops';

function computeCfStreaks(dailySubmissions: Record<string, number>) {
  const days = Object.entries(dailySubmissions)
    .filter(([, c]) => c > 0)
    .map(([ts]) => Math.floor(Number(ts) / 86400))
    .sort((a, b) => a - b);

  if (days.length === 0) return { currentStreak: 0, maxStreak: 0 };

  let maxStreak = 1;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    if (days[i] === days[i - 1] + 1) {
      run += 1;
      if (run > maxStreak) maxStreak = run;
    } else if (days[i] !== days[i - 1]) {
      run = 1;
    }
  }

  const daySet = new Set(days);
  const today = Math.floor(Date.now() / 86400000);
  let d = daySet.has(today) ? today : daySet.has(today - 1) ? today - 1 : -1;
  let currentStreak = 0;
  while (d >= 0 && daySet.has(d)) {
    currentStreak += 1;
    d -= 1;
  }

  return { currentStreak, maxStreak };
}

async function fetchLiveCodeforces(prevCf: CodeforcesData): Promise<CodeforcesData> {
  const [infoRes, ratingRes, statusRes] = await Promise.all([
    fetch(`https://codeforces.com/api/user.info?handles=${CF_HANDLE}`).then((r) => r.json()),
    fetch(`https://codeforces.com/api/user.rating?handle=${CF_HANDLE}`).then((r) => r.json()),
    fetch(`https://codeforces.com/api/user.status?handle=${CF_HANDLE}&from=1&count=1000`).then((r) => r.json()),
  ]);

  if (infoRes.status !== 'OK' || !infoRes.result?.[0]) {
    throw new Error('Codeforces API returned non-OK');
  }

  const user = infoRes.result[0];
  const contests: CodeforcesContest[] = Array.isArray(ratingRes.result)
    ? ratingRes.result.map((c: { contestId: number; contestName: string; rank: number; oldRating: number; newRating: number; ratingUpdateTimeSeconds: number }) => ({
        contestId: c.contestId,
        contestName: c.contestName,
        rank: c.rank,
        oldRating: c.oldRating,
        newRating: c.newRating,
        delta: c.newRating - c.oldRating,
        timestamp: c.ratingUpdateTimeSeconds,
      }))
    : prevCf.contests ?? [];

  const submissions = Array.isArray(statusRes.result) ? statusRes.result : [];
  const acceptedSet = new Set<string>();
  const dailySubmissions: Record<string, number> = {};
  const recentAccepted: CodeforcesSubmission[] = [];
  let highestRatedSolved: CodeforcesData['highestRatedSolved'] = null;

  for (const sub of submissions) {
    const dayTs = String(Math.floor(sub.creationTimeSeconds / 86400) * 86400);
    dailySubmissions[dayTs] = (dailySubmissions[dayTs] ?? 0) + 1;
    if (sub.verdict === 'OK' && sub.problem) {
      if (
        typeof sub.problem.rating === 'number' &&
        (!highestRatedSolved || sub.problem.rating > highestRatedSolved.rating)
      ) {
        highestRatedSolved = {
          name: sub.problem.name,
          index: sub.problem.index,
          contestId: sub.problem.contestId ?? null,
          rating: sub.problem.rating,
        };
      }
      const key = `${sub.problem.contestId ?? 'g'}-${sub.problem.index}-${sub.problem.name}`;
      if (!acceptedSet.has(key)) {
        acceptedSet.add(key);
        if (recentAccepted.length < 8) {
          recentAccepted.push({
            name: sub.problem.name,
            index: sub.problem.index,
            contestId: sub.problem.contestId,
            rating: sub.problem.rating ?? null,
            language: sub.programmingLanguage,
            timestamp: sub.creationTimeSeconds,
          });
        }
      }
    }
  }

  const { currentStreak, maxStreak } = computeCfStreaks(dailySubmissions);

  return {
    status: 'LIVE',
    handle: user.handle,
    rating: user.rating ?? prevCf.rating,
    maxRating: user.maxRating ?? user.rating ?? prevCf.maxRating,
    rank: user.rank ?? prevCf.rank,
    maxRank: user.maxRank ?? user.rank ?? prevCf.maxRank,
    contestsCount: contests.length,
    contests,
    currentStreak,
    maxStreak,
    highestRatedSolved: highestRatedSolved ?? prevCf.highestRatedSolved ?? null,
    uniqueAcceptedSampled: acceptedSet.size,
    totalSubmissionsSampled: submissions.length,
    dailySubmissions,
    recentAccepted: recentAccepted.length > 0 ? recentAccepted : prevCf.recentAccepted,
  };
}

export function useCodingStats() {
  const [stats, setStats] = useState<CodingStatsPayload | null>(null);
  const [syncState, setSyncState] = useState<SyncState>('CACHED');

  const refresh = useCallback(async (currentStats?: CodingStatsPayload | null) => {
    setSyncState('SYNCING');
    try {
      const base =
        currentStats ??
        (await fetch('/data/coding-stats.json', { cache: 'no-store' }).then((r) => r.json()));
      const liveCf = await fetchLiveCodeforces(base.codeforces);
      const next: CodingStatsPayload = {
        ...base,
        lastSyncedAt: new Date().toISOString(),
        codeforces: liveCf,
      };
      setStats(next);
      setSyncState('LIVE');
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
    } catch {
      setSyncState((prev) => (prev === 'SYNCING' ? 'UPDATE_FAILED' : prev));
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      let cached: CodingStatsPayload | null = null;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) cached = JSON.parse(raw);
      } catch {
        cached = null;
      }

      if (cached && !cancelled) {
        setStats(cached);
        setSyncState('CACHED');
      }

      try {
        const snapshot: CodingStatsPayload = await fetch('/data/coding-stats.json').then((r) => r.json());
        if (cancelled) return;

        // Prefer whichever snapshot is newer
        const best =
          cached && Date.parse(cached.lastSyncedAt) > Date.parse(snapshot.lastSyncedAt)
            ? cached
            : snapshot;

        setStats(best);
        const ageMs = Date.now() - Date.parse(best.lastSyncedAt);
        setSyncState(ageMs < SIX_HOURS_MS ? 'LIVE' : 'CACHED');

        // Auto-refresh Codeforces live if snapshot is older than 6 hours
        if (ageMs >= SIX_HOURS_MS) {
          void refresh(best);
        }
      } catch {
        if (!cached && !cancelled) {
          setSyncState('UPDATE_FAILED');
        }
      }
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  return {
    stats,
    syncState,
    refresh: () => void refresh(stats),
  };
}
