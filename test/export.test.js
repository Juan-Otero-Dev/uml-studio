import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileName, sizeOf } from '../src/export.js';
import { draw } from '../src/diagram.js';

test('the file is named after the diagram title', () => {
  assert.equal(fileName(draw('title Checkout flow (v2)\nA -> B')), 'checkout-flow-v2');
  assert.equal(fileName(draw('title Orders & Returns\nclass A')), 'orders-returns');
  assert.equal(fileName(draw('title Café orders\nA -> B')), 'café-orders');
});

test('an untitled diagram falls back to its kind, and an empty title to "diagram"', () => {
  assert.equal(fileName(draw('A -> B')), 'sequence-diagram');
  assert.equal(fileName('<svg><title></title></svg>'), 'diagram');
});

test('the PNG size comes from the drawing itself', () => {
  const size = sizeOf(draw('A -> B: Hi'));
  assert.ok(size.width > 100 && size.height > 100);
});
