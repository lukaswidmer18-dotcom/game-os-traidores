import { chord, Chord, phrase, Phrase } from './harmony';
import { arrange as waltz, BEATS, Mood as WaltzMood, NoteEvent, TEMPO } from './score';

/**
 * O repertório. Cada peça tem melodia, harmonia, compasso e andamento
 * próprios. `programme` diz quais cabem em cada cena; a mesa de som sorteia
 * sem repetir a última e deixa um silêncio entre uma e outra.
 */
export type Mood = WaltzMood | 'scene' | 'memory';

type Add = (beat: number, instrument: string, note: number, gain: number, pan?: number, length?: number) => void;

interface Bar {
  /** Compasso dentro da melodia, e quantas voltas ela já deu. */
  at: number;
  verse: number;
  chord: Chord;
  next: Chord;
  melody: Phrase;
  tension: number;
  dice: () => number;
  add: Add;
}

export interface Piece {
  id: string;
  title: string;
  /** Tempos por minuto, na unidade de `beats`. */
  tempo: number;
  beats: number;
  /** Compassos de uma volta, e quantas voltas até o silêncio. */
  bars: number;
  verses: number;
  /** Nota fundamental, de 0 a 11: vinhetas e achados entram no tom da trilha. */
  tonic: number;
  /** Desvio, em dB, para todas soarem no volume da cena. */
  play(bar: number, tension: number, dice: () => number): NoteEvent[];
}

interface Sheet extends Omit<Piece, 'bars' | 'play'> {
  chords: string;
  melody: string;
  arrange(bar: Bar): void;
}

export const SHEETS: Sheet[] = [];
/** Arco, sopro e fole param quando a nota acaba. Cordas pinçadas e lâminas ficam soando. */
const SUSTAINED = new Set(['flute', 'clarinet', 'reed', 'cello', 'organ']);

function compose(sheet: Sheet): Piece {
  SHEETS.push(sheet);
  const chords = sheet.chords.trim().split(/\s+/).map(chord);
  const melody = sheet.melody.split('|').map(phrase);
  return {
    id: sheet.id, title: sheet.title, tempo: sheet.tempo, beats: sheet.beats, verses: sheet.verses, tonic: sheet.tonic, bars: chords.length,
    play(bar, tension, dice) {
      const out: NoteEvent[] = [];
      const at = bar % chords.length;
      sheet.arrange({
        at, verse: Math.floor(bar / chords.length), chord: chords[at], next: chords[(at + 1) % chords.length], melody: melody[at], tension, dice,
        add: (beat, instrument, note, gain, pan = 0, length) => out.push({ beat, instrument, note, gain, pan, ...(length && SUSTAINED.has(instrument) ? { length } : {}) }),
      });
      return out;
    },
  };
}

/** A Valsa de Velhart, nos arranjos que já existiam. */
function valse(id: string, title: string, mood: WaltzMood, verses: number): Piece {
  return { id, title, tempo: TEMPO[mood], beats: BEATS, bars: 16, verses, tonic: 2, play: (bar, tension, dice) => waltz(mood, bar, tension, dice) };
}

// --- Jeitos de acompanhar ---

