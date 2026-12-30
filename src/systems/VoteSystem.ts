import { NPCData } from '../data/npcs';
import { Ballot } from './Notebook';
import { RunState } from './RunState';

export interface VoteResult {
  eliminatedId: string;
  ballots: Ballot[];
  counts: Record<string, number>;
}

/**
 * Votação do Conselho.
 * - Aliado Fiel acompanha você; outros Fiéis podem acompanhar conforme a
 *   confiança, senão votam ponderado pela suspeita pública.
 * - Traidores empurram juntos o Fiel mais suspeito. Se o parceiro já está perdido, às
 *   vezes o entrega para parecer inocente: um voto contra um Traidor não limpa
 *   ninguém por completo.
 */
export function computeVotes(run: RunState, playerVote: string): VoteResult {
  const ballots: Ballot[] = [{ voterId: 'player', targetId: playerVote }];
  const top = [...run.aliveNPCs].sort((a, b) => run.suspicionOf(b.id) - run.suspicionOf(a.id))[0];

  for (const voter of run.rng.shuffle(run.aliveNPCs)) {
    const targetId = voter.role === 'traitor' ? traitorVote(run, voter, top) : faithfulVote(run, voter, playerVote);
    ballots.push({ voterId: voter.id, targetId });
  }

  const counts: Record<string, number> = {};
  for (const { targetId } of ballots) counts[targetId] = (counts[targetId] ?? 0) + 1;

  const eliminatedId = Object.keys(counts).reduce((best, id) => {
    if (counts[id] !== counts[best]) return counts[id] > counts[best] ? id : best;
    return run.suspicionOf(id) > run.suspicionOf(best) ? id : best;
  });

  return { eliminatedId, ballots, counts };
}

function candidatesFor(run: RunState, voter: NPCData): string[] {
  const ids = run.aliveNPCs.filter((n) => n.id !== voter.id).map((n) => n.id);
  return run.isPlayerTraitor() ? [...ids, 'player'] : ids;
}

function traitorVote(run: RunState, voter: NPCData, top: NPCData): string {
  const partnerLost = top.role === 'traitor' && top.id !== voter.id && run.suspicionOf(top.id) >= 60;
  if (partnerLost && run.rng.chance(0.5)) return top.id;
  const faithful = run.getAliveFaithfulNPCs();
  // Os dois empurram o mesmo nome: o Fiel que o grupo já olha torto
  return [...faithful].sort((a, b) => run.suspicionOf(b.id) - run.suspicionOf(a.id))[0].id;
}

function faithfulVote(run: RunState, voter: NPCData, playerVote: string): string {
  const candidates = candidatesFor(run, voter);
  if (run.isTaken(voter.id)) return run.rng.pick(candidates);
  const canFollow = playerVote !== voter.id;
  if (canFollow && run.allies.has(voter.id)) return playerVote;
  if (canFollow && run.rng.chance(run.trustSystem.getTrust(voter.id) / 230)) return playerVote;
  return run.rng.weighted(candidates, (id) => Math.pow(Math.max(4, run.suspicionOf(id)), 1.6) * run.bias(voter.id, id));
}
