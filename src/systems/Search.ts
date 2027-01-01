import { Rng } from '../core/rng';
import { DIARY, HIDDEN, KEEPSAKES, OBSERVATIONS, OPEN_SIGNS } from '../data/evidence';
import { joinNames, nameOf } from '../data/npcs';
import { inRoom } from '../data/rooms';
import { OPEN_AIR } from '../data/traces';
import { TRAIT_KINDS, TraitKind } from '../data/traits';
import { Happened, Moment, MOMENTS, REBUILT, SUMMARY } from '../data/scenes';
import { tracksTo } from './Lamp';
import { partnerIn } from '../data/relations';
import { RESEWN } from '../data/plans';
import { scapegoatOf } from './Plans';
import { fresh } from './Lines';
import { Clue } from '../data/clues';
import { lastNote } from './Errands';
import { remember } from './Memory';
import { RunState } from './RunState';

// --- Cena do crime, de perto ---

export interface Find {
  kind: TraitKind;
  value: string;
  text: string;
}

/** Três coisas para olhar; só dá tempo de uma por dia. */
export function sceneFinds(run: RunState): Find[] {
  const rng = new Rng(run.seed ^ (run.day * 0x2f6e2b1) ^ 0x77);
  const culprit = run.traits[run.lastNight.culpritId];
  const open = OPEN_AIR.has(run.lastNight.crimeRoom) && run.lastNight.crimeRoom !== 'stable';
  const signs = (kind: TraitKind) => ((open && OPEN_SIGNS[kind]) || OBSERVATIONS[kind].signs)[culprit[kind]];
  return rng.shuffle(TRAIT_KINDS).slice(0, 3).map((kind) => ({ kind, value: culprit[kind], text: rng.pick(signs(kind)) }));
}

export function canExamine(run: RunState): boolean {
  return !run.isPlayerTraitor() && !run.notebook.examined.includes(run.day);
}

/** O que se achou na cena vai direto para o Livro. */
export function examineScene(run: RunState, { kind, value }: Find): void {
  run.notebook.examined.push(run.day);
  const { night } = run.lastNight;
  const book = run.notebook;
  // O que o jogador viu na cena vale mais que um palpite antigo sobre o mesmo traço
  book.sightings = book.sightings.filter((s) => !(s.npcId === 'player' && s.deduced && s.night === night && s.trait.kind === kind));
  book.addSighting({ npcId: 'player', night, trait: { kind, value }, scene: true });
}

/** Já há algo no Livro sobre este traço, nesta noite? */
export function alreadyKnown(run: RunState, kind: TraitKind): boolean {
  const { night } = run.lastNight;
  return run.notebook.sightings.some((s) => s.npcId === 'player' && s.night === night && s.trait.kind === kind)
    || run.clueSystem.getCollected().some((c) => c.night === night && c.traits.some((t) => t.kind === kind));
}

/** Quem está na casa, conforme o que o jogador já observou: combina, não combina, ou falta conversar. */
export function whoFits(run: RunState, { kind, value }: Find): Array<{ id: string; fits: boolean | null }> {
  return run.aliveNPCs.map((n) => ({ id: n.id, fits: run.notebook.hasMet(n.id) ? run.traits[n.id][kind] === value : null }));
}

/** O que aconteceu na cena de ontem, e em que três momentos. */
export function happened(run: RunState): Happened {
  const { victimId, night } = run.lastNight;
  return victimId ? 'murder' : night === 0 ? run.crime : 'failed';
}

const named = (run: RunState, text: string) => text.replaceAll('{v}', nameOf(run.lastNight.victimId ?? ''));

export function sceneMoments(run: RunState): Moment[] {
  return MOMENTS[happened(run)].map((m) => ({ ...m, title: named(run, m.title), text: named(run, m.text) }));
}

export function hasLooked(run: RunState, i: number): boolean {
  return run.notebook.looked.includes(`${run.day}:${i}`);
}

export function isRebuilt(run: RunState): boolean {
  return [0, 1, 2].every((i) => hasLooked(run, i));
}

