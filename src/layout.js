// Place boxes in columns that read left to right, and route the lines between them. Class and entity diagrams share this.
//
// A line that would skip over a column gets a small empty slot in it, called a lane, so it always has its own
// way through and never runs behind a box.
export const MARGIN = 32;
const LANE = 18;

// Is there already a way from one name to another?
function leads(next, from, to, seen = new Set()) {
  if (from === to) return true;
  if (seen.has(from)) return false;
  seen.add(from);
  return (next.get(from) ?? []).some((name) => leads(next, name, to, seen));
}

// `cells` maps a name to { width, height } and gets x and y. `order` holds one [left, right] pair per relation.
// Returns the size and, for every pair, the lanes it runs through.
export function place(cells, order, { gapX, gapY }) {
  const next = new Map();
  // a pair that would close a circle is turned around, so there is always a first column
  const pairs = order.map(([left, right]) => {
    if (left === right) return null;
    const pair = leads(next, right, left) ? [right, left] : [left, right];
    next.set(pair[0], [...(next.get(pair[0]) ?? []), pair[1]]);
    return pair;
  });

  const column = new Map([...cells.keys()].map((name) => [name, 0]));
  for (let moved = true; moved;) {
    moved = false;
    for (const [left, right] of pairs.filter(Boolean)) {
      if (column.get(right) <= column.get(left)) { column.set(right, column.get(left) + 1); moved = true; }
    }
  }
  // pull a box that only leads somewhere up against the thing it leads to
  for (const name of cells.keys()) {
    const after = next.get(name);
    if (after && !pairs.some((pair) => pair?.[1] === name)) column.set(name, Math.min(...after.map((other) => column.get(other))) - 1);
  }

  const columns = [];
  const put = (cell, index) => (columns[index] ??= []).push(cell);
  for (const [name, cell] of cells) put(Object.assign(cell, { near: [[], []] }), column.get(name));
  const lanes = pairs.map((pair) => {
    if (!pair) return [];
    const [from, to] = pair.map((name) => column.get(name));
    const chain = Array.from({ length: to - from - 1 }, (_, i) => { const lane = { width: 0, height: LANE, near: [[], []] }; put(lane, from + 1 + i); return lane; });
    const path = [cells.get(pair[0]), ...chain, cells.get(pair[1])];
    path.slice(1).forEach((cell, i) => { path[i].near[1].push(cell); cell.near[0].push(path[i]); });
    return chain;
  });

  // Order each column by where its neighbours sit, sweeping both ways, so few lines cross.
  const stack = (list) => { let y = 0; for (const cell of list) { cell.y = y; y += cell.height + gapY; } for (const cell of list) cell.y -= (y - gapY) / 2; };
  const centre = (cell) => cell.y + (cell.port ?? cell.height / 2);
  const mean = (list, start) => (list.length ? list.reduce((sum, cell) => sum + centre(cell), 0) / list.length : start);
  columns.forEach(stack);
  for (let sweep = 0; sweep < 6; sweep++) {
    const side = sweep % 2;
    for (const list of side ? columns.toReversed() : columns) {
      const pull = new Map(list.map((cell) => [cell, mean(cell.near[side], centre(cell))]));
      list.sort((a, b) => pull.get(a) - pull.get(b));
      stack(list);
    }
  }
  // Then slide boxes toward their neighbours without changing the order, so more lines run straight.
  for (let sweep = 0; sweep < 12; sweep++) {
    for (const list of sweep % 2 ? columns.toReversed() : columns) {
      const want = list.map((cell) => cell.y + mean(cell.near.flat(), centre(cell)) - centre(cell));
      let floor = -Infinity;
      list.forEach((cell, i) => { cell.y = Math.max(want[i], floor); floor = cell.y + cell.height + gapY; });
      const shift = list.reduce((sum, cell, i) => sum + want[i] - cell.y, 0) / list.length;
      for (const cell of list) cell.y += shift;
    }
  }

  const all = columns.flat();
  const top = Math.min(...all.map((cell) => cell.y));
  let x = MARGIN;
  for (const list of columns) {
    const width = Math.max(...list.map((cell) => cell.width));
    for (const cell of list) { cell.x = x + (width - cell.width) / 2; cell.slot = [x, x + width]; cell.y += MARGIN - top; }
    x += width + gapX;
  }
  return { size: { width: x - gapX + MARGIN, height: Math.max(...all.map((cell) => cell.y + cell.height)) + MARGIN }, lanes, turned: pairs.map((pair, i) => Boolean(pair) && pair[0] !== order[i][0]) };
}

