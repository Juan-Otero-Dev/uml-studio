// A text editor made of a plain textarea with coloured text drawn behind it. The textarea stays real, so
// typing, undo, selection and screen readers all work the way the browser already does them.
import { highlight } from './highlight.js';

export function createEditor(root, { changed, moved }) {
  const area = Object.assign(document.createElement('textarea'), { spellcheck: false, ariaLabel: root.dataset.label, wrap: 'off', autocapitalize: 'off' });
  const code = document.createElement('div');
  code.className = 'code';
  code.setAttribute('aria-hidden', 'true');
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.append(code, area);
  root.append(sheet);

  function draw() {
    code.innerHTML = area.value.split('\n').map((line) => `<div class="line">${highlight(line)}</div>`).join('');
  }
  // Fade the right edge while there is more text past it, so a long line never looks like it just stops.
  const edge = () => root.parentElement.classList.toggle('more', root.scrollLeft + root.clientWidth < root.scrollWidth - 2);
  root.addEventListener('scroll', edge, { passive: true });
  new ResizeObserver(edge).observe(root);
  new ResizeObserver(edge).observe(sheet);
  area.addEventListener('input', () => { draw(); changed(); });
  for (const event of ['keyup', 'click', 'focus']) area.addEventListener(event, () => moved(lineAt(area.selectionStart)));

  const lineAt = (position) => area.value.slice(0, position).split('\n').length;
  const startOf = (number) => area.value.split('\n').slice(0, number - 1).reduce((sum, line) => sum + line.length + 1, 0);

  return {
    get value() { return area.value; },
    set value(text) { area.value = text; draw(); root.scrollTo(0, 0); },
    // Light up one line, and bring it into view when asked.
    light(number, kind, scroll) {
      for (const row of code.querySelectorAll(`.${kind}`)) row.classList.remove(kind);
      const row = code.children[number - 1];
      if (!row) return;
      row.classList.add(kind);
      const hidden = row.offsetTop < root.scrollTop || row.offsetTop + row.offsetHeight > root.scrollTop + root.clientHeight;
      if (scroll && hidden) root.scrollTo({ top: row.offsetTop - root.clientHeight / 3, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    },
    // Select the words of a line, ready to type over or add to.
    goTo(number) {
      const line = area.value.split('\n')[number - 1];
      const start = startOf(number);
      area.focus({ preventScroll: true });
      area.setSelectionRange(start + line.length - line.trimStart().length, start + line.length);
      this.light(number, 'lit', true);
      moved(number);
    },
    // Add text at the end. insertText goes through the browser's own typing, so Undo takes it back.
    append(text) {
      const end = area.value.trimEnd().length;
      const line = lineAt(end) + /^\n*/.exec(text)[0].length;
      area.focus({ preventScroll: true });
      area.setSelectionRange(end, area.value.length);
      document.execCommand('insertText', false, text);
      this.goTo(line);
    },
  };
}
