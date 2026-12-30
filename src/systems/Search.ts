import { Rng } from '../core/rng';
import { DIARY, HIDDEN, KEEPSAKES, OBSERVATIONS } from '../data/evidence';
import { nameOf } from '../data/npcs';
import { inRoom } from '../data/rooms';
import { TRAIT_KINDS, TraitKind } from '../data/traits';
import { partnerIn } from '../data/relations';
import { remember } from './Memory';
import { RunState } from './RunState';

// --- Cena do crime, de perto ---

export interface Find {
  kind: TraitKind;
  text: string;
}

/** Três coisas para olhar; só dá tempo de uma por dia. */
export function sceneFinds(run: RunState): Find[] {
  const rng = new Rng(run.seed ^ (run.day * 0x2f6e2b1) ^ 0x77);
  const culprit = run.traits[run.lastNight.culpritId];
  return rng.shuffle(TRAIT_KINDS).slice(0, 3).map((kind) => ({ kind, text: rng.pick(OBSERVATIONS[kind].signs[culprit[kind]]) }));
}

export function canExamine(run: RunState): boolean {
  return !run.isPlayerTraitor() && !run.notebook.examined.includes(run.day);
}

/** A conclusão é do jogador, certa ou errada, e o jogo não a corrige. */
export function conclude(run: RunState, kind: TraitKind, value: string): string {
  run.notebook.examined.push(run.day);
  run.notebook.addSighting({ npcId: 'player', night: run.lastNight.night, trait: { kind, value }, deduced: true });
  return 'Anotado no Livro como conclusão sua. Se você leu errado, o erro também está lá.';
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
    const seen = rng.shuffle(run.aliveNPCs).find((n) => truth[n.id] && truth[n.id] !== claims[n.id]?.room) ?? rng.pick(run.aliveNPCs);
    // Só a vítima desta noite pôde escrever sobre ela
    if (run.lastNight.victimId === npcId && truth[seen.id] && !book.testimonies.some((t) => t.by === npcId && t.night === night)) {
      book.testimonies.push({ by: npcId, night, about: seen.id, room: truth[seen.id] });
      return { text: DIARY.replace('{nome}', seen.name).replace('{onde}', inRoom(truth[seen.id])), note: 'Quem escreveu não tem mais motivo para mentir. Está no Livro.' };
    }
    return { text: KEEPSAKES[npcId], note: 'Ninguém veio buscar.' };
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
