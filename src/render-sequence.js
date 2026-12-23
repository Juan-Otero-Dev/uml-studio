// Draw a parsed sequence diagram: a card per participant, a lifeline under each, and one numbered row per message.
import { HEAD, box, card, draw, escape, head, headWidth, oval, sheet, text, widthOf } from './pen.js';

const MARGIN = 32;
const ROW = 54;
const GAP = 56;
const LOOP = 44;
const DOT = 11;

export function renderSequence(diagram, look) {
  const { participants, steps } = diagram;
  const index = new Map(participants.map((p, i) => [p.id, i]));
  const wide = participants.map((p) => headWidth(p.label, look));
  const room = (step) => widthOf(step.text, look) + DOT * 2 + 44;

  // Space neighbours far enough apart for their cards and for the widest label sent between them.
  const needed = participants.slice(1).map((_, i) => (wide[i] + wide[i + 1]) / 2 + GAP);
  const messages = steps.filter((s) => s.type === 'message').map((s) => ({ s, ends: [index.get(s.from), index.get(s.to)].sort((x, y) => x - y) }));
  for (const { s, ends: [a, b] } of messages) {
    // a message to yourself loops out to the right, so it needs room before the next participant
    if (a === b && a < needed.length) needed[a] = Math.max(needed[a], LOOP + room(s));
    if (b === a + 1) needed[a] = Math.max(needed[a], room(s));
  }
  // a label that spans several participants spreads any missing room evenly over the gaps it crosses
  for (const { s, ends: [a, b] } of messages) {
    if (b - a < 2) continue;
    const short = room(s) - needed.slice(a, b).reduce((sum, gap) => sum + gap, 0);
    if (short > 0) for (let gap = a; gap < b; gap++) needed[gap] += short / (b - a);
  }
  const centres = [MARGIN + wide[0] / 2];
  needed.forEach((space) => centres.push(centres.at(-1) + space));
  const overhang = Math.max(0, ...messages.filter(({ ends: [a] }) => a === participants.length - 1).map(({ s }) => LOOP + room(s) - wide.at(-1) / 2));
  const width = centres.at(-1) + wide.at(-1) / 2 + overhang + MARGIN;

  const top = MARGIN - 8;
  const tall = (step) => (step.from === step.to && step.type === 'message' ? ROW + 14 : ROW);
  const bottom = top + HEAD + 26 + steps.reduce((sum, step) => sum + tall(step), 0);

  const parts = participants.map((p, i) => draw([['M', centres[i], top + HEAD], ['L', centres[i], bottom]], look, { stroke: look.roles[roleOf(p)].edge, width: 1.8, dash: true }));
  let y = top + HEAD + 26;
  let number = 0;
  for (const step of steps) {
    if (step.type === 'message') parts.push(message(step, ++number, centres[index.get(step.from)], centres[index.get(step.to)], y, look));
    else parts.push(note(step, step.over.map((id) => centres[index.get(id)]), y, look));
    y += tall(step);
  }
  participants.forEach((p, i) => {
    const place = { x: centres[i] - wide[i] / 2, y: top, width: wide[i], height: HEAD };
    parts.push(`<g class="participant" data-name="${escape(p.id)}" data-line="${p.line}">${card(place, { title: p.label, role: roleOf(p), picture: p.kind === 'actor' ? 'person' : 'system' }, look)}</g>`);
  });
  const kinds = new Set(participants.map(roleOf));
  const meanings = [['main', 'Person'], ['part', 'System']].filter(([role]) => kinds.has(role));
  return sheet({ width, height: bottom + MARGIN - 8 }, { title: diagram.title, fallback: 'Sequence diagram', meanings }, parts.join('\n'), look);
}

const roleOf = (p) => (p.kind === 'actor' ? 'main' : 'part');
const link = (from, to, line) => `data-from="${escape(from)}" data-to="${escape(to)}" data-line="${line}"`;

// The number sits where the message starts, so the order reads straight down the page.
function message(step, number, from, to, y, look) {
  const start = y + 26;
  const loops = from === to;
  const way = Math.sign(to - from) || 1;
  const steps = loops ? [['M', from, start], ['L', from + LOOP, start], ['L', from + LOOP, start + 24], ['L', from, start + 24]] : [['M', from, start], ['L', to, start]];
  const colour = look.roles.main.edge;
  return [
    `<g class="message" ${link(step.from, step.to, step.line)}>`, draw(steps, look, { stroke: look.line, dash: step.reply, name: 'wire' }),
    head(step.reply ? 'open' : 'filled', loops ? { at: [to, start + 24], out: [1, 0] } : { at: [to, start], out: [-way, 0] }, look),
    draw(oval(from, start, DOT), look, { stroke: colour, fill: look.rough ? look.paper : colour }),
    text(from, start + 4.5, number, look, { size: 12, weight: 700, anchor: 'middle', fill: look.rough ? colour : look.roles.main.on }),
    loops ? text(from + LOOP + 10, start + 17, step.text, look, { weight: 600, halo: true }) : text((from + to) / 2 + way * 5, start - 9, step.text, look, { weight: 600, anchor: 'middle', halo: true }),
    '</g>',
  ].join('');
}

function note(step, xs, y, look) {
  const wide = Math.max(widthOf(step.text, look) + 32, xs.length > 1 ? Math.abs(xs[1] - xs[0]) + 60 : 0);
  const middle = xs.reduce((a, b) => a + b) / xs.length;
  return `<g class="note" ${link(step.over[0], step.over.at(-1), step.line)}>${draw(box(middle - wide / 2, y + 6, wide, 36, look.radius), look, { stroke: look.note.edge, fill: look.note.fill, name: 'outline' })}${text(middle, y + 29, step.text, look, { weight: 600, anchor: 'middle' })}</g>`;
}
