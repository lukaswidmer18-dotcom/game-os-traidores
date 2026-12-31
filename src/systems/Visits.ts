import { Rng } from '../core/rng';
import { SIGHTING_LINES } from '../data/dialogues';
import { joinNames, nameOf, NPCData } from '../data/npcs';
import { inRoom, NIGHT_ROOMS } from '../data/rooms';
import { SECRETS } from '../data/secrets';
import { TRAIT_KINDS, TRAIT_LABEL, TRAIT_VALUES, TraitFact } from '../data/traits';
import {
  CORNERED, DEFENSE, DEFENSE_AGAIN, DOUBTED, MOTIVE, OPENERS, REPORT, REPORT_AGAIN, REPORT_DETAIL, RETOLD_FINE, SUSPECT_YOU, THANKED,
  VisitCause, WHISPER_AGAIN, WRONGLY_CORNERED,
} from '../data/visits';
import { Claim, Conflict, Sighting, Testimony } from './CaseFile';
import { Answer, CLOSED_TRUST, pendingConfidence } from './InterrogationSystem';
import { DEBT_VISIT } from '../data/memories';
import { takeReport } from './Errands';
import { feels, remember } from './Memory';
import { falseFriendOf, isSilenced, scapegoatOf } from './Plans';
import { RunState } from './RunState';

/**
 * Gente que procura o jogador. Vem por um motivo que o jogador viu acontecer,
 * e pode se defender, entregar algo verdadeiro ou plantar uma mentira.
 *
 * Apertar faz a pessoa contar de novo. Quem mente costuma trocar um detalhe,
 * mas o jogo não avisa: cabe ao jogador notar e apontar. Um inocente nervoso
 * também tropeça de vez em quando, então nem isso é prova.
 */
export type VisitKind = 'defense' | 'report' | 'whisper' | 'motive' | 'suspect' | 'relay';

export interface Visit {
  npcId: string;
  kind: VisitKind;
  cause: VisitCause;
  text: string;
  /** A história contada de novo, se o jogador apertar. */
  again?: string;
  /** A segunda versão não bate com a primeira (ou com quem ela descreve). */
  flawed?: boolean;
  claim?: Claim;
  testimony?: Testimony;
  sighting?: Sighting;
  /** Recado de uma tarefa: o dia em que foi pedida. */
  errand?: number;
  /** O que outra pessoa disse, contado por quem foi perguntar. */
  relay?: Claim;
  /** Pista que, para quem a estudou, foi posta ali. */
  doubts?: string;
  /** Veio pagar um favor. */
  debt?: boolean;
  /** Cômodo citado por engano ao se defender. */
  slip?: string;
  /** Traço citado ao contar de novo. */
  detail?: TraitFact;
}

/** O que aconteceu no dia até agora. */
export interface DaySoFar {
  /** Quantas pessoas já procuraram o jogador hoje. */
  made: number;
  visitors: string[];
  clash?: Conflict;
  clue?: boolean;
  /** Última pessoa com quem se falou: não volta em seguida. */
  last?: string;
}

export type ReplyId = 'thank' | 'press' | 'doubt' | 'accept' | 'point' | 'why' | 'sleep' | 'blame' | 'ask';

export const VISITS_PER_DAY = 2;
/** Inocente que se atrapalha ao repetir. */
const STUMBLE = 0.13;

const upper = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
const lower = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

/** Depois de quantas ações alguém vem. */
export function visitDue(run: RunState, made: number, actionsUsed: number): boolean {
  if (made >= VISITS_PER_DAY) return false;
  return actionsUsed >= (made === 0 ? (run.day === 1 ? 2 : 1) : run.actionsPerDay - 2);
}

