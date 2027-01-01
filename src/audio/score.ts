/**
 * A Valsa de Velhart: um tema de 16 compassos em ré menor e seus arranjos.
 * Tudo em dados puros; o sequenciador só lê.
 */
export type Mood = 'title' | 'day' | 'night' | 'council' | 'clock' | 'dawn' | 'ruin';

/** [tempo do compasso, nota MIDI, duração em tempos] */
type Phrase = Array<[beat: number, note: number, length: number]>;

const THEME: Phrase[] = [
  [[0, 69, 1], [1, 74, 1], [2, 76, 1]], [[0, 77, 2], [2, 76, 1]], [[0, 74, 1], [1, 70, 1], [2, 74, 1]], [[0, 73, 2], [2, 69, 1]],
  [[0, 74, 1], [1, 77, 1], [2, 81, 1]], [[0, 82, 2], [2, 81, 1]], [[0, 79, 1], [1, 77, 1], [2, 74, 1]], [[0, 76, 3]],
  [[0, 81, 1.5], [1.5, 79, 0.5], [2, 77, 1]], [[0, 81, 2], [2, 84, 1]], [[0, 82, 1], [1, 81, 1], [2, 77, 1]], [[0, 79, 2], [2, 74, 1]],
  [[0, 76, 1], [1, 79, 1], [2, 82, 1]], [[0, 81, 1], [1, 79, 1], [2, 73, 1]], [[0, 74, 3]], [],
];

/** Baixo e tríade de cada compasso. */
const CHORDS: number[][] = [
  [38, 62, 65, 69], [38, 62, 65, 69], [43, 62, 67, 70], [45, 61, 64, 67], [38, 62, 65, 69], [46, 62, 65, 70], [43, 62, 67, 70], [45, 61, 64, 69],
  [38, 62, 65, 69], [41, 60, 65, 69], [46, 62, 65, 70], [43, 62, 67, 70], [40, 62, 67, 70], [45, 61, 64, 67], [38, 62, 65, 69], [38, 62, 65, 69],
];

export interface NoteEvent {
  beat: number;
  instrument: string;
  note: number;
  gain: number;
  /** -1 esquerda, 1 direita. */
  pan: number;
  /** Duração em tempos, para quem sustenta. Sem ela, a nota morre sozinha. */
  length?: number;
}

export const TEMPO: Record<Mood, number> = { title: 84, day: 92, night: 62, council: 104, clock: 60, dawn: 72, ruin: 54 };
export const BEATS = 3;

const major = (note: number): number => (note % 12 === 5 ? note + 1 : note % 12 === 10 ? note + 1 : note % 12 === 0 ? note + 1 : note);

/**
 * Notas de um compasso. `tension` vai de 0 a 1 e adensa o arranjo; `dice` é um
 * sorteio de 0 a 1 por chamada, para a repetição nunca soar idêntica.
 */
