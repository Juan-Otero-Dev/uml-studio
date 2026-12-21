// Small helpers shared by both renderers: escaping, text width and the outer <svg> wrapper.

export const FONT = 13;
// System fonts at 13px average close to 7.4px a character. The page has no fonts to measure in tests,
// so an estimate keeps layout the same everywhere, and boxes get padding to absorb the difference.
const CHAR_WIDTH = 7.4;

export const textWidth = (text) => Math.ceil(String(text).length * CHAR_WIDTH);

export function escape(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

export function text(x, y, value, extra = '') {
  return `<text x="${x}" y="${y}" ${extra}>${escape(value)}</text>`;
}

// The arrowheads both diagrams use: filled for calls, open for replies and associations, hollow for inheritance.
const MARKERS = `<defs>
  <marker id="filled" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#1d1d1f"/></marker>
  <marker id="open" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10" fill="none" stroke="#1d1d1f" stroke-width="1.2"/></marker>
  <marker id="hollow" viewBox="0 0 12 12" refX="12" refY="6" markerWidth="12" markerHeight="12" orient="auto-start-reverse"><path d="M0,0 L12,6 L0,12 z" fill="#fff" stroke="#1d1d1f" stroke-width="1.2"/></marker>
  <marker id="diamond" viewBox="0 0 16 10" refX="0" refY="5" markerWidth="14" markerHeight="9" orient="auto-start-reverse"><path d="M0,5 L8,0 L16,5 L8,10 z" fill="#1d1d1f"/></marker>
</defs>`;

export function svg(width, height, title, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escape(title || 'Diagram')}" font-family="system-ui, sans-serif" font-size="${FONT}">
<title>${escape(title || 'Diagram')}</title>
${MARKERS}
<rect width="100%" height="100%" fill="#fff"/>
${body}
</svg>`;
}
