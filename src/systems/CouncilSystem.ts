import { joinNames, nameOf } from '../data/npcs';
import { BOND_DEFENSE, isHostile, partnerIn, TIE_DEFENSE } from '../data/relations';
import { inRoom, NIGHT_ROOMS, toRoom } from '../data/rooms';
import { onTrain } from '../data/venue';
import { SHAPE_TEXT } from '../data/traps';
import { sameShape } from './Traps';
import { TRAIT_LABEL } from '../data/traits';
import {
  CRACK, DEFENDED, INTERRUPT, LAST_WORD, NO_PROOF_REPLY, PROOF_REPLIES, ProofKind, REPLICA, SIDE, SILENCE,
} from '../data/council';
import { VOICES } from '../data/voices';
import { fill, fresh } from './Lines';
import { findConflicts, reviseStory, secretById } from './CaseFile';
import { suspectOf } from './InterrogationSystem';
import { memorySide } from './Memory';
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
  kind: ProofKind;
  /** Quem contradiz, quando a prova é a palavra de alguém. */
  otherId?: string;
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
  if (run.isPlayerTraitor() && kind !== 'ex' && kind !== 'sibling' && run.playerThreat >= 35 && run.isAlive(lover) && !run.isTaken(lover) && !spoken.has(lover)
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
      text: fill(fresh(`${speaker.id}:mesa`, [...VOICES[speaker.id].council, ...OPINION_SPEECHES]), { nome: targetId === 'player' ? 'quem chegou por último' : nameOf(targetId) }),
    });
  }
  return speeches;
}