export function drawVisit(run: RunState, day: DaySoFar): Visit | null {
  // Sorteio próprio: o caso é o mesmo, com ou sem visitas
  const rng = new Rng(run.seed ^ (run.day * 0x2545f491) ^ ((day.made + 1) * 0x6a09e667));
  // A segunda visita do dia nem sempre vem
  if (day.made > 0 && !rng.chance(0.35)) return null;
  const free = rng.shuffle(run.aliveNPCs.filter((n) =>
    !run.isTaken(n.id) && !day.visitors.includes(n.id) && n.id !== day.last && !pendingConfidence(run, n.id)
    && !(run.isPlayerTraitor() && n.role === 'traitor')));
  const talkers = free.filter((n) => run.trustSystem.getTrust(n.id) >= CLOSED_TRUST);

  const ballots = run.notebook.councils[run.notebook.councils.length - 1]?.ballots ?? [];
  if (day.made === 0 && run.day > 1 && rng.chance(0.6)) {
    const spared = free.find((n) => ballots.some((b) => b.targetId === n.id));
    const visit = spared && defense(run, rng, spared, 'council');
    if (visit) return visit;
  }
  // O falso amigo vem antes de todos, com alguma coisa contra outra pessoa
  const friend = talkers.find((n) => n.id === falseFriendOf(run));
  if (friend && day.made === 0 && rng.chance(0.75)) {
    const visit = report(run, rng, friend, 'quiet') ?? whisper(run, rng, friend, 'quiet');
    if (visit) return visit;
  }
  // Quem deve um favor vem pagar com o que sabe. Um Traidor também sabe parecer grato
  const debtor = !run.isPlayerTraitor() && talkers.find((n) => feels(run, n.id) === 'grateful' && !run.memories[n.id].paid);
  if (debtor) {
    const visit = whisper(run, rng, debtor, 'quiet') ?? report(run, rng, debtor, 'quiet');
    if (visit) {
      const opening = OPENERS.quiet.find((line) => visit.text.startsWith(line)) ?? '';
      return { ...visit, debt: true, text: `${rng.pick(DEBT_VISIT)}${visit.text.slice(opening.length)}` };
    }
  }
  if (day.clash) {
    const { a, b } = day.clash;
    const party = free.find((n) => n.id === a || n.id === b);
    const visit = party && a !== b && defense(run, rng, party, 'clash', nameOf(party.id === a ? b : a));
    if (visit) return visit;
  }

  const cause: VisitCause = day.clue ? 'clue' : run.lastNightVictim && rng.chance(0.6) ? 'grief' : 'quiet';
  const order: VisitKind[] = run.isPlayerTraitor() ? (rng.chance(0.6) ? ['suspect'] : ['defense', 'suspect'])
    : cause === 'quiet' ? rng.shuffle<VisitKind>(['report', 'whisper', 'motive', 'defense']) : rng.shuffle<VisitKind>(['report', 'whisper']);
  for (const kind of [...order, 'report', 'motive'] as VisitKind[]) {
    for (const npc of talkers) {
      const visit = kind === 'defense' ? defense(run, rng, npc, 'quiet')
        : kind === 'report' ? report(run, rng, npc, cause)
          : kind === 'whisper' ? whisper(run, rng, npc, cause)
            : kind === 'motive' ? motive(run, npc)
              : suspect(rng, npc);
      if (visit) return visit;
    }
  }
  return null;
}

function opener(run: RunState, rng: Rng, cause: VisitCause, other = ''): string {
  return rng.pick(OPENERS[cause]).replace('{outro}', other).replace('{vitima}', run.lastNightVictim?.name ?? '');
}

/** Quem mente erra mais quanto menor o sangue-frio da dificuldade. */
function falters(run: RunState, rng: Rng, lying: boolean): boolean {
  return rng.chance(lying ? 1 - run.level.nerve : STUMBLE);
}

function defense(run: RunState, rng: Rng, npc: NPCData, cause: VisitCause, other?: string): Visit | null {
  const night = run.lastNight;
  const claim = night.claims[npc.id];
  const known = run.notebook.claimOf(npc.id, night.night);
  if (!claim || known?.revised) return null;
  const lying = night.truth[npc.id] !== claim.room;
  // Aqui só tropeça quem mente: o cômodo certo ninguém esquece
  const flawed = lying && falters(run, rng, true);
  const keeper = run.keepers.some((k) => k.npcId === npc.id) && npc.role === 'faithful';
  const hideouts = SECRETS.map((s) => s.room).filter((r) => r !== claim.room && r !== night.crimeRoom);
  const slip = flawed ? (keeper ? night.truth[npc.id] : rng.pick(hideouts)) : undefined;
  const fill = (text: string, room: string) => text.replace('{onde}', inRoom(room)).replace('{Onde}', upper(inRoom(room)))
    .replace('{com}', claim.with.length > 0 ? `com ${joinNames(claim.with)}` : 'sem companhia');
  return {
    npcId: npc.id, kind: 'defense', cause, claim, slip, flawed,
    text: `${opener(run, rng, cause, other)} ${fill(rng.pick(DEFENSE), claim.room)}`,
    again: fill(rng.pick(DEFENSE_AGAIN), slip ?? claim.room),
  };
}

