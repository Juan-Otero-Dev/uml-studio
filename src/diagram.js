// From text to a finished drawing.
import { resolve } from './look.js';
import { parseSequence } from './sequence.js';
import { renderSequence } from './render-sequence.js';

export function draw(text, style) {
  return renderSequence(parseSequence(text), resolve(style));
}
