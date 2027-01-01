import { Rng } from '../core/rng';
import { filter, finish, loopable, midi, mixIn, modal, noise, pluck, seconds, shape, silence, strike, sustain, warm, Wave, RATE } from './dsp';

/**
 * Catálogo de sons. Cada receita devolve uma gravação pronta, sempre igual
 * para a mesma chave. Nenhum arquivo de áudio é baixado.
 */
export type Surface = 'wood' | 'stone' | 'marble' | 'carpet' | 'grass';

const thud = (freq: number, decay: number, amp = 1): Array<[number, number, number]> => [
  [freq, amp, decay], [freq * 1.7, amp * 0.5, decay * 0.6], [freq * 2.9, amp * 0.22, decay * 0.35],
];

/** Um passo é calcanhar e ponta: dois contatos, nunca iguais. */
function footstep(surface: Surface, rng: Rng): Wave {
  const out = silence(0.3);
  const contact = (at: number, power: number) => {
    const v = 0.9 + rng.next() * 0.2;
    if (surface === 'wood') {
      mixIn(out, modal(0.2, thud(105 * v, 0.035)), at, power);
      mixIn(out, modal(0.12, [[410 * v, 0.3, 0.016], [780 * v, 0.14, 0.01]]), at, power);
      mixIn(out, filter(shape(noise(0.05, rng), strike(0.001, 0.008)), 'band', 1500 * v, 0.7), at, power * 0.8);
    } else if (surface === 'marble') {
      mixIn(out, modal(0.12, thud(150 * v, 0.022, 0.7)), at, power);
      mixIn(out, modal(0.1, [[1850 * v, 0.16, 0.012], [2900 * v, 0.09, 0.008]]), at, power);
      mixIn(out, filter(shape(noise(0.05, rng), strike(0.0005, 0.007)), 'high', 1900, 0.7), at, power * 0.45);
    } else if (surface === 'stone') {
      mixIn(out, modal(0.15, thud(92 * v, 0.028)), at, power);
      mixIn(out, filter(shape(noise(0.09, rng), strike(0.001, 0.02)), 'band', 900 * v, 0.6), at, power);
    } else if (surface === 'carpet') {
      mixIn(out, modal(0.14, thud(78 * v, 0.03, 0.8)), at, power);
      mixIn(out, filter(shape(noise(0.09, rng), strike(0.008, 0.022)), 'low', 520, 0.7), at, power * 0.9);
    } else {
      // Grama molhada: muitos estalinhos de folha
      for (let k = 0; k < 9; k++) {
        const grain = filter(shape(noise(0.03, rng), strike(0.002, 0.006)), 'band', 1700 + rng.next() * 3200, 1.1);
        mixIn(out, grain, at + rng.next() * 0.07, power * (0.3 + rng.next() * 0.5));
      }
      mixIn(out, modal(0.1, thud(70 * v, 0.02, 0.35)), at, power);
    }
  };
  contact(0, 1);
  contact(0.055 + rng.next() * 0.025, 0.42);
  return finish(out, 0.8);
}

/** Rangido: madeira que prende e solta, cada vez mais rápido, dentro de um corpo oco. Cada tábua tem o seu tamanho. */
function creak(s: number, from: number, to: number, rng: Rng): Wave {
  s *= 0.8 + rng.next() * 0.45;
  from *= 0.8 + rng.next() * 0.5;
  to *= 0.75 + rng.next() * 0.5;
  const board = 0.78 + rng.next() * 0.5;
  const out = silence(s);
  let t = 0.02;
  while (t < s - 0.08) {
    const k = t / s;
    const rate = from + (to - from) * Math.sin(k * Math.PI * 0.8) + Math.sin(k * 21) * 7;
    const amp = Math.sin(Math.min(1, k * 1.15) * Math.PI) * (0.6 + rng.next() * 0.5);
    mixIn(out, modal(0.05, [[(430 + k * 190) * board, 0.8, 0.007], [(910 + k * 260) * board, 0.5, 0.005], [(1580 + k * 300) * board, 0.25, 0.003]], 0.0004), t, amp);
    t += (1 / Math.max(16, rate)) * (0.85 + rng.next() * 0.3);
  }
  return finish(filter(out, 'high', 220), 0.75, 0.06);
}

