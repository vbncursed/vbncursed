import { box, icon, show, square } from './svg.mjs';

export const mobileWidth = 630;
const left = 32;
const right = mobileWidth - left;
const end = 'text-anchor="end"';

function title(theme, label, name, sample = false) {
  const size = sample ? Math.min(36, Math.floor(351 / (name.length * .6))) : 36;
  return square(left, 36, 15, theme.accent, 3) + label(name, left + 31, 55, size)
    + (sample ? label('Sample data', right, 55, 23, theme.secondary, end) : '');
}

export function mobileAbout(theme, label, commits) {
  return title(theme, label, 'git log --graph') + commits.map(({ hash, date, lines, y }, index) => {
    const next = commits[index + 1];
    const railHeight = next ? next.y - y : 0;
    const dotY = y - 10;
    return [
      railHeight ? box(left + 8, dotY, 2, railHeight, theme.border)
        + show(box(left + 8, dotY, 2, railHeight, theme.levels[3]), 'draw', 220 + index * 190) : '',
      square(left + 1, dotY - 8, 16, theme.accent, 4),
      label(hash, left + 35, y, 27, theme.accent),
      index === 0 ? label('(HEAD -> main)', left + 194, y, 25, theme.secondary) : '',
      label(date, right, y, 27, theme.secondary, end),
      ...lines.map((line, row) => label(line, left + 35, y + 40 + row * 39, 32)),
    ].join('');
  }).join('');
}

export function mobileFooter(theme, label) {
  return [
    title(theme, label, 'git push origin main'),
    ...Array.from({ length: 28 }, (_, index) => {
      const x = left + index * 20;
      return square(x, 83, 16, theme.levels[0], 3)
        + show(square(x, 83, 16, theme.levels[2 + Math.floor(index / 10)], 3), 'pop', 110 + index * 45);
    }),
    label('Everything up-to-date', left, 149, 32, theme.text),
  ].join('');
}

export function mobileStack(theme, label, tools) {
  return title(theme, label, 'Tech stack') + tools.map(({ name, icon: logo }, index) => {
    const x = left + index % 2 * 286;
    const y = 81 + Math.floor(index / 2) * 70;
    const fontSize = Math.min(32, Math.floor(207 / Math.max(1, name.length * .6)));
    return box(x, y, 275, 60, theme.chip, 10, `stroke="${theme.border}"`)
      + icon(logo, x + 12, y + 13, 34, theme.accent)
      + show(icon(logo, x + 12, y + 13, 34, theme.levels[3]), 'fade', 130 + index * 72)
      + label(name, x + 59, y + 41, fontSize);
  }).join('');
}

export function mobileStats(theme, label, stats, sample, format) {
  const max = Math.max(1, ...stats.map(([, value]) => value));
  return [
    title(theme, label, 'GitHub stats', sample),
    label('Commits, PRs, issues / last year', left, 97, 29, theme.secondary),
    ...stats.map(([name, value], index) => {
      const y = 119 + index * 72;
      const count = value ? Math.max(1, Math.round(9 * Math.log1p(value) / Math.log1p(max))) : 0;
      const number = format.format(value);
      const numberSize = Math.min(38, Math.floor(127 / (number.length * .6)));
      const bar = Array.from({ length: 9 }, (_, index) => {
        const x = 225 + index * 26;
        return square(x, y + 20, 20, theme.card, 4)
          + (index < count ? show(square(x, y + 20, 20, theme.levels[3 + (index === count - 1 ? 1 : 0)], 4), 'pop', 140 + index * 73) : '');
      }).join('');
      return box(left, y, right - left, 60, theme.chip, 9)
        + label(name, left + 14, y + 42, 32)
        + bar
        + label(number, right - 14, y + 43, numberSize, theme.accent, end);
    }),
  ].join('');
}

export function mobileLanguages(theme, label, shares, languageCells, sample, languageColor) {
  return [
    title(theme, label, 'Languages', sample),
    label('1 square = 1% of public code', left, 97, 29, theme.secondary),
    ...Array.from({ length: 100 }, (_, index) => {
      const x = left + index % 20 * 28;
      const y = 119 + Math.floor(index / 20) * 28;
      const base = square(x, y, 23, theme.levels[0], 3);
      if (index >= languageCells.length) return base;
      const color = languageColor(languageCells[index], theme.accent);
      return base + box(x, y, 23, 23, color, 3, 'fill-opacity="0.57"')
        + show(square(x, y, 23, color, 3), 'pop', 120 + index * 9);
    }),
    ...(shares.length ? shares.map(({ name, color, percent }, index) => {
      const y = 287 + index * 40;
      return square(left + 2, y - 22, 23, languageColor(color, theme.accent), 4)
        + label(name, left + 39, y, 32)
        + label(`${percent}%`, right - 5, y, 32, theme.secondary, end);
    }) : [label('No language data available', left, 287, 29, theme.secondary)]),
  ].join('');
}

export function mobileStreak(theme, label, {
  calendar, current, longest, streakOrder, levels, monthName, range, sample, format,
}) {
  const half = Math.ceil(calendar.weeks.length / 2);
  return [
    title(theme, label, 'Contribution activity', sample),
    label('Last 12 months', left, 96, 29, theme.secondary),
    ...[calendar.weeks.slice(0, half), calendar.weeks.slice(half)].map((weeks, row) => {
      const y = 161 + row * 225;
      let lastMonth;
      let lastLabelX = -Infinity;
      const monthAtLabelSpacing = weeks[2]?.contributionDays[0]?.date.slice(0, 7);
      return weeks.map(({ contributionDays }, index) => {
        const x = left + index * 21;
        const first = contributionDays[0];
        if (!first) return '';
        const month = first.date.slice(0, 7);
        let monthLabel = '';
        const partialFirstMonth = index === 0 && monthAtLabelSpacing && month !== monthAtLabelSpacing;
        if (!partialFirstMonth && month !== lastMonth && x - lastLabelX >= 60 && x + 52 <= right) {
          monthLabel = label(monthName.format(new Date(first.date)), x, y - 14, 28, theme.secondary);
          lastLabelX = x;
        }
        lastMonth = month;
        return monthLabel + contributionDays.map(({ date, weekday, contributionLevel }) => {
          const top = y + weekday * 23;
          const shade = Math.max(0, levels.indexOf(contributionLevel));
          const baseline = square(x, top, 17, theme.levels[shade ? Math.max(1, shade - 1) : 0], 3);
          const day = shade ? show(square(x, top, 17, theme.levels[shade], 3), 'pop', index * 20 + weekday * 8) : '';
          const streak = streakOrder.has(date) ? show(
            box(x + 1, top + 1, 15, 15, theme.levels[4], 3, `stroke="${theme.accent}"`),
            'pop', 925 + Math.round(470 * streakOrder.get(date) / longest.length),
          ) : '';
          return baseline + day + streak;
        }).join('');
      }).join('');
    }),
    label('Less', 173, 587, 27, theme.secondary),
    ...theme.levels.map((color, index) => square(250 + index * 26, 568, 20, color)),
    label('More', 386, 587, 27, theme.secondary),
    box(left, 617, right - left, 2, theme.border),
    ...[
      ['Contributions', format.format(calendar.totalContributions), ''],
      ['Current streak', `${current.length} days`, range(current)],
      ['Longest streak', `${longest.length} days`, range(longest)],
    ].map(([name, value, detail], index) => {
      const y = 672 + index * 74;
      return label(name, left, y, 33) + label(value, right, y, 36, theme.accent, end)
        + (detail ? label(detail, right, y + 30, 27, theme.secondary, end) : '');
    }),
  ].join('');
}
