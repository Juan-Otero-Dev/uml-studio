// Draw a parsed class diagram. It reads left to right: parents before the classes that inherit from them,
// and wholes before their parts.
import { HEAD, card, draw, escape, head, headWidth, sheet, text, widthOf } from './pen.js';
import { place, routes } from './layout.js';

const ROW = 26;
const LOOP = 44;
const KINDS = {
  class: { role: 'part', picture: 'class', means: 'Class' },
  abstract: { role: 'main', picture: 'abstract', means: 'Abstract class' },
  interface: { role: 'join', picture: 'interface', means: 'Interface' },
};

export function renderClasses(diagram, look) {
  const looped = new Set(diagram.relations.filter((r) => r.from === r.to).map((r) => r.from));
  const cells = new Map(diagram.classes.map((c) => [c.name, measure(c, looped.has(c.name), look)]));
  const order = diagram.relations.map((r) => (r.type === 'inherits' || r.type === 'implements' ? [r.to, r.from] : [r.from, r.to]));
  const widest = Math.max(0, ...diagram.relations.map((r) => widthOf(r.label, look)));
  const plan = place(cells, order, { gapX: widest + 104, gapY: 72 });
  const boxes = new Map([...cells].map(([name, c]) => [name, { x: c.x, y: c.y, width: c.width, height: c.tall }]));
  const paths = routes(diagram.relations, cells, boxes, order, plan, look.lines, LOOP);

  const parts = diagram.relations.map((r, i) => relation(r, paths[i], look));
  for (const c of diagram.classes) parts.push(box(c, boxes.get(c.name), look));
  const used = new Set(diagram.classes.map((c) => c.kind));
  const meanings = Object.entries(KINDS).filter(([kind]) => used.has(kind)).map(([, k]) => [k.role, k.means]);
  return sheet(plan.size, { title: diagram.title, fallback: 'Class diagram', meanings }, parts.join('\n'), look);
}

// Only the sections a class has are drawn, so an empty class is just its name.
const sections = (c) => [c.attributes, c.methods].filter((items) => items.length);

function measure(c, looped, look) {
  const width = Math.max(headWidth(c.name, look), 160, ...sections(c).flat().map((m) => widthOf(m.text, look) + 30));
  const tall = HEAD + sections(c).reduce((sum, items) => sum + items.length * ROW + 10, 0);
  return { width, tall, height: tall + (looped ? LOOP + 30 : 0), port: tall / 2 };
}

function box(c, b, look) {
  const { role, picture } = KINDS[c.kind];
  const { edge, fill } = look.roles[role];
  const out = [`<g class="class" data-name="${escape(c.name)}" data-line="${c.line}">`, card(b, { title: c.name, role, picture, slanted: c.kind === 'abstract', above: c.kind === 'class' ? '' : `«${c.kind}»` }, look)];
  let top = b.y + HEAD;
  sections(c).forEach((items, i) => {
    if (i) out.push(draw([['M', b.x, top], ['L', b.x + b.width, top]], look, { stroke: edge, width: 1.2 }));
    items.forEach((item, row) => {
      const y = top + 5 + ROW * row;
      out.push(`<g data-line="${item.line}"><rect class="row" x="${b.x + 3}" y="${y}" width="${b.width - 6}" height="${ROW}" fill="${fill}"/>${text(b.x + 14, y + 18, item.text, look, { weight: 500 })}</g>`);
    });
    top += items.length * ROW + 10;
  });
  return `${out.join('')}</g>`;
}

const STYLE = {
  inherits: { end: 'hollow' },
  implements: { end: 'hollow', dash: true },
  composition: { start: 'diamond' },
  aggregation: { start: 'hollow-diamond' },
  association: { end: 'open' },
  dependency: { end: 'open', dash: true },
  link: {},
};

function relation(r, path, look) {
  const { start, end, dash } = STYLE[r.type];
  const out = [`<g class="relation" data-type="${r.type}" data-from="${escape(r.from)}" data-to="${escape(r.to)}" data-line="${r.line}">${draw(path.steps, look, { stroke: look.line, dash, name: 'wire' })}`];
  if (start) out.push(head(start, path.start, look));
  if (end) out.push(head(end, path.end, look));
  // counts sit just past each head and above the line
  for (const [{ at: [x, y], out: [ux, uy] }, count] of [[path.start, r.fromCount], [path.end, r.toCount]]) {
    if (count) out.push(text(x + ux * 30 + uy * 16, y + uy * 30 - Math.abs(ux) * 9, count, look, { weight: 700, anchor: 'middle', halo: true }));
  }
  if (r.label) out.push(text(path.label[0], path.label[1] + (path.under ? 22 : 5), r.label, look, { anchor: 'middle', weight: 600, halo: true }));
  return `${out.join('')}</g>`;
}
