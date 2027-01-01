import { Rng } from '../core/rng';
import { TRAIN_HAIR } from './train/cast';

/**
 * Traços observáveis. As pistas físicas nunca dizem um nome: descrevem um
 * traço, e o jogador cruza com quem o possui.
 */
export type TraitKind = 'hair' | 'shoes' | 'hand' | 'scent';
export type Traits = Record<TraitKind, string>;

export interface TraitFact {
  kind: TraitKind;
  value: string;
}

export const TRAIT_KINDS: TraitKind[] = ['hair', 'shoes', 'hand', 'scent'];

export const TRAIT_VALUES: Record<TraitKind, string[]> = {
  hair: ['escuro', 'castanho', 'grisalho'],
  shoes: ['botas', 'sapatos'],
  hand: ['destra', 'canhota'],
  scent: ['tabaco', 'lavanda', 'canela'],
};

export const TRAIT_LABEL: Record<TraitKind, Record<string, string>> = {
  hair: { escuro: 'Cabelo escuro', castanho: 'Cabelo castanho', grisalho: 'Cabelo grisalho' },
  shoes: { botas: 'Usa botas', sapatos: 'Usa sapatos' },
  hand: { destra: 'Mão direita', canhota: 'Mão esquerda' },
  scent: { tabaco: 'Cheira a tabaco', lavanda: 'Cheira a lavanda', canela: 'Cheira a canela' },
};

/** O cabelo é o do retrato; o resto muda a cada caso. */
export const HAIR_BY_NPC: Record<string, string> = {
  helena: 'escuro',
  bento: 'escuro',
  marina: 'castanho',
  davi: 'escuro',
  cassia: 'escuro',
  otto: 'castanho',
  rosa: 'grisalho',
  tulio: 'grisalho',
  amalia: 'castanho',
  inacio: 'grisalho',
  vicente: 'castanho',
  zilda: 'escuro',
  player: 'castanho',
  ...TRAIN_HAIR,
};

/** Distribui os traços em proporções equilibradas, para nenhum isolar uma pessoa sozinho. */
export function assignTraits(ids: string[], rng: Rng): Record<string, Traits> {
  const deal = (values: string[]) => rng.shuffle(ids.map((_, i) => values[i % values.length]));
  const shoes = deal(TRAIT_VALUES.shoes);
  const hand = deal(['destra', 'canhota', 'destra']);
  const scent = deal(TRAIT_VALUES.scent);
  const out: Record<string, Traits> = {};
  ids.forEach((id, i) => {
    out[id] = { hair: HAIR_BY_NPC[id] ?? 'escuro', shoes: shoes[i], hand: hand[i], scent: scent[i] };
  });
  return out;
}
