// Draw a parsed entity diagram in one of three notations: crow's foot, UML counts, or Chen.
import { HEAD, box, card, draw, escape, head, headWidth, oval, sheet, text, widthOf } from './pen.js';
import { place, routes } from './layout.js';

const ROW = 28;
const KEY = 31;
const BOX = 46;
const OVAL = 34;
const LOOP = 44;

// A table with no foreign key stands alone, and one whose own key is made of two others joins them.
function roleOf({ fields }) {
  const has = (field, key) => field.keys.includes(key);
  if (fields.filter((f) => has(f, 'PK') && has(f, 'FK')).length > 1) return 'join';
  return fields.some((f) => has(f, 'FK')) ? 'part' : 'main';
}
const MEANING = { main: 'Stands alone', part: 'Belongs to another', join: 'Joins two together' };
const PICTURE = { main: 'table', part: 'belongs', join: 'joins' };

export function renderEntities(diagram, look) {
  const chen = look.notation === 'chen';
  const looped = new Set(diagram.relations.filter((r) => r.from === r.to).map((r) => r.from));
  const cells = new Map(diagram.entities.map((e) => [e.name, (chen ? measureChen : measureTable)(e, looped.has(e.name), look)]));
  // the "one" side goes left of the "many" side; when both match, the first one named does
  const order = diagram.relations.map((r) => (r.fromCount.many && !r.toCount.many ? [r.to, r.from] : [r.from, r.to]));
  const widest = Math.max(0, ...diagram.relations.map((r) => widthOf(r.label, look)));
  const plan = place(cells, order, { gapX: widest + (chen ? 120 : 104), gapY: chen ? 48 : 84 });
  const boxes = new Map([...cells].map(([name, c]) => [name, { x: c.x + c.inside.x, y: c.y + c.inside.y, width: c.inside.width, height: c.inside.height }]));
  const paths = routes(diagram.relations, cells, boxes, order, plan, look.lines, LOOP);

  const roles = new Set();
  const parts = diagram.relations.map((r, i) => relation(r, paths[i], look));
  for (const e of diagram.entities) {
    const role = roleOf(e);
    roles.add(role);
    parts.push((chen ? chenEntity : table)(e, cells.get(e.name), boxes.get(e.name), role, look));
  }
  const meanings = Object.entries(MEANING).filter(([role]) => roles.has(role));
  return sheet(plan.size, { title: diagram.title, fallback: 'Entity diagram', meanings }, parts.join('\n'), look);
}

const group = (entity) => `<g class="entity" data-name="${escape(entity.name)}" data-line="${entity.line}">`;

function measureTable(entity, looped, look) {
  const longest = (read) => Math.max(0, ...entity.fields.map(read));
  const keys = longest((f) => f.keys.length) * KEY;
  const types = longest((f) => widthOf(f.type, look));
  const nameX = 14 + (keys ? keys + 4 : 0);
  const width = Math.max(nameX + longest((f) => widthOf(f.name, look)) + (types ? types + 24 : 0) + 14, headWidth(entity.name, look), 170);
  const height = HEAD + (entity.fields.length ? entity.fields.length * ROW + 8 : 0);
  return { nameX, width, height: height + (looped ? LOOP + 30 : 0), port: height / 2, inside: { x: 0, y: 0, width, height } };
}

// A primary key is a filled tag, and the other keys are outlined.
function keyTag(key, x, y, colours, look) {
  const main = key === 'PK' && !look.rough;
  return draw(box(x, y, KEY - 5, 17, look.rough ? 0 : 4), look, { stroke: colours.edge, width: 1.3, fill: main ? colours.edge : 'none' })
    + text(x + (KEY - 5) / 2, y + 12.5, key, look, { size: 11, weight: 700, anchor: 'middle', fill: main ? colours.on : look.ink });
}

function table(entity, cell, b, role, look) {
  const colours = look.roles[role];
  const out = [group(entity), card(b, { title: entity.name, role, picture: PICTURE[role] }, look)];
  entity.fields.forEach((field, i) => {
    const y = b.y + HEAD + 4 + ROW * i;
    out.push(`<g data-line="${field.line}"><rect class="row" x="${b.x + 3}" y="${y}" width="${b.width - 6}" height="${ROW}" fill="${colours.fill}"/>`);
    field.keys.forEach((key, k) => out.push(keyTag(key, b.x + 14 + k * KEY, y + 5.5, colours, look)));
    out.push(text(b.x + cell.nameX, y + 19, field.name, look, { weight: field.keys.includes('PK') ? 700 : 500 }));
    if (field.type) out.push(text(b.x + b.width - 14, y + 19, field.type, look, { anchor: 'end', fill: look.soft }));
    out.push('</g>');
  });
  return `${out.join('')}</g>`;
}

