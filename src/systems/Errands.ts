import { Rng } from '../core/rng';
import {
  ASKED, ASKED_AGAIN, CALLED_OUT, ErrandKind, FOLLOWED, FOLLOWED_VICTIM, FOUND_OUT, GONE, LAST_NOTE, LOST_SIGHT, STUDIED, STUDIED_FAKE, TAKEN_ON, TAKEN_ON_NOTE,
} from '../data/errands';
import type { Clue } from '../data/clues';
import { joinNames, nameOf } from '../data/npcs';
import { inRoom, NIGHT_ROOMS } from '../data/rooms';
import { TRAIT_KINDS, TRAIT_VALUES, TraitKind } from '../data/traits';
import { REPORT_AGAIN, REPORT_DETAIL } from '../data/visits';
import type { Claim } from './CaseFile';
import type { Answer } from './InterrogationSystem';
import { fill, fresh } from './Lines';
import type { RunState } from './RunState';
import type { Visit } from './Visits';

/** Uma tarefa dada a quem fez aliança com o jogador. Uma por dia. */
export interface Errand {
  day: number;
  allyId: string;
  kind: ErrandKind;
  aboutId?: string;
  clueId?: string;
  /** Ações já gastas quando foi pedida. */
  asked: number;
  /** O recado já foi dado. */
  told?: boolean;
}

/** Quem é Fiel também se engana no escuro: um erro sozinho não prova nada. */
const HONEST_SLIP = 0.08;
const LOSES = 0.18;
/** Quanto o Traidor mente quando a verdade não o ameaça. */
const TREASON = 0.6;
const BACK_AFTER = 2;

const lower = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);
const upper = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

export function errandToday(run: RunState): Errand | undefined {
  return run.errands.find((e) => e.day === run.day);
}

/** Aliados que hoje podem receber uma tarefa. */
export function canSend(run: RunState, npcId: string): boolean {
  return !run.isPlayerTraitor() && run.allies.has(npcId) && !run.isTaken(npcId) && !errandToday(run) && !foundOut(run, npcId);
}

/** De quem, ou do quê, a tarefa pode tratar. */
export function errandTargets(run: RunState, allyId: string, kind: ErrandKind): string[] {
  const others = run.aliveNPCs.filter((n) => n.id !== allyId && !run.isTaken(n.id)).map((n) => n.id);
  if (kind === 'follow') return others;
  if (kind === 'ask') return others.filter((id) => run.lastNight.claims[id] && !run.notebook.claimOf(id, run.lastNight.night));
  const done = new Set(run.errands.map((e) => e.clueId));
  return run.clueSystem.getCollected().filter((c) => c.traits.length === 1 && !c.trap && !c.wash && !done.has(c.id)).slice(-3).reverse().map((c) => c.id);
}

export function sendAlly(run: RunState, allyId: string, kind: ErrandKind, target: string, actionsUsed: number): Answer {
  const about = kind === 'study' ? { clueId: target } : { aboutId: target };
  run.errands.push({ day: run.day, allyId, kind, asked: actionsUsed, ...about });
  run.logEvent(kind === 'study' ? `${nameOf(allyId)} ficou com uma pista para estudar.` : kind === 'ask' ? `Você pediu a ${nameOf(allyId)} que falasse com ${nameOf(target)}.` : `Você pediu a ${nameOf(allyId)} que seguisse ${nameOf(target)}.`);
  return { mood: 'neutral', text: `"${fill(fresh(`tarefa:${kind}`, TAKEN_ON[kind]), { nome: kind === 'study' ? '' : nameOf(target) })}"`, note: TAKEN_ON_NOTE[kind], free: true };
}

/** A tarefa cujo recado já pode ser dado. */
export function errandDue(run: RunState, actionsUsed: number): Errand | undefined {
  // Partidas salvas antes da 0.38 podem ter uma noite pulada, sem registro: não há o que contar dela
  const known = (e: Errand) => e.kind === 'study' || run.nights.some((n) => n.night === (e.kind === 'ask' ? e.day - 1 : e.day));
  return run.errands.find((e) => !e.told && known(e) && run.isAlive(e.allyId) && !run.isTaken(e.allyId)
    && (e.day < run.day || (e.kind === 'ask' && actionsUsed >= e.asked + BACK_AFTER)));
}

/** Morreu com um recado por dar. */
export function unspoken(run: RunState, npcId: string): Errand | undefined {
  return run.errands.find((e) => !e.told && e.allyId === npcId && e.kind !== 'ask' && run.nights.some((n) => n.night === e.day && n.victimId === npcId));
}

const own = (run: RunState, e: Errand): Rng => new Rng(run.seed ^ (e.day * 0x3c6ef35f) ^ ((run.roster.findIndex((n) => n.id === e.allyId) + 1) * 0x1b873593));

/**
 * O recado. O Fiel conta o que viu, e às vezes se engana; o Traidor protege o
 * cúmplice e a si mesmo, e empurra os outros. Sorteio próprio: o caso é o mesmo.
 */
