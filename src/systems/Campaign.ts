import { randomSeed, Rng } from '../core/rng';
import { Chapter, Ending, Page, Story } from '../data/campaign';
import type { Past } from '../data/epilogue';
import { Legacy, legacyFor } from '../data/legacy';
import { joinNames } from '../data/npcs';
import { NIGHT_ROOMS } from '../data/rooms';
import { SagaId, sagaBy } from '../data/sagas';
import { closeness, Reply } from '../data/confidences';
import { nameOf } from '../data/npcs';
import { lessonPair } from './Guide';
import { carried } from './Memory';
import { RunState } from './RunState';
import { Boon, BOONS, Difficulty, LEVELS } from './rules';

/**
 * Progresso da campanha. A história segue mesmo na derrota: quem perde um
 * capítulo deixa um hóspede para a casa; quem vence escolhe uma lembrança ou
 * traz alguém de volta.
 */
export interface CampaignState {
  /** Qual campanha. As salvas antes de haver duas não têm o campo. */
  saga?: SagaId;
  /** Semente da história: laços e motivos são os mesmos do começo ao fim. */
  seed: number;
  /** Com quem o jogador foi casado. Nulo até ele escolher. */
  exId: string | null;
  difficulty: Difficulty;
  chapter: number;
  results: Array<'won' | 'lost'>;
  /** Traidores de cada capítulo já jogado. */
  culprits: string[][];
  /** O ex ainda estava na casa ao fim do último capítulo. */
  exHere: boolean;
  /** O que se respondeu ao ex em cada capítulo. */
  replies: Array<Reply | null>;
  taken: string[];
  boons: Boon[];
  /** Só o jogador se lembra: laços e motivos descobertos atravessam a meia-noite. */
  knownBonds: string[];
  knownMotives: string[];
  knownRooms: string[];
  /** Capítulo recém-terminado, cuja cena ainda não foi vista. */
  aftermath: 'won' | 'lost' | null;
  /** Lembranças oferecidas à espera de escolha. */
  offer: Boon[] | null;
  ending: Ending | null;
  /** O que veio das campanhas anteriores, decidido ao começar. */
  legacy?: Legacy;
  /** Como cada um ficou com o jogador ao fim do último capítulo. */
  carry?: Record<string, 'hurt' | 'grateful'>;
  /** Caso já contabilizado: a tela final pode ser refeita sem contar em dobro. */
  lastSeed: number;
}

export function chaptersOf(state: CampaignState): Chapter[] {
  return sagaBy(state.saga).chapters;
}

/** Índice do último capítulo. */
export function finaleOf(state: CampaignState): number {
  return chaptersOf(state).length - 1;
}

export function newCampaign(exId: string | null = null, difficulty: Difficulty = 'normal', seed = randomSeed(), saga: SagaId = 'midnights'): CampaignState {
  return {
    saga, seed, exId, difficulty, chapter: 0, results: [], culprits: [], exHere: true, replies: [], taken: [], boons: [], knownBonds: [], knownMotives: [], knownRooms: [],
    aftermath: null, offer: null, ending: null, lastSeed: 0,
  };
}

/** Começa a história: escolhe a pessoa, e recebe o que as campanhas anteriores deixaram. */
export function embark(state: CampaignState, exId: string, past: Past): CampaignState {
  const saga = sagaBy(state.saga);
  const legacy = legacyFor(saga.id, past, saga.cast);
  // A casa nunca fica com essa pessoa: se estava nos retratos, sai deles agora
  const taken = legacy.taken.filter((id) => id !== exId);
  if (taken.length !== legacy.taken.length) return embark(state, exId, { ...past, midnights: { ...past.midnights!, taken: past.midnights!.taken!.filter((id) => id !== exId) } });
  return { ...state, exId, legacy, taken, boons: [...legacy.boons], knownRooms: legacy.rooms ? [...NIGHT_ROOMS] : [] };
}

