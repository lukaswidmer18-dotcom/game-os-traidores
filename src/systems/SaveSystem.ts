import type { CampaignState } from './Campaign';
import { Difficulty, LEVELS } from './rules';
import { randomSeed } from '../core/rng';
import { ARCHIVE } from '../data/archive';
import { CRIME_ORDER, crimeOf } from '../data/crimes';
import { PlayerRole, RunOptions, RunState } from './RunState';

/** Salva no início de cada dia. O navegador pode negar o armazenamento; o jogo segue sem ele. */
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

export function notesFor(run: RunState): boolean {
  return run.chapter === 0 && loadNotes();
}

export function saveRun(run: RunState): void {
  write(RUN_KEY, JSON.stringify(run));
}

export function clearSavedRun(): void {
  write(RUN_KEY, null);
}

export function loadRun(): RunState | null {
  const raw = read(RUN_KEY);
  if (!raw) return null;
  try {
    return RunState.fromJSON(raw);
  } catch {
    clearSavedRun();
    return null;
  }
}

let campaign: CampaignState | null = null;

export function saveCampaign(state: CampaignState): void {
  campaign = state;
  write(CAMPAIGN_KEY, JSON.stringify(state));
}

/** Sem armazenamento, a campanha ainda vale enquanto a página estiver aberta. */
export function loadCampaign(): CampaignState | null {
  if (campaign) return campaign;
  try {
    const data = JSON.parse(read(CAMPAIGN_KEY) ?? 'null');
    campaign = data && Array.isArray(data.results) && Array.isArray(data.culprits) ? data : null;
  } catch {
    campaign = null;
  }
  return campaign;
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
