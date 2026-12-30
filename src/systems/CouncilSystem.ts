import { nameOf } from '../data/npcs';
import { BOND_DEFENSE, isHostile, partnerIn, TIE_DEFENSE } from '../data/relations';
import { inRoom } from '../data/rooms';
import { TRAIT_LABEL } from '../data/traits';
import { findConflicts } from './CaseFile';
import { suspectOf } from './InterrogationSystem';
import { RunState } from './RunState';

export interface Speech {
  speakerId: string;
  targetId: string;
  text: string;
  /** Depoimento factual, que entra no caderno. */
  testimony: boolean;
  /** Fala em defesa: desenha o laço em vez da acusação. */
  defense?: boolean;
}

export interface Evidence {
  text: string;
  weight: number;
}

const OPINION_SPEECHES = [
  'Eu olharia com cuidado para {nome}.',
  '{nome} fala muito e não responde nada.',
  'Alguém mais acha estranha a calma de {nome}?',
  'Meu voto de hoje tem nome: {nome}.',
];

/**
 * Debate antes do voto. Quem estava num cômodo pode desmentir em público quem
 * alegou ter estado lá: informação nova para quem ainda não tinha perguntado.
 */
export function runDebate(run: RunState, count = 3): Speech[] {
  const speeches: Speech[] = [];
  const spoken = new Set<string>();
  const night = run.lastNight;
  const claims = Object.values(night.claims).filter((c) => run.isAlive(c.npcId));

  for (const conflict of run.rng.shuffle(findConflicts(claims))) {
    if (speeches.length >= 2 || !run.rng.chance(0.25)) continue;
    const [speakerId, targetId] = run.rng.shuffle([conflict.a, conflict.b]);
    const speaker = run.npc(speakerId)!;
    const target = run.npc(targetId)!;
    if (spoken.has(speakerId) || run.isTaken(speakerId) || (speaker.role === 'traitor' && target.role === 'traitor')) continue;
    spoken.add(speakerId);
    run.notebook.addClaim(night.claims[speakerId]);
    run.notebook.addClaim(night.claims[targetId]);
    run.addSuspicion(targetId, 10);
    run.addSuspicion(speakerId, 8);
    const targetClaim = night.claims[targetId];
    speeches.push({
      speakerId, targetId, testimony: true,
      text: targetClaim.room === night.claims[speakerId].room
        ? `${target.name} diz que passou a noite ${inRoom(targetClaim.room)}. Eu estava lá, e não nos vimos.`
        : `Eu e ${target.name} contamos histórias diferentes sobre a mesma noite. Alguém aqui mente.`,
    });
  }

  // Quem ama ou deve amizade ao mais visado tenta segurar a mesa
  const accused = [...run.aliveNPCs].sort((a, b) => run.suspicionOf(b.id) - run.suspicionOf(a.id))[0];
  const relation = run.relationOf(accused.id);
  const ally = relation && !isHostile(relation.bond) ? partnerIn(relation, accused.id) : null;
  if (relation && ally && run.isAlive(ally) && !run.isTaken(ally) && !spoken.has(ally) && speeches.length < count && run.rng.chance(0.6)) {
    spoken.add(ally);
    run.notebook.learnBond(relation.a, relation.b);
    run.addSuspicion(accused.id, -8);
    speeches.push({
      speakerId: ally, targetId: accused.id, testimony: false, defense: true,
      text: BOND_DEFENSE[relation.bond as 'friends' | 'lovers' | 'married'].replace('{nome}', accused.name),
    });
  }

  // Quem ama o jogador Traidor também o defende
  const { npcId: lover, kind } = run.tie;
  if (run.isPlayerTraitor() && kind !== 'ex' && run.playerThreat >= 35 && run.isAlive(lover) && !run.isTaken(lover) && !spoken.has(lover)
    && speeches.length < count && run.rng.chance(0.6)) {
    spoken.add(lover);
    run.changeThreat(-8);
    speeches.push({ speakerId: lover, targetId: 'player', testimony: false, defense: true, text: TIE_DEFENSE });
  }

  for (const speaker of run.rng.shuffle(run.aliveNPCs)) {
    if (speeches.length >= count) break;
    if (spoken.has(speaker.id) || run.isTaken(speaker.id)) continue;
    spoken.add(speaker.id);
    const targetId = suspectOf(run, speaker);
    run.addSuspicion(targetId, 6);
    speeches.push({
      speakerId: speaker.id, targetId, testimony: false,
      text: run.rng.pick(OPINION_SPEECHES).replace('{nome}', targetId === 'player' ? 'quem chegou por último' : nameOf(targetId)),
    });
  }
  return speeches;
}