function latch(rng: Rng): Wave {
  const out = silence(0.32);
  const v = 0.84 + rng.next() * 0.34;
  const gap = 0.03 + rng.next() * 0.035;
  mixIn(out, modal(0.12, [[2150 * v, 0.3, 0.014], [3420 * v, 0.2, 0.01], [4900 * v, 0.1, 0.006]]), 0, 0.8);
  mixIn(out, filter(shape(noise(0.03, rng), strike(0.0006, 0.004)), 'high', 1800), 0, 0.5);
  mixIn(out, modal(0.2, thud(128 * v, 0.04)), gap, 0.9);
  mixIn(out, modal(0.08, [[1700 * v, 0.2, 0.012]]), gap + 0.025, 0.5);
  return finish(out, 0.6);
}

function slam(rng: Rng): Wave {
  const out = silence(1.5);
  const v = 0.86 + rng.next() * 0.3;
  mixIn(out, modal(1.2, [[52 * v, 1, 0.22], [84 * v, 0.7, 0.16], [141 * v, 0.5, 0.1], [260 * v, 0.25, 0.05]]));
  mixIn(out, filter(shape(noise(0.4, rng), strike(0.001, 0.05)), 'low', 1500), 0, 1.3);
  mixIn(out, modal(0.3, [[1900 * v, 0.12, 0.03], [2750 * v, 0.08, 0.02]]), 0.03);
  return finish(warm(out, 1.4), 0.95, 0.2);
}

/** Trovão: estalo, vários ecos que se atropelam e um ronco que demora a ir embora. */
function thunder(near: boolean, rng: Rng): Wave {
  const s = near ? 5.5 : 6.5;
  const rumble = filter(filter(noise(s, rng), 'low', (t) => (near ? 260 : 130) * Math.exp(-t * 0.5) + 48, 0.7), 'low', 420);
  const bumps = Array.from({ length: near ? 7 : 5 }, () => [rng.next() * s * 0.5, 0.4 + rng.next() * 0.6, 0.25 + rng.next() * 0.7]);
  bumps[0] = [near ? 0.02 : 0.3, 1, 0.8];
  shape(rumble, (t) => bumps.reduce((sum, [at, amp, d]) => sum + (t > at ? amp * Math.min(1, (t - at) / 0.05) * Math.exp(-(t - at) / d) : 0), 0));
  if (near) {
    for (let k = 0; k < 26; k++) {
      const crack = filter(shape(noise(0.06, rng), strike(0.0006, 0.009)), 'band', 900 + rng.next() * 2600, 0.6);
      mixIn(rumble, crack, Math.pow(rng.next(), 2) * 0.45, 0.28 * (1 - k / 40));
    }
  }
  return finish(warm(rumble, 2.2), 0.95, 1.2);
}

function paper(s: number, density: number, rng: Rng): Wave {
  const out = silence(s);
  for (let k = 0; k < density; k++) {
    const at = rng.next() * (s - 0.05);
    const grain = filter(shape(noise(0.02 + rng.next() * 0.025, rng), strike(0.002, 0.006)), 'band', 2200 + rng.next() * 4200, 0.9);
    mixIn(out, grain, at, Math.sin((at / s) * Math.PI) * (0.3 + rng.next() * 0.7));
  }
  mixIn(out, shape(filter(noise(s, rng), 'band', (t) => 1800 + 2400 * (t / s), 0.8), (t) => Math.pow(Math.sin((t / s) * Math.PI), 2) * 0.45));
  return finish(out, 0.55, 0.04);
}

/** Celesta: lâmina de metal com corpo de madeira. */
function celesta(note: number, s = 1.8): Wave {
  const f = midi(note);
  return finish(modal(s, [[f, 1, 0.5], [f * 2.76, 0.28, 0.14], [f * 5.4, 0.12, 0.05], [f * 0.5, 0.08, 0.2]], 0.0015), 0.8, 0.2);
}

/** Caixinha de música: dente curto, brilho alto e um clique do mecanismo. */
function musicBox(note: number, rng: Rng): Wave {
  const f = midi(note);
  const out = modal(2.4, [[f, 1, 0.62], [f * 2.003, 0.22, 0.34], [f * 5.81, 0.14, 0.09], [f * 9.2, 0.05, 0.03]], 0.0008);
  mixIn(out, filter(shape(noise(0.012, rng), strike(0.0004, 0.002)), 'high', 3000), 0, 0.18);
  return finish(out, 0.8, 0.3);
}

/** Sino grande: parciais inarmônicos e batimento lento. */
function bell(note: number, s: number): Wave {
  const f = midi(note);
  const out = modal(s, [
    [f * 0.5, 0.65, s * 0.3], [f * 0.502, 0.5, s * 0.28], [f, 1, s * 0.2], [f * 1.19, 0.6, s * 0.16], [f * 1.5, 0.4, s * 0.12],
    [f * 2, 0.55, s * 0.12], [f * 2.52, 0.25, s * 0.07], [f * 3.01, 0.22, s * 0.05], [f * 4.17, 0.16, s * 0.03], [f * 5.43, 0.12, s * 0.02],
  ], 0.002);
  return finish(out, 0.9, 0.5);
}

