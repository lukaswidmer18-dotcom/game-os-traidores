import { describe, expect, it } from 'vitest';
import { filter, RATE, silence, Wave } from '../src/audio/dsp';
import { loudness, toGain } from '../src/audio/loudness';
import { PIECE_TRIM, trimOf } from '../src/audio/mix';
import { plainSounds, record, sampleFor } from '../src/audio/samples';
import { chord, phrase, spanOf } from '../src/audio/harmony';
import { Mood, Piece, PIECES, programme, REST, SHEETS } from '../src/audio/pieces';
import { STINGERS } from '../src/audio/score';

const recorded = new Map<string, Wave>();
/** A gravação já no volume da mesa. */
const mixed = (key: string): Wave => {
  if (!recorded.has(key)) {
    const wave = record(key);
    const gain = trimOf(key, wave);
    recorded.set(key, wave.map((v) => v * gain));
  }
  return recorded.get(key)!;
};
const heard = (key: string, span = 0.2) => loudness(mixed(key), span);

const keyOf = (instrument: string, note: number) => (['drum', 'brush', 'hat'].includes(instrument) ? { key: instrument, rate: 1 } : sampleFor(instrument, note));

/** Volume típico de uma peça, em trechos de três segundos. */
function scoreLevel(piece: Piece, tension: number): { typical: number; loudest: number } {
  let seed = 3;
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const beat = 60 / piece.tempo;
  // Do meio em diante a peça já está inteira
  const all = piece.bars * piece.verses;
  const first = Math.min(piece.bars, all - piece.bars);
  const bars = Math.min(32, all - first);
  const out = silence(bars * piece.beats * beat + 4);
  for (let bar = 0; bar < bars; bar++) {
    for (const e of piece.play(first + bar, tension, dice)) {
      const { key, rate } = keyOf(e.instrument, e.note);
      const wave = mixed(key);
      const at = Math.round((bar * piece.beats + e.beat) * beat * RATE);
      const gain = e.gain * toGain(PIECE_TRIM[piece.id] ?? 0);
      const off = e.length ? e.length * beat * RATE : Infinity;
      for (let i = 0; i * rate < wave.length - 1 && at + i < out.length && i < off + RATE * 0.4; i++) {
        out[at + i] += gain * wave[Math.floor(i * rate)] * (i > off ? Math.exp(-(i - off) / (RATE * 0.07)) : 1);
      }
    }
  }
  const parts: number[] = [];
  for (let i = 0; i + 3 * RATE < out.length - 4 * RATE; i += 3 * RATE) parts.push(loudness(out.slice(i, i + 3 * RATE), 3));
  parts.sort((a, b) => a - b);
  return { typical: parts[parts.length >> 1], loudest: parts[parts.length - 1] };
}

