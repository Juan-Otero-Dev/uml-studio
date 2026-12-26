// The canvas: shows the drawing, lets you pan and zoom it, and reports what the pointer is on.
import { fit, zoomAt } from './view.js';
import { sizeOf } from './export.js';

export function createCanvas(root, holder, { free, zoomed, over, chosen }) {
  let view = { scale: 1, x: 0, y: 0 };
  let drawing = { width: 1, height: 1 };
  let fitted = true; // stays true until someone moves the view, so edits keep the whole diagram in sight

  const middle = () => { const area = free(); return { x: area.x + area.width / 2, y: area.y + area.height / 2 }; };
  function move(next, keepFitted = false) {
    view = next;
    fitted = keepFitted;
    holder.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale})`;
    zoomed(view.scale);
  }
  const refit = () => move(fit(drawing, free()), true);
  new ResizeObserver(() => fitted && refit()).observe(root);

  // ---- Pointing: light up the thing under the pointer and everything it is joined to ----
  const nodes = () => holder.querySelectorAll('[data-name]');
  const links = () => holder.querySelectorAll('[data-from]');
  function focus(target) {
    for (const element of holder.querySelectorAll('.dim, .near')) element.classList.remove('dim', 'near');
    const node = target?.closest('[data-name]');
    const link = target?.closest('[data-from]');
    if (!node && !link) return;
    const near = new Set(node ? [node.dataset.name] : [link.dataset.from, link.dataset.to]);
    for (const other of links()) {
      const joined = node ? [other.dataset.from, other.dataset.to].includes(node.dataset.name) : other === link;
      other.classList.add(joined ? 'near' : 'dim');
      if (joined) near.add(other.dataset.from).add(other.dataset.to);
    }
    for (const other of nodes()) if (!near.has(other.dataset.name)) other.classList.add('dim');
  }
  const lineOf = (target) => Number(target?.closest('[data-line]')?.dataset.line ?? 0);

  // ---- Moving ----
  let drag;
  root.addEventListener('pointerdown', (event) => {
    if (event.button || event.target.closest('button, .float')) return;
    drag = { x: event.clientX, y: event.clientY, from: view, target: event.target, moved: false };
  });
  root.addEventListener('pointermove', (event) => {
    if (!drag) {
      if (event.pointerType === 'mouse') { focus(event.target); over(lineOf(event.target)); }
      return;
    }
    const [dx, dy] = [event.clientX - drag.x, event.clientY - drag.y];
    // a few pixels of wobble is still a click
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    if (!drag.moved) { drag.moved = true; root.setPointerCapture(event.pointerId); root.classList.add('dragging'); focus(null); }
    move({ ...drag.from, x: drag.from.x + dx, y: drag.from.y + dy });
  });
  const release = () => { drag = null; root.classList.remove('dragging'); };
  root.addEventListener('pointerup', () => {
    const line = drag && !drag.moved && lineOf(drag.target);
    release();
    if (line) chosen(line);
  });
  root.addEventListener('pointercancel', release);
  root.addEventListener('pointerleave', () => { if (!drag) { focus(null); over(0); } });
  // Two fingers slide the canvas, and a pinch (which browsers send as Ctrl and wheel) zooms at the pointer.
  root.addEventListener('wheel', (event) => {
    event.preventDefault();
    const spot = root.getBoundingClientRect();
    const step = event.deltaMode ? 16 : 1;
    if (event.ctrlKey || event.metaKey) move(zoomAt(view, Math.exp(-event.deltaY * step * 0.008), { x: event.clientX - spot.left, y: event.clientY - spot.top }));
    else move({ ...view, x: view.x - event.deltaX * step, y: view.y - event.deltaY * step });
  }, { passive: false });

  const zoom = (factor) => move(zoomAt(view, factor, middle()));
  root.addEventListener('keydown', (event) => {
    if (event.target !== root || event.metaKey || event.ctrlKey || event.altKey) return;
    const slide = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[event.key];
    if (slide) move({ ...view, x: view.x + slide[0], y: view.y + slide[1] });
    else if (event.key === '+' || event.key === '=') zoom(1.25);
    else if (event.key === '-') zoom(0.8);
    else if (event.key === '0') refit();
    else return;
    event.preventDefault();
  });

  return {
    zoom, refit,
    show(svgText, again) {
      drawing = sizeOf(svgText);
      // every label is escaped by the renderer, so the SVG can go straight into the page
      holder.innerHTML = svgText;
      // thin lines are hard to point at, so each gets a wide invisible twin. Saved files never have these.
      for (const wire of holder.querySelectorAll('.wire')) {
        const twin = wire.cloneNode();
        twin.setAttribute('class', 'grab');
        for (const name of ['marker-start', 'marker-end', 'stroke-dasharray']) twin.removeAttribute(name);
        wire.after(twin);
      }
      if (fitted || again) refit();
    },
    // Mark the shapes that one line of text drew.
    pick(line) {
      for (const element of holder.querySelectorAll('.picked')) element.classList.remove('picked');
      for (const element of holder.querySelectorAll(`[data-line="${line}"]`)) element.classList.add('picked');
    },
    names: () => [...new Set([...nodes()].map((node) => node.dataset.name))],
    count: () => ({ nodes: new Set([...nodes()].map((node) => node.dataset.name)).size, links: links().length }),
  };
}
