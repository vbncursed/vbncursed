import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { siApachekafka, siClickhouse, siDocker, siGit, siGithub, siGo, siGrafana, siKubernetes,
  siLinux, siRust, siPostgresql, siPrometheus, siPython, siReact, siRedis, siSwift,
  siTelegram, siTypescript } from 'simple-icons';
import subsetFont from 'subset-font';

const require = createRequire(import.meta.url);
const typeface = await readFile(require.resolve('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2'));
const icons = new Map([
  siApachekafka, siClickhouse, siDocker, siGit, siGithub, siGo, siGrafana, siKubernetes, siLinux,
  siRust, siPostgresql, siPrometheus, siPython, siReact, siRedis, siSwift, siTelegram, siTypescript,
].map((entry) => [entry.slug, entry.path]));

export const themes = {
  light: {
    card: '#FBF3EC', border: '#EAD3CC', text: '#1E0B0C', secondary: '#7A5E5A',
    levels: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
    portrait: ['#52090C', '#7D0C12', '#9A0B10', '#C01A20', '#E75A51', '#EB8C80', '#F7C6BF'],
    accent: '#9A0B10', chip: '#F1E2DD', shine: '#FBF3EC',
  },
  dark: {
    card: '#140A0B', border: '#2E1A1C', text: '#FBF3EC', secondary: '#A98F8B',
    levels: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
    portrait: ['#331013', '#5A171A', '#891D23', '#B72328', '#DE3438', '#FF6568', '#FFC0B6'],
    accent: '#FF797B', chip: '#24100F', shine: '#FFDCD4',
  },
};

export function escape(value) {
  return String(value).replace(/[&<>"']/g, (character) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[character]);
}

export function box(x, y, width, height, fill, radius = 0, extra = '') {
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${fill}" ${extra}/>`;
}

export function square(x, y, size, fill, radius = 2) {
  return box(x, y, size, size, fill, radius);
}

export function show(markup, type, delay = 0) {
  return `<g class="motion ${type}" style="animation-delay:${Math.round(delay)}ms">${markup}</g>`;
}

export function icon(name, x, y, size, color) {
  const path = icons.get(String(name).toLowerCase());
  const artwork = path ? `<path fill="${color}" d="${path}"/>` : `<path fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="${({
    Mail: 'M3 5h18v14H3z M3 6l9 7 9-7',
    Globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M3 12h18 M12 3c5 5 5 13 0 18 M12 3c-5 5-5 13 0 18',
    Grpc: 'M7 5H3v14h4 M17 5h4v14h-4 M7 12h10 M10 9l-3 3 3 3 M14 9l3 3-3 3',
  })[name] ?? 'M8 6l-6 6 6 6 M16 6l6 6-6 6 M14 4l-4 16'}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${size / 24})">${artwork}</g>`;
}

const animation = `
.motion{transform-box:fill-box;transform-origin:center;animation:12s both infinite}
.pop{animation-name:pop}.drop{animation-name:drop}.flip{animation-name:flip}.draw{animation-name:draw;transform-origin:top}
.fade{animation-name:fade}.shine{opacity:0;animation-name:shine}
@keyframes pop{0%,2%{opacity:0;transform:scale(.35)}9%,91%{opacity:1;transform:scale(1)}98%,100%{opacity:0;transform:scale(.35)}}
@keyframes drop{0%,2%{opacity:0;transform:translateY(-15px)}9%,91%{opacity:1;transform:translateY(0)}98%,100%{opacity:0;transform:translateY(-8px)}}
@keyframes flip{0%,2%{opacity:0;transform:scaleX(.05)}10%,91%{opacity:1;transform:scaleX(1)}98%,100%{opacity:0;transform:scaleX(.05)}}
@keyframes draw{0%,2%{transform:scaleY(0)}10%,91%{transform:scaleY(1)}98%,100%{transform:scaleY(0)}}
@keyframes fade{0%,2%{opacity:0}9%,91%{opacity:1}98%,100%{opacity:0}}
@keyframes shine{0%,19%,45%,100%{opacity:0}28%{opacity:.62}}
@media(prefers-reduced-motion:reduce){.motion{animation:none!important}}
`;

const paletteStyles = `.palette-light{display:none}
@media(prefers-color-scheme:light){.palette-dark{display:none}.palette-light{display:inline}}\n`;

export async function card({ width, height, title, theme, body, verticalGutter = 0 }) {
  const characters = new Set([' ']);
  const labelFor = (palette) => (value, x, y, size, fill = palette.text, attributes = '') => {
    for (const character of String(value)) characters.add(character);
    return `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${attributes}>${escape(value)}</text>`;
  };
  const backdrop = (palette) => box(1, 1, width - 2, height - 2, palette.card, 24,
    `stroke="${palette.border}" stroke-width="2"`);
  const content = theme
    ? `${backdrop(theme)}\n${body(labelFor(theme))}`
    : Object.entries(themes).map(([name, palette]) =>
      `<g class="palette-${name}">${backdrop(palette)}${body(labelFor(palette), palette, name)}</g>`).join('\n');
  const font = await subsetFont(typeface, [...characters].join(''), { targetFormat: 'woff2' });

  const imageHeight = height + verticalGutter;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${imageHeight}" viewBox="0 ${-verticalGutter / 2} ${width} ${imageHeight}" role="img">
<title>${escape(title)}</title>
<style>
@font-face{font-family:JetBrains;src:url(data:font/woff2;base64,${font.toString('base64')}) format('woff2')}
text{font-family:JetBrains,monospace}
${animation}${theme ? '' : paletteStyles}
</style>
${content}
</svg>
`;
}
