import { loudness, toGain } from './loudness';
import type { Wave } from './dsp';

/**
 * A mixagem, em um lugar só. Cada som tem o volume que deve PARECER ter, em
 * decibéis, com os controles no padrão. A gravação é medida uma vez e
 * corrigida, então mudar uma receita não desequilibra o resto.
 *
 * A fala é a referência. A trilha fica logo abaixo dela, o ambiente abaixo da
 * trilha, e só os sustos passam por cima de tudo.
 */
const LEVEL: Record<string, number> = {
  voice: -21,
  // Sustos e viradas
  slam: -14, clash: -13, thunderNear: -15, toll: -17, strike12: -18, gavel: -18, heartbeat: -18,
  // A casa
  thunderFar: -21, snuff: -23, creak: -24, creakLong: -23, latch: -26, whoosh: -25, keys: -24,
  // Papel, passos e botões
  owl: -27, rattle: -29, drip: -31, chimney: -27, whistle: -26, coupling: -27, crossing: -28,
  page: -27, paper: -27, tick: -30, hover: -39,
  'step:wood': -29, 'step:marble': -29, 'step:stone': -29.5, 'step:carpet': -32, 'step:grass': -30.5,
  // Laços, com o ganho da cena em 1
  rain: -21.5, wind: -23, fire: -24, water: -25, clock: -29, rails: -24,
  // Instrumentos, com o ganho da partitura em 1. Toda nota do mesmo instrumento pesa igual
  celesta: -9, box: -8.5, harpsi: -18, pizz: -16, cello: -9.5, celloShort: -14.5, pad: -11.5, choir: -11.5, drum: -14,
  piano: -9.5, harp: -12, flute: -10, clarinet: -10.5, reed: -11.5, organ: -11.5, vibes: -9, tremolo: -11.5, bell: -10, brush: -16, hat: -19,
};
const LOOPS = new Set(['rain', 'wind', 'fire', 'water', 'clock', 'rails']);

/** Correção por peça, medida: todas soam no volume da sua cena. */
export const PIECE_TRIM: Record<string, number> = {
  valsa: -2.4, 'valsa-dia': 4.6, 'valsa-noite': 0.2, 'valsa-conselho': -1.0, 'valsa-relogio': 2.4, 'valsa-aurora': -1.1, 'valsa-ruina': 3.0,
  passos: -1.1, poeira: -4.0, vidros: -2.9, inventario: 3.2, trilhos: -0.5, 'vagao-bar': -2.1, serra: -3.4, corredor: 4.8, velas: 1.3, tunel: 0.4,
  veredito: -3.4, 'oito-cadeiras': -1.6, partida: -0.3, cortina: -0.2, estrada: -1.3, cinzas: -2.0, lupa: 1.4, carta: -1.2,
};

function target(key: string): number {
  const [name, kind] = key.split(':');
  return LEVEL[`${name}:${kind}`] ?? LEVEL[name] ?? -24;
}

/** Ganho que leva a gravação ao volume da tabela. */
export function trimOf(key: string, wave: Wave): number {
  const span = LOOPS.has(key) ? 2 : 0.2;
  return Math.min(6, toGain(target(key) - loudness(wave, span)));
}

/** Quanto de sala cada cômodo devolve. 1 é o saguão. */
const SPACE: Record<string, number> = {
  garden: 0.12, lake: 0.12, cemetery: 0.16, stable: 0.45, boathouse: 0.5, greenhouse: 0.55,
  library: 0.45, office: 0.4, servants: 0.45, master: 0.45, infirmary: 0.65, kitchen: 0.6, billiard: 0.5,
  hall: 1, foyer: 1, gallery: 1, theater: 1.15, chapel: 1.5, crypt: 1.6, cellar: 1.35, basement: 1.35,
};

export const spaceOf = (roomId: string): number => SPACE[roomId] ?? 0.7;

/** O quanto a música e o ambiente cedem, em dB, quando algo precisa ser ouvido. */
export const DUCK = {
  voice: { music: -5, ambience: -4, world: -3, hold: 0.28 },
  moment: { music: -12, ambience: -7, world: 0, hold: 1.2 },
  shock: { music: -16, ambience: -10, world: 0, hold: 2 },
} as const;
