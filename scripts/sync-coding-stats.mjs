import fs from 'node:fs/promises';
import path from 'node:path';

const CF_HANDLE = 'raj_oops';
const LC_HANDLE = 'raj_oops';
const OUT_PATH = path.resolve('public/data/coding-stats.json');

async function readExisting() {
  try {
    const raw = await fs.readFile(OUT_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function fetchJson(url, options) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'User-Agent': 'dipanshu-portfolio-sync/1.0',
      ...(options?.headers ?? {}),
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

function computeLongestStreak(calendarMap) {
  const activeDays = Object.entries(calendarMap)
    .filter(([, count]) => Number(count) > 0)
    .map(([ts]) => Math.floor(Number(ts) / 86400))
    .sort((a, b) => a - b);

  if (activeDays.length === 0) return 0;
  let longest = 1;
  let run = 1;
  for (let i = 1; i < activeDays.length; i++) {
    if (activeDays[i] === activeDays[i - 1] + 1) {
      run += 1;
      if (run > longest) longest = run;
    } else if (activeDays[i] !== activeDays[i - 1]) {
      run = 1;
    }
  }
  return longest;
}

function computeCurrentStreak(calendarMap) {
  const activeSet = new Set(
    Object.entries(calendarMap)
      .filter(([, count]) => Number(count) > 0)
      .map(([ts]) => Math.floor(Number(ts) / 86400)),
  );
  if (activeSet.size === 0) return 0;
  const today = Math.floor(Date.now() / 86400000);
  let day = activeSet.has(today) ? today : activeSet.has(today - 1) ? today - 1 : -1;
  if (day < 0) return 0;
  let streak = 0;
  while (activeSet.has(day)) {
    streak += 1;
    day -= 1;
  }
  return streak;
}

async function fetchCodeforces(prevCf) {
  try {
    const [infoRes, ratingRes, statusRes] = await Promise.all([
      fetchJson(`https://codeforces.com/api/user.info?handles=${CF_HANDLE}`),
      fetchJson(`https://codeforces.com/api/user.rating?handle=${CF_HANDLE}`),
      fetchJson(`https://codeforces.com/api/user.status?handle=${CF_HANDLE}&from=1&count=1000`),
    ]);

    if (infoRes.status !== 'OK' || !infoRes.result?.[0]) {
      throw new Error('Codeforces user.info invalid');
    }

    const user = infoRes.result[0];
    const contests = Array.isArray(ratingRes.result)
      ? ratingRes.result.map((c) => ({
          contestId: c.contestId,
          contestName: c.contestName,
          rank: c.rank,
          oldRating: c.oldRating,
          newRating: c.newRating,
          delta: c.newRating - c.oldRating,
          timestamp: c.ratingUpdateTimeSeconds,
        }))
      : [];

    const submissions = Array.isArray(statusRes.result) ? statusRes.result : [];
    const acceptedSet = new Set();
    const dailySubmissions = {};
    const recentAccepted = [];
    let highestRatedSolved = null;

    for (const sub of submissions) {
      const dayTs = Math.floor(sub.creationTimeSeconds / 86400) * 86400;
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

    const currentStreak = computeCurrentStreak(dailySubmissions);
    const maxStreak = computeLongestStreak(dailySubmissions);

    return {
      status: 'LIVE',
      handle: user.handle,
      rating: user.rating ?? 0,
      maxRating: user.maxRating ?? user.rating ?? 0,
      rank: user.rank ?? 'unrated',
      maxRank: user.maxRank ?? user.rank ?? 'unrated',
      contestsCount: contests.length,
      contests,
      currentStreak,
      maxStreak,
      highestRatedSolved,
      uniqueAcceptedSampled: acceptedSet.size,
      totalSubmissionsSampled: submissions.length,
      dailySubmissions,
      recentAccepted,
    };
  } catch (err) {
    console.warn('Codeforces sync warning:', err.message);
    if (prevCf) return { ...prevCf, status: 'CACHED' };
    return { status: 'PROFILE_UNAVAILABLE', handle: CF_HANDLE };
  }
}

async function fetchLeetCode(prevLc) {
  try {
    const query = `
      query($username: String!) {
        matchedUser(username: $username) {
          username
          profile {
            ranking
          }
          submitStatsGlobal {
            acSubmissionNum {
              difficulty
              count
              submissions
            }
          }
          userCalendar {
            streak
            totalActiveDays
            submissionCalendar
            activeYears
          }
        }
        userContestRanking(username: $username) {
          attendedContestsCount
          rating
          globalRanking
        }
        recentAcSubmissionList(username: $username, limit: 15) {
          id
          title
          titleSlug
          timestamp
        }
      }
    `;

    const data = await fetchJson('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Referer: 'https://leetcode.com/',
      },
      body: JSON.stringify({ query, variables: { username: LC_HANDLE } }),
    });

    const user = data?.data?.matchedUser;
    if (!user) throw new Error('LeetCode matchedUser not found');

    const ac = user.submitStatsGlobal?.acSubmissionNum ?? [];
    const byDiff = Object.fromEntries(ac.map((item) => [item.difficulty, item]));
    const rawCal = user.userCalendar?.submissionCalendar
      ? JSON.parse(user.userCalendar.submissionCalendar)
      : {};
    const longestStreak = computeLongestStreak(rawCal);
    const totalSubmissions = Object.values(rawCal).reduce((sum, n) => sum + Number(n), 0);

    const contest = data?.data?.userContestRanking;
    const rawRecent = Array.isArray(data?.data?.recentAcSubmissionList)
      ? data.data.recentAcSubmissionList
      : [];

    // Deduplicate recent accepted submissions and fetch their difficulty
    const seenSlugs = new Set();
    const uniqueRecent = [];
    for (const item of rawRecent) {
      if (!item?.titleSlug || seenSlugs.has(item.titleSlug)) continue;
      seenSlugs.add(item.titleSlug);
      uniqueRecent.push(item);
      if (uniqueRecent.length >= 10) break;
    }

    const diffQuery = `query($slug: String!) { question(titleSlug: $slug) { difficulty } }`;
    const solvedWithDiff = await Promise.all(
      uniqueRecent.map(async (item) => {
        try {
          const qRes = await fetchJson('https://leetcode.com/graphql', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Referer: 'https://leetcode.com/',
            },
            body: JSON.stringify({ query: diffQuery, variables: { slug: item.titleSlug } }),
          });
          return {
            title: item.title,
            titleSlug: item.titleSlug,
            difficulty: qRes?.data?.question?.difficulty ?? 'Solved',
            timestamp: Number(item.timestamp),
          };
        } catch {
          return {
            title: item.title,
            titleSlug: item.titleSlug,
            difficulty: 'Solved',
            timestamp: Number(item.timestamp),
          };
        }
      }),
    );

    const diffRank = { Hard: 0, Medium: 1, Easy: 2, Solved: 3 };
    const topSolved = [...solvedWithDiff]
      .sort((a, b) => (diffRank[a.difficulty] ?? 3) - (diffRank[b.difficulty] ?? 3) || b.timestamp - a.timestamp)
      .slice(0, 5);

    return {
      status: 'LIVE',
      username: user.username,
      ranking: user.profile?.ranking ?? null,
      totalSolved: byDiff.All?.count ?? 0,
      easySolved: byDiff.Easy?.count ?? 0,
      mediumSolved: byDiff.Medium?.count ?? 0,
      hardSolved: byDiff.Hard?.count ?? 0,
      acceptedSubmissions: byDiff.All?.submissions ?? 0,
      totalCalendarSubmissions: totalSubmissions,
      streak: user.userCalendar?.streak ?? 0,
      longestStreak,
      totalActiveDays: user.userCalendar?.totalActiveDays ?? 0,
      activeYears: user.userCalendar?.activeYears ?? [],
      submissionCalendar: rawCal,
      topSolved,
      contest: contest
        ? {
            attended: contest.attendedContestsCount,
            rating: Math.round(contest.rating),
            globalRanking: contest.globalRanking,
          }
        : null,
    };
  } catch (err) {
    console.warn('LeetCode sync warning:', err.message);
    if (prevLc) return { ...prevLc, status: 'CACHED' };
    return { status: 'PROFILE_UNAVAILABLE', username: LC_HANDLE };
  }
}

async function main() {
  const prev = await readExisting();
  const [codeforces, leetcode] = await Promise.all([
    fetchCodeforces(prev?.codeforces),
    fetchLeetCode(prev?.leetcode),
  ]);

  const payload = {
    lastSyncedAt: new Date().toISOString(),
    syncIntervalHours: 6,
    codeforces,
    leetcode,
  };

  await fs.mkdir(path.dirname(OUT_PATH), { recursive: true });
  await fs.writeFile(OUT_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(
    `Synced coding stats at ${payload.lastSyncedAt} — CF: ${codeforces.rating ?? 'n/a'} (${codeforces.status}), LC: ${leetcode.totalSolved ?? 'n/a'} solved (${leetcode.status})`,
  );
}

main();
