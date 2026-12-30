import { g, joinNames, nameOf, NPCData } from '../data/npcs';
import { ALIBI_LINES, NOTHING_SEEN, OPINION_LINES, SIGHTING_LINES } from '../data/dialogues';
import { sagaBy } from '../data/sagas';
import { Confidence, Reply } from '../data/confidences';
import { HOSTILE_OPINION, isHostile, TIE_TALK } from '../data/relations';
import { inRoom } from '../data/rooms';
import type { Mood } from '../assets/portraits';
import { TraitFact } from '../data/traits';
import { Claim, reviseStory, secretById } from './CaseFile';
import { RunState } from './RunState';

export type QuestionId = 'alibi' | 'sighting' | 'opinion' | 'confront' | 'alliance' | 'motive' | 'us';

/** Confiança mínima para aceitar aliança. Vale igual para Fiéis e Traidores: a resposta não denuncia o papel. */
export const ALLIANCE_TRUST = 60;
/** Abaixo disso a pessoa só responde ao obrigatório. */
export const CLOSED_TRUST = 24;

export interface Answer {
  text: string;
  /** Aviso do caderno: contradição nova, história alterada, etc. */
  note?: string;
  /** Humor no retrato. Depende só do desfecho da conversa, nunca do papel. */
  mood?: Mood;
  /** Perguntas recusadas ou sem efeito não gastam ação. */
  free?: boolean;
}

export function claimText(claim: Claim): string {
  const company = claim.with.length > 0 ? `com ${joinNames(claim.with)}` : 'sem companhia';
  return `${inRoom(claim.room)}, ${company}`;
}

/** Faz a pergunta e aplica os efeitos na partida. */
export function ask(run: RunState, npc: NPCData, question: QuestionId): Answer {
  run.notebook.meet(npc.id);
  switch (question) {
    case 'alibi': return askAlibi(run, npc);
    case 'sighting': return askSighting(run, npc);
    case 'opinion': return askOpinion(run, npc);
    case 'confront': return confront(run, npc);
    case 'alliance': return proposeAlliance(run, npc);
    case 'motive': return askMotive(run, npc);
    case 'us': return talkAboutUs(run, npc);
  }
}

function askAlibi(run: RunState, npc: NPCData): Answer {
  const claim = run.lastNight.claims[npc.id];
  const before = run.notebook.conflictsOf(npc.id).length;
  run.notebook.addClaim(claim);
  run.trustSystem.changeTrust(npc.id, 2);
  const [alone, together] = ALIBI_LINES[npc.id];
  const text = (claim.with.length > 0 ? together : alone)
    .replace('{onde}', inRoom(claim.room))
    .replace('{com}', joinNames(claim.with));
  return { text, note: conflictNote(run, npc, before) };
}

/** Avisa quando a nova informação colide com algo já anotado. */
export function conflictNote(run: RunState, npc: NPCData, before: number): string | undefined {
  const conflicts = run.notebook.conflictsOf(npc.id);
  if (conflicts.length <= before) return undefined;
  run.stats.contradictions += conflicts.length - before;
  const other = conflicts[conflicts.length - 1];
  if (other.b === 'player') return 'Contradição: você viu essa pessoa em outro lugar.';
  if (other.a === other.b) return 'Contradição: esta versão não bate com a anterior.';
  return `Contradição: esta versão não bate com a de ${nameOf(other.a === npc.id ? other.b : other.a)}.`;
}

function askSighting(run: RunState, npc: NPCData): Answer {
  if (run.isTaken(npc.id)) return hollowAnswer(npc);
  if (isClosed(run, npc)) return closedAnswer(npc);
  const sighting = run.lastNight.sightings[npc.id];
  run.trustSystem.changeTrust(npc.id, 1);
  if (!sighting) return { text: NOTHING_SEEN[npc.id] };
  run.notebook.addSighting(sighting);
  return { text: sightingText(sighting.trait), note: 'Relato anotado no Livro.' };
}

export function sightingText(trait: TraitFact): string {
  return SIGHTING_LINES[trait.kind][trait.value];
}

