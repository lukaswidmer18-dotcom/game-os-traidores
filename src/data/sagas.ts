import { CAMPAIGN_TITLE, Chapter, CHAPTERS, Ending, ENDING_CHOICES, ENDINGS, Page, Story, takenPage } from './campaign';
import { Closeness, Confidence, CONFIDENCES, ECHOES, Reply } from './confidences';
import { g, NPC_DATA, NPCData } from './npcs';
import type { TieKind } from './relations';
import { THEATER_CAST, THEATER_CHAPTERS, THEATER_CHOICES, THEATER_CONFIDENCES, THEATER_ECHOES, THEATER_ENDINGS, THEATER_TITLE, theaterTaken } from './theater';

export type SagaId = 'midnights' | 'theater';

/** Uma campanha inteira, em dados. As cenas e as regras são as mesmas para todas. */
export interface Saga {
  id: SagaId;
  title: string;
  /** Uma linha para o menu, antes de começar. */
  tagline: string;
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
}

export const SAGAS: Record<SagaId, Saga> = {
  midnights: {
    id: 'midnights', title: CAMPAIGN_TITLE, tagline: 'Uma história em seis noites.', cast: NPC_DATA, chapters: CHAPTERS, confidences: CONFIDENCES, echoes: ECHOES,
    endings: ENDINGS, secretEnding: 'As Duas Cadeiras', choices: ENDING_CHOICES, tie: 'ex', motivesFrom: 4,
    prologue: { title: 'Antes da carta', question: 'Uma destas oito pessoas já foi casada com você. Quem?', label: (npc) => g(npc, 'Seu ex-marido', 'Sua ex-mulher') },
    offerTitle: 'Algo atravessou a meia-noite', lastChoiceTitle: 'Um minuto para a meia-noite', taken: takenPage,
  },
  theater: {
    id: 'theater', title: THEATER_TITLE, tagline: 'Uma peça em cinco atos.', cast: THEATER_CAST, chapters: THEATER_CHAPTERS, confidences: THEATER_CONFIDENCES, echoes: THEATER_ECHOES,
    endings: THEATER_ENDINGS, secretEnding: 'Duas Vozes', choices: THEATER_CHOICES, tie: 'sibling', motivesFrom: 4,
    prologue: { title: 'Antes da cortina', question: 'Uma destas oito pessoas é da sua família, e não sabe. Quem?', label: (npc) => g(npc, 'Seu irmão, talvez', 'Sua irmã, talvez') },
    offerTitle: 'Algo ficou da noite passada', lastChoiceTitle: 'A última fala', taken: theaterTaken,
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