const sing = (b: Bar, instrument: string, gain: number, shift = 0, pan = 0.2): void => {
  for (const [beat, note, length] of b.melody) b.add(beat, instrument, note + shift, gain * (length >= 2 ? 1.08 : 1), pan, length);
};
/** Só as notas longas, em outra voz: um contracanto sem risco de atropelar. */
const shadow = (b: Bar, instrument: string, gain: number, shift: number, pan = -0.3, min = 2): void => {
  for (const [beat, note, length] of b.melody) if (length >= min) b.add(beat, instrument, note + shift, gain, pan, length);
};
/** Baixo que anda: fundamental, terça, quinta e a aproximação do próximo acorde. */
const walk = (b: Bar, gain: number): void => {
  const { bass } = b.chord;
  const third = bass + ((b.chord.classes[1] - b.chord.classes[0] + 12) % 12);
  const fifth = bass + ((b.chord.classes[2] - b.chord.classes[0] + 12) % 12);
  const lead = b.next.bass + (b.next.bass > bass ? -1 : 1);
  [bass, third, fifth, lead].forEach((note, i) => b.add(i, 'pizz', note, gain * (i % 2 ? 0.8 : 1), -0.2));
};
/** Acorde quebrado, subindo e voltando. */
const ripple = (b: Bar, instrument: string, gain: number, steps: number, each: number, pan = -0.15, shift = 0): void => {
  const [x, y, z] = b.chord.close;
  const path = [b.chord.bass + 12, x, y, z, y, x];
  for (let i = 0; i < steps; i++) b.add(i * each, instrument, path[i % path.length] + (i % path.length ? shift : 0), gain * (i === 0 ? 1.25 : 0.85 + b.dice() * 0.2), pan);
};
const hold = (b: Bar, instrument: string, gain: number, every = 2, pan = 0): void => {
  if (b.at % every === 0) for (const n of b.chord.close.slice(0, 2)) b.add(0, instrument, n, gain, pan);
};
/** O aperto do dia: cordas que pulsam, depois tremem. Igual em toda trilha de investigação. */
const press = (b: Bar, beats: number): void => {
  if (b.tension > 0.55) for (let i = 0; i < beats; i++) b.add(i + 0.5, 'celloShort', b.chord.bass, 0.08 + b.tension * 0.1, -0.35);
  if (b.tension > 0.75 && b.at % 2 === 0) b.add(0, 'tremolo', b.chord.close[0], 0.14, 0.2);
};

export const PIECES: Record<string, Piece> = {};
const put = (piece: Piece): Piece => (PIECES[piece.id] = piece);

put(valse('valsa', 'A Valsa de Velhart', 'title', 3));
put(valse('valsa-dia', 'Valsa aos pedaços', 'day', 3));
put(valse('valsa-noite', 'Caixinha de música', 'night', 3));
put(valse('valsa-conselho', 'O ostinato', 'council', 4));
put(valse('valsa-relogio', 'Doze batidas', 'clock', 4));
put(valse('valsa-aurora', 'O amanhecer', 'dawn', 3));
put(valse('valsa-ruina', 'A corda acaba', 'ruin', 3));

// --- De dia, na mansão ---

put(compose({
  id: 'passos', title: 'Passos no corredor', tempo: 100, beats: 4, verses: 3, tonic: 7,
  chords: 'Gm Gm Cm D7 Gm Eb Cm D7 Bb F Gm D7 Eb Cm D7 Gm',
  melody: `-/1 G4/.5 A4/.5 Bb4/1 G4/1 | D5/1.5 C5/.5 Bb4/2 | -/1 C5/.5 D5/.5 Eb5/1 C5/1 | A4/3 -/1 | -/1 G4/.5 A4/.5 Bb4/1 D5/1 | G5/1.5 F5/.5 Eb5/2 | Eb5/1 C5/1 G4/2 | F#4/3 -/1
    | D5/1 F5/1 D5/1 Bb4/1 | C5/1.5 D5/.5 C5/1 A4/1 | Bb4/1 D5/1 G5/1 D5/1 | F#5/2 A5/2 | G5/1 Eb5/1 Bb4/2 | C5/1 Eb5/1 D5/1 C5/1 | A4/1 C5/1 F#4/2 | G4/4`,
  arrange(b) {
    walk(b, 0.3);
    if (b.verse !== 0 || b.at % 4 > 1) for (const beat of [1.5, 3.5]) if (b.dice() < 0.8) for (const n of b.chord.close.slice(0, 3)) b.add(beat, 'harpsi', n, 0.06, 0.3);
    if (b.verse === 1) sing(b, 'clarinet', 0.2);
    else if (b.verse === 2) { sing(b, 'pizz', 0.16, 12, 0.3); shadow(b, 'clarinet', 0.15, -12); }
    else if (b.at % 4 === 1) sing(b, 'celesta', 0.1, 12, 0.35);
    press(b, 4);
  },
}));

