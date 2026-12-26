// The pictures on the buttons, and the pickers built from them. A picker is a row of ordinary radio buttons
// with a picture on each, so arrow keys and screen readers work without extra code.
import { CHOICES } from './look.js';

const icon = (body) => `<svg viewBox="0 0 32 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const ICONS = {
  Table: '<rect x="6" y="3" width="20" height="18" rx="2"/><path d="M6 9h20M13 9v12"/>',
  Class: '<path d="M16 2l9 5v10l-9 5-9-5V7zM7 7l9 5 9-5M16 12v10"/>',
  Link: '<rect x="2" y="7" width="8" height="10" rx="2"/><rect x="22" y="7" width="8" height="10" rx="2"/><path d="M10 12h12"/>',
  Person: '<circle cx="16" cy="7" r="4.5"/><path d="M7 22c0-11 18-11 18 0"/>',
  Message: '<path d="M4 12h23M20 5l7 7-7 7"/>',
  Reply: '<path d="M28 12h-3M20 12h-3M12 12H5M12 5l-7 7 7 7"/>',
  Note: '<path d="M7 3h18v12l-6 6H7zM25 15h-6v6"/>',
  crow: '<path d="M2 12h28M30 5L19 12l11 7M7 6v12"/>',
  uml: '<path d="M2 19h28"/><g fill="currentColor" stroke="none" font-size="13" font-weight="700"><text x="3" y="14">1</text><text x="22" y="16">*</text></g>',
  chen: '<path d="M2 12h5M25 12h5M7 12l9-8 9 8-9 8z"/>',
  right: '<path d="M4 5h12v14h12"/>', curved: '<path d="M4 5c14 0 10 14 24 14"/>', straight: '<path d="M4 5l24 14"/>',
  words: '<path d="M6 5h20M6 12h14M6 19h17"/>', minus: '<path d="M9 12h14"/>', plus: '<path d="M9 12h14M16 5v14"/>',
};
export const face = (name, label) => `${icon(ICONS[name])}<span>${label}</span>`;

// Fill a fieldset with one radio button per option. Setting `value` from code does not count as a choice.
export function picker(root, name, chosen) {
  const inputs = Object.entries(CHOICES[name]).map(([value, title]) => {
    const label = document.createElement('label');
    label.className = name === 'look' ? `swatch swatch--${value}` : 'tool';
    const input = Object.assign(document.createElement('input'), { type: 'radio', name, value });
    input.addEventListener('change', () => chosen(value));
    const body = document.createElement('span');
    body.className = 'face';
    body.innerHTML = name === 'look' ? title : face(value, title);
    label.append(input, body);
    root.append(label);
    return input;
  });
  return { set value(next) { for (const input of inputs) input.checked = input.value === next; } };
}
