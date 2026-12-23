import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSequence } from '../src/sequence.js';

test('messages add participants in the order they first appear', () => {
  const diagram = parseSequence('Shopper -> Store: Add to cart\nStore --> Shopper: Cart updated');
  assert.deepEqual(diagram.participants.map((p) => p.id), ['Shopper', 'Store']);
  assert.deepEqual(diagram.steps, [
    { type: 'message', line: 1, from: 'Shopper', to: 'Store', text: 'Add to cart', reply: false },
    { type: 'message', line: 2, from: 'Store', to: 'Shopper', text: 'Cart updated', reply: true },
  ]);
});

test('declared participants keep their label and kind, and set the order', () => {
  const diagram = parseSequence('actor Shopper\nparticipant "Web store" as Store\nparticipant Bank\nShopper -> Bank: Pay');
  assert.deepEqual(diagram.participants, [
    { id: 'Shopper', line: 1, label: 'Shopper', kind: 'actor' },
    { id: 'Store', line: 2, label: 'Web store', kind: 'participant' },
    { id: 'Bank', line: 3, label: 'Bank', kind: 'participant' },
  ]);
});

test('title, notes, comments and blank lines', () => {
  const diagram = parseSequence("title Checkout\n\n' a comment\nA -> B\nnote over A, B: Both wait");
  assert.equal(diagram.title, 'Checkout');
  assert.deepEqual(diagram.steps[0], { type: 'message', line: 4, from: 'A', to: 'B', text: '', reply: false });
  assert.deepEqual(diagram.steps[1], { type: 'note', line: 5, over: ['A', 'B'], text: 'Both wait' });
});

test('a message to yourself is allowed', () => {
  assert.equal(parseSequence('A -> A: Think').steps[0].to, 'A');
});

test('errors name the line and say what was expected', () => {
  assert.throws(() => parseSequence('A -> B\nA => B'), /^Error: Line 2: I can't read "A => B"/);
  assert.throws(() => parseSequence('note over C: hi'), /Line 1: The note is over "C"/);
  assert.throws(() => parseSequence('participant A\nparticipant A'), /Line 2: "A" is already declared/);
  assert.throws(() => parseSequence("' only a comment"), /The diagram is empty/);
});