describe('mixagem', () => {
  const VOICE = -21;
  const score = new Map(Object.values(PIECES).flatMap((piece) => [0, 1].map((t) => [`${piece.id}:${t}`, scoreLevel(piece, t)] as const)));

  it('toda sílaba, passo e nota do mesmo tipo soa no mesmo volume', () => {
    for (const kind of ['f', 'm']) for (let i = 0; i < 10; i++) expect(heard(`voice:${kind}:${i}`), `voz ${kind}${i}`).toBeCloseTo(VOICE, 0);
    for (const floor of ['wood', 'marble', 'stone', 'grass', 'carpet']) {
      const levels = [0, 1, 2, 3].map((i) => heard(`step:${floor}:${i}`));
      expect(Math.max(...levels) - Math.min(...levels), floor).toBeLessThan(1);
      expect(Math.max(...levels)).toBeLessThan(VOICE - 5);
    }
    const cello = [36, 45, 54, 63, 72].map((n) => heard(`cello:${n}`));
    expect(Math.max(...cello) - Math.min(...cello)).toBeLessThan(1);
  });

  it('a trilha fica abaixo da fala e não salta de uma cena para outra', () => {
    console.info('trilha', [...score].map(([k, v]) => `${k} ${v.typical.toFixed(1)}/${v.loudest.toFixed(1)}`).join('  '));
    const typical = Object.keys(PIECES).map((id) => score.get(`${id}:0`)!.typical);
    expect(Math.max(...typical) - Math.min(...typical)).toBeLessThan(5);
    const council = programme('council', { train: false });
    for (const [key, { typical: level }] of score) if (!council.includes(key.split(':')[0]) || key.endsWith(':0')) expect(level, key).toBeLessThan(VOICE);
    // Trocar de peça na mesma cena não pede a mão no volume
    for (const mood of Object.keys(REST) as Mood[]) for (const train of [true, false]) {
      const levels = programme(mood, { train }).map((id) => score.get(`${id}:0`)!.typical);
      expect(Math.max(...levels) - Math.min(...levels), mood).toBeLessThan(2.5);
    }
  });

  it('a chuva no jardim não cobre a trilha', () => {
    expect(heard('rain', 2) + 20 * Math.log10(0.62)).toBeLessThan(score.get('valsa-dia:0')!.typical + 2);
  });

  it('nenhum som sobra, falta ou estoura', () => {
    for (const key of plainSounds()) {
      if (['rain', 'wind', 'fire', 'water', 'clock', 'drum', 'hover', 'brush', 'hat', 'rails'].includes(key)) continue;
      const level = heard(key);
      expect(level, key).toBeGreaterThan(-32);
      expect(level, key).toBeLessThan(-12);
    }
    const peaks = plainSounds().map((key) => [key, mixed(key).reduce((m, v) => Math.max(m, Math.abs(v)), 0)] as const);
    for (const [key, peak] of peaks) expect(peak, key).toBeLessThan(1.6);
  });

  it('o coração se ouve num alto-falante pequeno', () => {
    const small = loudness(filter(mixed('heartbeat').slice(), 'high', 200, 0.7));
    expect(small).toBeGreaterThan(heard('heartbeat') - 9);
  });
});