export function arrange(mood: Mood, bar: number, tension: number, dice: () => number): NoteEvent[] {
  const at = bar % THEME.length;
  const verse = Math.floor(bar / THEME.length);
  const [bass, ...triad] = CHORDS[at];
  const melody = THEME[at];
  const out: NoteEvent[] = [];
  const add = (beat: number, instrument: string, note: number, gain: number, pan = 0) => out.push({ beat, instrument, note, gain, pan });

  switch (mood) {
    case 'title':
      if (at % 2 === 0) add(0, 'pad', bass + 12, 0.2);
      if (at % 4 === 0) add(0, 'choir', triad[0], 0.12);
      add(0, 'pizz', bass, 0.4, -0.2);
      for (const beat of [1, 2]) for (const n of triad) add(beat, 'harpsi', n, 0.1, 0.25);
      for (const [beat, note] of melody) add(beat, verse % 2 === 0 ? 'box' : 'harpsi', note + (verse % 2 === 0 ? 12 : 0), 0.3, -0.1);
      if (verse % 2 === 1) for (const [beat, note, length] of melody) if (length >= 2) add(beat, 'cello', note - 24, 0.28, -0.3);
      break;
    case 'day':
      add(0, 'pizz', bass, 0.34 + tension * 0.1, -0.25);
      if (tension > 0.25 || dice() < 0.5) add(2, 'pizz', triad[Math.floor(dice() * 3)] - 12, 0.2, -0.1);
      if (at % 4 === 0) add(0, 'pad', triad[0], 0.13 + tension * 0.06);
      // O tema aparece em pedaços; o silêncio também investiga
      if (verse % 3 === 1 || (verse % 3 === 2 && at >= 8)) for (const [beat, note] of melody) add(beat, 'harpsi', note, 0.15, 0.3);
      else if (at % 4 === 2 && dice() < 0.7) for (const [beat, note] of melody.slice(0, 2)) add(beat, 'celesta', note + 12, 0.1, 0.35);
      if (tension > 0.55) for (const beat of [0, 1, 2]) add(beat + 0.5, 'celloShort', bass, 0.1 + tension * 0.12, -0.35);
      break;
    case 'night':
      if (at % 2 === 0) add(0, 'pad', bass + 12, 0.26, -0.15);
      if (at % 4 === 2) add(0, 'choir', triad[1], 0.12, 0.2);
      if (dice() < 0.62) for (const [beat, note] of melody) add(beat, 'box', note + 12, 0.17, 0.15);
      if (at % 8 === 7) add(0, 'cello', bass, 0.24, -0.3);
      break;
    case 'council': {
      // Ostinato em colcheias: ré, ré, mi bemol. O relógio corre dentro dele
      const figure = [0, 0, 1, 0, 0, at % 2 ? -1 : 1];
      figure.forEach((step, i) => add(i / 2, 'celloShort', bass + step, (i === 0 ? 0.34 : 0.2) + tension * 0.1, -0.2));
      add(0, 'drum', 0, 0.22 + tension * 0.3);
      if (tension > 0.5) add(1.5, 'drum', 0, 0.16 + tension * 0.16);
      if (at % 2 === 0) add(0, 'pad', triad[0], 0.18);
      if (at % 4 === 0) add(0, 'choir', triad[2], 0.1 + tension * 0.1);
      if (at >= 8 || tension > 0.6) for (const [beat, note, length] of melody) if (length >= 1) add(beat, 'cello', note - 12, 0.17, 0.25);
      break;
    }
    case 'clock':
      if (at % 2 === 0) add(0, 'pad', bass + 12, 0.22);
      add(0, 'celesta', triad[at % 3] + 12, 0.1, 0.3);
      if (verse % 2 === 1) for (const [beat, note] of melody) add(beat, 'box', note + 12, 0.17, -0.1);
      if (at % 8 === 4) add(0, 'choir', triad[0], 0.12);
      break;
    case 'dawn':
      // O mesmo tema, com a terça maior: a noite acabou
      if (at % 2 === 0) add(0, 'pad', major(bass + 12), 0.22);
      add(0, 'pizz', major(bass), 0.3, -0.2);
      triad.forEach((n, i) => add(i, 'harpsi', major(n), 0.11, 0.25));
      for (const [beat, note, length] of melody) add(beat, length >= 2 ? 'cello' : 'celesta', major(note) - (length >= 2 ? 12 : 0), 0.24, -0.1);
      break;
    case 'ruin':
      // Corda acabando: notas faltam e o compasso arrasta
      if (at % 4 === 0) add(0, 'pad', bass, 0.24);
      for (const [beat, note] of melody) if (dice() > 0.35 + (bar % 32) * 0.012) add(beat + dice() * 0.12, 'box', note + 11, 0.18);
      break;
  }
  return out;
}

type Sting = Array<[second: number, instrument: string, note: number, gain: number]>;