/** O que mudou nesta noite por causa de antes, em frases curtas. As do último capítulo vêm primeiro. */
export function consequences(state: CampaignState): string[] {
  const saga = sagaBy(state.saga);
  const recalls = saga.id === 'theater';
  const ids = (kind: 'hurt' | 'grateful') => Object.entries(state.carry ?? {}).filter(([id, k]) => k === kind && !state.taken.includes(id)).map(([id]) => id);
  const [hurt, grateful] = [ids('hurt'), ids('grateful')];
  const many = (list: string[], one: string, more: string) => `${joinNames(list)} ${list.length === 1 ? one : more}`;
  const reply = state.replies?.[state.chapter - 1];
  const ex = nameOf(state.exId ?? '');
  return [
    ...(hurt.length > 0 ? [recalls ? many(hurt, 'não esqueceu o que você fez.', 'não esqueceram o que você fez.') : many(hurt, 'desconfia de você, sem saber por quê.', 'desconfiam de você, sem saber por quê.')] : []),
    ...(grateful.length > 0 ? [recalls ? many(grateful, 'está do seu lado.', 'estão do seu lado.') : many(grateful, 'confia em você, sem saber por quê.', 'confiam em você, sem saber por quê.')] : []),
    ...(reply === 'truth' ? [`${ex} confia mais em você, pela verdade que ouviu.`] : reply === 'lie' ? [`${ex} confia menos em você, pela sua mentira.`] : []),
    ...(state.legacy?.lines ?? []),
  ];
}

/** O primeiro caso ensina a comparar histórias, então a véspera precisa ter duas que não cabem juntas, uma delas a do culpado. */
function firstCase(state: CampaignState): number {
  for (;;) {
    const seed = randomSeed();
    const run = startChapter(state, seed);
    const pair = lessonPair(run);
    if (pair && [pair.a, pair.b].includes(run.lastNight.culpritId)) return seed;
  }
}

export function startChapter(state: CampaignState, seed = state.chapter === 0 && sagaBy(state.saga).id !== 'theater' ? firstCase(state) : randomSeed()): RunState {
  const saga = sagaBy(state.saga);
  const { role, rules, crime } = saga.chapters[state.chapter];
  const run = new RunState(role, {
    seed, chapter: state.chapter, crime, venue: saga.venue, story: { saga: saga.id, seed: state.seed, exId: state.exId ?? saga.cast[0].id, echo: state.replies?.[state.chapter - 1] ?? null, ...(state.carry ? { carry: state.carry } : {}) },
    rules: { ...rules, difficulty: state.difficulty, taken: [...state.taken], boons: [...state.boons] },
  });
  for (const [id, delta] of Object.entries(state.legacy?.trust ?? {})) run.trustSystem.changeTrust(id, delta);
  for (const id of state.knownBonds) if (!run.notebook.bonds.includes(id)) run.notebook.bonds.push(id);
  const motives = state.chapter >= saga.motivesFrom ? saga.cast.map((n) => n.id) : state.knownMotives;
  for (const id of motives) run.notebook.learnMotive(id);
  for (const id of state.knownRooms ?? []) run.visited.add(id);
  return run;
}

