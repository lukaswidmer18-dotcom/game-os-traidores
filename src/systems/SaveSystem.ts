import type Phaser from 'phaser';
import type { Bookmark } from './Bookmark';
import { closeness } from '../data/confidences';
import type { Done, Past } from '../data/epilogue';
import { SagaId, SAGAS } from '../data/sagas';
import type { CampaignState } from './Campaign';
import { Difficulty, LEVELS } from './rules';
import { randomSeed } from '../core/rng';
import { ARCHIVE } from '../data/archive';
import { CRIME_ORDER, crimeOf } from '../data/crimes';
import { PlayerRole, RunOptions, RunState } from './RunState';

/**
 * Salva a cada passo importante e ao fechar a aba, com o lugar exato. Caso
 * avulso e cada campanha têm a própria gaveta. O navegador pode negar o
 * armazenamento; o jogo segue sem ele.
 */
const RUN_KEY = 'traidores.partida';
const STATS_KEY = 'traidores.historico';
const CAMPAIGN_KEY = 'traidores.campanha';

export interface Career {
  played: number;
  won: number;
  streak: number;
  best: number;
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Sem armazenamento: só não haverá "Continuar"
  }
}

/** Quantos documentos do Arquivo já foram achados. */
export function loadArchive(): number {
  return Math.max(0, Math.min(ARCHIVE.length, Number(read('traidores.arquivo')) || 0));
}

export function unlockArchive(page: number): void {
  write('traidores.arquivo', `${Math.max(loadArchive(), page + 1)}`);
}

/** Próximo caso avulso: os crimes se revezam, e o documento seguinte vem junto. */
export function freshCase(): Pick<RunOptions, 'seed' | 'document'> {
  const turn = Number(read('traidores.crimes')) || 0;
  write('traidores.crimes', `${turn + 1}`);
  let seed = randomSeed();
  while (crimeOf(seed) !== CRIME_ORDER[turn % CRIME_ORDER.length]) seed = randomSeed();
  return { seed, ...nextDocument() };
}

export function nextDocument(): Pick<RunOptions, 'document'> {
  const found = loadArchive();
  return found < ARCHIVE.length ? { document: found } : {};
}

export function loadDifficulty(): Difficulty {
  const saved = read('traidores.dificuldade') as Difficulty | null;
  return saved && saved in LEVELS ? saved : 'normal';
}

export function saveDifficulty(difficulty: Difficulty): void {
  write('traidores.dificuldade', difficulty);
}

/** Verdadeiro só na primeira vez que algo acontece neste navegador. */
export function firstTime(what: string): boolean {
  const key = `traidores.visto.${what}`;
  if (read(key)) return false;
  write(key, '1');
  return true;
}

/** Bilhetes do primeiro capítulo. Somem depois que ele é jogado, e podem voltar nas opções do capítulo. */
export function loadNotes(): boolean {
  return read('traidores.bilhetes') !== 'nao';
}

export function saveNotes(on: boolean): void {
  write('traidores.bilhetes', on ? null : 'nao');
}

/** O primeiro capítulo do Noturno ou das Meias-Noites: quem nunca jogou aprende ali. */
export function isLesson(run: RunState): boolean {
  return run.chapter === 0 && run.story?.saga !== 'theater';
}

export function notesFor(run: RunState): boolean {
  return isLesson(run) && loadNotes();
}

export type Slot = 'case' | SagaId;
const SLOTS: Slot[] = ['case', 'midnights', 'theater', 'journey'];
const slotKey = (slot: Slot): string => (slot === 'case' ? RUN_KEY : `${RUN_KEY}.${slot}`);

export function slotOf(run: { chapter: number | null; story?: { saga?: SagaId } }): Slot {
  return run.chapter === null ? 'case' : run.story?.saga ?? 'midnights';
}

/** Guarda a partida e o lugar. Sem lugar, ela continua do começo do dia. */
export function saveRun(run: RunState, bookmark: Bookmark | null = null): void {
  run.bookmark = bookmark;
  write(slotKey(slotOf(run)), JSON.stringify({ ...run.toJSON(), savedAt: Date.now() }));
}

export function clearSavedRun(slot: Slot): void {
  write(slotKey(slot), null);
}

/** Antes havia uma gaveta só: a noite de campanha guardada nela vai para a sua. */
function sortOldDrawer(): void {
  try {
    const raw = read(RUN_KEY);
    const old = raw && JSON.parse(raw);
    if (!old || old.chapter === undefined || old.chapter === null) return;
    const slot = slotOf(old);
    if (!read(slotKey(slot))) write(slotKey(slot), raw);
    write(RUN_KEY, null);
  } catch {
    // Ilegível: `loadRun` cuida disso
  }
}