/** Vinhetas curtas fora do compasso, escritas em ré: a mesa as leva para o tom da trilha. Várias por momento. */
export const STINGERS: Record<'discovery' | 'death' | 'victory' | 'defeat', Sting[]> = {
  discovery: [
    [[0, 'pizz', 38, 0.5], [0, 'harpsi', 62, 0.2], [0.07, 'harpsi', 65, 0.2], [0.14, 'harpsi', 68, 0.2], [0.21, 'harpsi', 71, 0.2], [0.28, 'harpsi', 74, 0.22], [0.35, 'celesta', 80, 0.22], [0.1, 'cello', 44, 0.35]],
    [[0, 'pizz', 38, 0.5], [0, 'vibes', 69, 0.24], [0.16, 'vibes', 73, 0.24], [0.32, 'vibes', 76, 0.26], [0.1, 'cello', 45, 0.34], [0.5, 'celesta', 86, 0.16]],
    [[0, 'harp', 50, 0.34], [0.05, 'harp', 57, 0.3], [0.1, 'harp', 62, 0.3], [0.15, 'harp', 65, 0.3], [0.2, 'harp', 69, 0.3], [0.25, 'harp', 73, 0.32], [0.08, 'cello', 43, 0.34], [0.45, 'clarinet', 73, 0.16]],
    [[0, 'pizz', 38, 0.5], [0.12, 'pizz', 44, 0.4], [0.24, 'pizz', 50, 0.4], [0.36, 'piano', 68, 0.26], [0.36, 'piano', 74, 0.24], [0.1, 'cello', 41, 0.34]],
  ],
  death: [
    [[0, 'cello', 38, 0.55], [0, 'cello', 39, 0.4], [0.02, 'cello', 45, 0.3], [0, 'drum', 0, 0.8], [0.5, 'drum', 0, 0.5], [0.1, 'choir', 50, 0.3]],
    [[0, 'organ', 38, 0.5], [0, 'organ', 44, 0.3], [0, 'organ', 50, 0.24], [0, 'drum', 0, 0.8], [0.7, 'drum', 0, 0.45], [0.05, 'cello', 39, 0.4]],
    [[0, 'piano', 38, 0.6], [0, 'piano', 39, 0.4], [0.02, 'tremolo', 62, 0.3], [0.02, 'tremolo', 63, 0.24], [0, 'drum', 0, 0.8], [0.34, 'drum', 0, 0.4]],
  ],
  victory: [
    [[0, 'pizz', 38, 0.5], [0, 'cello', 50, 0.35], [0, 'celesta', 74, 0.3], [0.16, 'celesta', 78, 0.3], [0.32, 'celesta', 81, 0.3], [0.5, 'celesta', 86, 0.35], [0.5, 'cello', 54, 0.35], [0.5, 'cello', 57, 0.35], [0.5, 'pizz', 38, 0.5], [0.4, 'choir', 62, 0.22]],
    [[0, 'piano', 50, 0.4], [0.14, 'piano', 57, 0.34], [0.28, 'piano', 62, 0.34], [0.42, 'piano', 66, 0.34], [0.56, 'piano', 69, 0.36], [0.56, 'cello', 50, 0.34], [0.56, 'flute', 78, 0.22], [0.9, 'flute', 81, 0.24]],
    [[0, 'harp', 50, 0.34], [0.07, 'harp', 54, 0.3], [0.14, 'harp', 57, 0.3], [0.21, 'harp', 62, 0.3], [0.28, 'harp', 66, 0.3], [0.35, 'harp', 69, 0.32], [0.42, 'harp', 74, 0.34], [0.42, 'cello', 50, 0.36], [0.42, 'cello', 57, 0.3], [0.6, 'celesta', 86, 0.24]],
  ],
  defeat: [
    [[0, 'cello', 50, 0.45], [0.55, 'cello', 49, 0.45], [1.1, 'cello', 48, 0.45], [1.7, 'cello', 46, 0.5], [1.7, 'cello', 38, 0.5], [1.7, 'drum', 0, 0.7]],
    [[0, 'clarinet', 62, 0.3], [0.6, 'clarinet', 61, 0.3], [1.2, 'clarinet', 57, 0.32], [1.9, 'organ', 38, 0.44], [1.9, 'organ', 53, 0.26], [1.9, 'drum', 0, 0.6]],
  ],
};