/** Como a noite foi, em duas frases, e se ainda há marcas a seguir. */
export function sceneSummary(run: RunState): string {
  return `${named(run, SUMMARY[happened(run)])} ${tracksTo(run) ? REBUILT.trail : REBUILT.none}`;
}

/** Olhar não gasta ação. Vistos os três momentos, a noite inteira vai para o Livro. */
export function lookAt(run: RunState, i: number): boolean {
  if (hasLooked(run, i)) return false;
  run.notebook.looked.push(`${run.day}:${i}`);
  if (!isRebuilt(run)) return false;
  run.notebook.notes.push({ day: run.day, title: REBUILT.title, text: `${inRoom(run.lastNight.crimeRoom).replace(/^n/, 'N')}. ${sceneSummary(run)}` });
  return true;
}

// --- Malas ---

export function searched(run: RunState, npcId: string): boolean {
  return run.notebook.searched.includes(`${run.day}:${npcId}`);
}

/**
 * Abre a mala de alguém. Quem mentiu sobre a noite às vezes esconde algo, seja
 * por culpa ou por vergonha. A de quem morreu guarda o que não deu tempo de contar.
 */
export function searchLuggage(run: RunState, npcId: string, noticed: boolean): { text: string; note: string } {
  const book = run.notebook;
  const rng = new Rng(run.seed ^ (run.day * 7919) ^ (run.roster.findIndex((n) => n.id === npcId) * 104729));
  book.searched.push(`${run.day}:${npcId}`);
  const { night, truth, claims } = run.lastNight;
  const caught = noticed && run.isAlive(npcId);
  if (caught) {
    run.trustSystem.changeTrust(npcId, -10);
    remember(run, npcId, 'searched');
  }
  const after = caught ? ` ${nameOf(npcId)} vai saber que foi você.` : '';

  if (!run.isAlive(npcId)) {
    const last = lastNote(run, npcId);
    if (last) return last;
    const seen = rng.shuffle(run.aliveNPCs).find((n) => truth[n.id] && truth[n.id] !== claims[n.id]?.room) ?? rng.pick(run.aliveNPCs);
    // Só a vítima desta noite pôde escrever sobre ela
    if (run.lastNight.victimId === npcId && truth[seen.id] && !book.testimonies.some((t) => t.by === npcId && t.night === night)) {
      book.testimonies.push({ by: npcId, night, about: seen.id, room: truth[seen.id] });
      return { text: fresh('diário', DIARY).replace('{nome}', seen.name).replace('{onde}', inRoom(truth[seen.id])), note: 'Quem escreveu não tem mais motivo para mentir. Está no Livro.' };
    }
    return { text: KEEPSAKES[npcId], note: 'Ninguém veio buscar.' };
  }
  // Alguém entrou aqui antes: o objeto é igual aos outros, a costura do forro, não
  if (scapegoatOf(run) === npcId && run.day > 1 && !book.hidden.some((h) => h.npcId === npcId)) {
    const item = rng.pick(HIDDEN);
    book.hidden.push({ npcId, item });
    return { text: `No fundo, debaixo do forro: ${item}. ${RESEWN}`, note: `Alguém escondeu isto. Mas quem?${after}` };
  }
  const lied = claims[npcId] && truth[npcId] !== claims[npcId].room;
  if (lied && rng.chance(0.6) && !book.hidden.some((h) => h.npcId === npcId)) {
    const item = rng.pick(HIDDEN);
    book.hidden.push({ npcId, item });
    return { text: `No fundo, debaixo do forro: ${item}.`, note: `Alguém escondeu isto. Culpa ou vergonha?${after}` };
  }
  const grudge = run.grudgeOf(npcId);
  if (!book.motives.includes(npcId)) {
    book.learnMotive(npcId);
    return { text: `Uma carta amassada e alisada muitas vezes. ${grudge.hint}`, note: `Motivo no Livro: ${grudge.title}.${after}` };
  }
  const relation = run.relationOf(npcId);
  if (relation && book.learnBond(relation.a, relation.b)) {
    return { text: `Um retrato pequeno de ${nameOf(partnerIn(relation, npcId))}. Atrás, a lápis: "${relation.topic}".`, note: `Laço no Livro.${after}` };
  }
  return { text: KEEPSAKES[npcId], note: `Nada escondido.${after}` };
}