function harpsichord(note: number, rng: Rng): Wave {
  const f = midi(note);
  const out = pluck(f, 1.9, 0.92, 0.996, rng);
  mixIn(out, pluck(f * 2, 1.4, 0.95, 0.994, rng), 0.002, 0.45);
  filter(out, 'high', 140);
  mixIn(out, filter(shape(noise(0.012, rng), strike(0.0003, 0.002)), 'band', 3600), 0, 0.5);
  return finish(shape(out, (t) => Math.exp(-t * 1.5)), 0.7, 0.3);
}

function pizzicato(note: number, rng: Rng): Wave {
  const f = midi(note);
  const out = pluck(f, 1.1, 0.34, 0.988, rng);
  mixIn(out, modal(0.3, [[f, 0.6, 0.09], [190, 0.12, 0.03]]));
  return finish(shape(out, (t) => Math.exp(-t * 4.2)), 0.85, 0.2);
}

/** Arco de violoncelo: dente de serra dentro de uma caixa de madeira. */
function cello(note: number, s: number, rng: Rng): Wave {
  const f = midi(note);
  const out = sustain(f, s, Array.from({ length: 18 }, (_, h) => (1 / (h + 1)) * (h % 2 ? 0.85 : 1)), { attack: Math.min(0.16, s * 0.2), release: Math.min(0.5, s * 0.4), vibrato: 0.0055, voices: 2, spread: 0.0016 }, rng);
  mixIn(out, shape(filter(noise(s, rng), 'band', 2400, 0.7), (t) => 0.035 * Math.min(1, t / 0.05) * Math.min(1, (s - t) / 0.3)));
  const box = out.slice();
  filter(box, 'band', 270, 2.2);
  mixIn(out, box, 0, 0.9);
  return finish(filter(out, 'low', 2100, 0.6), 0.75, 0.05);
}

function stringPad(note: number, s: number, rng: Rng): Wave {
  const f = midi(note);
  const out = sustain(f, s, Array.from({ length: 10 }, (_, h) => 1 / Math.pow(h + 1, 1.25)), { attack: s * 0.35, release: s * 0.4, vibrato: 0.004, voices: 5, spread: 0.0045 }, rng);
  return finish(filter(out, 'low', 1500, 0.5), 0.6, 0.05);
}

/** Vogais por formantes: base do coro e das vozes dos hóspedes. */
const VOWELS: Array<[number, number, number]> = [[730, 1190, 2500], [480, 1850, 2550], [320, 2200, 3000], [500, 880, 2500], [340, 800, 2350]];

function vowel(f0: number, s: number, index: number, breath: number, rng: Rng, glide = 0.94, throat = 1): Wave {
  const source = silence(s);
  let phase = 0;
  for (let i = 0; i < source.length; i++) {
    const t = i / RATE;
    phase += (f0 * (1 + (glide - 1) * (t / s))) / RATE;
    const p = phase % 1;
    source[i] = (p < 0.55 ? Math.sin((p / 0.55) * Math.PI) ** 2 : 0) - 0.27 + (rng.next() - 0.5) * breath;
  }
  const out = silence(s);
  VOWELS[index % VOWELS.length].forEach((formant, k) => mixIn(out, filter(source.slice(), 'band', formant * throat, [6, 9, 11][k]), 0, [1, 0.75, 0.3][k]));
  return out;
}

/** Três gargantas por registro: comum, soprosa e escura, nasal e miúda. */
const THROATS = [{ size: 1, breath: 0.12 }, { size: 0.87, breath: 0.34 }, { size: 1.14, breath: 0.07 }];

function syllable(f0: number, index: number, rng: Rng, kind = 0): Wave {
  const s = 0.078 + (index % 4) * 0.012;
  const { size, breath } = THROATS[kind % THROATS.length];
  const out = shape(vowel(f0, s, index, breath, rng, [0.9, 1.05, 0.97, 1.12][index % 4], size), (t) => Math.min(1, t / 0.012) * Math.min(1, (s - t) / 0.035));
  // Consoante: sopro ou estalo antes da vogal
  const start = index % 2 ? filter(shape(noise(0.02, rng), strike(0.001, 0.005)), 'high', 2400) : modal(0.03, [[180, 0.6, 0.008]]);
  mixIn(out, start, 0, 0.12);
  return finish(out, 0.7, 0.012);
}