put(compose({
  id: 'poeira', title: 'Poeira sobre o piano', tempo: 66, beats: 4, verses: 2, tonic: 0,
  chords: 'Cm Ab Fm G7 Cm Eb Ab G7 Fm Bb Eb Ab Fm Ddim G7 Cm',
  melody: `-/1 G4/1 C5/1 Eb5/1 | Eb5/2 C5/2 | -/1 F4/1 Ab4/1 C5/1 | B4/4 | -/1 G4/1 C5/1 G5/1 | G5/2 Eb5/2 | Eb5/1 F5/1 C5/2 | D5/2 B4/2
    | C5/1 F5/1 Ab5/2 | F5/1 G5/1 D5/2 | Eb5/1 G5/1 Bb5/2 | Ab5/1 G5/1 Eb5/2 | F5/1 Ab4/1 C5/2 | D5/2 F5/2 | D5/1 Eb5/1 B4/2 | C5/4`,
  arrange(b) {
    b.add(0, 'piano', b.chord.bass, 0.26, -0.25);
    b.chord.close.slice(0, 3).forEach((n, i) => b.add(i + 1, 'piano', n - 12, 0.13, -0.15));
    if (b.verse > 0 || b.at >= 8 || b.at % 4 < 2) sing(b, 'piano', 0.24, 0, 0.15);
    if (b.verse > 0) shadow(b, 'cello', 0.15, -12, 0.3);
    if (b.verse > 0) hold(b, 'pad', 0.07, 4);
    press(b, 4);
  },
}));

put(compose({
  id: 'vidros', title: 'Chuva na estufa', tempo: 156, beats: 6, verses: 2, tonic: 4,
  chords: 'Em Em C B7 Em G Am B7 C G Am Em F#dim B7 Em Em',
  melody: `B4/3 E5/2 F#5/1 | G5/3 F#5/2 E5/1 | E5/3 G5/3 | F#5/3 D#5/3 | B4/3 E5/2 F#5/1 | G5/3 B5/3 | A5/2 G5/1 E5/3 | D#5/6
    | G5/3 E5/2 C5/1 | D5/3 B4/3 | C5/3 E5/2 A5/1 | G5/3 E5/3 | F#5/3 C5/2 A4/1 | B4/3 D#5/3 | E5/6 | -/6`,
  arrange(b) {
    ripple(b, 'harp', 0.17, 6, 1);
    if (b.verse === 1 || b.at >= 8) sing(b, 'flute', 0.17);
    if (b.verse === 1) hold(b, 'pad', 0.08, 2);
    if (b.verse === 0 && b.at % 4 === 3) b.add(3, 'celesta', b.chord.close[2] + 24, 0.07, 0.4);
    press(b, 6);
  },
}));

put(compose({
  id: 'inventario', title: 'Inventário', tempo: 138, beats: 5, verses: 5, tonic: 5,
  chords: 'Fm Fm Db C7 Fm Ab Bbm C7',
  melody: `F4/1 Ab4/.5 C5/.5 F5/1 E5/1 F5/1 | C5/2 Ab4/1 F4/2 | Db5/1 F5/1 Ab5/1 F5/2 | E5/2 G5/1 C5/2 | F5/1 Ab5/.5 G5/.5 F5/1 C5/1 Ab4/1 | Eb5/2 C5/1 Ab4/2 | Db5/1 F5/1 Bb5/1 Ab5/1 F5/1 | G5/2 E5/1 C5/2`,
  arrange(b) {
    b.add(0, 'pizz', b.chord.bass, 0.32, -0.25);
    b.add(3, 'pizz', b.chord.bass + 7, 0.22, -0.2);
    for (const beat of [1, 2, 4]) b.add(beat, 'pizz', b.chord.close[beat % 3], 0.13, 0.1);
    if (b.verse === 1 || b.verse === 4) sing(b, 'harpsi', 0.085);
    if (b.verse === 2) sing(b, 'clarinet', 0.17, -12, -0.1);
    if (b.verse === 3) { if (b.at % 2) sing(b, 'celesta', 0.1, 12, 0.35); hold(b, 'pad', 0.08, 2); }
    if (b.verse > 0) b.add(3, 'hat', 0, 0.1, 0.35);
    press(b, 5);
  },
}));

// --- De dia, no trem ---