export function loadRun(slot: Slot): RunState | null {
  sortOldDrawer();
  const raw = read(slotKey(slot));
  if (!raw) return null;
  try {
    return RunState.fromJSON(raw);
  } catch {
    clearSavedRun(slot);
    return null;
  }
}

/** A partida em que se jogou por último, seja qual for. */
export function lastRun(): { run: RunState; savedAt: number } | null {
  sortOldDrawer();
  const saved = SLOTS.map((slot) => {
    try {
      return { slot, savedAt: Number(JSON.parse(read(slotKey(slot)) ?? 'null')?.savedAt ?? 0), any: read(slotKey(slot)) !== null };
    } catch {
      return { slot, savedAt: 0, any: false };
    }
  }).filter((s) => s.any).sort((a, b) => b.savedAt - a.savedAt);
  for (const { slot, savedAt } of saved) {
    const run = loadRun(slot);
    if (run) return { run, savedAt };
  }
  return null;
}

/** Chama ao fechar a aba, trocar de aplicativo ou bloquear a tela, enquanto a cena viver. */
export function onAway(scene: Phaser.Scene, keep: () => void): void {
  const hidden = () => document.visibilityState === 'hidden' && keep();
  window.addEventListener('pagehide', keep);
  document.addEventListener('visibilitychange', hidden);
  scene.events.once('shutdown', () => {
    window.removeEventListener('pagehide', keep);
    document.removeEventListener('visibilitychange', hidden);
  });
}

const campaigns = new Map<SagaId, CampaignState>();
/** Cada campanha tem o próprio lugar; a das Meias-Noites mantém a chave antiga. */
const campaignKey = (saga: SagaId): string => (saga === 'midnights' ? CAMPAIGN_KEY : `${CAMPAIGN_KEY}.${saga}`);

export function saveCampaign(state: CampaignState): void {
  const saga = state.saga ?? 'midnights';
  // Recomeçar apaga o progresso, não o que já se viveu
  for (const each of [loadCampaign(saga), state]) if (each?.ending) write(`${campaignKey(saga)}.fim`, JSON.stringify(doneOf(each)));
  campaigns.set(saga, state);
  write(campaignKey(saga), JSON.stringify(state));
}

function doneOf(state: CampaignState): Done {
  return { ending: state.ending!, bond: closeness(state.replies ?? []), ex: state.exId, taken: state.ending === 'host' ? [] : [...state.taken] };
}

/** Como terminaram as campanhas já vistas até o fim, pela última vez. */
export function loadPast(): Past {
  const past: Past = {};
  for (const saga of Object.keys(SAGAS) as SagaId[]) {
    const state = loadCampaign(saga);
    const raw = read(`${campaignKey(saga)}.fim`);
    if (state?.ending) past[saga] = doneOf(state);
    else if (raw) {
      try {
        past[saga] = JSON.parse(raw);
      } catch {
        // A 0.33 só guardava que houve um fim
        past[saga] = { ending: 'truth', bond: 'apart', ex: null };
      }
    }
  }
  return past;
}

/** O epílogo espera pelas três. */
export function epilogueOpen(past: Past = loadPast()): past is Required<Past> {
  return (Object.keys(SAGAS) as SagaId[]).every((saga) => past[saga]);
}

/** Já se viu um desfecho desta campanha, mesmo que ela tenha recomeçado. */
export function hasFinished(saga: SagaId): boolean {
  return !!loadPast()[saga];
}

/** Sem armazenamento, a campanha ainda vale enquanto a página estiver aberta. */
export function loadCampaign(saga: SagaId = 'midnights'): CampaignState | null {
  const open = campaigns.get(saga);
  if (open) return open;
  try {
    const data = JSON.parse(read(campaignKey(saga)) ?? 'null');
    if (!data || !Array.isArray(data.results) || !Array.isArray(data.culprits)) return null;
    campaigns.set(saga, data);
    return data;
  } catch {
    return null;
  }
}

export function loadCareer(role: PlayerRole): Career {
  try {
    const all = JSON.parse(read(STATS_KEY) ?? '{}');
    return { played: 0, won: 0, streak: 0, best: 0, ...all[role] };
  } catch {
    return { played: 0, won: 0, streak: 0, best: 0 };
  }
}

export function recordResult(role: PlayerRole, won: boolean): Career {
  const before = loadCareer(role);
  const streak = won ? before.streak + 1 : 0;
  const career = {
    played: before.played + 1,
    won: before.won + (won ? 1 : 0),
    streak,
    best: Math.max(before.best, streak),
  };
  let all = {};
  try {
    all = JSON.parse(read(STATS_KEY) ?? '{}');
  } catch {
    // Histórico corrompido: recomeça
  }
  write(STATS_KEY, JSON.stringify({ ...all, [role]: career }));
  return career;
}