function report(run: RunState, rng: Rng, npc: NPCData, cause: VisitCause): Visit | null {
  const { night, truth, claims, crimeRoom } = run.lastNight;
  if (run.notebook.testimonies.some((t) => t.by === npc.id && t.night === night)) return null;
  const company = claims[npc.id]?.with ?? [];
  const others = run.aliveNPCs.filter((n) => n.id !== npc.id && truth[n.id] && truth[n.id] !== truth[npc.id] && !company.includes(n.id));
  const liar = npc.role === 'traitor' && rng.chance(0.85);
  const pool = npc.role === 'traitor' ? others.filter((n) => n.role === 'faithful') : others;
  if (pool.length === 0) return null;
  const goat = npc.role === 'traitor' ? pool.find((n) => n.id === scapegoatOf(run)) : undefined;
  const about = goat ?? rng.pick(pool);
  const elsewhere = NIGHT_ROOMS.filter((r) => r !== truth[about.id] && r !== claims[about.id].room && r !== claims[npc.id]?.room);
  const room = liar ? (rng.chance(0.35) ? crimeRoom : rng.pick(elsewhere)) : truth[about.id];

  const flawed = falters(run, rng, liar);
  const kind = rng.pick(TRAIT_KINDS);
  const real = run.traits[about.id][kind];
  const value = flawed ? rng.pick(TRAIT_VALUES[kind].filter((v) => v !== real)) : real;
  const when = night === 0 ? 'na véspera' : 'na noite passada';
  const detail = REPORT_DETAIL[kind][value];
  return {
    npcId: npc.id, kind: 'report', cause, flawed, detail: { kind, value },
    testimony: { by: npc.id, night, about: about.id, room },
    text: `${opener(run, rng, cause)} ${rng.pick(REPORT).replace('{nome}', about.name).replace('{onde}', inRoom(room)).replace('{quando}', when).replace('{Quando}', upper(when))}`,
    again: rng.pick(REPORT_AGAIN).replace('{detalhe}', detail).replace('{detalhe_min}', lower(detail)),
  };
}

function whisper(run: RunState, rng: Rng, npc: NPCData, cause: VisitCause): Visit | null {
  const sighting = run.lastNight.sightings[npc.id];
  if (!sighting || isSilenced(run, npc.id) || run.notebook.sightings.some((s) => s.npcId === npc.id && s.night === sighting.night)) return null;
  const { kind, value: first } = sighting.trait;
  const flawed = falters(run, rng, npc.role === 'traitor');
  const value = flawed ? rng.pick(TRAIT_VALUES[kind].filter((v) => v !== first)) : first;
  return {
    npcId: npc.id, kind: 'whisper', cause, sighting, flawed, detail: { kind, value },
    text: `${opener(run, rng, cause)} ${SIGHTING_LINES[kind][first].replace(/"/g, '')}`,
    again: WHISPER_AGAIN[kind][value],
  };
}

function motive(run: RunState, npc: NPCData): Visit | null {
  if (run.notebook.motives.includes(npc.id)) return null;
  return { npcId: npc.id, kind: 'motive', cause: 'quiet', text: `${MOTIVE} ${run.grudgeOf(npc.id).hint}` };
}

function suspect(rng: Rng, npc: NPCData): Visit {
  return { npcId: npc.id, kind: 'suspect', cause: 'quiet', text: rng.pick(SUSPECT_YOU) };
}

