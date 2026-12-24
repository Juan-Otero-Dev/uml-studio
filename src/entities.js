// Read an entity relationship diagram written as text.
//
//   entity Order {
//     id: int PK
//     customer_id: int FK
//   }
//   Customer ||--o{ Order : places
//
// Each end of a relation says how many: || exactly one, |o or o| zero or one, }| or |{ one or more, }o or o{ zero or more.
// A solid line (--) means the child can't exist without its parent, and a dashed one (..) means it can.
import { DiagramError, lines } from './errors.js';

const NAME = String.raw`[A-Za-z_][\w]*`;
const DECLARE = new RegExp(String.raw`^entity\s+(${NAME})\s*(\{)?\s*(\})?$`);
const RELATION = new RegExp(String.raw`^(${NAME})\s*(\|\||\|o|\}\||\}o)(--|\.\.)(\|\||o\||\|\{|o\{)\s*(${NAME})\s*(?::\s*(.*))?$`);
const FIELD = new RegExp(String.raw`^(${NAME})(?:\s*:\s*(\S.*?))?((?:\s+(?:PK|FK|UK))*)$`);
const KEYS = /^(?:PK|FK|UK)(?:\s+(?:PK|FK|UK))*$/;

export const isEntityLine = (line) => /^entity\s/.test(line) || RELATION.test(line);

const count = (mark) => ({ least: mark.includes('o') ? 0 : 1, many: /[{}]/.test(mark) });

export function parseEntities(text) {
  const diagram = { kind: 'entity', title: '', entities: [], relations: [] };
  const known = new Map();
  const declared = new Set();
  const add = (name, line) => {
    if (!known.has(name)) {
      known.set(name, { name, line, fields: [] });
      diagram.entities.push(known.get(name));
    }
    return known.get(name);
  };

  let open = null;
  for (const { number, text: line } of lines(text)) {
    let match;
    if (open) {
      if (line === '}') { open = null; continue; }
      if (!(match = FIELD.exec(line)) || KEYS.test(match[2] ?? '')) {
        throw new DiagramError(number, `I can't read the field "${line}". Expected something like "id: int PK".`);
      }
      open.fields.push({ line: number, name: match[1], type: match[2] ?? '', keys: match[3].trim().split(/\s+/).filter(Boolean) });
    } else if (line.startsWith('title ')) {
      diagram.title = line.slice(6).trim();
    } else if ((match = DECLARE.exec(line))) {
      const [, name, brace, close] = match;
      if (declared.has(name)) throw new DiagramError(number, `"${name}" is already declared.`);
      declared.add(name);
      const entry = add(name, number);
      entry.line = number;
      if (brace && !close) open = entry;
    } else if ((match = RELATION.exec(line))) {
      const [, from, left, line_, right, to, label = ''] = match;
      add(from, number);
      add(to, number);
      diagram.relations.push({ line: number, from, to, fromCount: count(left), toCount: count(right), dashed: line_ === '..', label: label.trim() });
    } else {
      throw new DiagramError(number, `I can't read "${line}". Expected an entity, or a relation like "Customer ||--o{ Order : places".`);
    }
  }
  if (open) throw new DiagramError(lines(text).at(-1).number, `The entity "${open.name}" is missing its closing }.`);
  return diagram;
}
