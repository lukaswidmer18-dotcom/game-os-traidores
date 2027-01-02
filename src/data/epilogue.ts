import type { Ending, Page } from './campaign';
import type { Closeness } from './confidences';
import { GUEST_POOL, guest, NPCData } from './npcs';
import type { SagaId } from './sagas';
import { TRAIN_CAST } from './train/cast';

/**
 * O que liga as três campanhas. Ordem dos fatos: o Noturno (a ida), as
 * Meias-Noites (o cofre e o relógio), o Teatro (o testamento) e o epílogo.
 * O jogador pode ter terminado cada uma de um jeito, e em qualquer ordem:
 * todo texto daqui consulta `Past` antes de afirmar alguma coisa.
 */
export interface Done {
  ending: Ending;
  bond: Closeness;
  /** O ex, a pessoa da família ou quem abriu a porta. Nulo nos registros antigos. */
  ex: string | null;
  /** Quem ficou com a casa no fim. Ausente nos registros antigos. */
  taken?: string[];
}
export type Past = Partial<Record<SagaId, Done>>;

/** Antes da carta do tabelião, no primeiro ato do Teatro. */
export function beforeTheWill(past?: Past): Page[] {
  const done = past?.midnights;
  if (!done) return [];
  if (done.ending === 'ninth') {
    return [{ scene: 'frame.guest', text: 'Um inverno, alguém parou diante do seu retrato e tirou a moldura do prego. Você sentiu o chão outra vez. Era um tabelião, com uma carta na mão.' }];
  }
  if (done.ending === 'host' && done.bond !== 'close') {
    return [{ scene: 'study.sit', text: 'Você ainda estava na cadeira, dando corda no relógio, quando bateram à porta. Até quem manda na casa recebe cartas.' }];
  }
  return [{ scene: 'clock.restart', text: 'Depois daquela madrugada, o relógio de Velhart voltou a andar, e você achou que tinha terminado. No inverno seguinte, chegou outra carta.' }];
}

/** O que a viagem de trem faz lembrar em cada ato do Teatro. */
const FROM_THE_TRAIN: Partial<Record<number, Page>> = {
  0: { scene: 'cabin.window', text: 'Em cena, o remédio vinha num vidro com rótulo: "Tônico Velhart". Você já tinha visto aquele rótulo, na mala de um caixeiro-viajante, num trem.' },
  1: { scene: 'letter.read', text: 'Colado no roteiro, um telegrama de verdade: "Fogo na fábrica. Mandem ajuda. Ponto." Foi entregue quarenta minutos depois. Você já tinha viajado com quem segurou aquela linha.' },
  4: { scene: 'seal.burn', text: 'Você tinha decorado aqueles números num trem, e queimado o papel. O cofre era o mesmo. Faltava o que estava atrás dele.' },
};

export function fromTheTrain(act: number, past?: Past): Page[] {
  const page = past?.journey && FROM_THE_TRAIN[act];
  return page ? [page] : [];
}

// --- O epílogo ---

export const EPILOGUE = { title: 'A Carta Assinada', epigraph: 'O que se escreve para não esquecer.' };

/** Páginas com o mesmo rosto em cena. */
export interface Part {
  ex: NPCData;
  pages: Page[];
}

const who = (id: string | null): NPCData | undefined => (id ? guest(id) ?? TRAIN_CAST.find((n) => n.id === id) : undefined);

const SPOUSE: Record<Closeness, (name: string) => Page> = {
  close: (name) => ({ scene: 'parlor.warm', mood: 'smile', text: `${name} leu por cima do seu ombro, até o fim. "Você demorou", disse. "Mas explicou."` }),
  apart: (name) => ({ scene: 'letter.read', text: `Você mandou uma cópia a ${name}. A resposta tinha uma linha: "Ainda não sei o que dizer. Venha dizer você."` }),
  broken: (name) => ({ scene: 'envelopes.single', text: `A cópia que você mandou a ${name} voltou fechada. Você guardou o envelope. Um dia, talvez.` }),
};
const FAMILY: Record<Closeness, (name: string) => Page> = {
  close: (name) => ({ scene: 'parlor.warm', mood: 'smile', text: `${name} pendurou a fotografia inteira na parede, colada no meio. "Ficou torta", disse. "Deixe torta."` }),
  apart: (name) => ({ scene: 'letter.read', text: `${name} mandou dizer que aprendeu a cantiga, mas só até a metade. Pergunta se você sopra o resto.` }),
  broken: (name) => ({ scene: 'letter.read', text: `De ${name} chegou um envelope sem bilhete. Dentro, a metade que faltava da fotografia.` }),
};
const SHELTER: Record<Closeness, (name: string) => Page> = {
  close: (name) => ({ scene: 'cabin.tie', mood: 'smile', text: `No trem das seis e quatorze, ${name} já tinha guardado o seu lugar. "Trouxe o livro?", perguntou. Você trouxe. Estava cheio.` }),
  apart: (name) => ({ scene: 'cabin.tie', text: `No trem das seis e quatorze, ${name} olhou para a sua mala. "Da outra vez eu não perguntei", disse. "Agora eu pergunto."` }),
  broken: (name) => ({ scene: 'cabin.gone', text: `No trem das seis e quatorze, o banco da frente foi vazio. Era o lugar de ${name}. Você não deixou ninguém sentar.` }),
};

/** Só existe com as três terminadas. */
export function epilogue(past: Required<Past>): Part[] {
  const someone = GUEST_POOL[0];
  const { midnights, theater, journey } = past;
  const stuck = theater.ending === 'ninth' || (theater.ending === 'host' && theater.bond !== 'close');
  const part = (id: string | null, lines: typeof SPOUSE, bond: Closeness): Part[] => {
    const npc = who(id);
    return npc ? [{ ex: npc, pages: [lines[bond](npc.name)] }] : [];
  };
  return [
    { ex: someone, pages: [
      { scene: 'theater.empty', text: stuck
        ? 'Houve um inverno em que ninguém respondeu às cartas. Sem elenco, não há peça. A tampa da caixa se abriu, e você subiu ao palco vazio.'
        : 'Depois da última fala, a mansão ficou em silêncio. Pela primeira vez, não parecia esperar ninguém.' },
      { scene: 'letter.read', text: 'Você pôs três papéis lado a lado. Uma passagem de trem, só de ida. O livro em que anotou todas as noites. E aquela carta sem assinatura, a que chamou você.' },
      { scene: 'letter.read', text: 'Faltava uma folha no livro. O rasgo encaixava na carta. "Venha à Mansão Velhart. Haverá um crime, e só você saberá explicá-lo."' },
      { scene: 'letter.write', text: 'A letra era a sua. Com o cofre aberto e o relógio parando, você escreveu para a única pessoa que podia entender: você, depois de esquecer.' },
      { scene: 'seal.burn', text: 'Velhart queria que tudo fosse queimado. Aquela folha foi a única que saiu de lá pedindo que alguém contasse.' },
      { scene: 'letter.write', text: 'Então você contou. O trem, o cofre, o relógio, a peça. Levou uma noite inteira, e ela passou como passam as outras.' },
    ] },
    ...part(midnights.ex, SPOUSE, midnights.bond),
    // Uma pessoa só não pode ter sido as duas coisas
    ...(theater.ex === midnights.ex ? [] : part(theater.ex, FAMILY, theater.bond)),
    ...part(journey.ex, SHELTER, journey.bond),
    { ex: someone, pages: [{ scene: 'letter.sign', text: 'Faltava uma coisa. Você virou a carta para a luz, molhou a pena e, desta vez, assinou.' }] },
  ];
}
