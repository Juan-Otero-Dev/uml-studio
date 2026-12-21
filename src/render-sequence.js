// Draw a parsed sequence diagram as SVG: a header box per participant, a dashed lifeline under each,
// one row per message or note, and the boxes repeated at the bottom so long diagrams stay readable.
import { escape, svg, text, textWidth } from './svg.js';

const MARGIN = 24;
const BOX_HEIGHT = 36;
const ROW = 40;
const GAP = 40;
const SELF_LOOP = 36;

export function renderSequence(diagram) {
  const { participants, steps } = diagram;
  const index = new Map(participants.map((p, i) => [p.id, i]));
  const boxWidth = participants.map((p) => Math.max(textWidth(p.label) + 28, 90));

  // Space neighbours far enough apart for their boxes and for the widest label sent between them.
  const needed = participants.slice(1).map((_, i) => (boxWidth[i] + boxWidth[i + 1]) / 2 + GAP);
  for (const step of steps) {
    if (step.type !== 'message') continue;
    const [a, b] = [index.get(step.from), index.get(step.to)].sort((x, y) => x - y);
    if (a === b) {
      // a message to yourself loops out to the right, so it needs room before the next participant
      if (a < needed.length) needed[a] = Math.max(needed[a], SELF_LOOP + textWidth(step.text) + 24);
    } else if (b === a + 1) {
      needed[a] = Math.max(needed[a], textWidth(step.text) + 32);
    }
  }
  // a label that spans several participants spreads any missing room evenly over the gaps it crosses
  for (const step of steps) {
    if (step.type !== 'message') continue;
    const [a, b] = [index.get(step.from), index.get(step.to)].sort((x, y) => x - y);
    if (b - a < 2) continue;
    const span = needed.slice(a, b).reduce((sum, gap) => sum + gap, 0);
    const short = textWidth(step.text) + 32 - span;
    if (short > 0) for (let gap = a; gap < b; gap++) needed[gap] += short / (b - a);
  }
  const centers = [MARGIN + boxWidth[0] / 2];
  needed.forEach((space) => centers.push(centers.at(-1) + space));

  const lastSelf = steps.filter((s) => s.type === 'message' && s.from === s.to && index.get(s.from) === participants.length - 1);
  const rightOverhang = Math.max(0, ...lastSelf.map((s) => SELF_LOOP + textWidth(s.text) + 12 - boxWidth.at(-1) / 2));
  const width = Math.ceil(centers.at(-1) + boxWidth.at(-1) / 2 + rightOverhang + MARGIN);

  const top = diagram.title ? MARGIN + 32 : MARGIN;
  const rowsTop = top + BOX_HEIGHT + 24;
  const rowHeight = (step) => (step.type === 'note' || step.from === step.to ? ROW + 8 : ROW);
  const rowsHeight = steps.reduce((sum, step) => sum + rowHeight(step), 0);
  const bottom = rowsTop + rowsHeight + 8;
  const height = bottom + BOX_HEIGHT + MARGIN;

  const parts = [];
  if (diagram.title) parts.push(text(width / 2, MARGIN + 14, diagram.title, 'text-anchor="middle" font-size="16" font-weight="600"'));

  participants.forEach((p, i) => {
    const x = centers[i];
    parts.push(`<line x1="${x}" y1="${top + BOX_HEIGHT}" x2="${x}" y2="${bottom}" stroke="#8e8e93" stroke-dasharray="5 4"/>`);
    for (const y of [top, bottom]) parts.push(header(p, x, y, boxWidth[i]));
  });

  let y = rowsTop;
  for (const step of steps) {
    if (step.type === 'message') parts.push(message(step, centers[index.get(step.from)], centers[index.get(step.to)], y));
    else parts.push(note(step, step.over.map((id) => centers[index.get(id)]), y));
    y += rowHeight(step);
  }
  return svg(width, height, diagram.title || 'Sequence diagram', parts.join('\n'));
}

function header(p, x, y, w) {
  const box = `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${BOX_HEIGHT}" rx="${p.kind === 'actor' ? 18 : 4}" fill="#f2f2f7" stroke="#1d1d1f"/>`;
  return `<g class="participant" data-id="${escape(p.id)}">${box}${text(x, y + BOX_HEIGHT / 2 + 4.5, p.label, 'text-anchor="middle"')}</g>`;
}

function message(step, from, to, y) {
  const style = step.reply ? 'stroke-dasharray="6 4"' : '';
  const marker = step.reply ? 'open' : 'filled';
  if (from === to) {
    const path = `M${from},${y} h${SELF_LOOP} v16 h-${SELF_LOOP}`;
    return `<g class="message"><path d="${path}" fill="none" stroke="#1d1d1f" ${style} marker-end="url(#${marker})"/>${text(from + SELF_LOOP + 6, y + 12, step.text)}</g>`;
  }
  const middle = (from + to) / 2;
  return `<g class="message"><line x1="${from}" y1="${y + 8}" x2="${to}" y2="${y + 8}" stroke="#1d1d1f" ${style} marker-end="url(#${marker})"/>${text(middle, y + 1, step.text, 'text-anchor="middle"')}</g>`;
}

function note(step, xs, y) {
  const w = Math.max(textWidth(step.text) + 20, xs.length > 1 ? Math.abs(xs[1] - xs[0]) + 60 : 0);
  const middle = xs.reduce((a, b) => a + b) / xs.length;
  return `<g class="note"><rect x="${middle - w / 2}" y="${y - 6}" width="${w}" height="28" fill="#fff8c5" stroke="#b7a300"/>${text(middle, y + 12, step.text, 'text-anchor="middle"')}</g>`;
}