// One route per relation: the steps to draw, each end with the direction it leaves its box, and where its label goes.
// `boxes` are the shapes lines touch, which can be smaller than the cells they were placed as.
export function routes(relations, cells, boxes, order, { lanes, turned }, style, depth) {
  const plans = relations.map((relation, i) => {
    if (relation.from === relation.to) return null;
    const [left, right] = turned[i] ? order[i].toReversed() : order[i];
    return { left, right, a: { y: 0 }, b: { y: 0 }, lanes: lanes[i], flipped: relation.from !== left };
  });

  // Share each side of a box between the lines that use it, in the order of where they go.
  const sides = new Map();
  const middle = (thing) => thing.y + thing.height / 2;
  const use = (key, port, other) => sides.set(key, [...(sides.get(key) ?? []), { port, other }]);
  for (const plan of plans.filter(Boolean)) {
    use(`${plan.left} right`, plan.a, middle(plan.lanes[0] ?? boxes.get(plan.right)));
    use(`${plan.right} left`, plan.b, middle(plan.lanes.at(-1) ?? boxes.get(plan.left)));
  }
  for (const [key, list] of sides) {
    const box = boxes.get(key.slice(0, key.lastIndexOf(' ')));
    list.sort((p, q) => p.other - q.other).forEach(({ port }, i) => { port.y = box.y + (box.height * (i + 1)) / (list.length + 1); });
  }

  const gaps = new Map(); // how many lines already turn in each gap between columns
  return relations.map((relation, i) => {
    const plan = plans[i];
    if (!plan) return loop(boxes.get(relation.from), depth);
    const [from, to] = [boxes.get(plan.left), boxes.get(plan.right)];
    const start = [from.x + from.width, plan.a.y];
    const end = [to.x, plan.b.y];
    // a tiny step looks like a mistake, so nearly level lines become level
    if (!plan.lanes.length && Math.abs(start[1] - end[1]) < 14) end[1] = start[1];
    // every hop crosses one gap: out of a column, over, and into the next one
    const stops = [[cells.get(plan.left).slot[1], start[1]], ...plan.lanes.flatMap((lane) => [[lane.slot[0], middle(lane)], [lane.slot[1], middle(lane)]]), [cells.get(plan.right).slot[0], end[1]]];
    const steps = [['M', ...start], ['L', ...stops[0]]];
    let label;
    for (let hop = 0; hop < stops.length; hop += 2) {
      const [[x0, y0], [x1, y1]] = [stops[hop], stops[hop + 1]];
      if (hop) steps.push(['L', x0, y0]);
      if (style === 'curved') {
        const half = (x0 + x1) / 2;
        steps.push(['C', half, y0, half, y1, x1, y1]);
        label = [half, (y0 + y1) / 2];
      } else if (style === 'right') {
        const turns = gaps.get(x0) ?? 0;
        gaps.set(x0, turns + (y0 === y1 ? 0 : 1));
        const turn = x0 + 34 + (turns % 3) * 12;
        steps.push(['L', turn, y0], ['L', turn, y1], ['L', x1, y1]);
        label = [y0 === y1 ? (x0 + x1) / 2 : (turn + x1) / 2, y1];
      } else {
        steps.push(['L', x0 + 26, y0], ['L', x1 - 26, y1], ['L', x1, y1]);
        label = [(x0 + x1) / 2, (y0 + y1) / 2];
      }
    }
    steps.push(['L', ...end]);
    const [one, two] = [{ at: start, out: [1, 0] }, { at: end, out: [-1, 0] }];
    return { steps, start: plan.flipped ? two : one, end: plan.flipped ? one : two, label };
  });
}

// A box related to itself gets a loop under it.
function loop(box, depth) {
  const [left, right] = [box.x + box.width * 0.3, box.x + box.width * 0.7];
  const y = box.y + box.height;
  return {
    steps: [['M', left, y], ['L', left, y + depth], ['L', right, y + depth], ['L', right, y]],
    start: { at: [left, y], out: [0, 1] }, end: { at: [right, y], out: [0, 1] }, label: [(left + right) / 2, y + depth], under: true,
  };
}