function askOpinion(run: RunState, npc: NPCData): Answer {
  if (run.isTaken(npc.id)) return hollowAnswer(npc);
  if (isClosed(run, npc)) return closedAnswer(npc);
  const targetId = suspectOf(run, npc);
  run.trustSystem.changeTrust(npc.id, 5);
  run.addSuspicion(targetId, 4);
  const line = run.rng.pick(OPINION_LINES);
  const relation = run.relationOf(npc.id);
  if (relation && isHostile(relation.bond) && run.bias(npc.id, targetId) > 1) {
    run.notebook.learnBond(relation.a, relation.b);
    return {
      mood: 'angry',
      text: HOSTILE_OPINION[relation.bond].replace('{nome}', nameOf(targetId)).replace('{assunto}', relation.topic),
      note: 'Há história entre os dois. Pode ser suspeita, pode ser rancor.',
    };
  }
  return {
    text: line.replace('{nome}', targetId === 'player' ? 'você' : nameOf(targetId)),
    note: 'Opinião não é prova, mas o comentário corre pela casa.',
  };
}

/** De quem esta pessoa desconfia em voz alta. */
export function suspectOf(run: RunState, npc: NPCData): string {
  const conflicts = npc.role === 'faithful'
    ? run.notebook.conflictsOf(npc.id).map((c) => (c.a === npc.id ? c.b : c.a)).filter((id) => id !== npc.id && run.isAlive(id))
    : [];
  if (conflicts.length > 0) return conflicts[0];
  const pool = run.aliveNPCs
    .filter((n) => n.id !== npc.id && !(npc.role === 'traitor' && n.role === 'traitor'))
    .map((n) => n.id);
  if (run.isPlayerTraitor() && npc.role === 'faithful' && run.playerThreat >= 10) pool.push('player');
  return run.rng.weighted(pool, (id) => (run.suspicionOf(id) + 12) * run.bias(npc.id, id));
}

/** Todos têm motivo. A resposta é a mesma para Fiéis e Traidores. */
function askMotive(run: RunState, npc: NPCData): Answer {
  if (run.isTaken(npc.id)) return hollowAnswer(npc);
  if (isClosed(run, npc)) return closedAnswer(npc);
  const grudge = run.grudgeOf(npc.id);
  run.notebook.learnMotive(npc.id);
  run.trustSystem.changeTrust(npc.id, 3);
  return { mood: 'sad', text: `"${grudge.hint}"`, note: `Motivo no Livro: ${grudge.title}. Ter motivo não é ter culpa.` };
}

/** A pergunta do capítulo, enquanto o ex estiver esperando resposta. */
export function pendingConfidence(run: RunState, npcId: string): Confidence | null {
  return run.chapter !== null && run.story?.exId === npcId && run.reply === null ? sagaBy(run.story.saga).confidences[run.chapter] : null;
}

/**
 * Mentir é cômodo: traz confiança sem custo nenhum hoje. A verdade traz o
 * mesmo e expõe o jogador. Calar não gasta ação. A conta vem no final.
 */
export function replyTo(run: RunState, npc: NPCData, reply: Reply): Answer {
  const talk = pendingConfidence(run, npc.id);
  if (!talk) return talkAboutUs(run, npc);
  run.reply = reply;
  const text = `"${talk.reactions[reply]}"`;
  if (reply === 'silence') {
    run.trustSystem.changeTrust(npc.id, -4);
    return { mood: 'sad', text, note: 'Você não respondeu. Isso não gasta ação.', free: true };
  }
  run.trustSystem.changeTrust(npc.id, 16);
  run.logEvent(reply === 'truth' ? `Você contou a verdade a ${npc.name}.` : `Você mentiu para ${npc.name}.`);
  if (reply === 'lie') return { mood: 'neutral', text, note: 'Confia mais em você, por esta noite.' };
  run.changeThreat(run.isPlayerTraitor() ? 10 : 24);
  return { mood: 'sad', text, note: run.isPlayerTraitor() ? 'Alguém pode ter ouvido. A suspeita sobre você aumentou.' : 'A casa também ouviu. Seu risco à noite aumentou.' };
}

function talkAboutUs(run: RunState, npc: NPCData): Answer {
  if (run.tie.npcId !== npc.id) return { text: `${npc.name} não entende a pergunta.`, free: true };
  if (run.isTaken(npc.id)) return hollowAnswer(npc);
  const lines = TIE_TALK[run.tie.kind];
  run.trustSystem.changeTrust(npc.id, 14);
  return { mood: 'sad', text: lines[(run.day - 1) % lines.length], note: 'Confia um pouco mais em você. O passado não diz quem mente hoje.' };
}

