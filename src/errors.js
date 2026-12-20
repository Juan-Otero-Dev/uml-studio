// One error type for every diagram, carrying the line it came from so the editor can point at it.
export class DiagramError extends Error {
  constructor(line, message) {
    super(`Line ${line}: ${message}`);
    this.line = line;
  }
}

// Split text into numbered, trimmed lines, dropping blanks and ' comments.
export function lines(text) {
  return text.split('\n')
    .map((raw, index) => ({ number: index + 1, text: raw.trim() }))
    .filter((line) => line.text && !line.text.startsWith("'"));
}