/** Ouvir já conta: o que foi dito vai para o Livro. Nunca gasta ação. */
export function hearVisit(run: RunState, visit: Visit): Answer {
  const book = run.notebook;
  if (visit.debt) run.memories[visit.npcId].paid = true;
  book.meet(visit.npcId);
  run.logEvent(visit.errand !== undefined ? `${nameOf(visit.npcId)} trouxe o recado que você pediu.` : `${nameOf(visit.npcId)} procurou você.`);
  let note = visit.errand !== undefined ? takeReport(run, visit) : undefined;
  if (visit.claim) {
    book.addClaim(visit.claim);
    note = 'Álibi anotado no Livro.';
  }
  if (visit.testimony) {
    book.testimonies.push(visit.testimony);
    const { about, room } = visit.testimony;
    const claim = book.claimOf(about, visit.testimony.night);
    note = !claim ? `Anotado no Livro. ${nameOf(about)} ainda não disse onde estava.`
      : claim.room === room ? `Confere com o que ${nameOf(about)} contou.` : `Não é o que ${nameOf(about)} contou.`;
  }
  if (visit.sighting) {
    book.addSighting(visit.sighting);
    note = 'Relato anotado no Livro.';
  }
  if (visit.kind === 'motive') {
    book.learnMotive(visit.npcId);
    note = `Motivo no Livro: ${run.grudgeOf(visit.npcId).title}.`;
  }
  return { mood: visit.kind === 'suspect' ? 'angry' : 'neutral', text: `"${visit.text}"`, note, free: true };
}

/** A quem o jogador Traidor empurra a suspeita: o já mais malvisto. */
function scapegoat(run: RunState, visitorId: string): string {
  return [...run.getAliveFaithfulNPCs()].filter((n) => n.id !== visitorId)
    .sort((a, b) => run.suspicionOf(b.id) - run.suspicionOf(a.id))[0]?.id ?? visitorId;
}

export function repliesTo(run: RunState, visit: Visit, retold: boolean): Array<{ id: ReplyId; label: string }> {
  if (retold) {
    return [
      { id: 'accept', label: 'Está bem. Era só para ter certeza.' },
      { id: 'point', label: visit.kind === 'report' ? `Isso não combina com ${nameOf(visit.testimony!.about)}.` : 'Não foi isso que você disse antes.' },
    ];
  }
  switch (visit.kind) {
    case 'suspect': return [
      { id: 'sleep', label: 'Eu dormia. Tenho o sono pesado.' },
      { id: 'blame', label: `Pergunte a ${nameOf(scapegoat(run, visit.npcId))}. Eu vi luz naquela porta.` },
      { id: 'ask', label: 'O que, exatamente, você viu?' },
    ];
    case 'motive': return [
      { id: 'thank', label: 'Fez bem em confiar em mim.' },
      { id: 'why', label: 'E quem mais nesta casa sabe disso?' },
      { id: 'doubt', label: 'Isso é um belo motivo para um crime.' },
    ];
    default: if (!visit.again) return [
      { id: 'thank', label: 'Está bem. Você fez o que pôde.' },
      { id: 'doubt', label: 'Não acredito em uma palavra.' },
    ];
    return [
      { id: 'thank', label: visit.kind === 'defense' ? 'Eu acredito em você.' : 'Fez bem em me contar.' },
      { id: 'press', label: visit.kind === 'defense' ? 'Conte de novo, desde o começo.' : 'Como pode ter certeza?' },
      { id: 'doubt', label: 'Não acredito em uma palavra.' },
    ];
  }
}

