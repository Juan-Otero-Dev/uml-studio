// Pick the right parser and renderer from the text itself: entities make an entity diagram, classes and
// interfaces make a class diagram, and anything else is a sequence diagram.
import { lines } from './errors.js';
import { resolve } from './look.js';
import { parseSequence } from './sequence.js';
import { renderSequence } from './render-sequence.js';
import { parseClasses } from './classes.js';
import { renderClasses } from './render-classes.js';
import { isEntityLine, parseEntities } from './entities.js';
import { renderEntities } from './render-entities.js';

const CLASS_LINE = /^(abstract\s+class|class|interface)\s/;
const KINDS = {
  entity: (text, look) => renderEntities(parseEntities(text), look),
  class: (text, look) => renderClasses(parseClasses(text), look),
  sequence: (text, look) => renderSequence(parseSequence(text), look),
};

// The first line that belongs to one kind decides, so a stray line gets that kind's error message.
export function kindOf(text) {
  for (const line of lines(text)) {
    if (isEntityLine(line.text)) return 'entity';
    if (CLASS_LINE.test(line.text)) return 'class';
  }
  return 'sequence';
}

export function draw(text, style) {
  return KINDS[kindOf(text)](text, resolve(style));
}
