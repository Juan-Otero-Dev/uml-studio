import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEntities } from '../src/entities.js';
import { draw, kindOf } from '../src/diagram.js';
import { leftOf } from './helpers.js';

const SHOP = 'entity Customer {\n  id: int PK\n  email: varchar(80) UK\n}\nCustomer ||--o{ Purchase : places';

test('fields keep their type and keys apart', () => {
  const [customer] = parseEntities(SHOP).entities;
  assert.deepEqual(customer.fields[0], { line: 2, name: 'id', type: 'int', keys: ['PK'] });
  assert.deepEqual(customer.fields[1], { line: 3, name: 'email', type: 'varchar(80)', keys: ['UK'] });
  assert.deepEqual(parseEntities('entity A {\n  id PK FK\n}').entities[0].fields[0], { line: 2, name: 'id', type: '', keys: ['PK', 'FK'] });
});

test('each end mark means the count it stands for', () => {
  const counts = (line) => { const [r] = parseEntities(line).relations; return [r.fromCount, r.toCount]; };
  const one = { least: 1, many: false }, maybe = { least: 0, many: false }, some = { least: 1, many: true }, any = { least: 0, many: true };
  assert.deepEqual(counts('A ||--o{ B'), [one, any]);
  assert.deepEqual(counts('A |o--|{ B'), [maybe, some]);
  assert.deepEqual(counts('A }o--o| B'), [any, maybe]);
  assert.deepEqual(counts('A }|..|| B'), [some, one]);
});

test('entities are recognised, and other diagrams still are what they were', () => {
  assert.equal(kindOf(SHOP), 'entity');
  assert.equal(kindOf('A ||--|| B'), 'entity');
  assert.equal(kindOf('class A\nA --> B'), 'class');
  assert.equal(kindOf('A -> B: entity'), 'sequence');
});

test('bad lines name their line number', () => {
  assert.throws(() => parseEntities('entity A {\n  9lives\n}'), /Line 2: .*field/);
  assert.throws(() => parseEntities('entity A\nentity A'), /Line 2: .*already declared/);
  assert.throws(() => parseEntities('entity A {\n  id: int'), /missing its closing/);
  assert.throws(() => parseEntities('entity A {\n  id: PK\n}'), /Line 2/);
});

test('each notation marks the counts its own way', () => {
  const crow = draw(SHOP);
  assert.match(crow, /class="one"/);
  assert.match(crow, /class="many"[^>]*\/><path/);
  const uml = draw(SHOP, { notation: 'uml' });
  assert.match(uml, />1</);
  assert.match(uml, />0\.\.\*</);
  assert.doesNotMatch(uml, /class="many"/);
  const chen = draw(SHOP, { notation: 'chen' });
  assert.match(chen, />N</);
  assert.match(chen, /text-decoration="underline">id</);
});

test('the one side is drawn left of the many side, whichever is written first', () => {
  for (const text of ['A ||--o{ B', 'B }o--|| A']) assert.ok(leftOf(draw(text), 'A') < leftOf(draw(text), 'B'));
});

test('a table gets its colour from its keys', () => {
  const svg = draw('entity A {\n  id PK\n}\nentity B {\n  id PK\n  a_id FK\n}\nentity C {\n  a_id PK FK\n  b_id PK FK\n}');
  for (const words of ['Stands alone', 'Belongs to another', 'Joins two together']) assert.ok(svg.includes(words));
  assert.ok(!draw('entity A').includes('Stands alone'), 'one colour needs no key');
});

test('an entity related to itself and a loop between two both draw', () => {
  for (const notation of ['crow', 'uml', 'chen']) for (const lines of ['straight', 'curved', 'right']) {
    assert.doesNotMatch(draw('entity A {\n  id PK\n}\nA |o..o{ A : under\nA ||--o{ B\nB ||--o{ A', { notation, lines }), /NaN|undefined/);
  }
});
