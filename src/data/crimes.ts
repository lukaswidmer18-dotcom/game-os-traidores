import { Rng } from '../core/rng';

/**
 * O crime que abre o caso. Todos têm o mesmo alvo por trás: o cofre de
 * Velhart e o que ele guarda. Muda a cena, a primeira pista e o que ela vale.
 */
export type CrimeId = 'theft' | 'poison' | 'arson' | 'blackmail' | 'kidnap' | 'mail' | 'stoker' | 'brake';

export interface Crime {
  title: string;
  /** Cômodo da cena na véspera. */
  room: string;
  /** Legenda do filme de abertura. */
  film: string;
  /** Legenda da câmera na primeira manhã. */
  morning: string;
  investigator: string;
  traitor: string;
  /** "Davi ___ no Escritório." */
  deed: string;
  /** Como o culpado assume, e por que isso levava ao cofre. */
  confession: string;
}

export const CRIMES: Record<CrimeId, Crime> = {
  theft: {
    title: 'O Cofre Vazio', room: 'office',
    film: 'À meia-noite, alguém abriu o cofre do anfitrião.',
    morning: 'De manhã, o cofre do Escritório estava vazio. E a estrada, debaixo d\'água.',
    investigator:
      'Ontem à noite o cofre do anfitrião foi arrombado, no Escritório. Dois dos oito hóspedes são Traidores. Pergunte onde cada um estava: quem mente deixa duas histórias que não cabem no mesmo cômodo.',
    traitor:
      'Você arrombou o cofre no Escritório. No Conselho vão perguntar onde você estava. Converse com todos e descubra que cômodo ficou vazio: esse será o seu álibi. Destrua os rastros que deixou.',
    deed: 'arrombou o cofre',
    confession: 'Fui eu quem abriu o cofre, na véspera.',
  },
  poison: {
    title: 'A Última Taça', room: 'kitchen',
    film: 'Alguém passou pela Cozinha antes que a taça chegasse à mesa.',
    morning: 'O anfitrião foi levado às pressas, antes que a água cobrisse a estrada. A taça ficou.',
    investigator:
      'O vinho do anfitrião foi envenenado na Cozinha. Ele sobreviveu, por pouco. Dois dos oito hóspedes são Traidores. A taça ainda guarda um cheiro: descubra de quem é, e quem mente sobre a véspera.',
    traitor:
      'Você envenenou a taça do anfitrião, na Cozinha. Um cheiro ficou nela. Encontre um cômodo que estava vazio na véspera, porque vão perguntar, e suma com os rastros antes do Conselho.',
    deed: 'envenenou o vinho',
    confession: 'Fui eu quem pôs o veneno na taça. Ele só precisava dormir enquanto eu abria o cofre.',
  },
  arson: {
    title: 'Fogo no Estábulo', room: 'stable',
    film: 'O Estábulo ardeu debaixo de chuva. Fogo assim não começa sozinho.',
    morning: 'Os cavalos foram salvos. O fogo parou na última baia, e a cinza ainda está morna.',
    investigator:
      'O Estábulo pegou fogo na véspera, e não foi raio. Dois dos oito hóspedes são Traidores. Há pegadas na cinza, e um rastro que a chuva apaga ainda hoje: ache os dois antes do Conselho e cruze os álibis.',
    traitor:
      'Você pôs fogo no Estábulo. Deixou pegadas na cinza, e um rastro que a chuva apaga até amanhã. Descubra que cômodo ficou vazio na véspera e guarde esse álibi para o Conselho.',
    deed: 'pôs fogo',
    confession: 'Fui eu quem pôs fogo no Estábulo. Eu precisava de todos lá fora, e do cofre sozinho.',
  },
  blackmail: {
    title: 'Letras Recortadas', room: 'gallery',
    film: 'Uma carta feita de recortes: "SEI O QUE VOCÊ FEZ".',
    morning: 'A carta estava presa com uma faca no retrato do anfitrião, na Galeria.',
    investigator:
      'O anfitrião recebeu uma ameaça, cravada no próprio retrato, na Galeria. Dois dos oito hóspedes são Traidores. O papel de carta saiu do quarto de uma de três pessoas: ache a folha que sobrou e cruze os nomes com os álibis.',
    traitor:
      'Você cravou uma ameaça no retrato do anfitrião, na Galeria. Descubra que cômodo ficou vazio na véspera: será o seu álibi. E recolha os recortes que caíram pelo caminho.',
    deed: 'cravou a ameaça',
    confession: 'Fui eu quem recortou aquelas letras. Era para ele abrir o cofre com as próprias mãos.',
  },
  kidnap: {
    title: 'A Cama Vazia', room: 'servants',
    film: 'O caseiro não apagou a lanterna. Alguém a derrubou.',
    morning: 'A cama do caseiro estava desfeita, e a janela, aberta. Ele conhece cada fechadura da casa.',
    investigator:
      'O caseiro foi levado da Ala dos Criados, e está escondido em algum lugar da propriedade. Dois dos oito hóspedes são Traidores. Se achar o caseiro, ele vai se lembrar de quem o carregou. Enquanto isso, cruze os álibis.',
    traitor:
      'Você tirou o caseiro da Ala dos Criados. Ele não viu o seu rosto, mas você deixou rastros. Recolha o que puder e descubra que cômodo ficou vazio na véspera: esse será o seu álibi.',
    deed: 'levou o caseiro',
    confession: 'Fui eu quem levou o caseiro. Era o único que sabia o segredo do cofre, além do dono.',
  },
  mail: {
    title: 'O Envelope de Velhart', room: 'mail',
    film: 'Três lacres, um envelope. Alguém não quis esperar a chegada.',
    morning: 'De manhã, o guarda do Vagão-Correio não acordava, e o cofre estava aberto.',
    investigator:
      'Um envelope de Velhart sumiu do cofre do Vagão-Correio. Dois dos oito passageiros são Traidores. Pergunte onde cada um estava. No trem, quem ficou no meio do caminho conta quantos viu passar: o número tem de bater com os álibis.',
    traitor:
      'Você abriu o cofre do Vagão-Correio e levou o envelope de Velhart. No Conselho vão perguntar onde você estava, e aqui as pessoas contam quem passa. Descubra que vagão ficou vazio e destrua os rastros que deixou.',
    deed: 'roubou o envelope',
    confession: 'Fui eu quem abriu o cofre do correio. Eu precisava saber se o meu nome estava lá dentro.',
  },
  stoker: {
    title: 'O Foguista', room: 'tender',
    film: 'O foguista desceu para pôr água. Alguém passou o trinco.',
    morning: 'De manhã, o Vagão do Carvão estava vazio, e o trem corria sem ninguém na frente.',
    investigator:
      'O foguista foi trancado para fora do trem na última parada, e as alavancas estão amarradas. Dois dos oito passageiros são Traidores. Pergunte onde cada um estava e quantos viu passar: o número tem de bater com os álibis.',
    traitor:
      'Você trancou o foguista para fora, na última parada, e o trem corre sozinho. Vão perguntar onde você estava, e aqui as pessoas contam quem passa. Descubra que vagão ficou vazio e recolha os rastros que deixou.',
    deed: 'deixou o foguista para trás',
    confession: 'Fui eu quem passou o trinco. Sem foguista, ninguém ia parar este trem antes de eu achar o envelope.',
  },
  brake: {
    title: 'O Freio Serrado', room: 'freight',
    film: 'Ferro contra ferro, devagar. O trilho cobria o barulho.',
    morning: 'De manhã, a alavanca do freio estava serrada até a metade, no Vagão de Carga.',
    investigator:
      'Alguém serrou a alavanca do freio, no Vagão de Carga, para o trem passar direto pela estação. Dois dos oito passageiros são Traidores. Cruze os álibis com o número de pessoas que cada um viu passar.',
    traitor:
      'Você serrou a alavanca do freio, no Vagão de Carga. Ninguém deveria chegar a Velhart. Vão perguntar onde você estava: descubra que vagão ficou vazio na véspera e suma com os rastros antes do Conselho.',
    deed: 'serrou o freio',
    confession: 'Fui eu quem serrou o freio. Melhor passar direto do que ver aquele homem abrir a porta.',
  },
};

export const CRIME_ORDER: CrimeId[] = ['theft', 'poison', 'arson', 'blackmail', 'kidnap'];

export const TRAIN_CRIMES: CrimeId[] = ['mail', 'stoker', 'brake'];

/** Na mansão, o número do caso decide o crime: quem recebe um desafio joga o mesmo. */
export function crimeOf(seed: number): CrimeId {
  return new Rng(seed ^ 0x2545f491).pick(CRIME_ORDER);
}

export function trainCrimeOf(seed: number): CrimeId {
  return new Rng(seed ^ 0x2545f491).pick(TRAIN_CRIMES);
}
