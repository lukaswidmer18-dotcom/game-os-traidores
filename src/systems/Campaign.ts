import { randomSeed, Rng } from '../core/rng';
import { CHAPTERS, Ending } from '../data/campaign';
import { NPC_DATA } from '../data/npcs';
import { RunState } from './RunState';
import { Boon, BOONS } from './rules';

/**
 * Progresso da campanha. A história segue mesmo na derrota: quem perde um
 * capítulo deixa um hóspede para a casa; quem vence escolhe uma lembrança ou
 * traz alguém de volta.
 */
export interface CampaignState {
  chapter: number;
  results: Array<'won' | 'lost'>;
  taken: string[];
  boons: Boon[];
  /** Capítulo recém-terminado, cuja cena ainda não foi vista. */
  aftermath: 'won' | 'lost' | null;
  /** Lembranças oferecidas à espera de escolha. */
  offer: Boon[] | null;
  ending: Ending | null;
  /** Caso já contabilizado: a tela final pode ser refeita sem contar em dobro. */
  lastSeed: number;
}

export const FINALE = CHAPTERS.length - 1;

export function newCampaign(): CampaignState {
  return { chapter: 0, results: [], taken: [], boons: [], aftermath: null, offer: null, ending: null, lastSeed: 0 };
}

export function startChapter(state: CampaignState, seed = randomSeed()): RunState {
  const { role, rules } = CHAPTERS[state.chapter];
  return new RunState(role, {
    seed, chapter: state.chapter,
    rules: { ...rules, taken: [...state.taken], boons: [...state.boons] },
  });
}

/** Contabiliza o capítulo e devolve o novo estado. Chamar duas vezes para o mesmo caso não muda nada. */
export function finishChapter(state: CampaignState, run: RunState, won: boolean): CampaignState {
  if (run.chapter !== state.chapter || state.lastSeed === run.seed || state.ending) return state;
  const rng = new Rng(run.seed ^ 0x51ed270b);
  const next: CampaignState = {
    ...state, lastSeed: run.seed, results: [...state.results, won ? 'won' : 'lost'], aftermath: won ? 'won' : 'lost',
  };
  if (state.chapter === FINALE) return next;

  next.chapter++;
  if (won) {
    const free = (Object.keys(BOONS) as Boon[]).filter((b) => !state.boons.includes(b));
    next.offer = rng.shuffle(free).slice(0, 2);
    if (next.offer.length === 0 && state.taken.length === 0) next.offer = null;
  } else {
    const left = NPC_DATA.map((n) => n.id).filter((id) => !state.taken.includes(id));
    next.taken = [...state.taken, rng.pick(left)];
  }
  return next;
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
  const won = state.chapter === FINALE && state.results[FINALE] === 'won';
  return won && !state.ending ? { ...state, ending } : state;
}

/** Refaz só a última noite, com tudo que se trouxe até ela. */
export function retryFinale(state: CampaignState): CampaignState {
  return { ...state, results: state.results.slice(0, FINALE), aftermath: null, offer: null, ending: null, lastSeed: 0 };
}
