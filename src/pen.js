// Everything a diagram draws goes through here, so one pen can draw it clean or by hand.
// A shape is a list of steps: M move, L line, C curve, Z close.

export function escape(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

export const widthOf = (text, look, size = 14) => Math.ceil(String(text).length * size * look.wide);

const round = (n) => Math.round(n * 10) / 10;
const clean = (steps) => steps.map(([letter, ...points]) => letter + points.map(round).join(' ')).join(' ');

// A small random generator seeded by the shape itself: the same shape always wobbles the same way,
// so typing in one box never makes the rest of the drawing shiver.
function wobble(seed) {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return (size) => {
    state = Math.imul(state ^ (state >>> 15), 2246822507) + 0x6d2b79f5 | 0;
    return (((state ^ (state >>> 13)) >>> 0) / 4294967296 - 0.5) * 2 * size;
  };
}

// Redraw a shape the way a hand would: ends that miss a little and sides that bow.
function byHand(steps, off) {
  const out = [];
  let at;
  let first;
  const line = (x, y) => {
    const length = Math.hypot(x - at[0], y - at[1]);
    const bow = Math.min(2.6, length * 0.02);
    const end = Math.min(1.4, length * 0.06);
    out.push(['Q', (at[0] + x) / 2 + off(bow), (at[1] + y) / 2 + off(bow), x + off(end), y + off(end)]);
    at = [x, y];
  };
  for (const [letter, ...p] of steps) {
    if (letter === 'M') { first = at = p; out.push(['M', p[0] + off(0.8), p[1] + off(0.8)]); }
    if (letter === 'L') line(...p);
    if (letter === 'Z') line(...first);
    if (letter === 'C') { out.push(['C', p[0] + off(2), p[1] + off(2), p[2] + off(2), p[3] + off(2), p[4] + off(0.8), p[5] + off(0.8)]); at = p.slice(4); }
  }
  return out;
}

export function draw(steps, look, { stroke = 'none', fill = 'none', width = look.weight, dash, name } = {}) {
  let d = clean(steps);
  if (look.rough && stroke !== 'none') {
    const off = wobble(d);
    const passes = dash ? 1 : 2; // two passes, like going over a line again; dashes would just blur together
    const strokes = Array.from({ length: passes }, () => clean(byHand(steps, off))).join(' ');
    if (fill === 'none') d = strokes;
    else return `<path d="${d}" fill="${fill}"/>${draw(steps, look, { stroke, width, dash, name })}`;
  }
  const attrs = [name && `class="${name}"`, `d="${d}"`, `fill="${fill}"`, stroke !== 'none' && `stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`, dash && `stroke-dasharray="${width * 3} ${width * 3}"`];
  return `<path ${attrs.filter(Boolean).join(' ')}/>`;
}

export function box(x, y, w, h, r = 0) {
  if (!r) return [['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['Z']];
  const k = r * 0.45;
  return [
    ['M', x + r, y], ['L', x + w - r, y], ['C', x + w - k, y, x + w, y + k, x + w, y + r],
    ['L', x + w, y + h - r], ['C', x + w, y + h - k, x + w - k, y + h, x + w - r, y + h],
    ['L', x + r, y + h], ['C', x + k, y + h, x, y + h - k, x, y + h - r],
    ['L', x, y + r], ['C', x, y + k, x + k, y, x + r, y], ['Z'],
  ];
}

export function oval(cx, cy, rx, ry = rx) {
  const [kx, ky] = [rx * 0.552, ry * 0.552];
  return [
    ['M', cx + rx, cy], ['C', cx + rx, cy + ky, cx + kx, cy + ry, cx, cy + ry], ['C', cx - kx, cy + ry, cx - rx, cy + ky, cx - rx, cy],
    ['C', cx - rx, cy - ky, cx - kx, cy - ry, cx, cy - ry], ['C', cx + kx, cy - ry, cx + rx, cy - ky, cx + rx, cy],
  ];
}

// Slanted pencil lines that fill a box.
export function shade(x, y, w, h, colour, look) {
  const steps = [];
  for (let t = 5; t < w + h; t += 6) {
    steps.push(['M', x + Math.min(t, w), y + Math.max(0, t - w)], ['L', x + Math.max(0, t - h), y + Math.min(t, h)]);
  }
  return draw(steps, look, { stroke: colour, width: 1.8 });
}

// `halo` puts a patch of paper behind the letters, so a line never runs through them.
export function text(x, y, value, look, { size = 14, weight, anchor, fill, halo, extra } = {}) {
  const attrs = [
    `x="${round(x)}" y="${round(y)}" font-size="${size}"`, weight && `font-weight="${weight}"`, anchor && `text-anchor="${anchor}"`, fill && `fill="${fill}"`,
    extra,
  ];
  const wide = widthOf(value, look, size) + 8;
  const patch = halo && value !== '' ? `<rect x="${round(anchor === 'middle' ? x - wide / 2 : x - 4)}" y="${round(y - size * 0.95)}" width="${wide}" height="${round(size * 1.3)}" fill="${look.paper}"/>` : '';
  return `${patch}<text ${attrs.filter(Boolean).join(' ')}>${escape(value)}</text>`;
}

// Small pictures on a 16 by 16 grid, one for each kind of thing.
const ICONS = {
  table: [...box(1, 2, 14, 12), ['M', 1, 6.5], ['L', 15, 6.5], ['M', 6, 6.5], ['L', 6, 14]],
  belongs: [...box(1, 1, 8, 6), ...box(7, 9, 8, 6), ['M', 4, 7], ['L', 4, 12], ['L', 7, 12]],
  joins: [...oval(3.5, 8, 2.5), ...oval(12.5, 8, 2.5), ['M', 6, 8], ['L', 10, 8]],
  class: [['M', 8, 1], ['L', 14.5, 4.5], ['L', 14.5, 11.5], ['L', 8, 15], ['L', 1.5, 11.5], ['L', 1.5, 4.5], ['Z'], ['M', 1.5, 4.5], ['L', 8, 8], ['L', 14.5, 4.5], ['M', 8, 8], ['L', 8, 15]],
  interface: [...oval(11, 8, 4), ['M', 1, 8], ['L', 7, 8]],
  abstract: [['M', 8, 1.5], ['L', 14.5, 14], ['L', 1.5, 14], ['Z']],
  person: [...oval(8, 4.5, 3), ['M', 2, 15], ['C', 2, 7.5, 14, 7.5, 14, 15]],
  system: [...box(1.5, 2, 13, 5), ...box(1.5, 9, 13, 5), ['M', 4.5, 4.5], ['L', 5, 4.5], ['M', 4.5, 11.5], ['L', 5, 11.5]],
};
export function icon(name, x, y, colour, look) {
  const steps = ICONS[name].map(([letter, ...p]) => [letter, ...p.map((n, i) => n + (i % 2 ? y : x))]);
  return draw(steps, look, { stroke: colour, width: 1.6 });
}

const TILE = 26;
export const HEAD = 48;
export const headWidth = (title, look) => 12 + TILE + 10 + widthOf(title, look, 17) + 16;

// A thing in the diagram: a coloured tile that says what kind it is, a big name, and room for rows underneath.
export function card({ x, y, width, height }, { title, role, picture, slanted, above }, look) {
  const { edge, fill, on } = look.roles[role];
  const open = height > HEAD;
  const out = [draw(box(x, y, width, height, look.radius), look, { fill })];
  if (look.look === 'bold') out.push(draw(box(x, y, width, 6, look.radius), look, { fill: edge }));
  if (look.rough) out.push(shade(x + 2, y + 2, width - 4, HEAD - 4, look.roles[role].shade, look));
  const [tx, ty] = [x + 12, y + 13];
  out.push(look.rough ? draw(box(tx, ty, TILE, TILE), look, { fill: '#ffffff', stroke: edge }) : draw(box(tx, ty, TILE, TILE, 5), look, { fill: edge }));
  out.push(icon(picture, tx + 5, ty + 5, on, look));
  if (above) out.push(text(tx + TILE + 10, y + 20, above, look, { size: 12, fill: look.soft }));
  out.push(text(tx + TILE + 10, y + (above ? 38 : 32), title, look, { size: 17, weight: 700, extra: slanted ? 'font-style="italic"' : '' }));
  if (open) out.push(draw([['M', x, y + HEAD], ['L', x + width, y + HEAD]], look, { stroke: edge, width: 1.2 }));
  out.push(draw(box(x, y, width, height, look.radius), look, { stroke: edge, name: 'outline' }));
  return out.join('');
}

// The heads a line can end in. `at` is the point it touches and `out` the direction it leaves in.
export function head(kind, { at: [x, y], out: [ux, uy] }, look, colour = look.line) {
  const p = (along, across) => [x + ux * along - uy * across, y + uy * along + ux * across];
  const wing = ['M', ...p(13, -6.5)];
  if (kind === 'open') return draw([wing, ['L', ...p(1, 0)], ['L', ...p(13, 6.5)]], look, { stroke: colour });
  if (kind === 'filled') return draw([wing, ['L', ...p(1, 0)], ['L', ...p(13, 6.5)], ['Z']], look, { stroke: colour, fill: colour, width: 1 });
  if (kind === 'hollow') return draw([['M', ...p(17, -9)], ['L', ...p(1, 0)], ['L', ...p(17, 9)], ['Z']], look, { stroke: colour, fill: look.paper });
  const diamond = [['M', ...p(1, 0)], ['L', ...p(11, -7)], ['L', ...p(21, 0)], ['L', ...p(11, 7)], ['Z']];
  return draw(diamond, look, { stroke: colour, fill: kind === 'diamond' ? colour : look.paper });
}

const TOP = 66;
// The sheet: title, what the colours mean, and the drawing under them.
export function sheet({ width, height }, { title, fallback, meanings }, body, look) {
  const name = title || fallback;
  const keys = meanings.length > 1 ? meanings : [];
  const keyWidth = keys.reduce((sum, [, label]) => sum + 24 + widthOf(label, look, 13) + 18, 0);
  const full = Math.ceil(Math.max(width, widthOf(name, look, 26) + 64, keyWidth + 64));
  const out = [text(32, 46, name, look, { size: 26, weight: 700 })];
  let x = 32;
  for (const [role, label] of keys) {
    const { edge, fill } = look.roles[role];
    out.push(draw(box(x, 62, 14, 14, look.rough ? 0 : 3), look, { stroke: edge, fill: look.rough ? fill : edge }));
    if (look.rough) out.push(shade(x + 1, 63, 12, 12, edge, look));
    out.push(text(x + 22, 74, label, look, { size: 13, fill: look.soft }));
    x += 24 + widthOf(label, look, 13) + 18;
  }
  const top = keys.length ? TOP + 34 : TOP;
  const tall = Math.ceil(top + height);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${full}" height="${tall}" viewBox="0 0 ${full} ${tall}" role="img" aria-label="${escape(name)}" font-family="${look.font}" fill="${look.ink}">
<title>${escape(name)}</title>
<rect class="paper" width="100%" height="100%" fill="${look.paper}"/>
${out.join('')}
<g transform="translate(${round((full - width) / 2)} ${top})">${body}</g>
</svg>`;
}