function choir(note: number, s: number, rng: Rng): Wave {
  const out = silence(s);
  for (const [detune, v] of [[1, 3], [1.003, 0], [0.997, 3], [2.003, 4]] as const) mixIn(out, vowel(midi(note) * detune, s, v, 0.25, rng, 1), 0, detune > 1.5 ? 0.3 : 1);
  return finish(shape(filter(out, 'low', 1900), (t) => Math.min(1, t / (s * 0.3)) * Math.min(1, (s - t) / (s * 0.4))), 0.6, 0.05);
}

/** Golpe de cordas graves e metal: a mentira aparece. */
function clash(rng: Rng): Wave {
  const out = silence(2.6);
  for (const n of [38, 39, 45, 50, 51]) mixIn(out, shape(cello(n, 1.6, rng), (t) => Math.exp(-t * 1.9)), 0, 0.5);
  for (const n of [74, 75, 80]) mixIn(out, shape(sustain(midi(n), 1.3, [1, 0.6, 0.5, 0.35, 0.3, 0.2], { attack: 0.02, release: 0.8, vibrato: 0.012, rate: 7, voices: 3, spread: 0.008 }, rng), (t) => Math.exp(-t * 2.6)), 0.02, 0.3);
  mixIn(out, modal(2.2, [[62, 1.2, 0.3], [41, 0.8, 0.4]]), 0, 1.2);
  mixIn(out, filter(shape(noise(1.6, rng), strike(0.002, 0.25)), 'high', 3200), 0, 0.22);
  return finish(warm(out, 1.3), 0.95, 0.5);
}

function gavel(rng: Rng): Wave {
  const out = silence(0.9);
  const v = 0.93 + rng.next() * 0.14;
  mixIn(out, modal(0.7, [[168 * v, 1, 0.07], [342 * v, 0.7, 0.045], [615 * v, 0.45, 0.028], [1130 * v, 0.22, 0.014], [74, 0.7, 0.11]]));
  mixIn(out, filter(shape(noise(0.04, rng), strike(0.0005, 0.005)), 'band', 2300), 0, 0.8);
  return finish(out, 0.9, 0.2);
}

function heartbeat(): Wave {
  const out = silence(0.75);
  // O corpo é grave; a pele, entre 110 e 330 Hz, é o que um alto-falante pequeno consegue tocar
  mixIn(out, modal(0.4, [[52, 1, 0.07], [112, 0.75, 0.05], [208, 0.5, 0.032], [325, 0.22, 0.018]], 0.007));
  mixIn(out, modal(0.4, [[60, 0.8, 0.055], [128, 0.65, 0.04], [240, 0.42, 0.026], [360, 0.18, 0.014]], 0.006), 0.24, 0.72);
  return finish(filter(out, 'low', 520), 0.95, 0.1);
}

function keys(rng: Rng): Wave {
  const out = silence(0.9);
  for (let k = 0; k < 8; k++) {
    const f = 2600 + rng.next() * 3800;
    mixIn(out, modal(0.5, [[f, 0.5, 0.05], [f * 1.51, 0.35, 0.04], [f * 2.2, 0.15, 0.02]], 0.0004), 0.02 + k * 0.045 + rng.next() * 0.03, 0.4 + rng.next() * 0.6);
  }
  return finish(out, 0.5, 0.2);
}

function snuff(rng: Rng): Wave {
  const s = 0.9;
  const high = 900 + rng.next() * 500;
  const breath = shape(filter(noise(s, rng), 'band', (t) => high - t * 700, 0.9), (t) => Math.min(1, t / 0.06) * Math.exp(-t * 6));
  mixIn(breath, shape(filter(noise(0.5, rng), 'high', 4200), (t) => 0.12 * Math.exp(-t * 8)), 0.22);
  return finish(breath, 0.6, 0.2);
}

function whoosh(rng: Rng): Wave {
  const s = 0.34 + rng.next() * 0.18;
  const top = 1500 + rng.next() * 1300;
  return finish(shape(filter(noise(s, rng), 'band', (t) => 350 + top * Math.sin((t / s) * Math.PI), 1.1), (t) => Math.pow(Math.sin((t / s) * Math.PI), 1.6)), 0.6, 0.05);
}

function drum(rng: Rng): Wave {
  const out = modal(1.1, [[68, 1, 0.2], [102, 0.5, 0.12], [143, 0.28, 0.08]], 0.003);
  mixIn(out, filter(shape(noise(0.09, rng), strike(0.001, 0.016)), 'low', 700), 0, 0.5);
  return finish(out, 0.95, 0.3);
}

