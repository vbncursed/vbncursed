const dayMs = 86_400_000;
const seed = (index) => ((index * 73 + 19) % 127) / 127;

export function sampleData() {
  const start = Date.UTC(2025, 0, 5);
  const weeks = Array.from({ length: 53 }, (_, column) => ({
    contributionDays: Array.from({ length: column === 52 ? 1 : 7 }, (_, weekday) => {
      const index = column * 7 + weekday;
      const chance = seed(index + Math.floor(index / 11));
      const count = chance < .33 && (index < 252 || index > 278) ? 0 : 1 + Math.floor(chance ** 2 * 15);
      const level = count === 0 ? 'NONE' : ['FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'][Math.min(3, Math.floor(count / 4))];
      return { date: new Date(start + index * dayMs).toISOString().slice(0, 10), weekday, contributionCount: count, contributionLevel: level };
    }),
  }));
  return {
    sample: true,
    stats: { commits: 1428, prs: 173, issues: 38, stars: 64, repos: 14, followers: 19 },
    calendar: {
      weeks,
      totalContributions: weeks.flatMap((week) => week.contributionDays)
        .reduce((sum, day) => sum + day.contributionCount, 0),
    },
    languages: [
      { name: 'Go', bytes: 52, color: '#00ADD8' },
      { name: 'TypeScript', bytes: 24, color: '#3178C6' },
      { name: 'Swift', bytes: 11, color: '#F05138' },
      { name: 'Python', bytes: 8, color: '#3572A5' },
      { name: 'Other', bytes: 5, color: '#9385AB' },
    ],
  };
}

export function languageShares(languages) {
  const eligible = languages.filter(({ bytes }) => bytes > 0).sort((a, b) => b.bytes - a.bytes);
  const total = eligible.reduce((sum, language) => sum + language.bytes, 0);
  const languagesToShow = eligible.slice(0, 5);
  const otherBytes = eligible.slice(5).reduce((sum, language) => sum + language.bytes, 0);
  if (otherBytes) languagesToShow.push({ name: 'Other', bytes: otherBytes, color: '#A98F8B' });
  const shares = languagesToShow.map(({ bytes, ...language }) => {
    const exact = 100 * bytes / total;
    return { ...language, percent: Math.floor(exact), remainder: exact % 1 };
  });
  const remaining = 100 - shares.reduce((sum, language) => sum + language.percent, 0);
  [...shares].sort((a, b) => b.remainder - a.remainder).slice(0, remaining)
    .forEach((language) => { language.percent += 1; });
  return shares.filter(({ percent }) => percent > 0);
}

export function streaks(weeks) {
  const days = weeks.flatMap((week) => week.contributionDays);
  let longest = [];
  let active = [];
  let current = [];
  for (const [index, day] of days.entries()) {
    if (day.contributionCount === 0) {
      if (index < days.length - 1) current = [];
      active = [];
      continue;
    }
    const previous = active.at(-1);
    if (previous && Date.parse(day.date) - Date.parse(previous) !== dayMs) active = [];
    active.push(day.date);
    current = active;
    if (active.length > longest.length) longest = [...active];
  }
  return { current, longest };
}
