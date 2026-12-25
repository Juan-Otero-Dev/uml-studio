import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHOICES, resolve } from '../src/look.js';
import { draw } from '../src/diagram.js';
import { boxOf, wires } from './helpers.js';

const TEXTS = ['A -> B: hi\nnote over A: x', 'class A\nclass B\nA --|> B\nA o-- C\nA --> A : self', 'A ||--o{ B : has\nC ||--o{ B'];

test('every choice draws every kind of diagram', () => {
  for (const text of TEXTS) for (const [name, options] of Object.entries(CHOICES)) for (const value of Object.keys(options)) {
    assert.doesNotMatch(draw(text, { [name]: value }), /NaN|undefined/, `${name} ${value}`);
  }
});

test('looks change the drawing but never its words', () => {
  const words = (svg) => [...svg.matchAll(/<text[^>]*>([^<]*)/g)].map((m) => m[1]);
  for (const text of TEXTS) for (const look of ['neon', 'sketch']) {
    assert.notEqual(draw(text, { look }), draw(text));
    assert.deepEqual(words(draw(text, { look })), words(draw(text)));
  }
});

test('the hand-drawn look draws the same thing the same way every time', () => {
  assert.equal(draw(TEXTS[1], { look: 'sketch' }), draw(TEXTS[1], { look: 'sketch' }));
});

test('right-angle lines only run across and down', () => {
  for (const { points } of wires(draw(TEXTS[2], { lines: 'right' }))) {
    points.slice(1).forEach(([x, y], i) => assert.ok(x === points[i][0] || y === points[i][1]));
  }
});

test('no line runs behind a box that is not one of its ends', () => {
  // A leads straight to D and also through B and C, and E skips two columns; each style has to find a way round
  const text = 'A ||--o{ B\nB ||--o{ C\nC ||--o{ D\nA ||--o{ D\nE ||--o{ D\nA ||--o{ C\nE ||--o{ B';
  for (const lines of ['right', 'straight']) {
    const svg = draw(text, { lines });
    for (const { from, to, points } of wires(svg)) for (const name of 'ABCDE') {
      if (name === from || name === to) continue;
      const box = boxOf(svg, name);
      points.slice(1).forEach(([x1, y1], i) => {
        const [x0, y0] = points[i];
        for (let t = 0; t <= 1; t += 0.02) {
          const [x, y] = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
          assert.ok(!(x > box.left && x < box.right && y > box.top && y < box.bottom), `${lines}: ${from} to ${to} crosses ${name}`);
        }
      });
    }
  }
});

test('boxes never overlap', () => {
  const svg = draw('A ||--o{ B\nA ||--o{ C\nA ||--o{ D\nE ||--o{ C\nF ||--o{ C\nC |o..o{ C : self');
  const all = [...'ABCDEF'].map((name) => boxOf(svg, name));
  all.forEach((a, i) => all.slice(i + 1).forEach((b) => assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top)));
});

test('a style that is not on the list is refused', () => {
  assert.throws(() => draw(TEXTS[0], { look: 'purple' }), /Unknown look "purple"/);
  assert.throws(() => draw(TEXTS[0], { lines: 'zigzag' }), /Unknown lines "zigzag"/);
});

test('words stay easy to read in every look, on the paper and inside every kind of box', () => {
  const shade = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => { const [x, y] = [shade(a), shade(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const name of Object.keys(CHOICES.look)) {
    const look = resolve({ look: name });
    for (const under of [look.paper, look.note.fill, ...Object.values(look.roles).flatMap((role) => [role.fill, role.shade ?? role.fill])]) assert.ok(contrast(look.ink, under) >= 7, `${name} ink on ${under}`);
    for (const under of [look.paper, ...Object.values(look.roles).map((role) => role.fill)]) assert.ok(contrast(look.soft, under) >= 4.5, `${name} soft on ${under}`);
  }
});
