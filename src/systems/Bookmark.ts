import type { DaySoFar, Visit } from './Visits';
import type { NightResult } from './NightSystem';
import type { TableState } from './VoteSystem';
import { evidenceAgainst } from './CouncilSystem';
import { chapterOf, sagaBy } from '../data/sagas';
import { joinNames } from '../data/npcs';
import { inRoom } from '../data/rooms';
import type { RunState } from './RunState';

/**
 * Onde o jogador parou. A partida inteira já está em `RunState`; aqui fica só
 * o que pertence à cena: posição, ações gastas, em que ponto da mesa se está.
 */
export interface DayMark {
  scene: 'day';
  at: { x: number; y: number };
  room: string;
  used: number;
  asked: string[];
  events: number;
  chats: number;
  /** Um acontecimento apagou as velas até o Conselho. */
  dark?: boolean;
  today: DaySoFar;
  /** Quem vinha falar com o jogador. */
  visit?: Visit;
  guests: Record<string, { x: number; y: number; room: string }>;
}

export interface CouncilMark {
  scene: 'council';
  /** Sem mesa montada, o Conselho recomeça do debate, com o mesmo sorteio. */
  table?: TableState;
  spoke?: boolean;
  silent?: boolean;
  case?: { id: string; shown: string[] } | null;
  defended?: string;
  blamed?: string;
  words?: number;
  /** Voto já dado: os papéis se abrem de novo, com o mesmo resultado. */
  vote?: { id: string | null };
  /** Voto do desempate, se já foi dado. */
  runoff?: { id: string | null };
  /** O Conselho decidiu a partida: falta só o desfecho. */
  over?: boolean;
}

export interface NightMark {
  scene: 'night';
  /** A noite já aconteceu: falta só amanhecer. */
  result?: NightResult;
}

export type Bookmark = DayMark | CouncilMark | NightMark;

const SCENES = { day: 'GameScene', council: 'CouncilScene', night: 'NightScene' } as const;

/** Cena em que a partida continua. */
export function sceneOf(run: RunState): string {
  return SCENES[run.bookmark?.scene ?? 'day'];
}

/** "Dia 2, no Escritório, 4 ações restantes" */
export function whereLeft(run: RunState): string {
  const mark = run.bookmark;
  if (mark?.scene === 'council') return `Dia ${run.day}, à mesa do Conselho`;
  if (mark?.scene === 'night') return `Noite ${run.day}`;
  if (mark?.scene !== 'day') return `Dia ${run.day}, de manhã`;
  const left = run.actionsPerDay - mark.used;
  return `Dia ${run.day}, ${inRoom(mark.room)}, ${left === 0 ? 'sem ações' : left === 1 ? '1 ação restante' : `${left} ações restantes`}`;
}

export function titleOf(run: RunState): string {
  const chapter = chapterOf(run);
  return chapter ? `${sagaBy(run.story?.saga).title}: ${chapter.title}` : `${run.venue === 'train' ? 'Noturno de Velhart' : 'Caso avulso'}, ${run.isPlayerTraitor() ? 'Traidor' : 'Investigador'}`;
}

/** Quem volta dias depois não lembra em que pé estava. */
export function recap(run: RunState, used: number): string {
  const left = run.actionsPerDay - used;
  const parts = [left === 0 ? 'O dia acabou, e o Conselho espera.' : left === 1 ? 'Resta 1 ação hoje.' : `Restam ${left} ações hoje.`];
  if (!run.isPlayerTraitor()) {
    const marked = run.aliveNPCs.filter((n) => evidenceAgainst(run, n.id).reduce((sum, e) => sum + e.weight, 0) >= 10).map((n) => n.id);
    parts.push(marked.length > 0 ? `Seu Livro tem algo contra ${joinNames(marked)}.` : 'Seu Livro ainda não aponta ninguém.');
  }
  const last = [...run.eventLog].reverse().find((e) => e.day === run.day);
  if (last) parts.push(`Por último: ${last.text}`);
  return parts.join(' ');
}

export function ago(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return 'agora há pouco';
  if (minutes < 60) return minutes === 1 ? 'há 1 minuto' : `há ${minutes} minutos`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? 'há 1 hora' : `há ${hours} horas`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'há 1 dia' : `há ${days} dias`;
}
