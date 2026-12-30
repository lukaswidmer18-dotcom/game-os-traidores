import { Rng } from '../core/rng';
import { nameOf } from './npcs';

/**
 * Laços entre hóspedes, sorteados por caso e independentes do papel. Eles
 * distorcem opiniões e votos: uma acusação pode ser só rancor.
 */
export type Bond = 'rivals' | 'friends' | 'lovers';

export interface Relation {
  bond: Bond;
  a: string;
  b: string;
  /** Assunto por trás do laço, para as falas. */
  topic: string;
}

const TOPICS: Record<Bond, string[]> = {
  rivals: ['uma herança mal dividida', 'um noivado desfeito', 'um negócio que faliu', 'uma carta que nunca devia ter sido lida'],
  friends: ['uma viagem de navio, anos atrás', 'a escola onde estudaram', 'um inverno em que dividiram o pão', 'um favor que nunca foi cobrado'],
  lovers: ['cartas trocadas em segredo', 'um baile que ninguém mais lembra', 'uma promessa feita na estação de trem', 'um anel escondido na bagagem'],
};

/** Um par de cada tipo; ninguém aparece em dois laços. */
export function drawRelations(ids: string[], seed: number): Relation[] {
  // Gerador próprio: acrescentar laços não muda os casos que já existiam
  const rng = new Rng(seed ^ 0x3c6ef372);
  const people = rng.shuffle(ids);
  return (['rivals', 'friends', 'lovers'] as Bond[]).map((bond, i) => ({
    bond, a: people[i * 2], b: people[i * 2 + 1], topic: rng.pick(TOPICS[bond]),
  }));
}

/** O quanto o laço pesa na desconfiança de um pelo outro. */
export const BOND_BIAS: Record<Bond, number> = { rivals: 3.2, friends: 0.25, lovers: 0.15 };

export function bondLabel(relation: Relation, npcId: string): string {
  const other = nameOf(relation.a === npcId ? relation.b : relation.a);
  return { rivals: `Rixa com ${other}`, friends: `Amizade com ${other}`, lovers: `Romance com ${other}` }[relation.bond];
}

export const RIVAL_OPINION = '"{nome}. E não me peça calma: entre nós existe {assunto}."';

export const BOND_EVENT: Record<Bond, string> = {
  rivals: '{a} e {b} discutem em voz baixa. Você distingue poucas palavras: {assunto}.',
  friends: '{a} e {b} riem baixinho, lembrando {assunto}.',
  lovers: '{a} e {b} soltam as mãos quando você entra. Você já tinha ouvido falar em {assunto}.',
};

export const BOND_DEFENSE: Record<'friends' | 'lovers', string> = {
  friends: 'Conheço {nome} há anos. Se vão votar em alguém, que tenham mais do que isso.',
  lovers: 'Não foi {nome}. Não me perguntem como eu sei.',
};

export const GRIEF: Record<Bond, string> = {
  rivals: 'Eu e {nome} não nos falávamos. Agora não vamos mais nos falar. É diferente do que eu imaginava.',
  friends: 'Guardei o lugar de {nome} no café. Sem pensar. Depois lembrei.',
  lovers: 'Não me pergunte de {nome}. Hoje não. Por favor.',
};
