import { test } from 'node:test';
import assert from 'node:assert/strict';
import { highlight } from '../src/highlight.js';
import { fit, LEAST, MOST, zoomAt } from '../src/view.js';
import { SNIPPETS } from '../src/snippets.js';
import { SAMPLES } from '../src/samples.js';
import { draw, kindOf } from '../src/diagram.js';

const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const samples = Object.values(SAMPLES).flat();

test('colouring never changes a character, so the cursor always lines up', () => {
  for (const { text } of samples) for (const line of text.split('\n')) assert.equal(plain(highlight(line)), line);
  assert.equal(plain(highlight("' <b> & a comment")), "' <b> & a comment");
});

test('text from the editor is escaped before it is shown', () => {
  assert.doesNotMatch(highlight('A -> B: <img src=x onerror=alert(1)>'), /<img/);
});

test('each part gets its colour', () => {
  assert.match(highlight('entity Shop {'), /class="word">entity</);
  assert.match(highlight('  id: int PK'), /class="type">: int<.*class="key">PK</);
  assert.doesNotMatch(highlight('  title: text'), /class="word"/);
  assert.match(highlight('A ||--o{ B : has'), /class="arrow">\|\|--o\{</);
});

test('every example draws, and each line that says something is marked in the drawing', () => {
  for (const { label, text } of samples) {
    const svg = draw(text);
    text.split('\n').forEach((line, i) => {
      if (line.trim() && !/^\s*(title .*|\})$/.test(line)) assert.match(svg, new RegExp(`data-line="${i + 1}"`), `${label}, line ${i + 1}`);
    });
  }
});

test('fit puts the whole drawing in the part no panel covers', () => {
  const view = fit({ width: 1000, height: 400 }, { x: 300, y: 20, width: 500, height: 600 });
  assert.equal(view.scale, 0.5);
  assert.equal(view.x, 300);
  assert.equal(view.y, 20 + (600 - 200) / 2);
});

test('zoom keeps the spot under the pointer still and stops at its limits', () => {
  const [before, point] = [{ scale: 1, x: 30, y: -20 }, { x: 200, y: 120 }];
  const after = zoomAt(before, 1.7, point);
  const spot = (view) => [(point.x - view.x) / view.scale, (point.y - view.y) / view.scale].map((n) => n.toFixed(6));
  assert.deepEqual(spot(after), spot(before));
  assert.equal(zoomAt(before, 1000, point).scale, MOST);
  assert.equal(zoomAt(before, 0.0001, point).scale, LEAST);
});

test('every Add button writes something that draws and keeps the kind of diagram', () => {
  for (const { text } of samples) {
    const kind = kindOf(text);
    const names = [...new Set([...draw(text).matchAll(/data-name="([^"]+)"/g)].map((m) => m[1]))];
    for (const write of Object.values(SNIPPETS[kind])) {
      const twice = [text, 1, 2].reduce((all) => all + write([...names, ...[...all.matchAll(/^(?:entity|class|actor) (\w+)/gm)].map((m) => m[1])]));
      assert.equal(kindOf(twice), kind);
      assert.doesNotMatch(draw(twice), /NaN|undefined/);
    }
  }
});