put(compose({
  id: 'trilhos', title: 'Trilhos molhados', tempo: 120, beats: 4, verses: 3, tonic: 2,
  chords: 'Dm Dm Gm Dm E7 A7 Dm A7 F C Gm Dm Bb Gm A7 Dm',
  melody: `D5/1 F5/.5 E5/.5 D5/1 A4/1 | D5/1.5 E5/.5 F5/2 | G5/1 Bb5/.5 A5/.5 G5/1 D5/1 | F5/3 -/1 | G#5/1 B5/.5 A5/.5 G#5/1 E5/1 | G5/1 E5/1 C#5/2 | D5/1 F5/1 A5/2 | C#5/1 E5/1 A4/2
    | A5/1.5 G5/.5 F5/1 C5/1 | E5/1.5 F5/.5 G5/2 | D5/1 G5/1 Bb5/1 A5/1 | A5/2 F5/2 | D5/1 F5/1 Bb5/1 A5/1 | G5/1 D5/1 Bb4/2 | C#5/1 E5/1 G5/1 E5/1 | D5/4`,
  arrange(b) {
    b.add(0, 'pizz', b.chord.bass, 0.34, -0.25);
    b.add(2, 'pizz', b.chord.bass + 7, 0.26, -0.2);
    for (const beat of [1, 3]) for (const n of b.chord.close.slice(0, 3)) b.add(beat, 'harpsi', n, 0.055, 0.3);
    for (let i = 0; i < 8; i++) if (i % 4 !== 1) b.add(i / 2, 'brush', 0, i % 4 ? 0.1 : 0.17, 0.15);
    if (b.verse === 1) sing(b, 'reed', 0.15);
    else if (b.verse === 2) { sing(b, b.at < 8 ? 'clarinet' : 'reed', 0.16); shadow(b, 'cello', 0.14, -24); }
    else if (b.at % 4 > 1) sing(b, 'reed', 0.11, 0, 0.35);
    press(b, 4);
  },
}));

put(compose({
  id: 'vagao-bar', title: 'Última dose no Vagão-Bar', tempo: 74, beats: 4, verses: 2, tonic: 2,
  chords: 'Gm7 C7 Fmaj7 Bbmaj7 Em7b5 A7 Dm7 Dm7 Gm7 C7 Am7 D7 Gm7 Em7b5 A7 Dm7',
  melody: `-/1 D5/1 F5/1.5 D5/.5 | E5/3 Bb4/1 | -/1 C5/1 E5/1.5 C5/.5 | D5/3 A4/1 | G4/1 Bb4/1 D5/1 E5/1 | C#5/2 G4/2 | A4/1 D5/1 F5/2 | -/4
    | Bb5/1.5 A5/.5 G5/1 D5/1 | E5/2 C5/2 | G5/1.5 E5/.5 C5/2 | F#5/2 D5/2 | Bb4/1 D5/1 G5/2 | E5/1 D5/1 Bb4/2 | A4/1 C#5/1 E5/1 G4/1 | D5/4`,
  arrange(b) {
    walk(b, 0.26);
    // Vassourinha com balanço: a segunda colcheia chega atrasada
    for (const [beat, gain] of [[0, 0.12], [1, 0.2], [1.66, 0.09], [2, 0.12], [3, 0.2], [3.66, 0.09]] as const) b.add(beat, 'brush', 0, gain, 0.2);
    if (b.verse === 0) { sing(b, 'vibes', 0.2); if (b.at % 2) for (const n of b.chord.close.slice(1)) b.add(0.66, 'piano', n, 0.07, -0.2); }
    else { sing(b, b.at < 8 ? 'clarinet' : 'vibes', 0.19); for (const n of b.chord.close) b.add(b.at % 2 ? 1.66 : 0, 'piano', n, 0.07, -0.2); }
    press(b, 4);
  },
}));

