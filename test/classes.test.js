import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseClasses } from '../src/classes.js';
import { kindOf } from '../src/diagram.js';

test('members with brackets are methods, the rest are attributes', () => {
  const { classes } = parseClasses('class Order {\n  +id: string\n  +total(): Money\n}');
  assert.deepEqual(classes, [{ name: 'Order', line: 1, kind: 'class', attributes: [{ line: 2, text: '+id: string' }], methods: [{ line: 3, text: '+total(): Money' }] }]);
});

test('interfaces, abstract classes and one-line empty classes', () => {
  const { classes } = parseClasses('interface Payable\nabstract class Shape {}\nclass Empty');
  assert.deepEqual(classes.map((c) => [c.name, c.kind]), [['Payable', 'interface'], ['Shape', 'abstract'], ['Empty', 'class']]);
});

test('relations read their type, counts and label', () => {
  const { relations } = parseClasses('Customer "1" --> "*" Order : places\nOrder *-- LineItem\nCard ..|> Payable\nAdmin --|> User');
  assert.deepEqual(relations[0], { line: 1, from: 'Customer', to: 'Order', type: 'association', fromCount: '1', toCount: '*', label: 'places' });
  assert.deepEqual(relations.slice(1).map((r) => r.type), ['composition', 'implements', 'inherits']);
});

test('a class used before it is declared keeps its place and takes the declared kind', () => {
  const { classes } = parseClasses('Card ..|> Payable\ninterface Payable');
  assert.deepEqual(classes.map((c) => [c.name, c.kind]), [['Card', 'class'], ['Payable', 'interface']]);
});

test('errors name the line', () => {
  assert.throws(() => parseClasses('class A {\n  +id'), /Line 2: The class "A" is missing its closing \}/);
  assert.throws(() => parseClasses('class A\nA ==> B'), /Line 2: I can't read "A ==> B"/);
  assert.throws(() => parseClasses('class A\nclass A'), /Line 2: "A" is already declared/);
});

test('the text decides which kind of diagram it is', () => {
  assert.equal(kindOf('A -> B: Hi'), 'sequence');
  assert.equal(kindOf("' orders\nclass Order"), 'class');
});