export function replyToVisit(run: RunState, visit: Visit, reply: ReplyId): Answer {
  const { npcId } = visit;
  const rng = new Rng(run.seed ^ run.day ^ (npcId.length * 0x9e37));
  const trust = (delta: number) => run.trustSystem.changeTrust(npcId, delta);
  const quote = (lines: string[]) => `"${rng.pick(lines)}"`;
  switch (reply) {
    case 'thank':
      trust(8);
      return { mood: 'smile', text: quote(THANKED), note: 'Confia um pouco mais em você.', free: true };
    case 'accept':
      trust(2);
      return { mood: 'neutral', text: quote(RETOLD_FINE), free: true };
    case 'doubt':
      trust(-14);
      run.addSuspicion(npcId, 8);
      return { mood: 'angry', text: quote(DOUBTED), note: 'Confia menos em você, e os outros ouviram.', free: true };
    case 'press': {
      trust(-5);
      const about = visit.testimony?.about;
      const looks = about && run.level.guidance ? `Lembre-se de ${nameOf(about)}: ${TRAIT_KINDS.map((k) => TRAIT_LABEL[k][run.traits[about][k]].toLowerCase()).join(', ')}.` : 'A história é a mesma?';
      return { mood: 'nervous', text: `"${visit.again}"`, note: looks, free: true };
    }
    case 'point': return pointOut(run, visit, quote);
    case 'why': return tellBond(run, npcId);
    case 'sleep': {
      const believed = run.trustSystem.getTrust(npcId) >= 45;
      run.changeThreat(believed ? -6 : 7);
      return believed ? { mood: 'neutral', text: '"Sono pesado, nesta casa. Que inveja."', note: 'Acreditou. A suspeita sobre você diminuiu.', free: true }
        : { mood: 'angry', text: '"Engraçado. Eu bati com força."', note: 'Não acreditou. A suspeita sobre você aumentou.', free: true };
    }
    case 'blame': {
      const target = scapegoat(run, npcId);
      run.addSuspicion(target, 10);
      run.changeThreat(3);
      return { mood: 'nervous', text: `"${nameOf(target)}? Eu não tinha reparado. Vou reparar."`, note: `${nameOf(target)} ficou sob suspeita. Você se expôs um pouco.`, free: true };
    }
    case 'ask': {
      const seen = run.lastNight.sightings[npcId];
      if (!seen) {
        run.changeThreat(-2);
        return { mood: 'neutral', text: '"Nada. Foi só o silêncio do outro lado da porta."', note: 'Não viu nada que aponte para você.', free: true };
      }
      run.notebook.addSighting(seen);
      run.changeThreat(4);
      return { mood: 'nervous', text: SIGHTING_LINES[seen.trait.kind][seen.trait.value], note: 'É um traço seu. Essa pessoa é um perigo.', free: true };
    }
  }
}

function pointOut(run: RunState, visit: Visit, quote: (lines: string[]) => string): Answer {
  const { npcId } = visit;
  const book = run.notebook;
  if (!visit.flawed) {
    run.trustSystem.changeTrust(npcId, -14);
    remember(run, npcId, 'cornered');
    return { mood: 'angry', text: quote(WRONGLY_CORNERED), note: 'A história era a mesma. Confia menos em você.', free: true };
  }
  run.trustSystem.changeTrust(npcId, -6);
  run.stats.contradictions++;
  if (visit.kind === 'defense') {
    book.testimonies.push({ by: npcId, night: visit.claim!.night, about: npcId, room: visit.slip! });
    return { mood: 'nervous', text: quote(CORNERED), note: 'Contradisse a própria história. Confronte agora, ou guarde para o Conselho.', free: true };
  }
  // Relato derrubado: deixa de valer contra os outros e passa a pesar sobre quem contou
  book.stumbles.push({ npcId, night: run.lastNight.night });
  if (visit.testimony) visit.testimony.struck = true;
  for (const r of book.relays) if (visit.relay && r.by === npcId && r.npcId === visit.relay.npcId && r.night === visit.relay.night) r.struck = true;
  if (visit.sighting) book.sightings = book.sightings.filter((s) => s !== visit.sighting);
  run.addSuspicion(npcId, 10);
  return { mood: 'nervous', text: quote(CORNERED), note: 'O relato caiu. Pode ser mentira, pode ser medo.', free: true };
}

function tellBond(run: RunState, npcId: string): Answer {
  const relation = run.relationOf(npcId);
  const other = relation && (relation.a === npcId ? relation.b : relation.a);
  if (!relation || !other || !run.notebook.learnBond(relation.a, relation.b)) return { mood: 'neutral', text: '"Você. E Velhart, que já não conta."', free: true };
  return { mood: 'sad', text: `"${nameOf(other)}. Entre nós não há muito segredo. Já houve mais."`, note: `Laço no Livro: ${nameOf(npcId)} e ${nameOf(other)}.`, free: true };
}