put(compose({
  id: 'serra', title: 'A serra pela janela', tempo: 144, beats: 6, verses: 2, tonic: 9,
  chords: 'Am F C G Am Dm E7 E7 F G C Am Dm E7 Am Am',
  melody: `E5/3 C5/2 A4/1 | C5/3 F5/3 | E5/3 G5/3 | D5/6 | E5/3 A5/2 G5/1 | F5/3 D5/3 | E5/3 G#4/3 | B4/6 | A5/3 G5/2 F5/1 | G5/3 D5/3 | E5/3 G5/2 E5/1 | C5/3 A4/3 | D5/3 F5/2 D5/1 | G#4/3 B4/3 | A4/6 | -/6`,
  arrange(b) {
    ripple(b, 'harp', 0.16, 6, 1);
    for (const beat of [0, 3]) b.add(beat, 'brush', 0, beat ? 0.08 : 0.13, 0.2);
    if (b.verse === 1 || b.at >= 8) sing(b, b.verse ? 'flute' : 'clarinet', 0.17);
    if (b.verse) shadow(b, 'cello', 0.15, -12, -0.3, 3);
    press(b, 6);
  },
}));

// --- De madrugada ---

put(compose({
  id: 'corredor', title: 'Ninguém no corredor', tempo: 46, beats: 4, verses: 3, tonic: 10,
  chords: 'Bbm Gb Ebm F7 Bbm Gb Cdim F7',
  melody: `-/2 F5/2 | -/1 Db5/1 Bb4/2 | -/2 Gb5/2 | -/1 Eb5/1 A4/2 | -/2 F5/1 Bb5/1 | Gb5/2 -/2 | -/1 Eb5/1 C5/2 | A4/3 -/1`,
  arrange(b) {
    b.add(0, 'cello', b.chord.bass, 0.14, -0.3);
    hold(b, 'choir', 0.07, 2);
    if (b.verse !== 1) sing(b, 'piano', 0.2, 0, 0.25);
    else sing(b, 'piano', 0.15, 12, 0.3);
    if (b.tension > 0.35) b.add(0, 'tremolo', b.chord.close[0], 0.1 + b.tension * 0.16, 0.2);
    if (b.tension > 0.7) for (const beat of [0, 1, 2, 3]) b.add(beat, 'drum', 0, 0.16 + b.tension * 0.1);
  },
}));

put(compose({
  id: 'velas', title: 'Velas que não aquecem', tempo: 58, beats: 3, verses: 4, tonic: 4,
  chords: 'Em F Em Dm Em C F Em',
  melody: `B5/2 G5/1 | A5/2 F5/1 | G5/1 E5/2 | F5/2 D5/1 | E5/1 G5/1 B5/1 | C6/2 G5/1 | A5/1 C6/1 F5/1 | E5/3`,
  arrange(b) {
    b.add(0, 'tremolo', b.chord.close[0], 0.11 + b.tension * 0.12, -0.2);
    if (b.at % 2 === 0) b.add(0, 'pad', b.chord.bass + 12, 0.2);
    if (b.verse % 2 === 0) { if (b.dice() < 0.8) sing(b, 'celesta', 0.13, 0, 0.25); }
    else sing(b, 'flute', 0.13, -12, 0.1);
    if (b.at === 7) b.add(1, 'bell', 52, 0.1, 0.3);
    if (b.tension > 0.6) for (const beat of [0, 1, 2]) b.add(beat + 0.5, 'celloShort', 40, 0.1 + b.tension * 0.12, -0.3);
  },
}));

put(compose({
  id: 'tunel', title: 'O túnel', tempo: 88, beats: 4, verses: 4, tonic: 0,
  chords: 'Cm Cm Ab Ab Fm Fm G7 G7',
  melody: 'C4/3 D4/1 | Eb4/2 C4/2 | Ab4/3 G4/1 | Eb4/4 | F4/3 G4/1 | Ab4/2 F4/2 | G4/3 F4/1 | B3/4',
  arrange(b) {
    const low = b.chord.bass;
    // As rodas: dois baques e um vazio
    for (const [beat, gain] of [[0, 0.2], [0.5, 0.13], [2, 0.17], [2.5, 0.12]] as const) { b.add(beat, 'celloShort', low, gain + b.tension * 0.08, -0.25); b.add(beat, 'brush', 0, gain * 0.7, 0.25); }
    if (b.at % 2 === 0) b.add(0, 'pad', b.chord.close[0], 0.14);
    if (b.verse % 2) sing(b, 'clarinet', 0.18, 0, 0.1);
    else if (b.at % 4 === 3) b.add(2, 'vibes', b.chord.close[1] + 12, 0.12, 0.35);
    if (b.tension > 0.5) b.add(0, 'drum', 0, 0.2 + b.tension * 0.16);
  },
}));