/** Contabiliza o capítulo e devolve o novo estado. Chamar duas vezes para o mesmo caso não muda nada. */
export function finishChapter(state: CampaignState, run: RunState, won: boolean): CampaignState {
  if (run.chapter !== state.chapter || state.lastSeed === run.seed || state.ending) return state;
  const rng = new Rng(run.seed ^ 0x51ed270b);
  const traitors = run.roster.filter((n) => n.role === 'traitor').map((n) => n.id);
  // Quem saiu pelo Conselho confessou, e a confissão conta o motivo
  const confessed = traitors.filter((id) => !run.isAlive(id));
  const next: CampaignState = {
    ...state, lastSeed: run.seed, results: [...state.results, won ? 'won' : 'lost'], aftermath: won ? 'won' : 'lost',
    culprits: [...state.culprits, traitors],
    // Campanhas antigas não têm respostas: os capítulos passados contam como silêncio
    replies: [...Array.from({ length: state.chapter }, (_, i) => state.replies?.[i] ?? null), run.reply],
    exHere: state.exId !== null && run.isAlive(state.exId),
    carry: carried(run),
    knownBonds: [...new Set([...state.knownBonds, ...run.notebook.bonds])],
    knownMotives: [...new Set([...state.knownMotives, ...run.notebook.motives, ...confessed])],
    knownRooms: [...new Set([...(state.knownRooms ?? []), ...run.visited])],
  };
  if (state.chapter === finaleOf(state)) return next;

  next.chapter++;
  if (won) {
    const free = (Object.keys(BOONS) as Boon[]).filter((b) => !state.boons.includes(b));
    next.offer = rng.shuffle(free).slice(0, 2);
    if (next.offer.length === 0 && state.taken.length === 0) next.offer = null;
  } else {
    // A casa nunca toca no ex: guarda essa pessoa para o fim da história
    const left = sagaBy(state.saga).cast.map((n) => n.id).filter((id) => !state.taken.includes(id) && id !== state.exId);
    next.taken = [...state.taken, rng.pick(left)];
  }
  return next;
}

/** O que a narração pode citar. */
export function storyOf(state: CampaignState, past?: Past): Story {
  const { cast } = sagaBy(state.saga);
  const ex = cast.find((n) => n.id === state.exId) ?? cast[0];
  return {
    past, ex, eight: cast, taken: state.taken, exHere: state.exHere, reply: state.replies?.[state.results.length - 1] ?? null, closeness: closeness(state.replies ?? []),
    culprits: state.culprits[state.culprits.length - 1] ?? [],
    won: state.results[state.results.length - 1] === 'won',
    someone: (...prefer) => nameOf([...prefer, ...cast.map((n) => n.id)].find((id) => id !== ex.id && !state.taken.includes(id)) ?? ex.id),
  };
}

export function aftermathPages(state: CampaignState): Page[] {
  const saga = sagaBy(state.saga);
  const chapter = saga.chapters[state.results.length - 1];
  const story = storyOf(state);
  if (state.aftermath === 'won') return chapter.won(story);
  const pages = chapter.lost(story);
  if (state.results.length === saga.chapters.length) return pages;
  const id = state.taken[state.taken.length - 1];
  return [...pages, saga.taken(id, saga.cast.find((n) => n.id === id)!, state.taken.length === 1)];
}

const NUMBERS = ['zero', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];

/** Troca {acoes} pelo número real, que depende da dificuldade e das lembranças. */
export function withActions(text: string, actions: number): string {
  const word = NUMBERS[actions] ?? `${actions}`;
  return text.replace(/^\{acoes\}/, word[0].toUpperCase() + word.slice(1)).replace('{acoes}', word);
}

export function chapterActions(state: CampaignState, chapter: Chapter = chaptersOf(state)[state.chapter]): number {
  return (chapter.rules.actions ?? 7) + LEVELS[state.difficulty].actions + (state.boons.includes('hour') ? 1 : 0);
}

export function takeBoon(state: CampaignState, boon: Boon): CampaignState {
  if (!state.offer?.includes(boon)) return state;
  return { ...state, boons: [...state.boons, boon], offer: null };
}

export function rescue(state: CampaignState, npcId: string): CampaignState {
  if (!state.offer || !state.taken.includes(npcId)) return state;
  return { ...state, taken: state.taken.filter((id) => id !== npcId), offer: null };
}

export function chooseEnding(state: CampaignState, ending: 'truth' | 'host'): CampaignState {
  const won = state.chapter === finaleOf(state) && state.results[finaleOf(state)] === 'won';
  return won && !state.ending ? { ...state, ending } : state;
}

/** Refaz só a última noite, com tudo que se trouxe até ela. */
export function retryFinale(state: CampaignState): CampaignState {
  const last = finaleOf(state);
  return { ...state, results: state.results.slice(0, last), culprits: state.culprits.slice(0, last), replies: (state.replies ?? []).slice(0, last), aftermath: null, offer: null, ending: null, lastSeed: 0 };
}
