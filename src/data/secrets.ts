/**
 * Segredos inofensivos. Um Fiel por partida esconde um deles e mente sobre
 * onde estava: mentir não prova traição. Traidores apanhados usam as mesmas
 * desculpas; só verificar o cômodo separa um caso do outro.
 */
export interface Secret {
  id: string;
  room: string;
  confession: string;
  /** Encontrado ao verificar, quando a história é verdadeira. */
  found: string;
  /** Encontrado ao verificar, quando a história é inventada. */
  missing: string;
}

export const SECRETS: Secret[] = [
  {
    id: 'wine', room: 'cellar',
    confession: 'Estava na Adega, bebendo o vinho do anfitrião. Tive vergonha de contar.',
    found: 'Uma garrafa vazia atrás do barril e uma taça ainda úmida. A história se sustenta.',
    missing: 'Os lacres das garrafas estão intactos e a poeira do chão não foi pisada. Ninguém bebeu aqui.',
  },
  {
    id: 'letter', room: 'greenhouse',
    confession: 'Estava na Estufa, queimando uma carta. Assunto de família, nada além disso.',
    found: 'Cinzas frescas de papel no fundo de um vaso, com um pedaço de selo. A história se sustenta.',
    missing: 'Você revira todos os vasos. Terra úmida, raízes, e nenhum sinal de cinza.',
  },
  {
    id: 'debt', room: 'master',
    confession: 'Estava no Quarto do Anfitrião, procurando uma promissória com o meu nome.',
    found: 'A gaveta foi forçada e as promissórias estão fora de ordem. Falta uma. A história se sustenta.',
    missing: 'A escrivaninha está trancada e coberta de pó. Ninguém mexeu nestas gavetas.',
  },
  {
    id: 'prayer', room: 'chapel',
    confession: 'Estava na Capela, chorando. Não queria que ninguém me visse assim.',
    found: 'Uma vela votiva recém-consumida e um lenço molhado no banco. A história se sustenta.',
    missing: 'As velas votivas estão inteiras e frias. Ninguém rezou aqui essa noite.',
  },
];
