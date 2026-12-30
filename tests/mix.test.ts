import { describe, expect, it } from 'vitest';
import { filter, RATE, silence, Wave } from '../src/audio/dsp';
import { loudness, toGain } from '../src/audio/loudness';
import { SCORE_TRIM, trimOf } from '../src/audio/mix';
import { plainSounds, record, sampleFor } from '../src/audio/samples';
import { arrange, BEATS, Mood, TEMPO } from '../src/audio/score';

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

/** Volume típico da trilha de uma cena, em trechos de três segundos. */
function scoreLevel(mood: Mood, tension: number): { typical: number; loudest: number } {
  let seed = 3;
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const beat = 60 / TEMPO[mood];
  const bars = 32;
  const out = silence(bars * BEATS * beat + 4);
  for (let bar = 0; bar < bars; bar++) {
    for (const e of arrange(mood, bar, tension, dice)) {
      const { key, rate } = e.instrument === 'drum' ? { key: 'drum', rate: 1 } : sampleFor(e.instrument, e.note);
      const wave = mixed(key);
      const at = Math.round((bar * BEATS + e.beat) * beat * RATE);
      const gain = e.gain * toGain(SCORE_TRIM[mood]);
      for (let i = 0; i * rate < wave.length - 1 && at + i < out.length; i++) out[at + i] += gain * wave[Math.floor(i * rate)];
    }
  }
  const parts: number[] = [];
  for (let i = 0; i + 3 * RATE < out.length - 4 * RATE; i += 3 * RATE) parts.push(loudness(out.slice(i, i + 3 * RATE), 3));
  parts.sort((a, b) => a - b);
  return { typical: parts[parts.length >> 1], loudest: parts[parts.length - 1] };
}

describe('mixagem', () => {
  const VOICE = -21;
  const MOODS: Mood[] = ['title', 'day', 'night', 'council', 'clock', 'dawn', 'ruin'];
  const score = new Map(MOODS.flatMap((mood) => [0, 1].map((t) => [`${mood}:${t}`, scoreLevel(mood, t)] as const)));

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
    const typical = MOODS.map((mood) => score.get(`${mood}:0`)!.typical);
    console.info('trilha', [...score].map(([k, v]) => `${k} ${v.typical.toFixed(1)}/${v.loudest.toFixed(1)}`).join('  '));
    expect(Math.max(...typical) - Math.min(...typical)).toBeLessThan(5);
    for (const [key, { typical: level }] of score) if (!key.startsWith('council:1')) expect(level, key).toBeLessThan(VOICE);
  });

  it('a chuva no jardim não cobre a trilha', () => {
    expect(heard('rain', 2) + 20 * Math.log10(0.62)).toBeLessThan(score.get('day:0')!.typical + 2);
  });

  it('nenhum som sobra, falta ou estoura', () => {
    for (const key of plainSounds()) {
      if (['rain', 'wind', 'fire', 'water', 'clock', 'drum', 'hover'].includes(key)) continue;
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
