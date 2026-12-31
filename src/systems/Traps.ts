import { Rng } from '../core/rng';
import type { Clue } from '../data/clues';
import { nameOf } from '../data/npcs';
import { inRoom } from '../data/rooms';
import { Shape, SHAPE_BY_NPC } from '../data/shapes';
import { OPEN_AIR, TRAILS } from '../data/traces';
import { CHALK_DEAD, CHALK_END, FLOUR_MARKS, TrapKind } from '../data/traps';
import type { NightRecord } from './CaseFile';
import { fresh } from './Lines';
import type { RunState } from './RunState';
import { bedOf } from './Search';

export interface Trap {
  night: number;
  kind: TrapKind;
  targetId: string;
}

/** Chance de o sino espantar o vulto. */
const WAKES = 0.6;

const own = (run: RunState, night: number, salt: number): Rng => new Rng(run.seed ^ ((night + 1) * 0x45d9f3b) ^ salt);

export function trapTonight(run: RunState): Trap | null {
  return run.traps.find((t) => t.night === run.day) ?? null;
}

/** A mesma armadilha não serve duas noites seguidas: na segunda, já a esperam. */
export function usedLastNight(run: RunState, kind: TrapKind): boolean {
  return run.traps.some((t) => t.night === run.day - 1 && t.kind === kind);
}

/** Uma por noite. Armar outra troca a que já estava. */
export function setTrap(run: RunState, kind: TrapKind, targetId: string): void {
  run.traps = [...run.traps.filter((t) => t.night !== run.day), { night: run.day, kind, targetId }];
}

/** O sino de quem foi atacado: decidido pela semente, igual jogando a noite ou não. */
export function bellSaves(run: RunState, night: number, victimId: string): boolean {
  const bell = run.traps.find((t) => t.night === night && t.kind === 'bell');
  return bell?.targetId === victimId && own(run, night, 0x11).chance(WAKES);
}

/**
 * De manhã, o que a armadilha apanhou. `came`: a quem o vulto chegou, mesmo
 * que o ataque tenha falhado. Só registra o que aconteceu de verdade.
 */
export function springTrap(run: RunState, record: NightRecord, came: string | null): string {
  const trap = run.traps.find((t) => t.night === record.night);
  if (!trap) return '';
  const name = nameOf(trap.targetId);
  const hit = came === trap.targetId;
  const base = { night: record.night, planted: false, dayAvailable: record.night + 1, collected: false, about: trap.targetId, trap: trap.kind };
  if (trap.kind === 'bell') return !hit ? `O sino na porta de ${name} não tocou.` : record.victimId ? `O sino de ${name} tocou. Quando alguém chegou, já era tarde.` : '';
  const culprit = run.traits[record.culpritId];
  if (trap.kind === 'flour') {
    if (!hit) return `A farinha ao pé da cama de ${name} amanheceu lisa. Ninguém foi até lá.`;
    const { room } = bedOf(run, trap.targetId);
    const [shoes, hand] = [culprit.shoes as 'botas' | 'sapatos', culprit.hand as 'destra' | 'canhota'];
    run.clueSystem.add({
      ...base, id: `clue_trap_${record.night}`, room, ownerId: record.culpritId, traits: [{ kind: 'shoes', value: shoes }, { kind: 'hand', value: hand }],
      description: `A sua farinha, ao pé da cama de ${name}. Foi aqui que procuraram primeiro. ${fresh(`farinha:${shoes}`, [...FLOUR_MARKS.shoes[shoes]])} ${fresh(`farinha:${hand}`, [...FLOUR_MARKS.hand[hand]])}`,
    });
    return `A farinha ao pé da cama de ${name} tem pegadas. Vale examinar, ${inRoom(room)}.`;
  }
  const room = record.truth[trap.targetId];
  if (!room) return '';
  const dead = record.victimId === trap.targetId;
  const trail = own(run, record.night, 0x22).pick(TRAILS[OPEN_AIR.has(room) ? 'outside' : 'inside'].shoes[culprit.shoes]);
  const clue: Clue = {
    ...base, id: `clue_trap_${record.night}`, room, ownerId: dead ? record.culpritId : trap.targetId, traits: dead ? [{ kind: 'shoes', value: culprit.shoes }] : [],
    description: dead ? `${CHALK_DEAD.replace('{nome}', name)} ${trail.charAt(0).toLowerCase()}${trail.slice(1)}`
      : fresh('giz', CHALK_END).split('{nome}').join(name).replace('{onde}', inRoom(room)),
  };
  run.clueSystem.add(clue);
  return `Há marcas de giz ${inRoom(bedOf(run, trap.targetId).room)}. Siga o caminho até onde ${name} passou a noite.`;
}

/** Lido no fim do rastro: vale como ter visto a pessoa ali. */
export function readChalk(run: RunState, clue: Clue): string {
  const id = clue.about!;
  if (clue.trap !== 'chalk' || clue.traits.length > 0) return '';
  const claim = run.notebook.claimOf(id, clue.night);
  run.notebook.testimonies.push({ by: 'player', night: clue.night, about: id, room: clue.room, chalk: true });
  if (!claim) return `Falta perguntar a ${nameOf(id)} onde passou a noite.`;
  if (claim.room === clue.room) return 'É o que o Livro diz. A história bate.';
  run.stats.contradictions++;
  return `No Livro, ${nameOf(id)} diz que estava ${inRoom(claim.room)}. Não bate.`;
}

// --- O vidro da porta trancada ---

export interface Glass {
  night: number;
  /** Quem parou diante da porta: sempre o culpado. */
  shape: Shape;
  /** Quem só passou, na ordem, e em que lugar da fila o culpado entra. */
  passers: Shape[];
  at: number;
}

export function shapeOf(npcId: string): Shape {
  return SHAPE_BY_NPC[npcId] ?? 'close';
}

/** Hóspedes da casa com este contorno. Sozinho, ele nunca aponta um nome. */
export function sameShape(run: RunState, shape: Shape): string[] {
  return shape === 'veiled' ? [] : run.roster.filter((n) => shapeOf(n.id) === shape).map((n) => n.id);
}

/**
 * O que se vê de dentro do quarto trancado. Quando o contorno seria um nome
 * por si só, a pessoa cobre a cabeça; às vezes, cobre sem precisar.
 */
export function lookThroughGlass(run: RunState, record: NightRecord): Glass {
  const rng = own(run, record.night, 0x33);
  const seen = (id: string, covers: number): Shape => (sameShape(run, shapeOf(id)).length < 2 || rng.chance(covers) ? 'veiled' : shapeOf(id));
  const others = rng.shuffle(run.aliveNPCs.filter((n) => n.id !== record.culpritId && n.id !== record.victimId)).slice(0, 2);
  const passers = others.map((n) => seen(n.id, 0.15));
  return { night: record.night, shape: seen(record.culpritId, 0.2), passers, at: rng.pick([1, 2].filter((i) => i <= passers.length).concat(0)) };
}

/** O que o jogador acha que viu. Pode estar errado, e o jogo não diz. */
export function rememberShape(run: RunState, night: number, shape: Shape): void {
  run.notebook.shapes = [...run.notebook.shapes.filter((s) => s.night !== night), { night, shape }];
}