export function errandReport(run: RunState, errand: Errand): Visit {
  const rng = own(run, errand);
  const base = { npcId: errand.allyId, cause: 'quiet' as const, errand: errand.day };
  const traitor = run.npc(errand.allyId)?.role === 'traitor';
  const slips = rng.chance(HONEST_SLIP);
  const cracks = (lying: boolean) => rng.chance(lying ? 1 - run.level.nerve : 0.1);
  if (errand.kind === 'study') return studied(run, errand, rng, base, traitor, slips, cracks);

  const about = errand.aboutId!;
  const name = nameOf(about);
  const covers = traitor && run.npc(about)?.role === 'traitor';
  if (errand.kind === 'ask') {
    const night = errand.day - 1;
    const claim = run.nights.find((n) => n.night === night)!.claims[about];
    const lying = traitor && !covers && rng.chance(TREASON);
    const room = lying || slips ? rng.pick(NIGHT_ROOMS.filter((r) => r !== claim.room)) : claim.room;
    const said: Claim = { npcId: about, night, room, with: room === claim.room ? claim.with : [] };
    const flawed = cracks(lying);
    const again = flawed ? rng.pick(NIGHT_ROOMS.filter((r) => r !== room)) : room;
    return {
      ...base, kind: 'relay', relay: said, flawed,
      text: fill(rng.pick(ASKED), { nome: name, onde: inRoom(room), com: said.with.length > 0 ? `com ${joinNames(said.with)}` : 'sem companhia' }),
      again: fill(rng.pick(ASKED_AGAIN), { onde: inRoom(again) }),
    };
  }

  const record = run.nights.find((n) => n.night === errand.day)!;
  const truth = record.truth[about];
  if (record.victimId === about) return { ...base, kind: 'relay', text: FOLLOWED_VICTIM.replace('{nome}', name).replace('{Onde}', upper(inRoom(truth))) };
  if (!truth) return { ...base, kind: 'relay', text: GONE.replace('{nome}', name) };
  if (rng.chance(LOSES)) return { ...base, kind: 'relay', text: rng.pick(LOST_SIGHT).replace('{nome}', name) };
  const elsewhere = NIGHT_ROOMS.filter((r) => r !== truth && r !== record.claims[about]?.room);
  const lying = traitor && (covers || rng.chance(TREASON));
  const room = lying ? (covers ? record.claims[about].room : rng.chance(0.4) ? record.crimeRoom : rng.pick(elsewhere)) : slips ? rng.pick(elsewhere) : truth;
  const flawed = cracks(lying);
  const kind = rng.pick(TRAIT_KINDS);
  const real = run.traits[about][kind];
  const value = flawed ? rng.pick(TRAIT_VALUES[kind].filter((v) => v !== real)) : real;
  const detail = REPORT_DETAIL[kind][value];
  return {
    ...base, kind: 'report', flawed, detail: { kind, value }, testimony: { by: errand.allyId, night: errand.day, about, room, errand: true },
    text: fill(rng.pick(FOLLOWED), { nome: name, onde: inRoom(room) }),
    again: rng.pick(REPORT_AGAIN).replace('{detalhe}', detail).replace('{detalhe_min}', lower(detail)),
  };
}

function studied(run: RunState, errand: Errand, rng: Rng, base: Pick<Visit, 'npcId' | 'cause' | 'errand'>, traitor: boolean, slips: boolean, cracks: (lying: boolean) => boolean): Visit {
  const clue = run.clueSystem.all().find((c) => c.id === errand.clueId)!;
  // Verdadeira, o Traidor quer que pareça falsa; falsa, quer que pareça verdadeira
  const lying = traitor && rng.chance(0.75);
  const fake = lying ? !clue.planted && rng.chance(0.5) : clue.planted;
  if (fake) return { ...base, kind: 'relay', doubts: clue.id, text: rng.pick(STUDIED_FAKE) };
  const kind = rng.pick(TRAIT_KINDS.filter((k) => k !== clue.traits[0].kind));
  const real = run.traits[clue.ownerId][kind];
  const wrong = rng.pick(TRAIT_VALUES[kind].filter((v) => v !== real));
  const value = (lying && !clue.planted) || (slips && !traitor) ? wrong : real;
  const flawed = cracks(lying);
  const second = flawed ? rng.pick(TRAIT_VALUES[kind].filter((v) => v !== value)) : value;
  return {
    ...base, kind: 'whisper', flawed, detail: { kind, value: second }, sighting: { npcId: errand.allyId, night: clue.night, trait: { kind, value }, studied: true },
    text: `${rng.pick(STUDIED)} ${READ[kind][value]}`, again: flawed ? `Já disse. ${READ[kind][second]}` : READ_AGAIN[kind][value],
  };
}

