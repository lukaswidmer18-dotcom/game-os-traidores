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
    id: 'laundry', room: 'laundry',
    confession: 'Estava na Lavanderia, lavando uma mancha da roupa. Era vinho. Achei que ninguém acreditaria que era vinho.',
    found: 'No tanque, água rosada que cheira a vinho, e sabão gasto. A história se sustenta.',
    missing: 'O tanque está seco e o sabão, inteiro. Ninguém lavou nada aqui.',
  },
  {
    id: 'telescope', room: 'observatory',
    confession: 'Estava no Observatório, procurando uma luz na estrada. Eu queria ir embora sem avisar ninguém.',
    found: 'O telescópio aponta para a estrada, e há uma mala pequena atrás da cortina. A história se sustenta.',
    missing: 'A tampa da lente está no lugar, coberta de pó. Ninguém olhou por aqui.',
  },
  {
    id: 'boat', room: 'boathouse',
    confession: 'Estava na Casa de Barcos, tentando soltar um bote. Tentei fugir. Não consegui nem isso.',
    found: 'Um nó meio desfeito e marcas de unha na corda. O bote nem saiu do lugar. A história se sustenta.',
    missing: 'As cordas estão secas e bem amarradas. Ninguém mexeu nos botes.',
  },
  {
    id: 'medicine', room: 'infirmary',
    confession: 'Estava na Enfermaria, atrás de um remédio para dormir. Não queria que soubessem que preciso dele.',
    found: 'Um frasco de calmante aberto e um copo virado. Faltam dois comprimidos. A história se sustenta.',
    missing: 'O armário dos remédios está lacrado, com a etiqueta da semana passada. Ninguém o abriu.',
  },
  {
    id: 'stage', room: 'theater',
    confession: 'Estava no Teatro, ensaiando o que dizer se me acusassem. Percebi como isso soaria e me calei.',
    found: 'Um papel amassado no palco: "Eu sou inocente porque...", riscado seis vezes. A história se sustenta.',
    missing: 'A cortina está fechada e a poeira do palco, inteira. Ninguém ensaiou nada aqui.',
  },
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
