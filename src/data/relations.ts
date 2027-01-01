import { Rng } from '../core/rng';
import { g, guest, nameOf, NPCData } from './npcs';

/**
 * Laços entre hóspedes, sorteados por caso e independentes do papel. Eles
 * distorcem opiniões e votos: uma acusação pode ser só rancor.
 */
export type Bond = 'rivals' | 'friends' | 'lovers' | 'married' | 'divorced';

export interface Relation {
  bond: Bond;
  a: string;
  b: string;
  /** Assunto por trás do laço, para as falas. */
  topic: string;
}

/** O laço de um hóspede com o próprio jogador. Também não diz nada sobre o papel. */
export type TieKind = 'spouse' | 'ex' | 'affair' | 'sibling' | 'shelter';

export interface Tie {
  npcId: string;
  kind: TieKind;
}

const TOPICS: Record<Bond, string[]> = {
  rivals: ['uma herança mal dividida', 'um negócio que faliu', 'uma carta que nunca devia ter sido lida', 'um processo que ninguém venceu'],
  friends: ['uma viagem de navio, anos atrás', 'a escola onde estudaram', 'um inverno em que dividiram o pão', 'um favor que nunca foi cobrado'],
  lovers: ['cartas trocadas em segredo', 'um baile que ninguém mais lembra', 'uma promessa feita na estação de trem', 'um anel escondido na bagagem'],
  married: ['as contas da casa', 'uma viagem de núpcias debaixo de chuva', 'o nome que dariam a uma filha', 'quem esqueceu de trancar a porta'],
  divorced: ['quem ficou com a casa', 'uma mala deixada na varanda', 'um aniversário esquecido', 'uma assinatura que demorou três anos'],
};

const LOVE: Bond[] = ['lovers', 'married', 'divorced'];

/**
 * Quatro pares: uma rixa, uma amizade e dois laços de amor diferentes. O
 * parceiro do jogador, se já definido, nunca cai num par amoroso.
 */
export function drawRelations(ids: string[], seed: number, partnerId?: string): Relation[] {
  // Gerador próprio: os laços não mudam o sorteio do crime
  const rng = new Rng(seed ^ 0x3c6ef372);
  const people = rng.shuffle(ids);
  const at = partnerId ? people.indexOf(partnerId) : -1;
  if (at > 3) [people[at], people[at - 4]] = [people[at - 4], people[at]];
  const bonds: Bond[] = ['rivals', 'friends', ...rng.shuffle(LOVE).slice(0, 2)];
  return bonds.map((bond, i) => ({ bond, a: people[i * 2], b: people[i * 2 + 1], topic: rng.pick(TOPICS[bond]) }));
}

export function drawTie(relations: Relation[], seed: number): Tie {
  const rng = new Rng(seed ^ 0x71d67fff);
  const free = relations.filter((r) => !LOVE.includes(r.bond)).flatMap((r) => [r.a, r.b]);
  return { npcId: rng.pick(free), kind: rng.pick<TieKind>(['spouse', 'ex', 'affair']) };
}

/** O quanto o laço pesa na desconfiança de um pelo outro. */
export const BOND_BIAS: Record<Bond, number> = { rivals: 3.2, friends: 0.25, lovers: 0.15, married: 0.12, divorced: 2.4 };
/** O mesmo, em relação ao jogador. */
export const TIE_BIAS: Record<TieKind, number> = { spouse: 0.35, affair: 0.7, ex: 1.6, sibling: 0.9, shelter: 0.6 };
export const TIE_TRUST: Record<TieKind, number> = { spouse: 18, affair: 8, ex: -12, sibling: 0, shelter: 10 };

export function isHostile(bond: Bond): bond is 'rivals' | 'divorced' {
  return bond === 'rivals' || bond === 'divorced';
}

export function partnerIn(relation: Relation, npcId: string): string {
  return relation.a === npcId ? relation.b : relation.a;
}

export function bondLabel(relation: Relation, npcId: string): string {
  const other = nameOf(partnerIn(relation, npcId));
  const npc = guest(npcId)!;
  return {
    rivals: `Rixa com ${other}`, friends: `Amizade com ${other}`, lovers: `Romance com ${other}`,
    married: `${g(npc, 'Casado', 'Casada')} com ${other}`, divorced: `${g(npc, 'Separado', 'Separada')} de ${other}`,
  }[relation.bond];
}

export function tieLabel(kind: TieKind, npc: Pick<NPCData, 'gender'>): string {
  return {
    spouse: g(npc, 'Seu marido, em segredo', 'Sua mulher, em segredo'),
    ex: g(npc, 'Seu ex-marido', 'Sua ex-mulher'),
    affair: 'Um romance antigo com você',
    sibling: g(npc, 'Seu irmão, talvez', 'Sua irmã, talvez'),
    shelter: 'Abriu a porta para você, um dia',
  }[kind];
}

