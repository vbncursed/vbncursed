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

export function header(theme, themeName, config, photo, label) {
  const { ink, empty } = photo;
  const inkColors = themeName === 'light' ? [...theme.portrait].reverse() : theme.portrait;
  const mosaic = Array.from({ length: side }, (_, column) => {
    const background = [];
    const foreground = [];
    for (let row = 0; row < side; row += 1) {
      const index = row * side + column;
      const shade = Math.min(6, Math.floor(ink[index] * 7 / 256));
      const x = 49 + column * 8;
      const y = 51 + row * 8;
      background.push(square(x, y, 7, theme.levels[0], 1.4));
      if (!empty.has(index)) foreground.push(square(x, y, 7, inkColors[shade], 1.4));
    }
    return background.join('') + show(foreground.join(''), 'pop', 230 + column * 20);
  }).join('');

  const spelling = config.name.toUpperCase();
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

  const name = Array.from({ length: 50 }, (_, column) => {
    const background = [];
    const noise = [];
    const letters = [];
    const shine = [];
    for (let row = 0; row < 11; row += 1) {
      const x = 424 + column * 16;
      const y = 102 + row * 16;
      const random = Math.sin((column + 11) * 5.824 + (row + 1) * 41.643) ** 6;
      background.push(square(x, y, 12, theme.levels[0], 2));
      if (random > .2) {
        noise.push(square(x, y, 12, theme.levels[random > .9 ? 2 : 1], 2));
      }
      if (match.has(`${column},${row}`)) {
        letters.push(square(x, y, 12, theme.levels[row <= 5 ? 4 : 3], 2));
        shine.push(square(x, y, 12, theme.shine, 2));
      }
    }
    return background.join('') + show(noise.join(''), 'fade', column * 7)
      + show(letters.join(''), 'pop', 510 + column * 22) + show(shine.join(''), 'shine', column * 35);
  }).join('');

  return [
    box(40, 42, 337, 337, 'none', 16, `stroke="${theme.border}" stroke-width="2"`),
    mosaic,
    box(401, 50, 2, 320, theme.border),
    label(`~/${config.username}  /  profile`, 424, 71, 21, theme.secondary),
    name,
    show(label(config.role, 424, 325, 36), 'fade', 1000),
    show(label(config.location, 424, 360, 22, theme.secondary), 'fade', 1130),
  ].join('');
}