/** O que o caderno sustenta contra alguém. É o que dá peso a uma acusação. */
export function evidenceAgainst(run: RunState, npcId: string): Evidence[] {
  const out: Evidence[] = [];
  const book = run.notebook;
  if (book.isExposed(npcId)) out.push({ text: 'Mentiu duas vezes: a segunda versão caiu', weight: 34 });
  if (!book.isCleared(npcId)) {
    for (const c of book.conflictsOf(npcId).slice(0, 2)) {
      const other = nameOf(c.a === npcId ? c.b : c.a);
      if (c.a === c.b) out.push({ text: `Contradisse a própria história (${c.night === 0 ? 'véspera' : `noite ${c.night}`})`, weight: 15 });
      else out.push({ text: `Versão contradita por ${other} (${c.night === 0 ? 'véspera' : `noite ${c.night}`})`, weight: 11 });
    }
    if (!book.isExposed(npcId) && book.claims.some((c) => c.npcId === npcId && c.revised)) {
      out.push({ text: 'Mudou a própria história', weight: 10 });
    }
  }
  if (book.stumbles.some((s) => s.npcId === npcId)) out.push({ text: 'Um relato seu não resistiu à segunda pergunta', weight: 12 });
  if (book.hushed.some((h) => h.npcId === npcId) && !book.isCleared(npcId)) out.push({ text: 'Pediu segredo sobre a própria noite', weight: 11 });
  if (out.length > 0 && book.motives.includes(npcId)) out.push({ text: `Tinha motivo: ${run.grudgeOf(npcId).title.toLowerCase()}`, weight: 6 });
  const traits = run.traits[npcId];
  let physical = 0;
  for (const clue of run.clueSystem.getCollected()) {
    if (clue.names?.includes(npcId)) out.push({ text: 'Nome citado no pacto da Cripta', weight: 10 });
    for (const fact of clue.traits) {
      if (traits[fact.kind] !== fact.value || physical >= 3) continue;
      physical++;
      out.push({ text: `${TRAIT_LABEL[fact.kind][fact.value]}, como o rastro ${inRoom(clue.room)}`, weight: 5 });
    }
  }
  return out;
}

/** Discurso do jogador contra alguém. Acusar sem base custa credibilidade. */
export function accuse(run: RunState, npcId: string): { text: string; strength: number } {
  const evidence = evidenceAgainst(run, npcId);
  const strength = Math.min(55, Math.round(run.level.proof * evidence.reduce((sum, e) => sum + e.weight, 0)));
  run.trustSystem.changeTrust(npcId, -10);
  if (strength < 10) {
    run.addSuspicion(npcId, 4);
    if (run.isPlayerTraitor()) run.changeThreat(6);
    for (const n of run.aliveNPCs) if (n.id !== npcId) run.trustSystem.changeTrust(n.id, -3);
    return { text: 'Você acusa sem provas. A mesa troca olhares, e alguns deles param em você.', strength };
  }
  run.addSuspicion(npcId, strength);
  for (const n of run.aliveNPCs) if (n.id !== npcId) run.trustSystem.changeTrust(n.id, Math.round(strength / 8));
  return {
    text: strength >= 30
      ? `Você põe as provas na mesa, uma por uma. Ninguém olha mais para ${nameOf(npcId)} do mesmo jeito.`
      : 'Seus argumentos fazem sentido. Parte da mesa concorda em silêncio.',
    strength,
  };
}

export function defend(run: RunState, npcId: string): string {
  run.addSuspicion(npcId, -18);
  run.trustSystem.changeTrust(npcId, 12);
  return `Você defende ${nameOf(npcId)}. Um gesto de gratidão discreto, do outro lado da mesa.`;
}

/** Depois da revelação, quem acertou ganha crédito e quem errou perde. */
export function settleVote(run: RunState, playerVote: string, eliminatedId: string): void {
  const right = run.npc(playerVote)?.role === 'traitor';
  if (right) run.stats.rightVotes++;
  else run.stats.wrongVotes++;
  if (run.isPlayerTraitor() || playerVote !== eliminatedId) return;
  for (const n of run.aliveNPCs) run.trustSystem.changeTrust(n.id, right ? 12 : -8);
}

// --- Jogador Traidor: agora é você quem precisa de um álibi ---

export interface AlibiOption {
  room: string;
}

/** Quatro cômodos possíveis: alguns estavam vazios, outros têm testemunhas. */
export function alibiOptions(run: RunState): AlibiOption[] {
  const occupied = [...new Set(Object.values(run.lastNight.truth))].filter((r) => r !== run.lastNight.crimeRoom);
  const empty = ['library', 'hall', 'corridor', 'kitchen', 'garden', 'cellar', 'greenhouse', 'chapel', 'master']
    .filter((r) => !occupied.includes(r) && r !== run.lastNight.crimeRoom);
  return run.rng
    .shuffle([...run.rng.shuffle(occupied).slice(0, 2), ...run.rng.shuffle(empty).slice(0, 2)])
    .map((room) => ({ room }));
}

export function declareAlibi(run: RunState, room: string): { text: string; caught: boolean } {
  const there = run.aliveNPCs.filter((n) => run.lastNight.truth[n.id] === room);
  const witness = there.find((n) => n.role === 'faithful');
  if (witness) {
    run.changeThreat(26);
    return { text: `${witness.name} se levanta. "Eu estava ${inRoom(room)}. Você, não."`, caught: true };
  }
  if (there.length > 0) {
    run.changeThreat(-10);
    return { text: `${there[0].name} confirma sem piscar: "Estávamos juntos ${inRoom(room)}."`, caught: false };
  }
  run.changeThreat(-2);
  return { text: 'Ninguém pode confirmar. Ninguém pode desmentir. A conversa segue.', caught: false };
}

/** Rastros que você não destruiu a tempo chegam à mesa. */
export function exposeLooseEvidence(run: RunState): number {
  const loose = run.clueSystem.getAvailable(run.day).filter((c) => c.ownerId === 'player' && c.night >= 0);
  run.changeThreat(loose.length * 7);
  return loose.length;
}
