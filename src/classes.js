// Read a class diagram written as text.
//
//   class Order {
//     +id: string
//     +total(): Money
//   }
//   interface Payable
//   Customer "1" --> "*" Order : places
//   Order *-- LineItem : contains
//   Order ..|> Payable
//
// A class named in a relation before it is declared is added as an empty box.
import { DiagramError, lines } from './errors.js';

const NAME = String.raw`[A-Za-z_][\w]*`;
const DECLARE = new RegExp(String.raw`^(abstract\s+class|class|interface)\s+(${NAME})\s*(\{)?\s*(\})?$`);
// The arrows this reads, and what each one means in UML.
const ARROWS = {
  '--|>': 'inherits',
  '..|>': 'implements',
  '*--': 'composition',
  'o--': 'aggregation',
  '-->': 'association',
  '..>': 'dependency',
  '--': 'link',
};
const ARROW = Object.keys(ARROWS).map((a) => a.replace(/[.*|]/g, '\\$&')).join('|');
const RELATION = new RegExp(String.raw`^(${NAME})\s*(?:"([^"]*)"\s*)?(${ARROW})\s*(?:"([^"]*)"\s*)?(${NAME})\s*(?::\s*(.*))?$`);

export function parseClasses(text) {
  const diagram = { kind: 'class', title: '', classes: [], relations: [] };
  const known = new Map();
  const add = (name, line) => {
    if (!known.has(name)) {
      const entry = { name, line, kind: 'class', attributes: [], methods: [] };
      known.set(name, entry);
      diagram.classes.push(entry);
    }
    return known.get(name);
  };

  let open = null;
  for (const { number, text: line } of lines(text)) {
    let match;
    if (open) {
      if (line === '}') { open = null; continue; }
      // members with brackets are methods, the rest are attributes
      (line.includes('(') ? open.methods : open.attributes).push({ line: number, text: line });
    } else if (line.startsWith('title ')) {
      diagram.title = line.slice(6).trim();
    } else if ((match = DECLARE.exec(line))) {
      const [, keyword, name, brace, close] = match;
      if (known.has(name) && (known.get(name).declared)) throw new DiagramError(number, `"${name}" is already declared.`);
      const entry = add(name, number);
      entry.line = number;
      entry.kind = keyword.startsWith('abstract') ? 'abstract' : keyword;
      entry.declared = true;
      if (brace && !close) open = entry;
    } else if ((match = RELATION.exec(line))) {
      const [, from, fromCount = '', arrow, toCount = '', to, label = ''] = match;
      add(from, number);
      add(to, number);
      diagram.relations.push({ line: number, from, to, type: ARROWS[arrow], fromCount, toCount, label: label.trim() });
    } else {
      throw new DiagramError(number, `I can't read "${line}". Expected a class, an interface, or a relation like "A --> B".`);
    }
  }
  if (open) throw new DiagramError(lines(text).at(-1).number, `The class "${open.name}" is missing its closing }.`);
  if (!diagram.classes.length) throw new DiagramError(1, 'The diagram is empty. Add a class like "class Order".');
  for (const entry of diagram.classes) delete entry.declared;
  return diagram;
}
