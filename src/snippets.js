// The "Add" buttons above the text. Each one writes a small piece that is correct as it stands, using names
// already in the diagram, so someone who has never seen this syntax can start from it.
const fresh = (base, names) => {
  let number = 1;
  while (names.includes(`${base}${number}`)) number++;
  return `${base}${number}`;
};
// The two newest names, or made-up ones when there are not enough yet.
const pair = (names, base) => {
  const [a, b] = names.slice(-2);
  if (b) return [a, b];
  return a ? [a, fresh(base, names)] : [`${base}1`, `${base}2`];
};

export const SNIPPETS = {
  entity: {
    Table: (names) => `\n\nentity ${fresh('Table', names)} {\n  id: int PK\n  name: text\n}`,
    Link: (names) => { const [a, b] = pair(names, 'Table'); return `\n${a} ||--o{ ${b} : has`; },
  },
  class: {
    Class: (names) => `\n\nclass ${fresh('Class', names)} {\n  +name: string\n  +save(): void\n}`,
    Link: (names) => { const [a, b] = pair(names, 'Class'); return `\n${a} --> ${b} : uses`; },
  },
  sequence: {
    Person: (names) => `\nactor ${fresh('Person', names)}`,
    Message: (names) => { const [a, b] = pair(names, 'Person'); return `\n${a} -> ${b}: Says hello`; },
    Reply: (names) => { const [a, b] = pair(names, 'Person'); return `\n${b} --> ${a}: Answers`; },
    Note: (names) => `\nnote over ${names.at(-1)}: Remember this`,
  },
};
