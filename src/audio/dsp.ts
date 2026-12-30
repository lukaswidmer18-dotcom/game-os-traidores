import { Rng } from '../core/rng';

/**
 * Blocos de síntese em amostras puras, sem WebAudio: rodam no navegador e nos
 * testes. Cada som do jogo é "gravado" uma vez a partir daqui.
 */
export const RATE = 32_000;
export type Wave = Float32Array;

export const seconds = (s: number): number => Math.max(1, Math.round(s * RATE));
export const midi = (note: number): number => 440 * Math.pow(2, (note - 69) / 12);

export function silence(s: number): Wave {
  return new Float32Array(seconds(s));
}

export function noise(s: number, rng: Rng): Wave {
  const out = silence(s);
  for (let i = 0; i < out.length; i++) out[i] = rng.next() * 2 - 1;
  return out;
}

/** Soma uma onda em outra, a partir de um instante. */
export function mixIn(target: Wave, source: Wave, at = 0, gain = 1): Wave {
  const start = Math.round(at * RATE);
  const end = Math.min(source.length, target.length - start);
  for (let i = Math.max(0, -start); i < end; i++) target[start + i] += source[i] * gain;
  return target;
}

/** Multiplica por uma curva de tempo em segundos. */
export function shape(wave: Wave, curve: (t: number) => number): Wave {
  for (let i = 0; i < wave.length; i++) wave[i] *= curve(i / RATE);
  return wave;
}

/** Ataque linear e queda exponencial. */
export const strike = (attack: number, decay: number) => (t: number): number =>
  t < attack ? t / attack : Math.exp(-(t - attack) / decay);

export type FilterKind = 'low' | 'high' | 'band';

/** Filtro de segunda ordem; a frequência pode variar no tempo. */
export function filter(wave: Wave, kind: FilterKind, freq: number | ((t: number) => number), q = 0.8): Wave {
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  let [b0, b1, b2, a1, a2] = [1, 0, 0, 0, 0];
  const at = typeof freq === 'number' ? () => freq : freq;
  for (let i = 0; i < wave.length; i++) {
    if (i % 32 === 0) {
      const w = (2 * Math.PI * Math.min(RATE * 0.45, Math.max(20, at(i / RATE)))) / RATE;
      const alpha = Math.sin(w) / (2 * q);
      const cos = Math.cos(w);
      const a0 = 1 + alpha;
      if (kind === 'low') [b0, b1, b2] = [(1 - cos) / 2, 1 - cos, (1 - cos) / 2];
      else if (kind === 'high') [b0, b1, b2] = [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2];
      else [b0, b1, b2] = [alpha, 0, -alpha];
      b0 /= a0;
      b1 /= a0;
      b2 /= a0;
      a1 = (-2 * cos) / a0;
      a2 = (1 - alpha) / a0;
    }
    const x = wave[i];
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    wave[i] = y;
  }
  return wave;
}

/** Corpo que ressoa: cada modo é [frequência, amplitude, queda em segundos]. */
export function modal(s: number, modes: Array<[number, number, number]>, attack = 0.001): Wave {
  const out = silence(s);
  for (const [freq, amp, decay] of modes) {
    const w = (2 * Math.PI * freq) / RATE;
    const n = Math.min(out.length, seconds(decay * 7));
    const fall = Math.exp(-1 / (decay * RATE));
    let level = amp;
    for (let i = 0; i < n; i++) {
      out[i] += Math.sin(w * i) * level * Math.min(1, i / (attack * RATE));
      level *= fall;
    }
  }
  return out;
}

/** Corda pinçada (Karplus-Strong): cravo, harpa, pizzicato. */
export function pluck(freq: number, s: number, brightness: number, damping: number, rng: Rng): Wave {
  const period = RATE / freq;
  const size = Math.floor(period - 0.5);
  const frac = period - 0.5 - size;
  const line = new Float32Array(size + 1);
  let last = 0;
  for (let i = 0; i <= size; i++) {
    last += (rng.next() * 2 - 1 - last) * brightness;
    line[i] = last;
  }
  const out = silence(s);
  let read = 0;
  let previous = 0;
  for (let i = 0; i < out.length; i++) {
    const a = line[read];
    const b = line[(read + 1) % (size + 1)];
    // `a` é a amostra mais antiga: quanto maior a fração, mais ela pesa
    const current = b + (a - b) * frac;
    out[i] = current;
    line[read] = (current + previous) * 0.5 * damping;
    previous = current;
    read = (read + 1) % (size + 1);
  }
  return out;
}

/** Timbre sustentado por soma de harmônicos, com vibrato que entra aos poucos. */
export function sustain(freq: number, s: number, harmonics: number[], opts: { attack: number; release: number; vibrato?: number; rate?: number; voices?: number; spread?: number }, rng: Rng): Wave {
  const out = silence(s);
  const { attack, release, vibrato = 0, rate = 5.2, voices = 1, spread = 0.004 } = opts;
  // Um ciclo do timbre calculado uma vez; cada voz só o percorre
  const SIZE = 2048;
  const table = new Float32Array(SIZE + 1);
  harmonics.forEach((amp, h) => {
    if (freq * (h + 1) >= RATE * 0.45) return;
    for (let i = 0; i <= SIZE; i++) table[i] += Math.sin((2 * Math.PI * (h + 1) * i) / SIZE) * amp;
  });
  for (let v = 0; v < voices; v++) {
    const detune = 1 + (voices > 1 ? (v / (voices - 1) - 0.5) * 2 * spread : 0);
    const seed = rng.next() * 6.28;
    let phase = rng.next();
    for (let i = 0; i < out.length; i++) {
      const t = i / RATE;
      const wobble = 1 + Math.sin(2 * Math.PI * rate * t + seed) * vibrato * Math.min(1, t / 0.6);
      phase += (freq * detune * wobble) / RATE;
      const env = Math.min(1, t / attack) * Math.min(1, (s - t) / release);
      const at = (phase - Math.floor(phase)) * SIZE;
      const cell = at | 0;
      out[i] += ((table[cell] + (table[cell + 1] - table[cell]) * (at - cell)) * env) / voices;
    }
  }
  return out;
}

/** Saturação suave: engrossa sem estourar. */
export function warm(wave: Wave, drive: number): Wave {
  for (let i = 0; i < wave.length; i++) wave[i] = Math.tanh(wave[i] * drive);
  return wave;
}

/** Leva o pico ao nível pedido e arredonda as pontas para não estalar. */
export function finish(wave: Wave, peak = 0.9, fadeOut = 0.01): Wave {
  let max = 0;
  let mean = 0;
  for (const v of wave) mean += v;
  mean /= wave.length;
  for (let i = 0; i < wave.length; i++) {
    wave[i] -= mean;
    max = Math.max(max, Math.abs(wave[i]));
  }
  const gain = max > 0 ? peak / max : 0;
  const tail = Math.min(wave.length, seconds(fadeOut));
  for (let i = 0; i < wave.length; i++) wave[i] *= gain * Math.min(1, i / 24) * Math.min(1, (wave.length - i) / tail);
  return wave;
}

/** Emenda o fim no começo com fusão, para o laço não ter costura. */
export function loopable(wave: Wave, overlap = 0.6): Wave {
  const n = seconds(overlap);
  const out = wave.slice(0, wave.length - n);
  for (let i = 0; i < n; i++) {
    const t = i / n;
    out[i] = wave[i] * Math.sqrt(t) + wave[wave.length - n + i] * Math.sqrt(1 - t);
  }
  return out;
}
