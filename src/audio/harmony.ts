/** Cifras e melodias em texto, para as peças caberem numa página e poderem ser conferidas por teste. */
const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUALITY: Record<string, number[]> = {
  '': [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], m7b5: [0, 3, 6, 10],
};

export interface Chord {
  /** Baixo, a oitava de 36 a 47: mais grave, um alto-falante pequeno não toca. */
  bass: number;
  /** Graus do acorde, de 0 a 11. */
  classes: number[];
  /** As mesmas notas juntas, perto do meio do teclado, em ordem. */
  close: number[];
}

export function chord(name: string): Chord {
  const [, letter, accidental, kind] = /^([A-G])([#b]?)(.*)$/.exec(name) ?? [];
  const shape = QUALITY[kind];
  if (!letter || !shape) throw new Error(`Cifra desconhecida: ${name}`);
  const root = (STEPS[letter] + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0) + 12) % 12;
  const classes = shape.map((step) => (root + step) % 12);
  return { bass: 36 + root, classes, close: classes.map((c) => 59 + ((c - 59 + 120) % 12)).sort((a, b) => a - b) };
}

export type Phrase = Array<[beat: number, note: number, length: number]>;

/** "D5/1 F5/.5 -/1": nota, oitava e duração em tempos. Traço é pausa. */
export function phrase(text: string): Phrase {
  const out: Phrase = [];
  let beat = 0;
  for (const token of text.trim().split(/\s+/)) {
    const [name, span] = token.split('/');
    const length = Number(span);
    if (name !== '-') {
      const [, letter, accidental, octave] = /^([A-G])([#b]?)(\d)$/.exec(name) ?? [];
      if (!letter) throw new Error(`Nota desconhecida: ${token}`);
      out.push([beat, 12 * (Number(octave) + 1) + STEPS[letter] + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0), length]);
    }
    beat += length;
  }
  return out;
}

export const spanOf = (text: string): number => text.trim().split(/\s+/).reduce((sum, token) => sum + Number(token.split('/')[1]), 0);
