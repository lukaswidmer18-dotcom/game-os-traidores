import { filter, RATE, seconds, Wave } from './dsp';

/**
 * O quanto um som parece alto, em decibéis. Pico não serve para isso: um
 * estalo e um violoncelo com o mesmo pico soam muito diferentes. A curva tira
 * o grave que o ouvido quase não percebe e reforça a região da fala, e o valor
 * é o do trecho mais forte da gravação.
 */
export function loudness(wave: Wave, span = 0.2): number {
  const heard = filter(wave.slice(), 'high', 90, 0.6);
  const bright = filter(heard.slice(), 'high', 1700, 0.7);
  const size = Math.min(heard.length, seconds(span));
  let sum = 0;
  let best = 0;
  const energy = (i: number): number => {
    const v = heard[i] + bright[i] * 0.55;
    return v * v;
  };
  for (let i = 0; i < heard.length; i++) {
    sum += energy(i);
    if (i >= size) sum -= energy(i - size);
    if (sum > best) best = sum;
  }
  // Sons mais curtos que a janela contam como curtos: a divisão é sempre pela janela
  return 10 * Math.log10(best / (span * RATE) + 1e-12);
}

export const toGain = (db: number): number => Math.pow(10, db / 20);