// --- O Conselho ---

put(compose({
  id: 'veredito', title: 'O veredito', tempo: 88, beats: 4, verses: 4, tonic: 0,
  chords: 'Cm Bb Ab G7 Fm Cm G7 Cm',
  melody: 'C4/2 Eb4/2 | D4/2 F4/2 | Eb4/2 C4/2 | B3/3 D4/1 | C4/2 Ab4/2 | G4/3 Eb4/1 | F4/1 D4/1 B3/2 | C4/4',
  arrange(b) {
    const low = b.chord.bass;
    b.add(0, 'organ', low, 0.24, -0.15, 4);
    for (const n of b.chord.close.slice(0, 3)) b.add(0, 'organ', n, 0.08 + b.tension * 0.03, 0.15, 4);
    for (let i = 0; i < 4; i++) b.add(i, 'celloShort', low, (i ? 0.16 : 0.26) + b.tension * 0.1, -0.2);
    b.add(0, 'drum', 0, 0.2 + b.tension * 0.3);
    if (b.tension > 0.5) b.add(2.5, 'drum', 0, 0.14 + b.tension * 0.16);
    if (b.verse > 0 || b.tension > 0.6) sing(b, 'cello', 0.2);
    if (b.verse > 1) shadow(b, 'choir', 0.09, 12, 0.3);
  },
}));

put(compose({
  id: 'oito-cadeiras', title: 'Oito cadeiras', tempo: 222, beats: 7, verses: 5, tonic: 3,
  chords: 'Ebm Ebm B Bb7 Ebm Abm Bb7 Ebm',
  melody: 'Bb4/4 Eb5/3 | Gb5/4 F5/3 | Eb5/4 B4/3 | D5/4 F5/3 | Gb5/4 Bb5/3 | Ab5/4 B4/3 | F5/4 D5/3 | Eb5/7',
  arrange(b) {
    const low = b.chord.bass;
    // Sete tempos, dois mais dois mais três: a mesa nunca se acomoda
    for (const [beat, note, gain] of [[0, low, 0.34], [2, low, 0.25], [4, low, 0.3], [1, low + 12, 0.14], [3, low + 12, 0.14], [5, low + 12, 0.14], [6, low + 11, 0.14]] as const) b.add(beat, 'celloShort', note, gain + b.tension * 0.08, -0.2);
    for (const beat of [0, 4]) b.add(beat, 'drum', 0, (beat ? 0.12 : 0.22) + b.tension * 0.26);
    for (const beat of [2, 5, 6]) b.add(beat, 'hat', 0, 0.09 + b.tension * 0.06, 0.3);
    if (b.at % 2 === 0) b.add(0, 'tremolo', b.chord.close[0], 0.1 + b.tension * 0.1, 0.2);
    if (b.verse > 0 || b.tension > 0.6) sing(b, b.verse % 2 ? 'clarinet' : 'cello', 0.17, b.verse % 2 ? 0 : -12);
  },
}));

// --- As campanhas ---

put(compose({
  id: 'partida', title: 'O Noturno de Velhart', tempo: 132, beats: 6, verses: 3, tonic: 9,
  chords: 'Am E7 Am G C F E7 Am F C Dm Am Dm Am E7 Am',
  melody: `A4/2 B4/1 C5/3 | B4/3 G#4/3 | A4/2 C5/1 E5/3 | D5/6 | E5/2 F5/1 G5/3 | F5/3 C5/3 | E5/2 D5/1 B4/3 | A4/6 | F5/3 A5/3 | G5/3 E5/3 | F5/2 E5/1 D5/3 | C5/3 E5/3 | D5/2 E5/1 F5/3 | E5/3 C5/3 | B4/2 C5/1 G#4/3 | A4/6`,
  arrange(b) {
    ripple(b, 'piano', 0.13, 6, 1, -0.2);
    if (b.verse === 0) { if (b.at >= 8) sing(b, 'piano', 0.2); } else sing(b, 'reed', 0.15, 0, 0.1);
    if (b.verse === 2) shadow(b, 'cello', 0.16, -12, 0.3, 3);
    if (b.at % 8 === 7) b.add(3, 'bell', 57, 0.08, 0.35);
  },
}));