// --- Instrumentos do repertório novo ---

/** Piano abafado: martelo de feltro, cordas um pouco desafinadas entre si. */
function piano(note: number, rng: Rng): Wave {
  const f = midi(note);
  const ring = Math.min(1.5, 0.42 + 190 / f);
  const modes: Array<[number, number, number]> = [];
  for (let h = 1; h <= 9 && f * h < RATE * 0.4; h++) {
    const stretched = f * h * Math.sqrt(1 + 0.0004 * h * h);
    const amp = Math.pow(h, -1.35) * (h === 7 ? 0.3 : 1);
    modes.push([stretched * 0.9994, amp * 0.55, ring / (0.7 + h * 0.3)], [stretched * 1.0006, amp * 0.45, (ring * 1.25) / (0.7 + h * 0.3)]);
  }
  const out = modal(2.8, modes, 0.004);
  mixIn(out, filter(shape(noise(0.05, rng), strike(0.002, 0.01)), 'low', 900), 0, 0.22);
  return finish(filter(out, 'low', 3400, 0.5), 0.8, 0.4);
}

function harp(note: number, rng: Rng): Wave {
  const f = midi(note);
  const out = pluck(f, 2, 0.5, 0.9965, rng);
  mixIn(out, modal(1.6, [[f, 0.5, 0.45], [f * 2, 0.12, 0.25]]));
  return finish(shape(out, (t) => Math.exp(-t * 1.7)), 0.8, 0.35);
}

/** Flauta: quase um seno, com o ar em volta. */
function flute(note: number, rng: Rng): Wave {
  const s = 3.2;
  const f = midi(note);
  const out = sustain(f, s, [1, 0.28, 0.1, 0.03], { attack: 0.07, release: 0.5, vibrato: 0.0045, rate: 4.8 }, rng);
  const air = shape(filter(noise(s, rng), 'band', f * 2, 1.4), (t) => 0.16 * Math.min(1, t / 0.03) * Math.exp(-t * 1.4) + 0.03 * Math.min(1, (s - t) / 0.4));
  return finish(shape(mixIn(out, air), (t) => Math.exp(-t * 0.3)), 0.7, 0.1);
}

/** Clarineta: só harmônicos ímpares dão o som oco. */
function clarinet(note: number, rng: Rng): Wave {
  const s = 3.2;
  const out = sustain(midi(note), s, [1, 0.04, 0.46, 0.05, 0.24, 0.05, 0.13, 0.03, 0.07], { attack: 0.055, release: 0.45, vibrato: 0.0022, rate: 4.4 }, rng);
  mixIn(out, shape(filter(noise(s, rng), 'band', 2600, 0.8), (t) => 0.02 * Math.exp(-t * 2)));
  return finish(filter(shape(out, (t) => Math.exp(-t * 0.28)), 'low', 2600, 0.6), 0.7, 0.08);
}

/** Acordeão: três palhetas quase iguais, que batem entre si. */
function reed(note: number, rng: Rng): Wave {
  const s = 3;
  const out = sustain(midi(note), s, Array.from({ length: 12 }, (_, h) => Math.pow(h + 1, -0.85) * (h % 2 ? 0.7 : 1)), { attack: 0.05, release: 0.35, voices: 3, spread: 0.0042 }, rng);
  return finish(filter(filter(out, 'low', 2900, 0.6), 'high', 160, 0.6), 0.7, 0.06);
}

/** Órgão de capela: tubos sem ataque e sem pressa. */
function organ(note: number, rng: Rng): Wave {
  const s = 3.4;
  const out = sustain(midi(note), s, [1, 0.62, 0.3, 0.42, 0.08, 0.12, 0.03, 0.16], { attack: 0.16, release: 0.9, voices: 2, spread: 0.0011 }, rng);
  return finish(filter(out, 'low', 2300, 0.5), 0.7, 0.1);
}

/** Vibrafone: lâmina longa, com o motor girando devagar. */
function vibes(note: number): Wave {
  const f = midi(note);
  const out = modal(3, [[f, 1, 0.95], [f * 3.98, 0.2, 0.28], [f * 9.9, 0.05, 0.06]], 0.002);
  return finish(shape(out, (t) => 1 - 0.28 * (0.5 - 0.5 * Math.cos(2 * Math.PI * 4.6 * t))), 0.8, 0.5);
}

