import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSequence } from '../src/sequence.js';
import { renderSequence } from '../src/render-sequence.js';

const draw = (source) => renderSequence(parseSequence(source));
const count = (svg, pattern) => (svg.match(pattern) ?? []).length;
const width = (svg) => Number(/width="(\d+)"/.exec(svg)[1]);

test('each participant gets a box at the top and the bottom, and a lifeline', () => {
  const svg = draw('A -> B: Hi\nB -> C: Hi');
  assert.equal(count(svg, /class="participant"/g), 6);
  assert.equal(count(svg, /stroke-dasharray="5 4"/g), 3);
});

test('calls are solid with a filled head, replies are dashed with an open head', () => {
  const svg = draw('A -> B: Ask\nB --> A: Answer');
  assert.match(svg, /<line[^>]*marker-end="url\(#filled\)"/);
  assert.match(svg, /<line[^>]*stroke-dasharray="6 4"[^>]*marker-end="url\(#open\)"/);
});

test('a message to yourself is drawn as a loop', () => {
  assert.match(draw('A -> A: Think'), /<path d="M[\d.]+,[\d.]+ h36 v16 h-36"/);
});

test('labels are escaped, so text can never become markup', () => {
  const svg = draw('A -> B: <script>alert(1)</script> & more');
  assert.doesNotMatch(svg, /<script>/);
  assert.match(svg, /&lt;script&gt;alert\(1\)&lt;\/script&gt; &amp; more/);
});

test('a long label pushes the participants apart', () => {
  assert.ok(width(draw('A -> B: Hi')) < width(draw('A -> B: A much longer message that needs room')));
});

test('the title is drawn and used as the accessible name', () => {
  const svg = draw('title Checkout\nA -> B');
  assert.match(svg, /aria-label="Checkout"/);
  assert.match(svg, /font-weight="600">Checkout<\/text>/);
});

test('a long label across a participant in the middle still fits between its two ends', () => {
  const label = 'a long message that passes over the participant in the middle';
  const svg = draw(`participant A\nparticipant B\nparticipant C\nA -> C: ${label}`);
  const center = (id) => {
    const [, x, w] = new RegExp(`data-id="${id}"><rect x="([\\d.]+)" y="[\\d.]+" width="([\\d.]+)"`).exec(svg);
    return Number(x) + Number(w) / 2;
  };
  assert.ok(center('C') - center('A') >= Math.ceil(label.length * 7.4) + 32);
});
