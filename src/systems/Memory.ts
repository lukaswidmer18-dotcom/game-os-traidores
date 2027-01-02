import { AMENDS, Deed, REMEMBERED, SIDE_MEMORY } from '../data/memories';
import { g, nameOf } from '../data/npcs';
import { isHostile, partnerIn } from '../data/relations';
import { Rng } from '../core/rng';
import { RunState } from './RunState';

/** O que cada hóspede guarda do jogador nesta partida. */
export interface Memory {
  /** Positivo, dívida; negativo, mágoa. */
  score: number;
  /** O gesto que mais pesa. */
  deed: Deed;
  /** Por quem, quando a mágoa é por outra pessoa. */
  aboutId?: string;
  /** Último dia em que o assunto foi tratado cara a cara. */
  settled?: number;
  /** A dívida já foi paga com uma visita. */
  paid?: boolean;
}

const WEIGHT: Record<Deed, number> = { saved: 4, defended: 2, accused: -2, voted: -1, cornered: -2, condemned: -3, searched: -2, grudge: -2, kept: 2, uneasy: -2, warm: 2 };

export function remember(run: RunState, npcId: string, deed: Deed, aboutId?: string): void {
  if (npcId === 'player' || run.isTaken(npcId) || !run.isAlive(npcId)) return;
  const old = run.memories[npcId];
  const score = (old?.score ?? 0) + WEIGHT[deed];
  const heavier = !old || Math.sign(score) !== Math.sign(old.score) || Math.abs(WEIGHT[deed]) >= Math.abs(WEIGHT[old.deed]);
  run.memories[npcId] = { ...old, score, deed: heavier ? deed : old.deed, aboutId: heavier ? aboutId : old.aboutId };
  if (feels(run, npcId) === 'hurt' && run.allies.delete(npcId)) run.logEvent(`${nameOf(npcId)} desfez a aliança com você.`);
}

export function feels(run: RunState, npcId: string): 'grateful' | 'hurt' | null {
  const score = run.memories[npcId]?.score ?? 0;
  return score >= 2 ? 'grateful' : score <= -2 ? 'hurt' : null;
}

/** O que passa para o capítulo seguinte: no máximo três mágoas e duas dívidas. */
export function carried(run: RunState): Record<string, 'hurt' | 'grateful'> {
  const sentOut = run.notebook.councils
    .filter((c) => run.npc(c.eliminatedId)?.role === 'faithful' && (c.runoff ?? c.ballots).some((b) => b.voterId === 'player' && b.targetId === c.eliminatedId))
    .map((c) => c.eliminatedId);
  const all = run.roster.map((n) => n.id).filter((id) => !run.isTaken(id));
  const hurt = [...new Set([...sentOut, ...all.filter((id) => feels(run, id) === 'hurt')])].slice(0, 3);
  const grateful = all.filter((id) => !hurt.includes(id) && feels(run, id) === 'grateful').slice(0, 2);
  return Object.fromEntries([...hurt.map((id) => [id, 'hurt']), ...grateful.map((id) => [id, 'grateful'])]);
}

/** Fecha o Conselho: quem ficou lembra o que o jogador fez ali. */
export function rememberCouncil(run: RunState, { accusedId, defendedId, votedId, outId }: { accusedId?: string; defendedId?: string; votedId: string | null; outId: string }): void {
  if (accusedId && accusedId !== outId) remember(run, accusedId, 'accused');
  if (defendedId && defendedId !== outId) remember(run, defendedId, 'defended');
  if (votedId !== null && votedId !== outId && votedId !== accusedId) remember(run, votedId, 'voted');
  // Quem amava um inocente condenado não perdoa quem ajudou a condenar
  const relation = run.relationOf(outId);
  if (votedId === outId && run.npc(outId)?.role === 'faithful' && relation && !isHostile(relation.bond)) remember(run, partnerIn(relation, outId), 'condemned', outId);
}

const fill = (text: string, memory: Memory): string => text.replace('{nome}', memory.aboutId ? nameOf(memory.aboutId) : '');

export function memoryGreeting(run: RunState, npcId: string): string | null {
  const memory = run.memories[npcId];
  if (!memory || !feels(run, npcId) || memory.settled === run.day) return null;
  return fill(new Rng(run.seed ^ (run.day * 977)).pick(REMEMBERED[memory.deed].greeting), memory);
}

/** Linha para o Livro. */
export function memoryLine(run: RunState, npcId: string): string {
  const memory = run.memories[npcId];
  if (!memory || !feels(run, npcId)) return '';
  const text = fill(REMEMBERED[memory.deed].book, memory);
  return g(run.npc(npcId)!, text, text.replace('você o ', 'você a '));
}

export type Amends = keyof typeof AMENDS;

/** Há uma conta em aberto para acertar cara a cara? */
export function owesTalk(run: RunState, npcId: string): boolean {
  return feels(run, npcId) === 'hurt' && run.memories[npcId].settled !== run.day;
}

export function makeAmends(run: RunState, npcId: string, how: Amends): { text: string; note?: string; mood: 'sad' | 'angry' | 'neutral' } {
  const memory = run.memories[npcId];
  memory.settled = run.day;
  const text = `"${new Rng(run.seed ^ run.day ^ npcId.length).pick(AMENDS[how].reply)}"`;
  if (how === 'sorry') {
    memory.score += 2;
    run.trustSystem.changeTrust(npcId, 10);
    // Admitir um erro também tira peso da próxima acusação
    for (const n of run.aliveNPCs) if (n.id !== npcId) run.trustSystem.changeTrust(n.id, -1);
    return { text, mood: 'sad', note: feels(run, npcId) === 'hurt' ? 'Ajudou, mas a mágoa ainda não passou.' : 'A mágoa passou.' };
  }
  if (how === 'firm') {
    run.trustSystem.changeTrust(npcId, -5);
    for (const n of run.aliveNPCs) if (n.id !== npcId) run.trustSystem.changeTrust(n.id, 2);
    return { text, mood: 'angry', note: 'A mágoa continua, e os outros respeitam a sua firmeza.' };
  }
  return { text, mood: 'neutral' };
}

/** Quem deve ou guarda algo se mete quando o jogador acusa outra pessoa. */
export function memorySide(run: RunState, accusedId: string): { speakerId: string; text: string; delta: number; mood: 'smile' | 'angry' } | null {
  const pool = run.aliveNPCs.filter((n) => n.id !== accusedId && !run.isTaken(n.id) && feels(run, n.id));
  if (pool.length === 0 || !run.rng.chance(0.65)) return null;
  const speaker = run.rng.pick(pool);
  const kind = feels(run, speaker.id)!;
  return {
    speakerId: speaker.id, delta: kind === 'grateful' ? 6 : -5, mood: kind === 'grateful' ? 'smile' : 'angry',
    text: run.rng.pick(SIDE_MEMORY[kind]).replace('{nome}', nameOf(accusedId)),
  };
}
