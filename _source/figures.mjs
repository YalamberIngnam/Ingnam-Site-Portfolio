/* The drawings. One dot is one unit of the data wherever a figure shows numbers. */
const CYAN = '#0088b0', MAGENTA = '#d6006c', YELLOW = '#edbb00', INK = '#201e1d';

const svg = (w, h, label, body) =>
  `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;

/* 100 dots, the first `hits` of them printed large in magenta */
const hundred = (hits, label) => {
  let out = '';
  for (let i = 0; i < 100; i++) {
    const col = Math.floor(i / 5), row = i % 5, hit = i < hits;
    out += `<circle cx="${12 + col * 24}" cy="${14 + row * 24}" r="${hit ? 11 : 6}" fill="${hit ? MAGENTA : CYAN}"/>`;
  }
  return svg(480, 124, label, out);
};

/* out of five, with the last dot part filled */
const stars = (value, y, color) => {
  let out = '';
  for (let i = 0; i < 5; i++) {
    const part = Math.max(0, Math.min(1, value - i)), cx = 24 + i * 54, id = `s${y}-${i}`;
    out += `<circle cx="${cx}" cy="${y}" r="21" fill="none" stroke="${color}" stroke-width="1.5"/>`;
    if (part > 0) out += `<clipPath id="${id}"><rect x="${cx - 22}" y="${y - 22}" width="${44 * part}" height="44"/></clipPath><circle cx="${cx}" cy="${y}" r="21" fill="${color}" clip-path="url(#${id})"/>`;
  }
  return out;
};

/* a head and shoulders filled with a dot screen */
const person = (x, color, id, r) => `
  <pattern id="${id}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(${r})"><circle cx="3.5" cy="3.5" r="2.7" fill="${color}"/></pattern>
  <g fill="url(#${id})"><ellipse cx="${x}" cy="44" rx="16" ry="20"/><path d="M${x - 37} 124c0-32 10-47 27-51h20c17 4 27 19 27 51z"/></g>`;
const box = (x, color, w) => `<g fill="none" stroke="${color}" stroke-width="${w}"><path d="M${x - 46} 26V10h16M${x + 30} 10h16v16M${x + 46} 108v16h-16M${x - 30} 124h-16v-16"/></g>`;

const phone = (x, inner) => `<rect x="${x}" y="2" width="84" height="150" rx="11" fill="none" stroke="${INK}" stroke-width="1.6"/><path d="M${x + 33} 11h18" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>${inner}`;
const bar = (x, y, w, c = INK, h = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;

const bin = (x, level, color, id) => {
  const top = 134 - 96 * level;
  return `<pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><circle cx="4" cy="4" r="3.4" fill="${color}"/></pattern>
  <clipPath id="${id}c"><path d="M${x + 5} 36h70l-7 98h-56z"/></clipPath>
  <rect x="${x}" y="${top}" width="84" height="${134 - top}" fill="url(#${id})" clip-path="url(#${id}c)"/>
  <path d="M${x + 5} 36h70l-7 98h-56zM${x - 2} 27h84v9h-84zM${x + 28} 27v-8h24v8" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
};

export const figures = {
  heart: {
    art: hundred(15, '100 dots standing for patients, 15 of them large and magenta'),
    caption: 'In every 100 patients, 15 developed heart disease within ten years.',
  },
  hotel: {
    art: hundred(37, '100 dots standing for bookings, 37 of them large and magenta'),
    caption: 'In every 100 bookings, 37 were cancelled.',
  },
  olist: {
    art: svg(480, 124, 'Average rating out of five: 4.29 for orders on time, 2.27 for late orders',
      `${stars(4.29, 28, CYAN)}${stars(2.27, 94, MAGENTA)}<g fill="${INK}" font-size="22"><text x="286" y="35">4.29 on time</text><text x="286" y="101">2.27 late</text></g>`),
    caption: 'Average review, out of five.',
  },
  campus: {
    art: svg(456, 134, 'Four people on camera, each in a frame. Three are recognised and the fourth is unknown.',
      [47, 167, 287].map((x, i) => person(x, CYAN, `p${i}`, 15) + box(x, INK, 1.6)).join('') + person(407, MAGENTA, 'p3', 40) + box(407, MAGENTA, 4)),
    caption: 'Three people the system knows, and one it passes to a person to check.',
  },
  canteen: {
    art: svg(288, 154, 'Two phones: a menu with a cart button, and a queue of orders at different stages',
      phone(2, [0, 1, 2, 3].map((i) => `<circle cx="19" cy="${35 + i * 24}" r="8" fill="${i === 1 ? YELLOW : CYAN}"/>${bar(33, 31 + i * 24, 40)}${bar(33, 38 + i * 24, 24, '#8a8584', 2)}`).join('') + `<rect x="12" y="126" width="64" height="16" fill="${MAGENTA}"/>`) +
      `<path d="M102 77h82m-9-7 9 7-9 7" fill="none" stroke="${INK}" stroke-width="1.6"/><g fill="${INK}" font-size="17" text-anchor="middle"><text x="143" y="66">order</text></g>` +
      phone(200, [56, 40, 24, 8].map((w, i) => `${bar(212, 26 + i * 30, 34)}${bar(212, 36 + i * 30, 60, '#cfcaca', 9)}${bar(212, 36 + i * 30, w, i === 0 ? CYAN : i === 3 ? MAGENTA : CYAN, 9)}`).join(''))),
    caption: 'One app places the order. The other moves it through the canteen.',
  },
  waste: {
    art: svg(366, 142, 'Three bins, the last one nearly full', bin(4, 0.25, CYAN, 'b0') + bin(142, 0.55, CYAN, 'b1') + bin(280, 0.94, MAGENTA, 'b2')),
    caption: 'The fullest bin is the one worth a trip.',
  },
};

/* the dotted edge where one ink runs into the paper */
export const edge = (color) => {
  const w = 14, rows = 15;
  let out = '';
  for (let r = 0; r < rows; r++) {
    const rad = 0.5 + 7.1 * Math.pow((r + 1) / rows, 1.15), y = 4 + r * 7;
    for (const cx of r % 2 ? [7] : [0, 14]) out += `<circle cx="${cx}" cy="${y}" r="${rad.toFixed(2)}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${rows * 7}" viewBox="0 0 ${w} ${rows * 7}" fill="${color}">${out}</svg>`;
};

export const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#f3f2f2"/><g style="mix-blend-mode:multiply" fill="none" stroke-width="7"><ellipse cx="29" cy="24" rx="22" ry="12" stroke="${CYAN}" style="mix-blend-mode:multiply"/><ellipse cx="35" cy="33" rx="22" ry="12" stroke="${YELLOW}" style="mix-blend-mode:multiply"/><ellipse cx="31" cy="42" rx="22" ry="12" stroke="${MAGENTA}" style="mix-blend-mode:multiply"/></g></svg>`;
