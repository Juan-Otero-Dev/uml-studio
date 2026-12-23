// How a diagram looks, kept apart from what it says. The same text can be drawn in any of these.
export const CHOICES = {
  look: { bold: 'Bold', neon: 'Neon', sketch: 'Sketch' },
  notation: { crow: "Crow's foot", uml: 'UML counts', chen: 'Chen' },
  lines: { right: 'Right angle', curved: 'Curved', straight: 'Straight' },
};

// Colour always means something: `main` things stand alone, `part` things belong to another, `join` things connect.
// `wide` is how wide an average letter is for its size, because there is nothing to measure text with in tests.
const LOOKS = {
  bold: {
    lines: 'right', paper: '#f6f4ee', ink: '#1f1a17', soft: '#665d57', line: '#1f1a17', weight: 2.2, radius: 3,
    font: "'Avenir Next', 'Segoe UI', system-ui, sans-serif", wide: 0.56,
    roles: {
      main: { edge: '#f04e00', fill: '#fff0e4', on: '#ffffff' },
      part: { edge: '#2b2724', fill: '#ffffff', on: '#ffffff' },
      join: { edge: '#1c7f72', fill: '#dcefeb', on: '#ffffff' },
    },
    note: { edge: '#d9a800', fill: '#ffe58a' },
  },
  neon: {
    lines: 'curved', paper: '#101212', ink: '#ffffff', soft: '#b4bfc4', line: '#c3ced2', weight: 2, radius: 9,
    font: "system-ui, 'Segoe UI', sans-serif", wide: 0.56,
    roles: {
      main: { edge: '#4b86ff', fill: '#14234f', on: '#ffffff' },
      part: { edge: '#2fbf6c', fill: '#0f2f1e', on: '#06210f' },
      join: { edge: '#ff5a5f', fill: '#3d1418', on: '#2c0507' },
    },
    note: { edge: '#e2b93b', fill: '#3b300c' },
  },
  sketch: {
    lines: 'straight', paper: '#ffffff', ink: '#1e1e1e', soft: '#5c5c5c', line: '#1e1e1e', weight: 1.7, radius: 0, rough: true,
    font: "'Chalkboard SE', 'Segoe Print', 'Comic Neue', cursive", wide: 0.58,
    roles: {
      main: { edge: '#d92626', fill: '#ffffff', shade: '#ffc2c2', on: '#d92626' },
      part: { edge: '#1e1e1e', fill: '#ffffff', shade: '#dedede', on: '#1e1e1e' },
      join: { edge: '#1f66cf', fill: '#ffffff', shade: '#bcd6ff', on: '#1f66cf' },
    },
    note: { edge: '#c99700', fill: '#fff3b8' },
  },
};

// Fill in anything not chosen, and refuse a value that is not on the list. Each look brings its own kind of line.
export function resolve(chosen = {}) {
  const look = chosen.look ?? 'bold';
  const pick = { look, notation: chosen.notation ?? 'crow', lines: chosen.lines ?? LOOKS[look]?.lines };
  for (const [name, options] of Object.entries(CHOICES)) {
    if (!Object.hasOwn(options, pick[name])) throw new Error(`Unknown ${name} "${pick[name]}".`);
  }
  return { ...LOOKS[look], ...pick };
}
