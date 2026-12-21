import sharp from 'sharp';
import { box, show, square } from './svg.mjs';

const pixels = {
  A: '0E111F11111111', B: '1E111E1111111E', C: '0F10101010100F',
  D: '1E11111111111E', E: '1F101E1010101F', F: '1F101E10101010',
  G: '0F10101711110F', H: '1111111F111111', I: '1F04040404041F',
  J: '0702020202120C', K: '11121418141211', L: '1010101010101F',
  M: '111B1515111111', N: '11191915131311', O: '0E11111111110E',
  P: '1E11111E101010', Q: '0E11111115120D', R: '1E11111E141211',
  S: '0F10100E01011E', T: '1F040404040404', U: '1111111111110E',
  V: '11111111110A04', W: '11111115151B11', X: '11110A040A1111',
  Y: '11110A04040404', Z: '1F01020408101F', ' ': '00000000000000',
};

const side = 40;

export async function portrait(source) {
  const { data, info: { channels } } = await sharp(source)
    .autoOrient().resize(side, side, { fit: 'cover' }).flatten({ background: '#ffffff' })
    .greyscale().raw().toBuffer({ resolveWithObject: true });
  const luma = Array.from({ length: side ** 2 }, (_, index) => data[index * channels]);
  const border = luma.filter((_, index) => index < side || index >= side * (side - 1)
    || index % side === 0 || index % side === side - 1).sort((a, b) => a - b);
  const lightBackground = border[Math.floor(border.length / 2)] >= 128;
  const ink = luma.map((value) => lightBackground ? 255 - value : value);
  const empty = new Set();
  const pending = [];
  for (let offset = 0; offset < side; offset += 1) {
    pending.push(offset, (side - 1) * side + offset, offset * side, offset * side + side - 1);
  }
  const borderInk = lightBackground ? 255 - border[Math.floor(border.length / 4)] : border[Math.floor(border.length * .75)];
  const threshold = Math.min(105, Math.max(30, borderInk + 10));
  while (pending.length) {
    const index = pending.pop();
    if (empty.has(index) || ink[index] > threshold) continue;
    empty.add(index);
    if (index >= side) pending.push(index - side);
    if (index < side * (side - 1)) pending.push(index + side);
    if (index % side > 0) pending.push(index - 1);
    if (index % side < side - 1) pending.push(index + 1);
  }
  return { ink, empty };
}

function renderPortrait(theme, themeName, photo, originX, originY, step, reveal = true) {
  const { ink, empty } = photo;
  const inkColors = themeName === 'light' ? [...theme.portrait].reverse() : theme.portrait;
  return Array.from({ length: side }, (_, column) => {
    const background = [];
    const foreground = [];
    for (let row = 0; row < side; row += 1) {
      const index = row * side + column;
      const shade = Math.min(6, Math.floor(ink[index] * 7 / 256));
      const x = originX + column * step;
      const y = originY + row * step;
      background.push(square(x, y, step - 1, theme.levels[0], 1.4));
      if (!empty.has(index)) foreground.push(square(x, y, step - 1, inkColors[shade], 1.4));
    }
    const tiles = foreground.join('');
    return background.join('') + (reveal ? show(tiles, 'pop', 230 + column * 20) : tiles);
  }).join('');
}

function renderName(theme, name, originX, originY, step, columns, reveal = true) {
  const spelling = name.toUpperCase();
  if (!/^[A-Z ]{1,8}$/.test(spelling) || !spelling.trim()) {
    throw new Error('The header needs a name with up to eight A–Z letters or spaces.');
  }
  const match = new Set();
  for (const [offset, letter] of [...spelling].entries()) {
    const rows = pixels[letter].match(/../g).map((value) => parseInt(value, 16));
    for (const [row, bitmap] of rows.entries()) {
      for (let column = 0; column < 5; column += 1) {
        if (bitmap & (16 >> column)) match.add(`${offset * 6 + column + 2},${row + 2}`);
      }
    }
  }

  const size = Math.round(step * .75);
  return Array.from({ length: columns }, (_, column) => {
    const background = [];
    const noise = [];
    const letters = [];
    const shine = [];
    for (let row = 0; row < 11; row += 1) {
      const x = originX + column * step;
      const y = originY + row * step;
      const random = Math.sin((column + 11) * 5.824 + (row + 1) * 41.643) ** 6;
      background.push(square(x, y, size, theme.levels[0], 2));
      if (random > .2) {
        noise.push(square(x, y, size, theme.levels[random > .9 ? 2 : 1], 2));
      }
      if (match.has(`${column},${row}`)) {
        letters.push(square(x, y, size, theme.levels[row <= 5 ? 4 : 3], 2));
        shine.push(square(x, y, size, theme.shine, 2));
      }
    }
    const nameTiles = letters.join('');
    return background.join('') + show(noise.join(''), 'fade', column * 7)
      + (reveal ? show(nameTiles, 'pop', 510 + column * 22) : nameTiles)
      + show(shine.join(''), 'shine', column * 35);
  }).join('');
}

export function header(theme, themeName, config, photo, label) {
  return [
    box(40, 42, 337, 337, 'none', 16, `stroke="${theme.border}" stroke-width="2"`),
    renderPortrait(theme, themeName, photo, 49, 51, 8),
    box(401, 50, 2, 320, theme.border),
    label(`~/${config.username}  /  profile`, 424, 71, 21, theme.secondary),
    renderName(theme, config.name, 424, 102, 16, 50),
    show(label(config.role, 424, 325, 36), 'fade', 1000),
    show(label(config.location, 424, 360, 22, theme.secondary), 'fade', 1130),
  ].join('');
}

export function mobileHeader(theme, themeName, config, photo, label) {
  const columns = config.name.length * 6 + 2;
  const step = Math.min(8, Math.floor(322 / columns));
  const roleSize = Math.min(36, Math.floor(560 / (config.role.length * .6)));
  return [
    box(28, 27, 216, 216, 'none', 16, `stroke="${theme.border}" stroke-width="2"`),
    renderPortrait(theme, themeName, photo, 36, 35, 5, false),
    label(`@${config.username}`, 266, 61, 31, theme.accent),
    renderName(theme, config.name, 266, 79, step, columns, false),
    label(config.location, 266, 211, 28, theme.secondary),
    box(30, 265, 570, 2, theme.border),
    label(config.role, 315, 322, roleSize, theme.text, 'text-anchor="middle"'),
  ].join('');
}