/** Cordas tremidas: arcos curtos, muitos, quase sem volume. */
function tremolo(note: number, rng: Rng): Wave {
  const s = 4.6;
  const out = sustain(midi(note), s, Array.from({ length: 12 }, (_, h) => 1 / Math.pow(h + 1, 1.05)), { attack: 1.2, release: 1.5, vibrato: 0.003, voices: 4, spread: 0.005 }, rng);
  return finish(filter(shape(out, (t) => 0.62 + 0.38 * Math.sin(2 * Math.PI * (8.6 + Math.sin(t * 1.9) * 0.9) * t)), 'low', 2200, 0.5), 0.6, 0.1);
}

/** Vassourinha sobre a caixa. */
const brush = (rng: Rng): Wave => finish(shape(filter(filter(noise(0.22, rng), 'high', 1500, 0.6), 'low', 7200, 0.6), (t) => Math.min(1, t / 0.012) * Math.exp(-t * 17)), 0.6, 0.03);
const hat = (rng: Rng): Wave => finish(filter(shape(noise(0.09, rng), strike(0.0006, 0.018)), 'high', 5200, 0.8), 0.5, 0.02);

// --- O que se ouve de longe: nenhum destes pede que o jogador faça algo ---

/** Coruja: três notas de sopro, a última mais longa. */
function owl(rng: Rng): Wave {
  const out = silence(2.3);
  const f = 360 + rng.next() * 90;
  for (const [at, s, k] of [[0, 0.22, 0.97], [0.42, 0.2, 0.97], [0.85, 0.75, 1]] as const) {
    const hoot = sustain(f * k, s, [1, 0.12, 0.04], { attack: 0.06, release: s * 0.6, vibrato: 0.008, rate: 5 }, rng);
    mixIn(hoot, filter(noise(s, rng), 'band', f * 2, 2), 0, 0.05);
    mixIn(out, hoot, at, k);
  }
  return finish(out, 0.6, 0.2);
}

/** Vidraça solta batendo no vento. */
function rattle(rng: Rng): Wave {
  const out = silence(1.4);
  let t = 0.02;
  while (t < 1.05) {
    const power = Math.sin((t / 1.1) * Math.PI) * (0.4 + rng.next() * 0.6);
    mixIn(out, modal(0.09, [[760 + rng.next() * 160, 0.5, 0.012], [1740 + rng.next() * 300, 0.35, 0.008], [3100, 0.16, 0.004]], 0.0004), t, power);
    t += 0.045 + rng.next() * 0.07;
  }
  return finish(out, 0.5, 0.2);
}

/** Goteira: poucas gotas, cada uma numa altura. */
function drip(rng: Rng): Wave {
  const out = silence(2.6);
  for (let k = 0, t = 0.05; k < 4 && t < 2.3; k++, t += 0.45 + rng.next() * 0.4) {
    const f = 900 + rng.next() * 900;
    const drop = silence(0.12);
    let phase = 0;
    for (let i = 0; i < drop.length; i++) {
      phase += (f * (1 + (i / drop.length) * 1.4)) / RATE;
      drop[i] = Math.sin(phase * 6.283) * Math.exp(-i / seconds(0.02));
    }
    mixIn(out, drop, t, 0.5 + rng.next() * 0.5);
  }
  return finish(out, 0.5, 0.2);
}

/** O vento na chaminé: um assobio grave que sobe e desiste. */
function chimney(rng: Rng): Wave {
  const s = 4.2;
  const base = 190 + rng.next() * 90;
  return finish(shape(filter(filter(noise(s, rng), 'band', (t) => base * (1 + 0.5 * Math.sin((t / s) * Math.PI)), 14), 'low', 1200), (t) => Math.pow(Math.sin((t / s) * Math.PI), 1.5)), 0.6, 0.5);
}

/** Apito do trem, ao longe: um acorde de cinco tubos. */
function whistle(rng: Rng): Wave {
  const s = 2.6;
  const out = silence(s);
  const root = 300 + rng.next() * 30;
  for (const k of [1, 1.19, 1.5, 1.78, 2.24]) mixIn(out, sustain(root * k, s, [1, 0.5, 0.28, 0.12], { attack: 0.14, release: 0.9, vibrato: 0.003 }, rng), 0, 0.4);
  mixIn(out, shape(filter(noise(s, rng), 'band', 1300, 0.7), (t) => 0.1 * Math.min(1, t / 0.1) * Math.exp(-t)));
  return finish(filter(out, 'low', 1900, 0.6), 0.6, 0.4);
}

/** Engates que puxam um vagão depois do outro. */
function coupling(rng: Rng): Wave {
  const out = silence(1.8);
  for (let k = 0; k < 6; k++) mixIn(out, modal(0.5, [[140 + rng.next() * 30, 0.7, 0.05], [420 + rng.next() * 80, 0.5, 0.06], [1130 + rng.next() * 240, 0.28, 0.05], [2300, 0.1, 0.02]]), 0.03 + k * (0.15 + rng.next() * 0.03), 1 - k * 0.14);
  return finish(filter(out, 'low', 2600), 0.7, 0.3);
}

