import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { box, card, escape, icon, show, square, themes } from './svg.mjs';
import { header, mobileHeader, portrait } from './header.mjs';
import { languageShares, sampleData, streaks } from './metrics.mjs';
import { mobileAbout, mobileFooter, mobileLanguages, mobileStack, mobileStats, mobileStreak, mobileWidth } from './mobile.mjs';

const root = new URL('../', import.meta.url);
const cardsDir = new URL('./cards/', import.meta.url);
const config = JSON.parse(await readFile(new URL('./config.json', import.meta.url), 'utf8'));
let data;
try {
  data = JSON.parse(await readFile(new URL('./data/github.json', import.meta.url), 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
if (!data || data.username !== config.username) data = sampleData();
if (config.stack.length > 16) throw new Error('The stack card fits up to 16 tools.');

const photo = await portrait(await readFile(new URL('./avatar.jpg', import.meta.url)));
const full = 1280;
const half = 630;
const small = 300;
const format = new Intl.NumberFormat('en-US');
const center = 'text-anchor="middle"';
const end = 'text-anchor="end"';
const levels = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'];
const sections = [];

function section(id, width, height, alt, body, { url, displayWidth, verticalGutter, mobile } = {}) {
  sections.push({ id, width, height, alt, body, url, displayWidth, verticalGutter, mobile });
  return id;
}

function heading(theme, label, title, x = 40) {
  return square(x, 36, 10, theme.accent, 2) + label(title, x + 23, 49, 22);
}

function sample(theme, label, width) {
  return data.sample ? label('Sample data', width - 32, 48, 16, theme.secondary, end) : '';
}

function languageColor(color, fallback) {
  return /^#[0-9a-f]{6}$/i.test(color ?? '') ? color : fallback;
}

const headerId = section('header', full, 420,
  `${config.name} (@${config.username}), ${config.role}, ${config.location}`,
  (theme, label, themeName) => header(theme, themeName, config, photo, label),
  { mobile: { height: 355, body: (label, theme, themeName) => mobileHeader(theme, themeName, config, photo, label) } });

const aboutCommits = config.about.map(({ message, date }) => ({
  message, date, hash: createHash('sha256').update(message).digest('hex').slice(0, 7),
}));
let mobileAboutY = 108;
const mobileCommits = aboutCommits.map(({ message, date, hash }) => {
  const lines = wrap(message, 28);
  const y = mobileAboutY;
  mobileAboutY += 85 + (lines.length - 1) * 39;
  return { date, hash, lines, y };
});

const aboutId = section('about', full, 101 + aboutCommits.length * 56,
  `About. ${aboutCommits.map(({ message, date }) => `${message} (${date})`).join('. ')}`,
  (theme, label) => [
    heading(theme, label, 'git log --graph'),
    box(40, 71, 1200, 2, theme.border),
    ...aboutCommits.map(({ message, date, hash }, index) => {
      const y = 110 + index * 56;
      const delay = 220 + index * 225;
      const rail = index < aboutCommits.length - 1
        ? show(box(49, y, 2, 56, theme.levels[3]), 'draw', delay + 230) : '';
      return rail + show([
        square(43, y - 6, 14, index === 0 ? theme.levels[4] : theme.levels[3], 3),
        label(hash, 77, y + 7, 19, theme.accent),
        label(message, 189, y + 7, 21),
        index === 0 ? label('(HEAD -> main)', 1213, y + 7, 18, theme.accent, end) : '',
        label(date, 1160, y + (index === 0 ? 34 : 7), 17, theme.secondary, end),
      ].join(''), 'fade', delay);
    }),
  ].join(''), { mobile: { height: mobileAboutY - 8, body: (label, theme) => mobileAbout(theme, label, mobileCommits) } });

const stackId = section('stack', full, 95 + Math.ceil(config.stack.length / 8) * 150,
  `Tech stack. ${config.stack.map(({ name }) => name).join(', ')}.`,
  (theme, label) => heading(theme, label, 'Tech stack') + config.stack.map(({ name, icon: logo }, index) => {
    const x = 49 + (index % 8) * 150;
    const y = 78 + Math.floor(index / 8) * 150;
    return show([
      box(x, y, 132, 132, theme.chip, 13, `stroke="${theme.border}"`),
      icon(logo, x + 45, y + 25, 42, theme.accent),
      label(name, x + 66, y + 105, 17, theme.text, center),
    ].join(''), 'flip', 130 + index * 72);
  }).join(''), {
    mobile: {
      height: 106 + Math.ceil(config.stack.length / 2) * 70,
      body: (label, theme) => mobileStack(theme, label, config.stack),
    },
  });

const stats = [
  ['Commits', data.stats.commits], ['PRs', data.stats.prs], ['Issues', data.stats.issues],
  ['Stars', data.stats.stars], ['Repos', data.stats.repos],
];

const statsId = section('stats', half, 374,
  `GitHub stats. ${stats.map(([name, value]) => `${name}: ${format.format(value)}`).join('. ')}. ${data.sample ? 'Sample data.' : ''}`,
  (theme, label) => {
    const ceiling = Math.max(1, ...stats.map(([, value]) => value));
    return [
      heading(theme, label, 'GitHub stats', 32),
      sample(theme, label, half),
      label('Commits, PRs and issues / last year', 32, 75, 15, theme.secondary),
      ...stats.map(([name, value], index) => {
        const x = 81 + index * 117;
        const base = 300;
        const count = value === 0 ? 0 : Math.max(1, Math.round(9 * Math.log1p(value) / Math.log1p(ceiling)));
        const guides = [];
        const blocks = [];
        for (let block = 0; block < 9; block += 1) {
          const y = base - block * 20;
          guides.push(box(x - 34, y, 68, 15, theme.levels[0], 3));
          if (block < count) {
            const shade = 2 + Math.min(2, Math.floor(block * 3 / count));
            blocks.push(show(box(x - 34, y, 68, 15, theme.levels[shade], 3), 'drop', 150 + block * 75 + index * 100));
          }
        }
        return guides.join('') + blocks.join('')
          + show(label(format.format(value), x, base - count * 20 + 7, 23, theme.text, center), 'fade', 490 + count * 76 + index * 100)
          + label(name, x, 347, 19, theme.secondary, center);
      }),
    ].join('');
  }, {
    displayWidth: 410,
    mobile: { height: 501, verticalGutter: 14, body: (label, theme) => mobileStats(theme, label, stats, data.sample, format) },
  });

const shares = languageShares(data.languages);
const languageCells = shares.flatMap(({ percent, color }) => Array(percent).fill(color));
const languagesId = section('languages', half, 374,
  `Public repository languages. ${shares.map(({ name, percent }) => `${name}: ${percent}%`).join('. ')}. ${data.sample ? 'Sample data.' : ''}`,
  (theme, label) => [
    heading(theme, label, 'Languages', 32),
    sample(theme, label, half),
    label('1 square = 1% of public repo code', 32, 75, 15, theme.secondary),
    ...Array.from({ length: 100 }, (_, index) => {
      const x = 33 + index % 10 * 25;
      const y = 103 + Math.floor(index / 10) * 25;
      return square(x, y, 21, theme.levels[0], 3) + (index < languageCells.length
        ? show(square(x, y, 21, languageColor(languageCells[index], theme.accent), 3), 'pop', 130 + index * 10)
        : '');
    }),
    ...(shares.length ? shares.map(({ name, color, percent }, index) => {
      const y = 124 + index * 36;
      return show(square(320, y - 13, 15, languageColor(color, theme.accent), 3)
        + label(name, 348, y, 18) + label(`${percent}%`, 597, y, 18, theme.secondary, end), 'fade', 310 + index * 140);
    }) : [label('No language data available', 320, 124, 15, theme.secondary)]),
  ].join(''), {
    displayWidth: 410,
    mobile: {
      height: 520, verticalGutter: 14,
      body: (label, theme) => mobileLanguages(theme, label, shares, languageCells, data.sample, languageColor),
    },
  });

const { calendar } = data;
const { current, longest } = streaks(calendar.weeks);
const streakOrder = new Map(longest.map((date, index) => [date, index]));
const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const monthName = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
const range = (dates) => dates.length ? `${shortDate.format(new Date(dates[0]))} - ${shortDate.format(new Date(dates.at(-1)))}` : 'No active days';

const streakId = section('streak', full, 324,
  `GitHub contribution calendar. ${format.format(calendar.totalContributions)} contributions. Current streak: ${current.length} days. Longest streak: ${longest.length} days, ${range(longest)}. ${data.sample ? 'Sample data.' : ''}`,
  (theme, label) => {
    let lastMonth;
    const squares = calendar.weeks.map(({ contributionDays }, column) => {
      const x = Math.round(51 + column * 15.5);
      const first = contributionDays[0];
      if (!first) return '';
      const month = first.date.slice(0, 7);
      const monthLabel = month === lastMonth || column > 51 ? ''
        : label(monthName.format(new Date(first.date)), x, 94, 15, theme.secondary);
      lastMonth = month;
      return monthLabel + contributionDays.map(({ date, weekday, contributionLevel }) => {
        const y = 109 + weekday * 20;
        const shade = Math.max(0, levels.indexOf(contributionLevel));
        const baseline = square(x, y, 13, theme.levels[0], 2);
        const active = shade ? show(square(x, y, 13, theme.levels[shade], 2), 'pop', column * 13 + weekday * 7) : '';
        const streak = streakOrder.has(date) ? show(
          box(x + .5, y + .5, 12, 12, theme.levels[4], 2, `stroke="${theme.accent}"`),
          'pop', 925 + Math.round(470 * streakOrder.get(date) / longest.length),
        ) : '';
        return baseline + active + streak;
      }).join('');
    }).join('');
    return [
      heading(theme, label, 'Contribution streak'),
      sample(theme, label, full),
      squares,
      label('Less', 662, 275, 15, theme.secondary),
      ...theme.levels.map((color, index) => square(715 + index * 17, 263, 13, color)),
      label('More', 805, 275, 15, theme.secondary),
      box(893, 78, 2, 197, theme.border),
      ...[
        ['Contributions', format.format(calendar.totalContributions), 'Last 12 months'],
        ['Current streak', `${current.length} days`, range(current)],
        ['Longest streak', `${longest.length} days`, range(longest)],
      ].map(([name, value, detail], index) => {
        const y = 102 + index * 68;
        return show(label(value, 922, y, 26, index === 2 ? theme.accent : theme.text)
          + label(name, 1243, y, 18, theme.text, end)
          + label(detail, 1243, y + 24, 15, theme.secondary, end), 'fade', 300 + index * 215);
      }),
    ].join('');
  }, {
    mobile: {
      height: 884,
      body: (label, theme) => mobileStreak(theme, label, {
        calendar, current, longest, streakOrder, levels, monthName, range, sample: data.sample, format,
      }),
    },
  });

const projectsId = section('projects', full, 83, 'Selected projects',
  (theme, label) => show(heading(theme, label, 'Selected projects'), 'fade', 125));

function wrap(value, size) {
  const lines = [''];
  for (const word of value.trim().split(/\s+/)) {
    const last = lines.length - 1;
    if (lines[last] && lines[last].length + word.length + 1 > size) lines.push(word);
    else lines[last] += `${lines[last] ? ' ' : ''}${word}`;
  }
  return lines;
}

const fallbackLanguages = { Go: '#00ADD8', Rust: '#DEA584', Swift: '#F05138', TypeScript: '#3178C6' };
const projectDescriptions = config.projects.map(({ description }) => wrap(description, 29));
const descriptionRows = Math.max(3, ...projectDescriptions.map((lines) => lines.length));
const projectLanguageY = 235 + (descriptionRows - 3) * 39;
const projectTagsY = projectLanguageY + 19;

const projectIds = config.projects.map((project, index) => {
  const projectIcon = new URL(project.url).hostname === 'github.com' ? 'Git' : 'Globe';
  const alt = `${project.name}. ${project.description} ${project.language}, ${project.tags.join(', ')}.`;
  return section(`project-card-${index + 1}`, half, projectTagsY + 66, alt, (theme, label) => {
    let tagX = 33;
    return [
      icon(projectIcon, 33, 34, 34, theme.accent),
      label(project.name, 81, 67, 40),
      label('->', 597, 65, 30, theme.secondary, end),
      show(label('->', 597, 65, 30, theme.accent, end), 'fade', 130 + index * 170),
      ...projectDescriptions[index].map((line, row) => label(line, 33, 115 + row * 39, 32, theme.secondary)),
      square(35, projectLanguageY - 19, 17, languageColor(fallbackLanguages[project.language], theme.accent), 3),
      label(project.language, 65, projectLanguageY, 29),
      ...project.tags.map((tag) => {
        const width = tag.length * 18 + 24;
        const chip = box(tagX, projectTagsY, width, 43, theme.chip, 7)
          + label(tag, tagX + 12, projectTagsY + 31, 29, theme.secondary);
        tagX += width + 8;
        return chip;
      }),
    ].join('');
  }, { url: project.url, displayWidth: 410, verticalGutter: 16 });
});

const linkIds = config.links.map((link, index) => section(`contact-button-${index + 1}`, small, 112, link.name,
  (theme, label) => [
    icon(link.icon, 18, 39, 34, theme.accent),
    label(link.name, 64, 67, 32),
    label('->', 282, 65, 26, theme.secondary, end),
    show(label('->', 282, 65, 26, theme.accent, end), 'fade', 130 + index * 170),
  ].join(''), { url: link.url, displayWidth: 144, verticalGutter: 14 }));

const footerId = section('footer', full, 135, 'git push origin main. Everything up-to-date.',
  (theme, label) => [
    heading(theme, label, 'git push origin main'),
    ...Array.from({ length: 43 }, (_, index) => {
      const x = 40 + index * 18;
      return square(x, 78, 13, theme.levels[0], 2) + show(
        square(x, 78, 13, theme.levels[Math.min(4, 2 + Math.floor(index / 15))], 2),
        'pop', 120 + index * 32,
      );
    }),
    show(label('Everything up-to-date', 1239, 91, 25, theme.text, end), 'fade', 1570),
  ].join(''), { mobile: { height: 183, body: (label, theme) => mobileFooter(theme, label) } });

function picture(id) {
  const { width, alt, url, displayWidth, mobile } = sections.find((entry) => entry.id === id);
  const imageWidth = displayWidth ?? (width === full ? '100%' : '49%');
  // GitHub overrides theme media queries when a user sets an explicit theme. Keep the width query independent.
  const mobileSource = mobile ? `  <source media="(max-width: 700px)" srcset="profile/cards/${id}-mobile.svg">\n` : '';
  const markup = `<picture>
${mobileSource}  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${id}-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${id}-light.svg">
  <img width="${imageWidth}" src="profile/cards/${id}-dark.svg" alt="${escape(alt)}">
</picture>`;
  // GitHub underlines whitespace between the tags inside a linked picture.
  return url ? `<a href="${escape(url)}">${markup.replace(/>\s+</g, '><')}</a>` : markup;
}

const rows = [
  [headerId], [aboutId], [stackId], [statsId, languagesId], [streakId], [projectsId],
  ...Array.from({ length: Math.ceil(projectIds.length / 2) }, (_, index) => projectIds.slice(index * 2, index * 2 + 2)),
  linkIds, [footerId],
];
const generated = await Promise.all(sections.flatMap(({ id, width, height, alt, body, verticalGutter, mobile }) => {
  const variants = Object.entries(themes).map(async ([themeName, theme]) => ({
    name: `${id}-${themeName}.svg`,
    svg: await card({ width, height, title: alt, theme, verticalGutter, body: (label) => body(theme, label, themeName) }),
  }));
  if (mobile) variants.push(card({ ...mobile, width: mobileWidth, title: alt })
    .then((svg) => ({ name: `${id}-mobile.svg`, svg })));
  return variants;
}));

await mkdir(cardsDir, { recursive: true });
await Promise.all(generated.map(({ name, svg }) => writeFile(new URL(name, cardsDir), svg)));
const names = new Set(generated.map(({ name }) => name));
for (const existing of await readdir(cardsDir)) {
  if (existing.endsWith('.svg') && !names.has(existing)) await unlink(new URL(existing, cardsDir));
}
await writeFile(new URL('README.md', root), [
  '<!-- Generated by profile/render.mjs. Edit profile/config.json to update this profile. -->',
  ...rows.map((row) => `<p align="center">\n${row.map(picture).join('\n')}\n</p>`),
].join('\n\n') + '\n');
console.log(`Rendered ${generated.length} SVGs with ${data.sample ? 'sample data' : 'GitHub data'}.`);