/** O que o caderno sustenta contra alguém. É o que dá peso a uma acusação. */
export function evidenceAgainst(run: RunState, npcId: string): Evidence[] {
  const out: Evidence[] = [];
  const book = run.notebook;
  if (book.isExposed(npcId)) out.push({ text: 'Mentiu duas vezes: a segunda versão caiu', weight: 34, kind: 'exposed' });
  if (!book.isCleared(npcId)) {
    for (const c of book.conflictsOf(npcId).slice(0, 2)) {
      const other = nameOf(c.a === npcId ? c.b : c.a);
      if (c.chalk) out.push({ text: `O giz nos sapatos levou ${toRoom(c.room)} (${c.night === 0 ? 'véspera' : `noite ${c.night}`})`, weight: 18, kind: 'witnessed' });
      else if (c.b === 'player') out.push({ text: `Você viu com os próprios olhos ${inRoom(c.room)} (${c.night === 0 ? 'véspera' : `noite ${c.night}`})`, weight: 20, kind: 'witnessed' });
      else if (c.line && c.a === npcId) out.push({ text: `Ninguém viu passar: ${other} contou (${c.night === 0 ? 'véspera' : `noite ${c.night}`})`, weight: 14, kind: 'conflict', otherId: c.b });
      else if (c.a === c.b) out.push({ text: `Contradisse a própria história (${c.night === 0 ? 'véspera' : `noite ${c.night}`})`, weight: 15, kind: 'self' });
      else out.push({ text: `Versão contradita por ${other} (${c.night === 0 ? 'véspera' : `noite ${c.night}`})`, weight: 11, kind: 'conflict', otherId: c.a === npcId ? c.b : c.a });
    }
    for (const claim of book.claims.filter((c) => c.npcId === npcId && !c.revised)) {
      const when = claim.night === 0 ? 'véspera' : `noite ${claim.night}`;
      const lost = book.belongings.find((o) => o.night === claim.night && o.npcId === npcId && o.room !== claim.room);
      const seen = book.places.find((p) => p.night === claim.night && p.room === claim.room);
      if (lost) out.push({ text: `Deixou um objeto ${inRoom(lost.room)} e disse que estava em outro lugar (${when})`, weight: 13, kind: 'belonging' });
      if (seen && seen.count === 0) out.push({ text: `Disse que estava ${inRoom(claim.room)}, e ninguém entrou lá (${when})`, weight: 17, kind: 'place' });
      else if (seen && book.claimants(claim.night, claim.room).length > seen.count) out.push({ text: `Mais gente diz ter estado ${inRoom(claim.room)} do que coube lá (${when})`, weight: 6, kind: 'place' });
    }
    if (!book.isExposed(npcId) && book.claims.some((c) => c.npcId === npcId && c.revised)) {
      out.push({ text: 'Mudou a própria história', weight: 10, kind: 'revised' });
    }
  }
  if (book.stumbles.some((s) => s.npcId === npcId)) out.push({ text: 'Um relato seu não resistiu à segunda pergunta', weight: 12, kind: 'stumble' });
  if (book.betrayals.some((b) => b.npcId === npcId)) out.push({ text: 'Trouxe a você um recado que não era verdade', weight: 14, kind: 'stumble' });
  if (book.hushed.some((h) => h.npcId === npcId) && !book.isCleared(npcId)) out.push({ text: 'Pediu segredo sobre a própria noite', weight: 11, kind: 'hushed' });
  const hidden = book.hidden.find((h) => h.npcId === npcId);
  if (hidden && !book.isCleared(npcId)) out.push({ text: `Escondia na mala ${hidden.item}`, weight: 13, kind: 'hidden' });
  if (out.length > 0 && book.motives.includes(npcId)) out.push({ text: `Tinha motivo: ${run.grudgeOf(npcId).title.toLowerCase()}`, weight: 6, kind: 'motive' });
  const traits = run.traits[npcId];
  for (const s of book.shapes) {
    if (sameShape(run, s.shape).includes(npcId)) out.push({ text: `${SHAPE_TEXT[s.shape].seen}, como quem parou à sua porta (noite ${s.night})`, weight: 6, kind: 'trait' });
  }
  let physical = 0;
  for (const clue of run.clueSystem.getCollected()) {
    if (clue.names?.includes(npcId)) out.push({ text: 'Nome citado no pacto da Cripta', weight: 10, kind: 'pact' });
    for (const fact of clue.doubtedBy ? [] : clue.traits) {
      if (traits[fact.kind] !== fact.value || physical >= 3) continue;
      physical++;
      out.push({ text: `${TRAIT_LABEL[fact.kind][fact.value]}, como o rastro ${inRoom(clue.room)}`, weight: 5, kind: 'trait' });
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

// --- A mesa responde ---

export interface Reply {
  speakerId: string;
  text: string;
  mood: 'neutral' | 'angry' | 'nervous' | 'sad' | 'smile';
  /** Para quem a fala aponta, se aponta. */
  targetId?: string;
  /** Aviso do caderno. */
  note?: string;
}

/** Quem acaba de ser citado responde: nega, devolve ou dá o próprio álibi diante de todos. */
export function replica(run: RunState, speech: Speech): Reply | null {
  const target = run.npc(speech.targetId);
  if (!target || speech.defense || run.isTaken(target.id)) return null;
  const { rng } = run;
  const speaker = nameOf(speech.speakerId);
  const relation = run.relationOf(target.id);
  const hostile = relation && isHostile(relation.bond) && partnerIn(relation, target.id) === speech.speakerId;
  const claim = run.lastNight.claims[target.id];
  if (claim && !run.notebook.claimOf(target.id, claim.night) && rng.chance(0.45)) {
    run.notebook.addClaim(claim);
    return {
      speakerId: target.id, mood: 'nervous', note: `Álibi de ${target.name} no Livro.`,
      text: rng.pick(REPLICA.alibi).replace('{onde}', inRoom(claim.room)).replace('{com}', claim.with.length > 0 ? `com ${joinNames(claim.with)}` : 'sem companhia'),
    };
  }
  if (hostile || speech.testimony || rng.chance(0.35)) {
    run.addSuspicion(speech.speakerId, 5);
    return { speakerId: target.id, targetId: speech.speakerId, mood: 'angry', text: rng.pick(REPLICA.counter).replace('{quem}', speaker) };
  }
  run.addSuspicion(target.id, -2);
  return { speakerId: target.id, mood: 'angry', text: rng.pick(REPLICA.deny) };
}

export type Interruption = 'proof' | 'agree' | 'shield' | 'deflect' | 'calm';
/** Quantas vezes o jogador pode cortar o debate por Conselho. */
export const INTERRUPTIONS = 2;

export function interruptions(run: RunState, speech: Speech): Array<{ id: Interruption; label: string }> {
  if (speech.targetId === 'player') {
    return [
      { id: 'proof', label: INTERRUPT.proof },
      { id: 'deflect', label: INTERRUPT.deflect.replace('{nome}', nameOf(goat(run, speech.speakerId))) },
      { id: 'calm', label: INTERRUPT.calm },
    ];
  }
  return [
    { id: 'proof', label: INTERRUPT.proof },
    { id: 'agree', label: INTERRUPT.agree },
    { id: 'shield', label: INTERRUPT.shield.replace('{nome}', nameOf(speech.targetId)) },
  ];
}

function goat(run: RunState, exceptId: string): string {
  return run.getAliveFaithfulNPCs().filter((n) => n.id !== exceptId).sort((a, b) => run.suspicionOf(b.id) - run.suspicionOf(a.id))[0]?.id ?? exceptId;
}

/** Cortar a fala de alguém mexe com os dois lados. Nunca diz quem está certo. */
export function interrupt(run: RunState, speech: Speech, how: Interruption): Reply {
  const { speakerId, targetId } = speech;
  const trust = (id: string, delta: number) => id !== 'player' && run.trustSystem.changeTrust(id, delta);
  switch (how) {
    case 'proof':
      if (speech.testimony) {
        run.addSuspicion(targetId, 4);
        return { speakerId, targetId, mood: 'angry', text: 'A minha prova é que eu estava lá. O que mais você quer?', note: 'Sustentou o depoimento.' };
      }
      trust(speakerId, -5);
      run.addSuspicion(targetId, targetId === 'player' ? -6 : -8);
      run.addSuspicion(speakerId, 4);
      return { speakerId, mood: 'nervous', text: 'Prova? Eu disse que era uma impressão.', note: `A acusação de ${nameOf(speakerId)} perdeu força.` };
    case 'agree':
      trust(targetId, -6);
      trust(speakerId, 5);
      run.addSuspicion(targetId, 8);
      return { speakerId: targetId, mood: 'angry', text: 'Você também? Vou me lembrar disso.', note: `A suspeita sobre ${nameOf(targetId)} cresceu.` };
    case 'shield':
      trust(targetId, 8);
      trust(speakerId, -3);
      run.addSuspicion(targetId, -7);
      return { speakerId: targetId, mood: 'smile', text: 'Finalmente. Eu só peço que me deixem terminar uma frase.', note: `${nameOf(targetId)} confia mais em você.` };
    case 'deflect': {
      const id = goat(run, speakerId);
      run.addSuspicion(id, 9);
      run.changeThreat(2);
      return { speakerId: id, targetId: 'player', mood: 'angry', text: 'Que conveniente você se lembrar de mim justo agora.', note: `Parte da suspeita foi para ${nameOf(id)}.` };
    }
    case 'calm': {
      const calm = run.trustSystem.getTrust(speakerId) >= 40;
      run.changeThreat(calm ? -5 : 3);
      return { speakerId, mood: calm ? 'neutral' : 'angry', text: calm ? 'Está bem. Talvez eu tenha me precipitado.' : 'Essa calma é justamente o que me assusta.', note: calm ? 'Acreditou em você.' : 'Não acreditou em você.' };
    }
  }
}

/** Provas que se pode mostrar numa acusação. */
export const PROOFS = 3;

/**
 * Mostra UMA prova à mesa. O acusado responde a ela, e às vezes cede e muda a
 * história ali mesmo, seja um Fiel com vergonha ou um Traidor sem saída.
 */
export function presentProof(run: RunState, npcId: string, proof: Evidence, shown: number): Reply {
  const npc = run.npc(npcId)!;
  const force = Math.round(run.level.proof * proof.weight * 1.15);
  run.addSuspicion(npcId, force);
  run.trustSystem.changeTrust(npcId, shown === 0 ? -10 : -3);
  for (const n of run.aliveNPCs) if (n.id !== npcId) run.trustSystem.changeTrust(n.id, Math.round(force / 8));

  const night = run.lastNight;
  const claim = run.notebook.claimOf(npcId, night.night);
  const lying = claim && !claim.revised && night.truth[npcId] !== claim.room;
  if ((proof.kind === 'conflict' || proof.kind === 'self' || proof.kind === 'witnessed' || proof.kind === 'hushed' || proof.kind === 'place' || proof.kind === 'belonging') && lying && !run.isTaken(npcId) && run.rng.chance(npc.role === 'traitor' ? 0.7 - run.level.nerve : 0.4)) {
    const { claim: revised, verification } = reviseStory(run.rng, night, npc, run.keepers);
    run.notebook.addClaim(revised);
    run.notebook.verifications.push(verification);
    return {
      speakerId: npcId, mood: 'nervous', text: CRACK.replace('{confissao}', secretById(verification.secretId).confession),
      note: `Mudou a história diante de todos. Amanhã, verifique ${inRoom(verification.room)}.`,
    };
  }
  if (run.isTaken(npcId)) return { speakerId: npcId, mood: 'neutral', text: 'A noite está agradável.' };
  return { speakerId: npcId, mood: 'angry', text: run.rng.pick(PROOF_REPLIES[proof.kind]).replace('{outro}', proof.otherId ? nameOf(proof.otherId) : '') };
}

/** Quem tem história com o acusado não fica calado. Uma vez por acusação. */
export function takeSides(run: RunState, npcId: string): Reply | null {
  const relation = run.relationOf(npcId);
  const other = relation && partnerIn(relation, npcId);
  if (!relation || !other || !run.isAlive(other) || run.isTaken(other) || !run.rng.chance(0.6)) return null;
  run.notebook.learnBond(relation.a, relation.b);
  const hostile = isHostile(relation.bond);
  run.addSuspicion(npcId, hostile ? 6 : -6);
  return { speakerId: other, targetId: npcId, mood: hostile ? 'angry' : 'sad', text: run.rng.pick(hostile ? SIDE.rival : SIDE.friend) };
}

/** A memória do que o jogador fez também toma partido. */
export function takeMemory(run: RunState, npcId: string): Reply | null {
  const side = memorySide(run, npcId);
  if (!side) return null;
  run.addSuspicion(npcId, side.delta);
  return { speakerId: side.speakerId, targetId: side.delta > 0 ? npcId : undefined, mood: side.mood, text: side.text };
}

export function answerNoProof(run: RunState, npcId: string): Reply {
  return { speakerId: npcId, mood: 'angry', text: run.isTaken(npcId) ? 'A noite está agradável.' : run.rng.pick(NO_PROOF_REPLY) };
}

export function answerDefense(run: RunState, npcId: string): Reply {
  return { speakerId: npcId, mood: 'smile', text: run.isTaken(npcId) ? 'A noite está agradável.' : run.rng.pick(DEFENDED) };
}

/** O jogador tem alguma prova que valha a pena mostrar? */
export function hasProof(run: RunState): boolean {
  return run.aliveNPCs.some((n) => evidenceAgainst(run, n.id).reduce((sum, e) => sum + e.weight, 0) >= 10);
}

/**
 * O jogador não acusa, não defende e não vota: a mesa decide sem ele. Calar
 * sem provas quase não custa; calar com provas, ou de novo, custa confiança.
 * Em troca o Traidor da noite repara menos em você, e quem não suporta o
 * silêncio fala de si. Nenhuma reação depende do papel de quem reage.
 */
export function keepSilent(run: RunState): Reply[] {
  const again = run.notebook.councils.some((c) => c.silent);
  const mood = again ? 'again' : hasProof(run) ? 'hiding' : 'honest';
  const cost = { honest: -1, hiding: -5, again: -7 }[mood];
  for (const n of run.aliveNPCs) run.trustSystem.changeTrust(n.id, cost);
  if (run.isPlayerTraitor()) run.changeThreat(mood === 'honest' ? 4 : mood === 'hiding' ? 6 : 12);
  else run.changeThreat(-8);

  const free = run.rng.shuffle(run.aliveNPCs.filter((n) => !run.isTaken(n.id)));
  if (free.length === 0) return [];
  const replies: Reply[] = [{
    speakerId: free[0].id, targetId: mood === 'honest' ? undefined : 'player', mood: mood === 'honest' ? 'neutral' : 'angry', text: run.rng.pick(SILENCE[mood]),
    note: mood === 'honest' ? undefined : 'A mesa confia um pouco menos em você.',
  }];
  const talker = free.slice(1).find((n) => run.lastNight.claims[n.id] && !run.notebook.claimOf(n.id, run.lastNight.night));
  if (talker && run.rng.chance(0.6)) {
    const claim = run.lastNight.claims[talker.id];
    run.notebook.addClaim(claim);
    replies.push({
      speakerId: talker.id, mood: 'nervous', note: `Álibi de ${talker.name} no Livro.`,
      text: run.rng.pick(SILENCE.fills).replace('{onde}', inRoom(claim.room)).replace('{com}', claim.with.length > 0 ? `com ${joinNames(claim.with)}` : 'sem companhia'),
    });
  }
  return replies;
}

/** O nome mais citado fala antes de os votos se abrirem. Pode salvar um voto apertado. */
export function lastWord(run: RunState, npcId: string): Reply | null {
  if (npcId === 'player' || run.isTaken(npcId)) return null;
  run.addSuspicion(npcId, -4);
  return { speakerId: npcId, mood: 'sad', text: run.rng.pick(LAST_WORD) };
}

/** Depois da revelação, quem acertou ganha crédito e quem errou perde. */
export function settleVote(run: RunState, playerVote: string | null, eliminatedId: string): void {
  if (playerVote === null) return;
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
  const empty = (onTrain() ? NIGHT_ROOMS : ['library', 'hall', 'corridor', 'kitchen', 'garden', 'cellar', 'greenhouse', 'chapel', 'master'])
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
