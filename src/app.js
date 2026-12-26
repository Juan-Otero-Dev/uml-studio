// Wire the text, the tools and the canvas together. Every change draws the diagram again.
import { draw, kindOf } from './diagram.js';
import { resolve } from './look.js';
import { createEditor } from './editor.js';
import { createCanvas } from './canvas.js';
import { copyPng, savePng, saveSvg } from './export.js';
import { SAMPLES } from './samples.js';
import { SNIPPETS } from './snippets.js';
import { face, picker } from './tools.js';

const get = (id) => document.getElementById(id);
const [status, root, add, words, dock, samples] = ['status', 'canvas', 'add', 'words', 'dock', 'samples'].map(get);
const saveButtons = document.querySelectorAll('[data-save]');
const NOUNS = { entity: ['table', 'link'], class: ['class', 'link'], sequence: ['participant', 'step'] };
const plural = (number, noun) => `${number} ${noun}${number === 1 ? '' : noun.endsWith('s') ? 'es' : 's'}`;

const style = { look: 'bold', notation: 'crow', lines: resolve({ look: 'bold' }).lines };
let current = ''; // the last good drawing
let timer;

const editor = createEditor(get('editor'), {
  changed() { clearTimeout(timer); timer = setTimeout(update, 120); },
  moved(line) { canvas.pick(line); },
});

// The part of the canvas that no floating panel covers. On small screens the panels sit below it instead.
function free() {
  const air = 24;
  const area = root.getBoundingClientRect();
  const stacked = getComputedStyle(words).position === 'static';
  const left = stacked || words.hidden ? air : words.getBoundingClientRect().right - area.left + air;
  const bottom = stacked ? air : area.bottom - dock.getBoundingClientRect().top + air;
  return { x: left, y: air, width: Math.max(80, area.width - left - air), height: Math.max(80, area.height - air - bottom) };
}
const canvas = createCanvas(root, get('diagram'), {
  free,
  zoomed(scale) { get('fit').innerHTML = `<b>${Math.round(scale * 100)}%</b><span>Fit</span>`; },
  over(line) { editor.light(line, 'lit', true); },
  chosen(line) { if (!words.hidden) editor.goTo(line); },
});

function update(again = false) {
  clearTimeout(timer);
  const kind = kindOf(editor.value);
  // only show the tools that do something for this kind of diagram
  get('notation').hidden = kind !== 'entity';
  get('lines').hidden = kind === 'sequence';
  offer(kind);
  try {
    current = draw(editor.value, style);
    canvas.show(current, again);
    const { nodes, links } = canvas.count();
    status.textContent = `${plural(nodes, NOUNS[kind][0])}, ${plural(links, NOUNS[kind][1])}`;
    fail(null);
  } catch (error) {
    status.textContent = error.message;
    fail(error);
  }
}

// A half-typed line should not wipe the picture, so the last good drawing stays, faded. It can't be saved,
// because it no longer matches the text.
function fail(error) {
  status.classList.toggle('error', Boolean(error));
  root.classList.toggle('stale', Boolean(error));
  editor.light(error?.line ?? 0, 'wrong');
  for (const button of saveButtons) button.disabled = Boolean(error);
}

// The Add buttons change with the kind of diagram.
let offered;
function offer(kind) {
  if (kind === offered) return;
  offered = kind;
  add.replaceChildren(...Object.entries(SNIPPETS[kind]).map(([name, write]) => {
    const button = Object.assign(document.createElement('button'), { type: 'button', className: 'tool', innerHTML: face(name, `Add ${name.toLowerCase()}`) });
    button.addEventListener('click', () => { showWords(true); editor.append(write(canvas.names())); update(true); });
    return button;
  }));
}

// ---- Tools ----
picker(get('notation'), 'notation', (value) => { style.notation = value; update(true); }).value = style.notation;
const lines = picker(get('lines'), 'lines', (value) => { style.lines = value; update(true); });
lines.value = style.lines;
// each look dresses the whole page and starts with the kind of line that suits it
picker(get('look'), 'look', (value) => {
  style.look = document.body.dataset.look = value;
  lines.value = style.lines = resolve({ look: value }).lines;
  update(true);
}).value = style.look;

function showWords(on) {
  if (words.hidden !== on) return;
  words.hidden = !on;
  get('show-words').setAttribute('aria-pressed', String(on));
  canvas.refit();
}
get('show-words').innerHTML = face('words', 'Text');
get('show-words').addEventListener('click', () => showWords(words.hidden));
get('zoom-in').innerHTML = face('plus', 'Zoom in');
get('zoom-in').addEventListener('click', () => canvas.zoom(1.25));
get('zoom-out').innerHTML = face('minus', 'Zoom out');
get('zoom-out').addEventListener('click', () => canvas.zoom(0.8));
get('fit').addEventListener('click', canvas.refit);

// ---- Copy and save ----
async function copied(button, work) {
  const name = button.textContent;
  try {
    await work();
    button.textContent = 'Copied';
  } catch {
    button.textContent = 'Not allowed';
  }
  setTimeout(() => { button.textContent = name; }, 1500);
}
get('copy').addEventListener('click', ({ currentTarget }) => copied(currentTarget, () => navigator.clipboard.writeText(editor.value)));
const SAVE = { copy: (button) => copied(button, () => copyPng(current)), svg: () => saveSvg(current), png: () => savePng(current) };
for (const button of saveButtons) button.addEventListener('click', () => SAVE[button.dataset.save](button));

// ---- Examples ----
for (const [group, list] of Object.entries(SAMPLES)) {
  const options = Object.assign(document.createElement('optgroup'), { label: group });
  options.append(...list.map(({ label, text }) => new Option(label, text)));
  samples.append(options);
}
samples.addEventListener('change', load);
function load() {
  editor.value = samples.value;
  update(true);
}
load();