/** O que o jogador já sabe ao chegar. */
export const TIE_INTRO: Record<TieKind, string> = {
  spouse: 'Ninguém aqui sabe que você e {nome} se casaram. É melhor que continue assim.',
  ex: 'Entre os hóspedes está {nome}. Vocês foram casados, e terminou mal.',
  affair: 'Entre os hóspedes está {nome}. Houve um verão, anos atrás. Nenhum dos dois falou mais nisso.',
  sibling: 'Entre os hóspedes está {nome}. Você acha que são da mesma família. {nome} não sabe de nada.',
  shelter: 'Entre os passageiros está {nome}, que abriu a porta quando você não tinha para onde ir.',
};

export const TIE_GREETING: Record<TieKind, string> = {
  spouse: 'Sorria menos quando olha para mim. Vão perceber.',
  ex: 'De todas as casas do mundo. Boa noite para você também.',
  affair: 'Você cortou o cabelo. Desculpe. Finja que eu não disse nada.',
  sibling: 'Você me olha como se eu devesse saber o seu nome.',
  shelter: 'Você emagreceu. Sente aqui, que bate menos vento.',
};

/** Resposta a "Falar sobre nós", uma por dia. Igual para qualquer papel. */
export const TIE_TALK: Record<TieKind, string[]> = {
  spouse: [
    '"Se perguntarem, nós nos conhecemos hoje. E tranque a porta à noite. Por mim."',
    '"Sonhei que a estrada abria e a gente ia embora sem se despedir de ninguém."',
    '"Quando isto acabar, eu conto a todos. Quero ver a cara deles."',
  ],
  ex: [
    '"Você sempre fez perguntas demais e nunca a que importava."',
    '"Guardei a chave do apartamento. Não sei por quê. Não abre mais nada."',
    '"Eu não te perdoei. Mas esta semana eu ia odiar que fosse você na mesa vazia."',
  ],
  affair: [
    '"Eu esperei na estação até o último trem. Só para você saber."',
    '"Ainda tenho o bilhete que você deixou. Li tantas vezes que a tinta foi embora."',
    '"Se sairmos daqui, me convide para jantar. Num lugar sem mordomo."',
  ],
  sibling: [
    '"Às vezes eu acordo com uma cantiga na cabeça. Só a metade. Você conhece o resto?"',
    '"No orfanato me deram um nome da lista. Era a vez da letra."',
    '"Se um dia eu descobrir de onde vim, quero que alguém esteja do lado."',
  ],
  shelter: [
    '"Naquela noite eu quase não abri. Achei que era o vento."',
    '"Você lavava a louça antes de eu terminar de comer. Como quem paga aluguel."',
    '"Ainda tenho a sua caneca. Não uso. Também não guardo."',
  ],
};

export const TIE_GRIEF: Record<TieKind, string> = {
  spouse: 'Você era a única pessoa da casa que não podia chorar por {nome} em público.',
  ex: 'Você ficou olhando para o lugar de {nome}. Havia uma discussão que vocês nunca terminaram.',
  affair: 'No bolso de {nome} havia um bilhete antigo. A letra era sua.',
  sibling: 'Você procurou {nome} a vida inteira, e perdeu numa noite de cena.',
  shelter: 'Você nunca agradeceu a {nome} direito. Achava que ainda ia haver tempo.',
};

export const TIE_DEFENSE = 'Vocês não conhecem quem estão acusando. Eu conheço.';

export const HOSTILE_OPINION: Record<'rivals' | 'divorced', string> = {
  rivals: '"{nome}. E não me peça calma: entre nós existe {assunto}."',
  divorced: '"{nome}. Fomos casados. Ainda discutimos {assunto}, então desconte o que achar justo."',
};

export const BOND_EVENT: Record<Bond, string> = {
  rivals: '{a} e {b} discutem em voz baixa. Você distingue poucas palavras: {assunto}.',
  friends: '{a} e {b} riem baixinho, lembrando {assunto}.',
  lovers: '{a} e {b} soltam as mãos quando você entra. Você já tinha ouvido falar em {assunto}.',
  married: '{a} e {b} são casados. Discutem {assunto} como quem já discutiu isso cem vezes.',
  divorced: '{a} e {b} já foram casados. O silêncio entre os dois tem assunto: {assunto}.',
};

export const BOND_DEFENSE: Record<'friends' | 'lovers' | 'married', string> = {
  friends: 'Conheço {nome} há anos. Se vão votar em alguém, que tenham mais do que isso.',
  lovers: 'Não foi {nome}. Não me perguntem como eu sei.',
  married: 'Eu me casei com {nome}. Se houvesse um monstro ali, eu teria sido a primeira pessoa a saber.',
};

export const GRIEF: Record<Bond, string> = {
  rivals: 'Eu e {nome} não nos falávamos. Agora não vamos mais nos falar. É diferente do que eu imaginava.',
  friends: 'Guardei o lugar de {nome} no café. Sem pensar. Depois lembrei.',
  lovers: 'Não me pergunte de {nome}. Hoje não. Por favor.',
  married: 'O outro lado da cama estava frio. Achei que {nome} tinha descido mais cedo.',
  divorced: 'Passei anos dizendo que {nome} tinha morrido para mim. Que coisa estúpida de se dizer.',
};
