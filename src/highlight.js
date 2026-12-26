// Colour one line of diagram text for the editor.
const escape = (text) => text.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const paint = (kind, text) => `<span class="${kind}">${escape(text)}</span>`;

// Tried in this order at every position. Anything no rule matches is left plain.
const RULES = [
  ['string', /"[^"]*"/],
  ['arrow', /\|\|(?:--|\.\.)\S{2}|\|o(?:--|\.\.)\S{2}|\}[|o](?:--|\.\.)\S{2}|--\|>|\.\.\|>|-->|\.\.>|\*--|o--|->|--/],
  ['key', /\b(?:PK|FK|UK)\b/],
  ['type', /:.*?(?=\s+(?:PK|FK|UK)\b|$)/],
];
const KEYWORD = /^(\s*)(title|entity|abstract\s+class|class|interface|actor|participant|note\s+over)(?=\s)/;
const PATTERN = new RegExp(RULES.map(([, pattern]) => `(${pattern.source})`).join('|'), 'g');

export function highlight(line) {
  if (/^\s*'/.test(line)) return paint('comment', line);
  const [start = '', indent = '', keyword = ''] = KEYWORD.exec(line) ?? [];
  const rest = line.slice(start.length);
  let out = indent + (keyword && paint('word', keyword));
  if (keyword === 'title') return out + escape(rest);
  let last = 0;
  for (const match of rest.matchAll(PATTERN)) {
    out += escape(rest.slice(last, match.index)) + paint(RULES[match.slice(1).findIndex((part) => part !== undefined)][0], match[0]);
    last = match.index + match[0].length;
  }
  return out + escape(rest.slice(last));
}