put(compose({
  id: 'cortina', title: 'O Teatro de Velhart', tempo: 138, beats: 3, verses: 3, tonic: 7,
  chords: 'Gm D7 Gm G7 Cm Gm D7 Gm Bb F7 Bb D7 Gm Cm D7 Gm',
  melody: `D5/1 G5/1 D5/1 | C5/2 A4/1 | Bb4/1 D5/1 G5/1 | F5/2 B4/1 | Eb5/1 G5/1 C5/1 | D5/2 Bb4/1 | C5/1 A4/1 F#4/1 | G4/3 | F5/1 Bb5/1 F5/1 | Eb5/2 C5/1 | D5/1 F5/1 Bb5/1 | A5/2 F#5/1 | G5/1 D5/1 Bb4/1 | C5/1 Eb5/1 G5/1 | F#5/2 D5/1 | G5/3`,
  arrange(b) {
    b.add(0, 'pizz', b.chord.bass, 0.34, -0.25);
    for (const beat of [1, 2]) for (const n of b.chord.close.slice(0, 3)) b.add(beat, b.verse === 1 ? 'reed' : 'harpsi', n, b.verse === 1 ? 0.045 : 0.07, 0.25, 0.7);
    if (b.verse === 0) sing(b, 'clarinet', 0.18);
    else if (b.verse === 1) sing(b, 'flute', 0.17);
    else { sing(b, 'clarinet', 0.16); sing(b, 'celesta', 0.08, 12, 0.35); }
    if (b.at % 4 === 3) b.add(2, 'hat', 0, 0.12, 0.3);
  },
}));

// --- Fins ---

put(compose({
  id: 'estrada', title: 'A estrada seca', tempo: 76, beats: 4, verses: 2, tonic: 5,
  chords: 'F C Dm Bb F Gm C7 F Bb F Gm Dm Bb C7 F F',
  melody: `C5/1 F5/1 A5/2 | G5/2 E5/2 | F5/1 A5/1 D5/2 | D5/1 F5/1 Bb5/2 | A5/2 C5/2 | D5/1 G5/1 Bb5/2 | G5/1 E5/1 C5/2 | F5/4 | D5/1 F5/1 Bb5/2 | A5/2 F5/2 | G5/1 Bb5/1 D5/2 | F5/2 A5/2 | Bb5/1 A5/1 F5/2 | E5/2 G5/2 | F5/4 | -/4`,
  arrange(b) {
    ripple(b, 'harp', 0.15, 8, 0.5);
    hold(b, 'pad', 0.08, 2);
    sing(b, b.verse === 0 ? 'piano' : 'flute', b.verse === 0 ? 0.24 : 0.17);
    if (b.verse) shadow(b, 'cello', 0.17, -12, -0.3);
  },
}));

put(compose({
  id: 'cinzas', title: 'Cinzas', tempo: 50, beats: 4, verses: 2, tonic: 5,
  chords: 'Fm Db Bbm C7 Fm Db Gdim C7',
  melody: 'C4/2 Ab3/2 | Db4/2 F4/2 | F4/2 Db4/2 | E4/4 | C4/2 F4/2 | Ab4/2 F4/2 | G4/2 Db4/2 | C4/4',
  arrange(b) {
    b.add(0, 'organ', b.chord.bass, 0.2, -0.1);
    if (b.at % 2 === 0) b.add(0, 'pad', b.chord.close[0], 0.14);
    sing(b, 'cello', 0.22);
    if (b.verse && b.at % 2) b.add(2, 'piano', b.chord.close[2] + 12, 0.14, 0.3);
    if (b.at === 0) b.add(0, 'bell', 53, 0.14);
  },
}));

// --- A lupa e a carta ---