function confront(run: RunState, npc: NPCData): Answer {
  const conflict = run.notebook.confrontable(npc.id);
  if (!conflict) {
    return { text: `${npc.name} espera. Você ainda não tem uma contradição para apresentar.`, free: true };
  }
  run.notebook.confronted.push(`${conflict.night}:${npc.id}`);
  const otherId = conflict.a === npc.id ? conflict.b : conflict.a;
  const other = nameOf(otherId);
  const record = run.nights.find((n) => n.night === conflict.night)!;
  const claim = run.notebook.claimOf(npc.id, conflict.night)!;
  const lying = !claim.revised && record.truth[npc.id] !== claim.room;
  run.trustSystem.changeTrust(npc.id, -6);

  const holdsFirm = !lying || (npc.role === 'traitor' && run.rng.chance(run.level.nerve));
  if (holdsFirm) {
    if (npc.role === 'traitor') run.changeThreat(12);
    return {
      mood: 'angry',
      text: otherId === 'player' ? `"Você me viu? No escuro, de longe, com medo?" ${npc.name} sustenta o seu olhar.` : otherId === npc.id ? `"Você ouviu mal. Eu nunca disse isso." ${npc.name} sustenta o seu olhar.` : `"Eu sei onde estava. Se ${other} conta outra história, pergunte a ${other} por quê." ${npc.name} sustenta o seu olhar.`,
      note: otherId === 'player' ? 'Negou o que você viu com os próprios olhos.' : otherId === npc.id ? 'Negou o que você ouviu. Isso continua pesando no Conselho.' : 'Manteve a versão. Uma das duas pessoas está mentindo.',
    };
  }

  const { claim: revised, verification } = reviseStory(run.rng, record, npc, run.keepers, otherId === npc.id ? conflict.room : undefined);
  run.notebook.addClaim(revised);
  run.notebook.verifications.push(verification);
  if (npc.role === 'traitor') run.changeThreat(14);
  return {
    mood: 'nervous',
    text: `${npc.name} olha para o chão. "Está bem. Eu menti. ${secretById(verification.secretId).confession}"`,
    note: `Mudou a história. Vá verificar: ${inRoom(verification.room)}.`,
  };
}

function proposeAlliance(run: RunState, npc: NPCData): Answer {
  if (run.isTaken(npc.id)) return hollowAnswer(npc);
  if (run.trustSystem.getTrust(npc.id) < ALLIANCE_TRUST) {
    run.trustSystem.changeTrust(npc.id, -2);
    return {
      text: `"Aliança? Ainda não sei se posso confiar em você." ${npc.name} recua um passo.`,
      note: 'Conquiste mais confiança e tente de novo amanhã.',
    };
  }
  run.allies.add(npc.id);
  run.trustSystem.changeTrust(npc.id, 8);
  if (npc.role === 'traitor') run.changeThreat(10);
  run.logEvent(`${npc.name} aceitou uma aliança com você.`);
  return {
    mood: 'smile',
    text: `"Combinado. Hoje eu voto com você." ${npc.name} aperta a sua mão.`,
    note: `${g(npc, 'Aliado', 'Aliada')}. Se for Fiel, seguirá seu voto. Se não for...`,
  };
}

function isClosed(run: RunState, npc: NPCData): boolean {
  return run.trustSystem.getTrust(npc.id) < CLOSED_TRUST;
}

/** Quem a casa tomou responde como um eco. */
function hollowAnswer(npc: NPCData): Answer {
  return {
    text: `"A noite está agradável." ${npc.name} sorri para um ponto atrás de você. "A noite está agradável."`,
    note: `A casa ficou com ${npc.name}. Só lhe resta dizer onde estava.`, free: true,
  };
}

function closedAnswer(npc: NPCData): Answer {
  return { mood: 'angry', text: `"Com você eu só falo o necessário." ${npc.name} vira o rosto.`, note: 'Confiança baixa demais.', free: true };
}

/** Examina o cômodo citado numa história alterada. */
export function verifyStory(run: RunState, verificationId: string): string {
  const verification = run.notebook.verifications.find((v) => v.id === verificationId);
  if (!verification) return '';
  verification.done = true;
  const secret = secretById(verification.secretId);
  const name = nameOf(verification.npcId);
  run.logEvent(
    verification.holds
      ? `A segunda versão de ${name} foi confirmada ${inRoom(verification.room)}.`
      : `A segunda versão de ${name} também era mentira.`,
  );
  return verification.holds ? secret.found : `${secret.missing} ${name} mentiu duas vezes.`;
}
