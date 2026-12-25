import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draw } from '../src/diagram.js';
import { leftOf } from './helpers.js';

test('a parent is drawn before the class that inherits from it, and a whole before its parts', () => {
  const svg = draw('class Admin\nclass User\nclass Phone\nAdmin --|> User\nAdmin *-- Phone');
  assert.ok(leftOf(svg, 'User') < leftOf(svg, 'Admin'));
  assert.ok(leftOf(svg, 'Admin') < leftOf(svg, 'Phone'));
});

test('each relation gets the UML line and head it stands for', () => {
  const svg = draw('class A\nA --|> B\nA ..|> C\nA *-- D\nA o-- E\nA --> F\nA ..> G\nA -- H');
  // after the line itself comes its head: closed or open, and filled with ink, paper or nothing
  const seen = Object.fromEntries([...svg.matchAll(/data-type="(\w+)"[^>]*><path class="wire"([^>]*)\/>(?:<path d="([^"]*)" fill="([^"]*)")?/g)]
    .map(([, type, wire, d, fill]) => [type, [wire.includes('dasharray') ? 'dashed' : 'solid', d ? (d.endsWith('Z') ? `${d.match(/L/g).length + 1} corners` : 'open') : 'none', fill]]));
  const [ink, paper] = ['#1f1a17', '#f6f4ee'];
  assert.deepEqual(seen, {
    inherits: ['solid', '3 corners', paper], implements: ['dashed', '3 corners', paper],
    composition: ['solid', '4 corners', ink], aggregation: ['solid', '4 corners', paper],
    association: ['solid', 'open', 'none'], dependency: ['dashed', 'open', 'none'], link: ['solid', 'none', undefined],
  });
});

test('interfaces and abstract classes are labelled, and members are escaped', () => {
  const svg = draw('interface Payable {\n  +pay(amount: Money): Receipt<T>\n}\nabstract class Shape');
  assert.match(svg, /«interface»/);
  assert.match(svg, /font-style="italic">Shape</);
  assert.match(svg, /Receipt&lt;T&gt;/);
});

test('a loop in the relations still draws', () => {
  assert.match(draw('class A\nA --|> B\nB --|> A'), /<svg/);
});