put(compose({
  id: 'lupa', title: 'De perto', tempo: 60, beats: 4, verses: 3, tonic: 11,
  chords: 'Bm G Em F#7 Bm D Em F#7',
  melody: '-/1 F#5/3 | -/2 D5/2 | -/1 G5/1 E5/2 | C#5/2 -/2 | -/1 B4/1 D5/2 | F#5/2 A5/2 | -/2 G5/2 | A#4/3 -/1',
  arrange(b) {
    if (b.at % 2 === 0) b.add(0, 'pad', b.chord.close[0], 0.14);
    b.add(0, 'pizz', b.chord.bass, 0.2, -0.3);
    if (b.at % 2) b.add(2.5, 'pizz', b.chord.close[1] - 12, 0.13, 0.2);
    sing(b, 'vibes', b.verse === 1 ? 0.1 : 0.17, 0, 0.15);
    if (b.verse === 1) sing(b, 'clarinet', 0.13, -12, -0.15);
  },
}));

/** O epílogo cita as três campanhas, uma depois da outra, na mesma mão. */
put(compose({
  id: 'carta', title: 'A Carta Assinada', tempo: 150, beats: 6, verses: 2, tonic: 2,
  chords: `Dm Dm Gm A7 Dm Bb Gm A7  Dm A7 Dm C F Bb A7 Dm  Dm A7 Dm D7 Gm Dm A7 Dm`,
  melody: `A4/2 D5/2 E5/2 | F5/4 E5/2 | D5/2 Bb4/2 D5/2 | C#5/4 A4/2 | D5/2 F5/2 A5/2 | Bb5/4 A5/2 | G5/2 F5/2 D5/2 | E5/6
    | D5/2 E5/1 F5/3 | E5/3 C#5/3 | D5/2 F5/1 A5/3 | G5/6 | A5/2 Bb5/1 C6/3 | Bb5/3 F5/3 | A5/2 G5/1 E5/3 | D5/6
    | A4/2 D5/2 A4/2 | G4/4 E4/2 | F4/2 A4/2 D5/2 | C5/4 F#4/2 | Bb4/2 D5/2 G4/2 | A4/4 F4/2 | G4/2 E4/2 C#4/2 | D4/6`,
  arrange(b) {
    ripple(b, 'piano', 0.12, 6, 1, -0.2);
    const third = Math.floor(b.at / 8);
    sing(b, b.verse === 0 ? 'piano' : ['box', 'reed', 'clarinet'][third], b.verse === 0 ? 0.24 : 0.16, b.verse && third === 0 ? 12 : 0);
    if (b.verse) { hold(b, 'pad', 0.08, 2); shadow(b, 'cello', 0.15, -12, 0.3, 4); }
  },
}));

export interface Place {
  train: boolean;
  /** Pista de quem pede a cena: a campanha em curso, por exemplo. */
  hint?: string;
}

/** As peças que cabem na cena. A primeira abre; as outras se revezam. */
export function programme(mood: Mood, { train, hint }: Place): string[] {
  switch (mood) {
    case 'title': return ['valsa', 'partida', 'cortina'];
    case 'day': return train ? ['trilhos', 'vagao-bar', 'serra', 'poeira'] : ['valsa-dia', 'passos', 'poeira', 'vidros', 'inventario'];
    case 'night': return train ? ['tunel', 'corredor', 'velas'] : ['valsa-noite', 'corredor', 'velas'];
    case 'council': return train ? ['oito-cadeiras', 'veredito', 'valsa-conselho'] : ['valsa-conselho', 'veredito', 'oito-cadeiras'];
    case 'clock': return [hint === 'theater' ? 'cortina' : hint === 'journey' ? 'partida' : 'valsa-relogio'];
    case 'dawn': return ['valsa-aurora', 'estrada'];
    case 'ruin': return ['valsa-ruina', 'cinzas'];
    case 'scene': return ['lupa'];
    case 'memory': return ['carta'];
  }
}

/** Segundos de silêncio entre duas peças: a casa também fala. */
export const REST: Record<Mood, [number, number]> = {
  title: [3, 5], day: [12, 24], night: [10, 20], council: [0, 0], clock: [4, 8], dawn: [5, 9], ruin: [6, 10], scene: [6, 12], memory: [6, 10],
};