const READ: Record<TraitKind, Record<string, string>> = {
  hair: { escuro: 'Um fio de cabelo escuro, preso na dobra.', castanho: 'Um fio de cabelo castanho, preso na dobra.', grisalho: 'Um fio de cabelo grisalho, preso na dobra.' },
  shoes: { botas: 'Uma risca de graxa grossa, dessas de bota.', sapatos: 'Uma risca de verniz, desses de sapato fino.' },
  hand: { destra: 'A marca do polegar é da mão direita.', canhota: 'A marca do polegar é da mão esquerda.' },
  scent: { tabaco: 'Perto do nariz, ainda cheira a tabaco.', lavanda: 'Perto do nariz, ainda cheira a lavanda.', canela: 'Perto do nariz, ainda cheira a canela.' },
};
const READ_AGAIN = Object.fromEntries(TRAIT_KINDS.map((k) => [k, Object.fromEntries(TRAIT_VALUES[k].map((v) => [v, `Tenho certeza. ${READ[k][v]}`]))])) as typeof READ;

/** Ouvido o recado: o que ele vale no Livro. */
export function takeReport(run: RunState, visit: Visit): string | undefined {
  const errand = run.errands.find((e) => e.day === visit.errand);
  if (errand) errand.told = true;
  if (visit.doubts) {
    const clue = run.clueSystem.all().find((c) => c.id === visit.doubts);
    if (clue) clue.doubtedBy = visit.npcId;
    return 'Anotado no Livro. Releia a pista e decida se concorda.';
  }
  if (!visit.relay) return visit.testimony || visit.sighting ? undefined : 'Nada para anotar.';
  run.notebook.relays.push({ ...visit.relay, by: visit.npcId });
  const claim = run.notebook.claimOf(visit.relay.npcId, visit.relay.night);
  return claim && claim.room !== visit.relay.room ? `Não é o que ${nameOf(visit.relay.npcId)} disse a você.` : `No Livro, segundo ${nameOf(visit.npcId)}.`;
}

/** O que desmente um recado: os olhos do jogador, o giz, a farinha, ou a própria pessoa. */
export function foundOut(run: RunState, allyId: string): string | null {
  const book = run.notebook;
  const seen = book.testimonies.find((t) => t.by === allyId && t.errand && !t.struck
    && book.testimonies.some((mine) => mine.by === 'player' && mine.about === t.about && mine.night === t.night && mine.room !== t.room));
  if (seen) return FOUND_OUT.follow.replace('{nome}', nameOf(seen.about));
  const relay = book.relays.find((r) => {
    const claim = r.by === allyId && !r.struck ? book.claimOf(r.npcId, r.night) : undefined;
    return claim && !claim.revised && claim.room !== r.room;
  });
  if (relay) return FOUND_OUT.ask.replace('{nome}', nameOf(relay.npcId));
  const read = book.sightings.find((s) => s.npcId === allyId && s.studied && sure(run, s.night, s.trait.kind, s.trait.value));
  return read ? FOUND_OUT.study : null;
}

/** O jogador já tem certeza de outro valor para este traço? */
function sure(run: RunState, night: number, kind: TraitKind, value: string): boolean {
  const eyes = run.notebook.sightings.some((s) => s.npcId === 'player' && !s.deduced && s.night === night && s.trait.kind === kind && s.trait.value !== value);
  return eyes || run.clueSystem.getCollected().some((c: Clue) => c.trap === 'flour' && c.night === night && c.traits.some((f) => f.kind === kind && f.value !== value));
}

/** Cobrar desfaz a aliança e derruba os recados. A resposta é a mesma, erro ou mentira. */
export function callOut(run: RunState, npcId: string): Answer {
  const why = foundOut(run, npcId);
  const book = run.notebook;
  for (const t of book.testimonies) if (t.by === npcId && t.errand) t.struck = true;
  for (const r of book.relays) if (r.by === npcId) r.struck = true;
  book.sightings = book.sightings.filter((s) => !(s.npcId === npcId && s.studied));
  for (const c of run.clueSystem.all()) if (c.doubtedBy === npcId) c.doubtedBy = undefined;
  for (const e of run.errands) if (e.allyId === npcId) e.told = true;
  book.betrayals.push({ npcId, day: run.day, why: why ?? '' });
  run.allies.delete(npcId);
  run.addSuspicion(npcId, 10);
  run.trustSystem.changeTrust(npcId, -15);
  run.stats.contradictions++;
  run.logEvent(`Você cobrou ${nameOf(npcId)} por um recado errado. A aliança acabou.`);
  return { mood: 'nervous', text: `"${fresh('cobrança', CALLED_OUT)}" ${nameOf(npcId)} não olha para você.`, note: 'A aliança acabou. Pode ter sido engano, pode ter sido mentira. No Conselho, isso pesa.', free: true };
}

/** O bilhete no bolso de quem morreu antes de contar. */
export function lastNote(run: RunState, npcId: string): { text: string; note: string } | null {
  const errand = unspoken(run, npcId);
  if (!errand) return null;
  const visit = errandReport(run, errand);
  const note = takeReport(run, visit);
  if (visit.testimony) run.notebook.testimonies.push(visit.testimony);
  if (visit.sighting) run.notebook.addSighting(visit.sighting);
  return { text: `${LAST_NOTE} "${visit.text}"`, note: note ?? 'O último recado. Está no Livro.' };
}