/** O Traidor deixa algo na mala de outra pessoa. Uma vez por dia. */
export function plantIn(run: RunState, npcId: string, noticed: boolean): { text: string; note: string } {
  const item = new Rng(run.seed ^ run.day ^ npcId.length).pick(HIDDEN);
  run.notebook.searched.push(`${run.day}:${npcId}`, `${run.day}:plantado`);
  run.notebook.hidden.push({ npcId, item });
  run.addSuspicion(npcId, 12);
  if (noticed) run.changeThreat(9);
  return { text: `Você deixa no forro da mala ${item}.`, note: noticed ? 'Alguém no cômodo viu você se levantar.' : `Agora há algo contra ${nameOf(npcId)} para mostrar no Conselho.` };
}

export function canPlant(run: RunState): boolean {
  return run.isPlayerTraitor() && !run.notebook.searched.includes(`${run.day}:plantado`);
}

/** Uma cama para cada um: quatro no Corredor, quatro na Ala dos Criados. */
export function bedOf(run: RunState, npcId: string): { room: string; x: number; y: number } {
  const beds = [
    ...[28, 78, 210, 260].map((x) => ({ room: 'corridor', x, y: 196 })), ...[66, 108, 218, 262].map((x) => ({ room: 'servants', x, y: 188 })),
  ];
  const order = new Rng(run.seed ^ 0x3bed).shuffle(run.roster.map((n) => n.id));
  return beds[order.indexOf(npcId) % beds.length];
}

// --- Lugares e objetos ---

/** Lido no cômodo: quanta gente esteve lá. Compara na hora com quem diz ter estado. */
export function readPlace(run: RunState, clue: Clue): string {
  run.notebook.places.push({ night: clue.night, room: clue.room, count: clue.count! });
  return placeCheck(run, clue);
}

export function placeCheck(run: RunState, clue: Clue): string {
  const there = run.notebook.claimants(clue.night, clue.room);
  if (there.length === 0) return 'Ninguém disse ter estado aqui. Por enquanto.';
  const who = `${there.length === 1 ? 'Diz' : 'Dizem'} ter estado aqui: ${joinNames(there)}.`;
  return there.length > clue.count! ? `${who} A conta não fecha.` : who;
}

/** Quem pode ser o dono: todos os que passaram aquela noite na casa. */
export function possibleOwners(run: RunState, clue: Clue): string[] {
  const { truth } = run.nights.find((n) => n.night === clue.night)!;
  return run.roster.filter((n) => truth[n.id]).map((n) => n.id);
}

/** O palpite é do jogador. O jogo compara com o álibi, mas não diz se o dono está certo. */
export function giveOwner(run: RunState, clue: Clue, npcId: string | null): string {
  clue.guess = npcId;
  run.notebook.belongings = run.notebook.belongings.filter((o) => o.night !== clue.night || o.room !== clue.room);
  if (!npcId) return 'Guardado sem dono. Dá para decidir depois, no Livro.';
  run.notebook.belongings.push({ night: clue.night, room: clue.room, npcId, item: clue.description });
  return ownerCheck(run, clue);
}

export function ownerCheck(run: RunState, clue: Clue): string {
  if (!clue.guess) return 'Você ainda não decidiu de quem é.';
  const claim = run.notebook.claimOf(clue.guess, clue.night);
  const mine = `Para você, é de ${nameOf(clue.guess)}.`;
  if (!claim) return `${mine} Falta saber onde essa pessoa diz que estava.`;
  return claim.room === clue.room ? `${mine} Bate com o álibi.` : `${mine} O álibi diz outra coisa: ${inRoom(claim.room)}.`;
}