describe('repertório', () => {
  it('cada cena tem do que escolher, e a mansão não soa como o trem', () => {
    const list = (mood: Mood, train: boolean) => programme(mood, { train });
    for (const mood of Object.keys(REST) as Mood[]) for (const train of [true, false]) for (const id of list(mood, train)) expect(PIECES[id], id).toBeDefined();
    for (const train of [true, false]) {
      expect(list('day', train).length).toBeGreaterThan(3);
      for (const mood of ['night', 'council'] as Mood[]) expect(list(mood, train).length).toBeGreaterThan(2);
    }
    expect(list('day', true).filter((id) => list('day', false).includes(id)).length).toBeLessThan(2);
    const themes = ['midnights', 'theater', 'journey'].map((hint) => programme('clock', { train: false, hint })[0]);
    expect(new Set(themes).size).toBe(3);
  });

  it('as peças são peças diferentes: andamento, compasso, tom e melodia', () => {
    const all = SHEETS;
    expect(all.length).toBeGreaterThan(14);
    expect(new Set(all.map((s) => s.beats)).size).toBeGreaterThan(3);
    expect(new Set(all.map((s) => s.tonic)).size).toBeGreaterThan(7);
    expect(new Set(all.map((s) => s.melody)).size).toBe(all.length);
    for (const [id, piece] of Object.entries(PIECES)) {
      const long = (piece.bars * piece.verses * piece.beats * 60) / piece.tempo;
      expect(long, id).toBeGreaterThan(55);
      expect(long, id).toBeLessThan(195);
    }
  });

  it('todo compasso fecha, e a melodia pousa dentro do acorde', () => {
    for (const sheet of SHEETS) {
      const chords = sheet.chords.trim().split(/\s+/);
      const bars = sheet.melody.split('|');
      expect(bars.length, sheet.id).toBe(chords.length);
      let [inside, strong] = [0, 0];
      bars.forEach((bar, i) => {
        expect(spanOf(bar), `${sheet.id} ${i + 1}`).toBeCloseTo(sheet.beats, 5);
        for (const [beat, note, length] of phrase(bar)) {
          expect(note).toBeGreaterThan(54);
          expect(note).toBeLessThan(87);
          if (beat > 0 && length < 2) continue;
          strong++;
          if (chord(chords[i]).classes.includes(note % 12)) inside++;
        }
      });
      expect(inside / strong, sheet.id).toBeGreaterThan(0.87);
    }
  });

  it('nas passagens rápidas, sopro e fole não se embolam', () => {
    for (const sheet of SHEETS) {
      const piece = PIECES[sheet.id];
      for (let bar = 0; bar < piece.bars * piece.verses; bar++) for (const e of piece.play(bar, 0, () => 0.4)) {
        if (['flute', 'clarinet', 'reed'].includes(e.instrument)) expect(e.length, `${sheet.id} ${e.instrument}`).toBeGreaterThan(0);
      }
    }
  });

  it('toda nota cabe no compasso e existe no catálogo, com calma ou no aperto', () => {
    for (const piece of Object.values(PIECES)) for (const tension of [0, 0.5, 1]) for (let bar = 0; bar < piece.bars * piece.verses; bar++) {
      for (const e of piece.play(bar, tension, () => 0.4)) {
        expect(e.beat, piece.id).toBeLessThan(piece.beats);
        expect(e.gain).toBeGreaterThan(0);
        expect(Number.isFinite(e.note)).toBe(true);
      }
    }
    const keys = new Set(Object.values(STINGERS).flat(2).map(([, instrument, note]) => keyOf(instrument, note).key));
    for (const key of keys) expect(record(key).length).toBeGreaterThan(0);
  });

  it('os instrumentos estão afinados', () => {
    for (const instrument of ['piano', 'harp', 'flute', 'clarinet', 'reed', 'organ', 'vibes', 'tremolo', 'harpsi', 'pizz', 'cello', 'pad', 'box', 'celesta']) for (const note of [48, 60, 72]) {
      const wave = record(`${instrument}:${note}`);
      const want = 440 * 2 ** ((note - 69) / 12);
      const from = Math.round(wave.length * 0.22);
      const size = 6400;
      // Energia da fundamental (ou da oitava) em volta da altura pedida, em passos de 5 centésimos
      const power = (f: number) => {
        let [re, im] = [0, 0];
        for (let i = 0; i < size; i++) {
          const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size);
          re += wave[from + i] * w * Math.cos((2 * Math.PI * f * i) / RATE);
          im += wave[from + i] * w * Math.sin((2 * Math.PI * f * i) / RATE);
        }
        return re * re + im * im;
      };
      let best = { cents: 0, power: 0 };
      for (let cents = -60; cents <= 60; cents += 5) {
        const p = power(want * 2 ** (cents / 1200));
        if (p > best.power) best = { cents, power: p };
      }
      expect(Math.abs(best.cents), `${instrument} ${note}: ${best.cents}`).toBeLessThan(32);
    }
  });

  it('o mesmo efeito tem gravações diferentes', () => {
    for (const name of ['creak', 'creakLong', 'latch', 'page', 'paper', 'slam', 'whoosh', 'snuff', 'thunderNear', 'thunderFar', 'gavel', 'keys']) {
      const [a, b, c] = [name, `${name}:1`, `${name}:2`].map(record);
      const apart = (x: Wave, y: Wave) => {
        let [diff, sum] = [0, 0];
        for (let i = 0; i < Math.min(x.length, y.length); i++) { diff += (x[i] - y[i]) ** 2; sum += x[i] ** 2 + y[i] ** 2; }
        return diff / sum;
      };
      for (const d of [apart(a, b), apart(b, c), apart(a, c)]) expect(d, name).toBeGreaterThan(0.15);
      expect(Math.abs(heard(name) - heard(`${name}:1`)), name).toBeLessThan(1.5);
    }
    const voices = [0, 1, 2].map((throat) => record(`voice:f:3:${throat}`));
    expect(voices[0]).not.toEqual(voices[1]);
    expect(voices[1]).not.toEqual(voices[2]);
  });
});
