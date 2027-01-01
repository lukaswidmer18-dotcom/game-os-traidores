import { g, joinNames, nameOf, NPCData } from '../data/npcs';
import { ALIBI_LINES, GREETINGS, NOTHING_SEEN, OPINION_LINES, SIGHTING_LINES } from '../data/dialogues';
import { Rng } from '../core/rng';
import { MORNING_AFTER, SIGHTING_MORE, SUSPECT_PLAYER, VOICES } from '../data/voices';
import { fill, fresh } from './Lines';
import { sagaBy } from '../data/sagas';
import { Confidence, Reply } from '../data/confidences';
import { HOSTILE_OPINION, isHostile, TIE_TALK } from '../data/relations';
import { inRoom } from '../data/rooms';
import { askPassage } from './Line';
import type { Mood } from '../assets/portraits';
import { TraitFact } from '../data/traits';
import { Claim, reviseStory, secretById } from './CaseFile';
import { callOut, foundOut } from './Errands';
import { isSilenced, scapegoatOf, silencedAnswer } from './Plans';
import { HOUSE } from './Notebook';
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

const bare = (quoted: string): string => quoted.replace(/^"|"$/g, '');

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
    case 'alliance': return run.allies.has(npc.id) && foundOut(run, npc.id) ? callOut(run, npc.id) : proposeAlliance(run, npc);
    case 'motive': return askMotive(run, npc);
    case 'us': return talkAboutUs(run, npc);
  }
}

function askAlibi(run: RunState, npc: NPCData): Answer {
  const claim = run.lastNight.claims[npc.id];
  const before = run.notebook.conflictsOf(npc.id).length;
  run.notebook.addClaim(claim);
  run.trustSystem.changeTrust(npc.id, 2);
  const company = claim.with.length > 0;
  const [alone, together] = ALIBI_LINES[npc.id];
  const line = company ? fresh(`${npc.id}:junto`, [bare(together), ...VOICES[npc.id].together]) : fresh(`${npc.id}:só`, [bare(alone), ...VOICES[npc.id].alone]);
  const text = `"${fill(line, { onde: inRoom(claim.room), com: joinNames(claim.with) })}"`;
  const relay = run.notebook.relays.find((r) => r.npcId === npc.id && r.night === claim.night && !r.struck);
  const told = relay && (relay.room === claim.room ? `É o que ${nameOf(relay.by)} contou.` : `Não foi isso que ${nameOf(relay.by)} contou a você.`);
  const passed = askPassage(run, npc.id);
  return { text: passed ? `${text.slice(0, -1)} ${passed.text}"` : text, note: [conflictNote(run, npc, before) ?? passed?.note, told].filter(Boolean).join(' ') || undefined };
}

/** Avisa quando a nova informação colide com algo já anotado. */
export function conflictNote(run: RunState, npc: NPCData, before: number): string | undefined {
  const conflicts = run.notebook.conflictsOf(npc.id);
  if (conflicts.length <= before) return undefined;
  run.stats.contradictions += conflicts.length - before;
  const other = conflicts[conflicts.length - 1];
  if (other.b === 'player') return other.chalk ? 'Contradição: o giz levou a outro cômodo.' : 'Contradição: você viu essa pessoa em outro lugar.';
  if (other.line) return `Contradição: ninguém passou por ${nameOf(other.b)} naquela noite. Essa história não cabe no trem.`;
  if (other.a === other.b) return 'Contradição: esta versão não bate com a anterior.';
  return `Contradição: esta versão não bate com a de ${nameOf(other.a === npc.id ? other.b : other.a)}.`;
}

function askSighting(run: RunState, npc: NPCData): Answer {
  if (run.isTaken(npc.id)) return hollowAnswer(npc);
  if (isClosed(run, npc)) return closedAnswer(npc);
  if (isSilenced(run, npc.id)) return { mood: 'nervous', ...silencedAnswer(run, npc.id), free: true };
  const sighting = run.lastNight.sightings[npc.id];
  run.trustSystem.changeTrust(npc.id, 1);
  if (!sighting) return { text: `"${fresh(`${npc.id}:nada`, [bare(NOTHING_SEEN[npc.id]), ...VOICES[npc.id].nothing])}"` };
  run.notebook.addSighting(sighting);
  return { text: sightingText(sighting.trait), note: 'Relato anotado no Livro.' };
}

/** O mesmo relato, contado de vários jeitos. */
export function sightingText(trait: TraitFact): string {
  const { kind, value } = trait;
  const v = kind === 'hand' ? (value === 'destra' ? 'direita' : 'esquerda') : value;
  const more = SIGHTING_MORE[kind].map((line) => fill(line, { v, V: v.charAt(0).toUpperCase() + v.slice(1), b: v === 'direita' ? 'direito' : 'esquerdo' }));
  return `"${fresh(`relato:${kind}`, [bare(SIGHTING_LINES[kind][value]), ...more])}"`;
}