const ovalWidth = (field, look) => widthOf(field.name, look) + 30;

// Lines leave a Chen entity left and right, so its attributes sit in a row above it and a row below.
// A loop needs the space below, so then they all go above.
function measureChen(entity, looped, look) {
  const half = looped ? entity.fields.length : Math.ceil(entity.fields.length / 2);
  const rows = [entity.fields.slice(0, half), entity.fields.slice(half)];
  const spans = rows.map((fields) => fields.reduce((sum, f) => sum + ovalWidth(f, look) + 10, -10));
  const wide = headWidth(entity.name, look);
  const width = Math.max(wide, ...spans);
  const [above, below] = rows.map((fields) => (fields.length ? OVAL + 26 : 0));
  return { rows, spans, width, height: above + BOX + below + (looped ? LOOP + 26 : 0), port: above + BOX / 2, inside: { x: (width - wide) / 2, y: above, width: wide, height: BOX } };
}

function chenEntity(entity, cell, b, role, look) {
  const colours = look.roles[role];
  const out = [group(entity)];
  cell.rows.forEach((fields, below) => {
    let x = cell.x + (cell.width - cell.spans[below]) / 2;
    const y = below ? b.y + b.height + 26 + OVAL / 2 : b.y - 26 - OVAL / 2;
    for (const field of fields) {
      const wide = ovalWidth(field, look);
      const cx = x + wide / 2;
      const foot = Math.min(b.x + b.width - 14, Math.max(b.x + 14, cx));
      out.push(`<g data-line="${field.line}">${draw([['M', cx, y + (below ? -OVAL / 2 : OVAL / 2)], ['L', foot, below ? b.y + b.height : b.y]], look, { stroke: colours.edge, width: 1.4 })}`);
      out.push(draw(oval(cx, y, wide / 2, OVAL / 2), look, { stroke: colours.edge, width: 1.6, fill: colours.fill }));
      out.push(text(cx, y + 5, field.name, look, { anchor: 'middle', extra: field.keys.includes('PK') ? 'text-decoration="underline"' : '' }), '</g>');
      x += wide + 10;
    }
  });
  out.push(card(b, { title: entity.name, role, picture: PICTURE[role] }, look));
  return `${out.join('')}</g>`;
}

const COUNTS = {
  uml: ({ least, many }) => (many ? `${least}..*` : least ? '1' : '0..1'),
  chen: ({ many }) => (many ? 'N' : '1'),
};

function relation(r, path, look) {
  const out = [`<g class="relation" data-from="${escape(r.from)}" data-to="${escape(r.to)}" data-line="${r.line}">${draw(path.steps, look, { stroke: look.line, dash: r.dashed, name: 'wire' })}`];
  for (const [end, value] of [[path.start, r.fromCount], [path.end, r.toCount]]) {
    if (look.notation === 'crow') { out.push(crow(end, value, look)); continue; }
    const [[x, y], [ux, uy]] = [end.at, end.out];
    out.push(text(x + ux * 24 + uy * 16, y + uy * 24 - Math.abs(ux) * 9, COUNTS[look.notation](value), look, { weight: 700, anchor: 'middle', halo: true }));
  }
  const [x, y] = path.label;
  if (look.notation === 'chen') {
    const half = widthOf(r.label, look) / 2 + 26;
    out.push(draw([['M', x - half, y], ['L', x, y - 26], ['L', x + half, y], ['L', x, y + 26], ['Z']], look, { stroke: look.line, fill: look.note.fill }));
    out.push(text(x, y + 5, r.label, look, { anchor: 'middle', weight: 600 }));
  } else if (r.label) {
    out.push(text(x, y + (path.under ? 22 : 5), r.label, look, { anchor: 'middle', weight: 600, halo: true }));
  }
  return `${out.join('')}</g>`;
}

// The mark nearest the box is the most there can be, and the one behind it is the least.
function crow({ at: [x, y], out: [ux, uy] }, { least, many }, look) {
  const point = (along, across) => [x + ux * along - uy * across, y + uy * along + ux * across];
  const bar = (along) => [['M', ...point(along, -8)], ['L', ...point(along, 8)]];
  const most = many ? [['M', ...point(0, -9)], ['L', ...point(16, 0)], ['L', ...point(0, 9)]] : bar(9);
  const next = many ? 21 : 16;
  const marks = draw(least ? [...most, ...bar(next)] : most, look, { stroke: look.line, name: many ? 'many' : 'one' });
  return least ? marks : marks + draw(oval(...point(next + 5, 0), 5.5), look, { stroke: look.line, fill: look.paper });
}