/** Passagem de nível: o sino se aproxima agudo e vai embora grave. */
function crossing(rng: Rng): Wave {
  const out = silence(5);
  const f = 820 + rng.next() * 160;
  for (let k = 0; k < 13; k++) {
    const t = k * 0.36;
    const near = Math.exp(-Math.pow((t - 2.1) / 1.1, 2));
    const pitch = f * (1.045 - 0.09 / (1 + Math.exp(-(t - 2.1) * 3.2)));
    mixIn(out, modal(0.5, [[pitch, 0.8, 0.09], [pitch * 2.41, 0.4, 0.05], [pitch * 3.9, 0.16, 0.025]], 0.0008), t, 0.06 + near);
  }
  return finish(out, 0.6, 0.4);
}

// --- Laços de ambiente ---

function rainLoop(rng: Rng): Wave {
  const s = 13;
  const out = shape(filter(filter(noise(s, rng), 'high', 420, 0.5), 'low', 5200, 0.5), (t) => 0.5 + Math.sin(t * 0.9) * 0.05 + Math.sin(t * 0.37 + 2) * 0.06);
  for (let k = 0; k < 1150; k++) {
    const f = 1300 + rng.next() * 4200;
    mixIn(out, modal(0.03, [[f, 0.5, 0.003 + rng.next() * 0.004]], 0.0005), rng.next() * (s - 0.05), 0.12 + Math.pow(rng.next(), 4) * 0.7);
  }
  return finish(loopable(out), 0.7);
}

function windLoop(rng: Rng): Wave {
  const s = 19;
  const gust = (t: number) => 0.5 + 0.28 * Math.sin(t * 0.61) + 0.2 * Math.sin(t * 1.37 + 1);
  const out = shape(filter(noise(s, rng), 'band', (t) => 210 + 260 * gust(t), 2.4), gust);
  mixIn(out, shape(filter(noise(s, rng), 'band', (t) => 520 + 330 * gust(t + 2), 9), (t) => gust(t + 2) * 0.35));
  return finish(loopable(out, 1.5), 0.7);
}

function fireLoop(rng: Rng): Wave {
  const s = 12;
  const out = shape(filter(noise(s, rng), 'low', 240, 0.6), (t) => 0.7 + 0.3 * Math.sin(t * 2.3) * Math.sin(t * 0.7));
  for (let k = 0; k < 163; k++) {
    const crack = filter(shape(noise(0.02, rng), strike(0.0003, 0.0015 + rng.next() * 0.004)), 'band', 1200 + rng.next() * 3600, 0.9);
    mixIn(out, crack, rng.next() * (s - 0.05), 0.3 + Math.pow(rng.next(), 3) * 2.2);
  }
  return finish(loopable(out), 0.8);
}

function waterLoop(rng: Rng): Wave {
  const s = 6;
  const out = shape(filter(noise(s, rng), 'band', 1500, 0.4), () => 0.28);
  for (let k = 0; k < 260; k++) {
    // Bolha: seno curto que sobe de tom
    const f = 380 + rng.next() * 900;
    const n = silence(0.05);
    let phase = 0;
    for (let i = 0; i < n.length; i++) {
      phase += (f * (1 + (i / n.length) * 0.9)) / RATE;
      n[i] = Math.sin(phase * 6.283) * Math.exp(-i / seconds(0.012));
    }
    mixIn(out, n, rng.next() * (s - 0.06), 0.12 + rng.next() * 0.3);
  }
  return finish(loopable(out), 0.7);
}

/** Tique e taque de um relógio de pé, com a caixa ressoando. */
function clockLoop(rng: Rng): Wave {
  const out = silence(2);
  [[0, 1], [1, 0.86]].forEach(([at, tone]) => {
    mixIn(out, modal(0.2, [[1240 * tone, 0.5, 0.009], [2380 * tone, 0.3, 0.006], [310 * tone, 0.5, 0.03]]), at + 0.001);
    mixIn(out, filter(shape(noise(0.012, rng), strike(0.0003, 0.002)), 'high', 2500), at + 0.001, 0.35);
  });
  return finish(out, 0.8);
}

