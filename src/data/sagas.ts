import { CAMPAIGN_TITLE, Chapter, CHAPTERS, Ending, ENDING_CHOICES, ENDINGS, Page, Story, takenPage } from './campaign';
import { Closeness, Confidence, CONFIDENCES, ECHOES, Reply } from './confidences';
import { g, NPC_DATA, NPCData } from './npcs';
import type { TieKind } from './relations';
import { TRAIN_CAST } from './train/cast';
import { JOURNEY_CHAPTERS, JOURNEY_CHOICES, JOURNEY_CONFIDENCES, JOURNEY_ECHOES, JOURNEY_ENDINGS, JOURNEY_TITLE, journeyTaken } from './train/saga';
import type { VenueId } from './venue';
import { THEATER_CAST, THEATER_CHAPTERS, THEATER_CHOICES, THEATER_CONFIDENCES, THEATER_ECHOES, THEATER_ENDINGS, THEATER_TITLE, theaterTaken } from './theater';

export type SagaId = 'midnights' | 'theater' | 'journey';

/** Uma campanha inteira, em dados. As cenas e as regras são as mesmas para todas. */
export interface Saga {
  id: SagaId;
  title: string;
  /** Uma linha para o menu, antes de começar. */
  tagline: string;
  /** Onde se passa. Sem isto, na mansão. */
  venue?: VenueId;
  cast: NPCData[];
  chapters: Chapter[];
  confidences: Confidence[];
  echoes: Array<Partial<Record<Reply, string>>>;
  endings: Record<Ending, { title: string; pages(s: Story): Page[] }>;
  /** Título do desfecho escondido (escolher a casa tendo contado a verdade). */
  secretEnding: string;
  choices: typeof ENDING_CHOICES;
  tie: TieKind;
  /** A partir deste capítulo o jogador conhece o motivo de todos. */
  motivesFrom: number;
  prologue: { title: string; question: string; label(npc: NPCData): string };
  offerTitle: string;
  lastChoiceTitle: string;
  taken(id: string, npc: NPCData, first: boolean): Page;
  words: Words;
}

/** O que a tela da campanha diz de um jeito em cada história. */
export interface Words {
  begin: string;
  restart: string;
  /** "3 de 4 ___." */
  won: string;
  free: string;
  /** "___: Rosa e Davi." */
  kept: string;
  lost: string;
  best: string;
}

const AT_THE_HOUSE: Words = {
  begin: 'Começar a noite', restart: 'Recomeçar a noite', won: 'noites vencidas', free: 'Os oito saíram da casa.', kept: 'Ficaram nos retratos', lost: 'A casa ficou com',
  best: 'Você também. Era o desfecho mais difícil de achar.',
};

/** Na ordem do menu, que é a melhor ordem de jogar: o Noturno revela o que as Meias-Noites escondem, e o Teatro lembra as duas. */
export const SAGAS: Record<SagaId, Saga> = {
  midnights: {
    id: 'midnights', title: CAMPAIGN_TITLE, tagline: 'Uma história em seis noites.', cast: NPC_DATA, chapters: CHAPTERS, confidences: CONFIDENCES, echoes: ECHOES,
    endings: ENDINGS, secretEnding: 'As Duas Cadeiras', choices: ENDING_CHOICES, tie: 'ex', motivesFrom: 4,
    prologue: { title: 'Antes da carta', question: 'Uma destas oito pessoas já foi casada com você. Quem?', label: (npc) => g(npc, 'Seu ex-marido', 'Sua ex-mulher') },
    offerTitle: 'Algo atravessou a meia-noite', lastChoiceTitle: 'Um minuto para a meia-noite', taken: takenPage, words: AT_THE_HOUSE,
  },
  journey: {
    id: 'journey', title: JOURNEY_TITLE, tagline: 'Uma viagem em quatro paradas.', venue: 'train', cast: TRAIN_CAST, chapters: JOURNEY_CHAPTERS,
    confidences: JOURNEY_CONFIDENCES, echoes: JOURNEY_ECHOES, endings: JOURNEY_ENDINGS, secretEnding: 'Duas Passagens', choices: JOURNEY_CHOICES, tie: 'shelter', motivesFrom: 3,
    prologue: { title: 'Antes do embarque', question: 'Uma destas oito pessoas já abriu a porta quando você não tinha para onde ir. Quem?', label: () => 'Um inverno debaixo do mesmo teto' },
    offerTitle: 'Algo atravessou o túnel', lastChoiceTitle: 'Velhart, próxima parada', taken: journeyTaken,
    words: {
      begin: 'Embarcar', restart: 'Recomeçar a viagem', won: 'paradas vencidas', free: 'Você se lembra dos oito.', kept: 'Rostos que se apagaram', lost: 'Rostos que se apagaram',
      best: 'E alguém se lembra de você. Era o desfecho mais difícil de achar.',
    },
  },
  theater: {
    id: 'theater', title: THEATER_TITLE, tagline: 'Uma peça em cinco atos.', cast: THEATER_CAST, chapters: THEATER_CHAPTERS, confidences: THEATER_CONFIDENCES, echoes: THEATER_ECHOES,
    endings: THEATER_ENDINGS, secretEnding: 'Duas Vozes', choices: THEATER_CHOICES, tie: 'sibling', motivesFrom: 4,
    prologue: { title: 'Antes da cortina', question: 'Uma destas oito pessoas é da sua família, e não sabe. Quem?', label: (npc) => g(npc, 'Seu irmão, talvez', 'Sua irmã, talvez') },
    offerTitle: 'Algo ficou da noite passada', lastChoiceTitle: 'A última fala', taken: theaterTaken, words: AT_THE_HOUSE,
  },
};

/** Campanhas salvas antes de haver duas são das Meias-Noites. */
export function sagaBy(id?: SagaId | null): Saga {
  return SAGAS[id ?? 'midnights'];
}

/** O capítulo em curso numa partida de campanha. */
export function chapterOf(run: { chapter: number | null; story?: { saga?: SagaId } }): Chapter | null {
  return run.chapter === null ? null : sagaBy(run.story?.saga).chapters[run.chapter];
}

export function endingTitle(saga: Saga, ending: Ending, bond: Closeness): string {
  return ending === 'host' && bond === 'close' ? saga.secretEnding : saga.endings[ending].title;
}
