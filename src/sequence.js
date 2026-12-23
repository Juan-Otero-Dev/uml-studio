// Read a sequence diagram written as text into a plain object the renderer can draw.
//
//   title Checkout
//   participant Shopper
//   participant "Web store" as Store
//   Shopper -> Store: Add to cart
//   Store --> Shopper: Cart updated
//   note over Store: Saves the cart
//
// A participant used in a message before it is declared is added on the spot, in the order it first appears.
import { DiagramError, lines } from './errors.js';

const NAME = String.raw`[A-Za-z_][\w]*`;
const DECLARE = new RegExp(String.raw`^(participant|actor)\s+(?:"([^"]+)"\s+as\s+(${NAME})|(${NAME}))$`);
const MESSAGE = new RegExp(String.raw`^(${NAME})\s*(-->|->)\s*(${NAME})\s*(?::\s*(.*))?$`);
const NOTE = new RegExp(String.raw`^note\s+over\s+(${NAME})(?:\s*,\s*(${NAME}))?\s*:\s*(.+)$`);

export function parseSequence(text) {
  const diagram = { kind: 'sequence', title: '', participants: [], steps: [] };
  const known = new Map();

  const participant = (id, line, label = id, kind = 'participant') => {
    if (!known.has(id)) {
      const entry = { id, line, label, kind };
      known.set(id, entry);
      diagram.participants.push(entry);
    }
    return known.get(id);
  };

  for (const { number, text: line } of lines(text)) {
    let match;
    if (line.startsWith('title ')) {
      diagram.title = line.slice(6).trim();
    } else if ((match = DECLARE.exec(line))) {
      const [, kind, quoted, alias, plain] = match;
      const id = alias ?? plain;
      if (known.has(id)) throw new DiagramError(number, `"${id}" is already declared.`);
      participant(id, number, quoted ?? plain, kind);
    } else if ((match = MESSAGE.exec(line))) {
      const [, from, arrow, to, label = ''] = match;
      participant(from, number);
      participant(to, number);
      // a dashed arrow is a reply, by the usual UML convention
      diagram.steps.push({ type: 'message', line: number, from, to, text: label.trim(), reply: arrow === '-->' });
    } else if ((match = NOTE.exec(line))) {
      const [, first, second, label] = match;
      for (const id of [first, second].filter(Boolean)) {
        if (!known.has(id)) throw new DiagramError(number, `The note is over "${id}", who is not in the diagram yet.`);
      }
      diagram.steps.push({ type: 'note', line: number, over: [first, second].filter(Boolean), text: label.trim() });
    } else {
      throw new DiagramError(number, `I can't read "${line}". Expected a message like "A -> B: text", a participant, a note, or a title.`);
    }
  }
  if (!diagram.participants.length) throw new DiagramError(1, 'The diagram is empty. Add a message like "A -> B: Hello".');
  return diagram;
}