/** Roda sobre emenda de trilho: dois pares de baques por volta, com o ronco do vagão embaixo. */
function railLoop(rng: Rng): Wave {
  const s = 11.2;
  const out = shape(filter(noise(s, rng), 'low', 190, 0.7), (t) => 0.5 + 0.1 * Math.sin(t * 2.24));
  mixIn(out, shape(filter(noise(s, rng), 'band', 900, 0.8), () => 0.05));
  for (let turn = 0; turn < 8; turn++) for (const [at, power] of [[0, 1], [0.17, 0.8], [0.62, 0.55], [0.79, 0.45]]) {
    mixIn(out, modal(0.16, [[82, 0.9, 0.03], [164, 0.4, 0.02], [610, 0.14, 0.008], [1480, 0.06, 0.004]]), turn * 1.4 + at + 0.02 + rng.next() * 0.01, power);
  }
  return finish(loopable(out), 0.75);
}

const NOTE_STEP = 3;
type Recipe = (rng: Rng) => Wave;

const RECIPES: Record<string, Recipe> = {
  latch, slam, clash, gavel, heartbeat, keys, snuff, whoosh, drum,
  creak: (r) => creak(0.95, 34, 82, r),
  creakLong: (r) => creak(1.9, 18, 58, r),
  thunderNear: (r) => thunder(true, r),
  thunderFar: (r) => thunder(false, r),
  page: (r) => paper(0.34, 30, r),
  paper: (r) => paper(0.6, 60, r),
  tick: (r) => {
    const v = 0.88 + r.next() * 0.26;
    return finish(modal(0.06, [[980 * v, 0.6, 0.007], [2150 * v, 0.3, 0.004], [330, 0.4, 0.012]]), 0.5);
  },
  hover: () => finish(modal(0.04, [[1480, 0.5, 0.004]]), 0.35),
  toll: () => bell(50, 7),
  strike12: () => bell(57, 4.2),
  brush, hat, owl, rattle, drip, chimney, whistle, coupling, crossing,
  rain: rainLoop, wind: windLoop, fire: fireLoop, water: waterLoop, clock: clockLoop, rails: railLoop,
};

const PITCHED: Record<string, (note: number, rng: Rng) => Wave> = {
  celesta: (n) => celesta(n),
  box: musicBox,
  harpsi: harpsichord,
  pizz: pizzicato,
  cello: (n, r) => cello(n, 1.9, r),
  celloShort: (n, r) => shape(cello(n, 0.42, r), (t) => Math.exp(-t * 3)),
  pad: (n, r) => stringPad(n, 6.5, r),
  choir: (n, r) => choir(n, 6, r),
  piano, harp, flute, clarinet, reed, organ, tremolo,
  vibes: (n) => vibes(n),
  bell: (n) => bell(n, 6),
};

export type Instrument = keyof typeof PITCHED;

/** A gravação é uma nota de instrumento, e não um efeito. */
export const isPitched = (key: string): boolean => key.split(':')[0] in PITCHED;

/** Nota gravada mais próxima e o ajuste de velocidade para chegar à pedida. */
export function sampleFor(instrument: string, note: number): { key: string; rate: number } {
  const root = Math.round(note / NOTE_STEP) * NOTE_STEP;
  return { key: `${instrument}:${root}`, rate: Math.pow(2, (note - root) / 12) };
}

/** Grava o som de uma chave: "latch", "step:wood:2", "cello:48", "voice:f:3". */
export function record(key: string): Wave {
  const rng = new Rng([...key].reduce((sum, ch) => (Math.imul(sum, 31) + ch.charCodeAt(0)) >>> 0, 7));
  const [name, a, b, c] = key.split(':');
  if (name === 'step') return footstep(a as Surface, rng);
  if (name === 'voice') return syllable(a === 'f' ? 235 : 128, Number(b), rng, Number(c ?? 0));
  if (PITCHED[name]) return PITCHED[name](Number(a), rng);
  const recipe = RECIPES[name];
  if (!recipe) throw new Error(`Som desconhecido: ${key}`);
  return recipe(rng);
}

export function plainSounds(): string[] {
  return Object.keys(RECIPES);
}

/** Resposta da mansão: primeiras reflexões e cauda que escurece. */
export function hallImpulse(s: number, seed: number): Wave {
  const rng = new Rng(seed);
  const out = shape(filter(noise(s, rng), 'low', (t) => 5200 * Math.exp(-t * 1.6) + 500, 0.5), (t) => Math.exp((-t * 5.2) / s) * 0.6);
  for (let k = 0; k < 9; k++) out[seconds(0.009 + k * 0.011 + rng.next() * 0.007)] += (rng.next() < 0.5 ? -1 : 1) * 0.6 * Math.exp(-k * 0.3);
  return finish(out, 0.7, 0.2);
}