function askOpinion(run: RunState, npc: NPCData): Answer {
  if (run.isTaken(npc.id)) return hollowAnswer(npc);
  if (isClosed(run, npc)) return closedAnswer(npc);
  const targetId = suspectOf(run, npc);
  run.trustSystem.changeTrust(npc.id, 5);
  run.addSuspicion(targetId, 4);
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
    text: targetId === 'player' ? `"${fresh('suspeita:você', SUSPECT_PLAYER)}"`
      : `"${fill(fresh(`${npc.id}:suspeita`, [...VOICES[npc.id].suspect, bare(OPINION_LINES[npc.id.length % OPINION_LINES.length])]), { nome: nameOf(targetId) })}"`,
    note: 'Opinião não é prova, mas o comentário corre pela casa.',
  };
}

/** De quem esta pessoa desconfia em voz alta. */
export function suspectOf(run: RunState, npc: NPCData): string {
  const conflicts = npc.role === 'faithful'
    ? run.notebook.conflictsOf(npc.id).map((c) => (c.a === npc.id ? c.b : c.a)).filter((id) => id !== npc.id && run.isAlive(id))
    : [];
  if (conflicts.length > 0) return conflicts[0];
  // Os dois empurram o mesmo nome, dia após dia
  const goat = npc.role === 'traitor' ? scapegoatOf(run) : null;
  if (goat && run.isAlive(goat) && run.rng.chance(0.75)) return goat;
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
      text: otherId === HOUSE ? `"${fresh('firme:casa', ['Poeira não fala. Quem fala por ela é você.', 'E se eu tiver limpado? E se eu tiver perdido isso antes?', 'Você quer me condenar por causa de um cômodo?'])}" ${npc.name} sustenta o seu olhar.` : conflict.chalk ? `"Giz? Qualquer um pode ter calçado os meus sapatos." ${npc.name} sustenta o seu olhar.` : otherId === 'player' ? `"Você me viu? No escuro, de longe, com medo?" ${npc.name} sustenta o seu olhar.` : otherId === npc.id ? `"Você ouviu mal. Eu nunca disse isso." ${npc.name} sustenta o seu olhar.` : `"${fill(fresh(`${npc.id}:firme`, ['Eu sei onde estava. Se {outro} conta outra história, pergunte a {outro} por quê.', ...VOICES[npc.id].firm]), { outro: other })}" ${npc.name} sustenta o seu olhar.`,
      note: otherId === HOUSE ? 'Negou o que o cômodo mostra. Você pode ter lido errado, ou não.' : conflict.chalk ? 'Negou o que o giz mostrou. Isso continua pesando no Conselho.' : otherId === 'player' ? 'Negou o que você viu com os próprios olhos.' : otherId === npc.id ? 'Negou o que você ouviu. Isso continua pesando no Conselho.' : 'Manteve a versão. Uma das duas pessoas está mentindo.',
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
      text: `"${fresh(`${npc.id}:recusa`, VOICES[npc.id].allyNo)}" ${npc.name} recua um passo.`,
      note: 'Conquiste mais confiança e tente de novo amanhã.',
    };
  }
  run.allies.add(npc.id);
  run.trustSystem.changeTrust(npc.id, 8);
  if (npc.role === 'traitor') run.changeThreat(10);
  run.logEvent(`${npc.name} aceitou uma aliança com você.`);
  return {
    mood: 'smile',
    text: `"${fresh(`${npc.id}:aliança`, VOICES[npc.id].allyYes)}" ${npc.name} aperta a sua mão.`,
    note: `${g(npc, 'Aliado', 'Aliada')}. Agora aceita uma tarefa por dia. Se for Fiel, dirá a verdade.`,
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
  return { mood: 'angry', text: `"${fresh(`${npc.id}:fechado`, VOICES[npc.id].closed)}" ${npc.name} vira o rosto.`, note: 'Confiança baixa demais.', free: true };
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

/** Primeira frase de uma conversa comum. O que a mesa e a noite decidiram também é assunto. */
export function greet(run: RunState, npc: NPCData, met: boolean): string {
  const voice = VOICES[npc.id];
  if (met) return fresh(`${npc.id}:volta`, voice.again);
  const news = run.day > 1 && new Rng(run.seed ^ (run.day * 7919) ^ (npc.voice * 31)).chance(0.4) ? morningAfter(run) : null;
  if (news) return news;
  if (run.day === 1) return fresh(`${npc.id}:chegada`, [GREETINGS[npc.id][0], ...voice.arrival]);
  return fresh(`${npc.id}:dia${run.day}`, [GREETINGS[npc.id][run.day - 1], ...voice.later]);
}

function morningAfter(run: RunState): string | null {
  const last = run.notebook.councils.find((c) => c.day === run.day - 1);
  if (!last) return null;
  if (last.silent) return fresh('manhã:silêncio', MORNING_AFTER.silent);
  if (!run.lastNight.victimId) return fresh('manhã:calma', MORNING_AFTER.quiet);
  const right = run.npc(last.eliminatedId)?.role === 'traitor';
  // Com o jogador Traidor, "acertar" foi perder o cúmplice: a mesa fala disso do mesmo jeito
  return fill(right ? fresh('manhã:acerto', MORNING_AFTER.right) : fresh('manhã:erro', MORNING_AFTER.wrong), { nome: nameOf(last.eliminatedId) });
}
