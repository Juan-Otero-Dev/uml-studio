import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draw } from '../src/diagram.js';
import { boxOf, wires } from './helpers.js';

const count = (svg, pattern) => (svg.match(pattern) ?? []).length;
const width = (svg) => Number(/width="(\d+)"/.exec(svg)[1]);

test('each participant gets one card, and messages are numbered in order', () => {
  const svg = draw('A -> B: Hi\nnote over A: x\nB -> C: Hi');
  assert.equal(count(svg, /class="participant"/g), 3);
  assert.deepEqual([...svg.matchAll(/font-size="12"[^>]*>(\d+)</g)].map((m) => m[1]), ['1', '2']);
});

test('calls are solid with a filled head, replies are dashed with an open head', () => {
  const [call, reply] = [...draw('A -> B: Ask\nB --> A: Answer').matchAll(/<path class="wire"([^>]*)\/><path d="([^"]*)"/g)].map(([, wire, head]) => [wire.includes('dasharray'), head.endsWith('Z')]);
  assert.deepEqual(call, [false, true]);
  assert.deepEqual(reply, [true, false]);
});

test('a message to yourself is drawn as a loop', () => {
  const [{ points }] = wires(draw('A -> A: Think'));
  assert.equal(points.length, 4);
  assert.equal(points[0][0], points[3][0]);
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
  assert.match(svg, /font-weight="700">Checkout<\/text>/);
});

test('a long label across a participant in the middle still fits between its two ends', () => {
  const label = 'a long message that passes over the participant in the middle';
  const svg = draw(`participant A\nparticipant B\nparticipant C\nA -> C: ${label}`);
  const center = (id) => { const { left, right } = boxOf(svg, id); return (left + right) / 2; };
  assert.ok(center('C') - center('A') >= label.length * 14 * 0.56);
});
