import { joinNames } from '../data/npcs';
import { inRoom } from '../data/rooms';
import { lineOf, PASSING, TABLE_CAR } from '../data/train/line';
import { onTrain } from '../data/venue';
import { fill, fresh } from './Lines';
import type { RunState } from './RunState';

/**
 * A regra do trem. Depois do jantar, todos saem do restaurante, e só há um
 * caminho: quem parou no meio viu quantos seguiram adiante. O número, somado
 * aos álibis, diz se alguém mentiu sobre o lado para onde foi.
 */
export interface Passage {
  by: string;
  night: number;
  room: string;
  /** -1 para a cauda, 1 para a frente. */
  way: -1 | 1;
  count: number;
}

const wayOf = (room: string): number => Math.sign(lineOf(room) - lineOf(TABLE_CAR));
/** `room` fica mais longe do restaurante que `from`, para o mesmo lado? */
export function beyond(room: string, from: string): boolean {
  const [a, b, table] = [lineOf(room), lineOf(from), lineOf(TABLE_CAR)];
  return a >= 0 && wayOf(room) === wayOf(from) && Math.abs(a - table) > Math.abs(b - table);
}

/** O que esta pessoa diz ter visto passar na última noite. Quem mente sobre onde estava repete a conta dos outros. */
export function passageOf(run: RunState, npcId: string): Passage | null {
  const { night, truth, claims, culpritId, victimId, crimeRoom } = run.lastNight;
  const claim = claims[npcId];
  if (!onTrain() || !claim || run.isTaken(npcId)) return null;
  const honest = run.npc(npcId)?.role === 'faithful' && truth[npcId] === claim.room;
  const others = honest
    ? [...Object.entries(truth).filter(([id]) => id !== npcId).map(([, room]) => room), ...(culpritId === 'player' ? [crimeRoom] : [])]
    : [...Object.values(claims).filter((c) => c.npcId !== npcId && c.npcId !== victimId).map((c) => c.room), ...(victimId ? [crimeRoom] : [])];
  return { by: npcId, night, room: claim.room, way: wayOf(claim.room) as -1 | 1, count: others.filter((room) => beyond(room, claim.room)).length };
}

export interface Tally {
  /** Quem diz ter passado, com a vítima achada adiante. */
  said: string[];
  /** Quem ainda não contou onde estava. */
  missing: string[];
  state: 'open' | 'fits' | 'short' | 'over';
}

/** A conta que dá para fazer com o que já está no Livro. */
export function tally(run: RunState, p: Passage): Tally {
  const record = run.nights.find((n) => n.night === p.night)!;
  const aboard = run.roster.map((n) => n.id).filter((id) => record.truth[id] && id !== p.by);
  const book = run.notebook;
  const said = aboard.filter((id) => beyond(id === record.victimId ? record.crimeRoom : book.claimOf(id, p.night)?.room ?? '', p.room));
  const missing = aboard.filter((id) => id !== record.victimId && !book.claimOf(id, p.night));
  const state = said.length > p.count ? 'over' : missing.length > 0 ? 'open' : said.length < p.count ? 'short' : 'fits';
  return { said, missing, state };
}

const side = (way: -1 | 1): string => (way > 0 ? 'para a frente' : 'para a cauda');

export function tallyText(run: RunState, p: Passage): string {
  const { said, missing, state } = tally(run, p);
  const passed = p.count === 0 ? 'Ninguém passou' : p.count === 1 ? 'Passou uma pessoa' : `Passaram ${p.count} pessoas`;
  const claim = said.length === 0 ? 'Ninguém diz ter ido mais longe' : `${said.length === 1 ? 'Diz' : 'Dizem'} ter ido mais longe: ${joinNames(said)}`;
  if (state === 'over') return `${passed} ${side(p.way)}. ${claim}. ${p.count === 0 && said.length === 1 ? 'É mentira.' : 'Alguém aí mente.'}`;
  if (state === 'open') return `${passed} ${side(p.way)}. ${claim}. Falta ouvir ${joinNames(missing)}.`;
  if (state === 'short') return `${passed} ${side(p.way)}. ${claim}. Mais alguém foi, e não contou.`;
  return `${passed} ${side(p.way)}. ${claim}. A conta fecha.`;
}

/** Junta a contagem à resposta do álibi, e avisa se ela já desmente alguém. */
export function askPassage(run: RunState, npcId: string): { text: string; note?: string } | null {
  const passage = passageOf(run, npcId);
  if (!passage) return null;
  const { passages } = run.notebook;
  if (!passages.some((p) => p.by === npcId && p.night === passage.night)) passages.push(passage);
  const lines = PASSING[Math.min(2, passage.count)];
  const { state } = tally(run, passage);
  return {
    text: fill(fresh(`passou:${Math.min(2, passage.count)}`, lines), { n: NUMBERS[passage.count] ?? String(passage.count), lado: side(passage.way) }),
    note: state === 'over' || state === 'short' ? 'A conta de quem passou não fecha. Veja a linha no mapa.' : undefined,
  };
}

const NUMBERS = ['Nenhuma', 'Uma', 'Duas', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito'];

/** Resumo para o Livro. */
export function passageTitle(p: Passage): string {
  return `Quem passou ${inRoom(p.room).replace(/^n/, 'pel')}`;
}
