import { Rng } from '../core/rng';
import type { Clue } from '../data/clues';
import { nameOf, NPCData } from '../data/npcs';
import { PlanId, SILENCED, SILENCED_NOTE, WASHED, WASHING } from '../data/plans';
import { inRoom } from '../data/rooms';
import { TRAILS, OPEN_AIR } from '../data/traces';
import { TRAIT_KINDS } from '../data/traits';
import { fresh } from './Lines';
import type { RunState } from './RunState';

const ORDER: PlanId[] = ['cleaner', 'framer', 'friend', 'silencer'];
/** Confiança a partir da qual quem foi ameaçado fala mesmo assim. */
export const BRAVE = 64;

/**
 * O plano dos Traidores, tirado da semente: não muda ao salvar. Não há plano
 * quando o Traidor é o jogador nem no capítulo que ensina a jogar. Na
 * campanha, capítulos seguidos têm planos diferentes.
 */
export function planOf(run: RunState): PlanId | null {
  if (run.isPlayerTraitor() || (run.chapter === 0 && (run.story?.saga ?? 'midnights') === 'midnights')) return null;
  const options = run.rules.plants === 'never' ? ORDER.filter((p) => p !== 'framer') : ORDER;
  if (run.chapter !== null && run.story) {
    const order = new Rng(run.story.seed ^ 0x6d2b79f5).shuffle(ORDER);
    const plan = order[run.chapter % order.length];
    return options.includes(plan) ? plan : 'cleaner';
  }
  return new Rng(run.seed ^ 0x6d2b79f5).pick(options);
}

/** Ordem fixa por caso: a mesma pessoa enquanto estiver viva. */
function firstOf(run: RunState, people: NPCData[], salt: number): NPCData | null {
  const order = new Rng(run.seed ^ salt).shuffle(run.roster.map((n) => n.id));
  return people.filter((n) => !run.isTaken(n.id)).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))[0] ?? null;
}

/** Quem os Traidores querem ver condenado. */
export function scapegoatOf(run: RunState): string | null {
  return planOf(run) === 'framer' ? firstOf(run, run.getAliveFaithfulNPCs(), 0x2c1b3c6d)?.id ?? null : null;
}

/** O Traidor que se faz de amigo. */
export function falseFriendOf(run: RunState): string | null {
  return planOf(run) === 'friend' ? firstOf(run, run.getAliveTraitorNPCs(), 0x297a2d39)?.id ?? null : null;
}

/** Quem viu alguma coisa esta noite e recebeu uma ameaça. */
export function silencedOf(run: RunState): string | null {
  if (planOf(run) !== 'silencer') return null;
  const witnesses = run.getAliveFaithfulNPCs().filter((n) => run.lastNight.sightings[n.id] && !run.notebook.sightings.some((s) => s.npcId === n.id && s.night === run.lastNight.night));
  return firstOf(run, witnesses, 0x1b56c4e9 ^ run.day)?.id ?? null;
}

export function isSilenced(run: RunState, npcId: string): boolean {
  return silencedOf(run) === npcId && run.trustSystem.getTrust(npcId) < BRAVE;
}

export function silencedAnswer(run: RunState, npcId: string): { text: string; note: string } {
  if (!run.notebook.afraid.some((a) => a.npcId === npcId && a.day === run.day)) run.notebook.afraid.push({ npcId, day: run.day });
  return { text: fresh('ameaçado', SILENCED).replace('{nome}', nameOf(npcId)), note: SILENCED_NOTE.replace('{nome}', nameOf(npcId)) };
}

/** Já é hora de alguém limpar a casa? Uma vez por dia, na segunda metade. */
export function washingDue(run: RunState, used: number): boolean {
  return planOf(run) === 'cleaner' && used >= 4 && !run.happened.includes(`${run.day}:limpeza`);
}

/**
 * Leva embora uma pista comum desta noite, longe do jogador, e deixa outra: um
 * traço de quem limpou, que pode não ser quem matou.
 */
export function washAway(run: RunState, here: string): { gone: string; left: Clue; text: string } | null {
  run.happened.push(`${run.day}:limpeza`);
  const rng = new Rng(run.seed ^ (run.day * 0x5bd1e995) ^ 0x33);
  const target = rng.shuffle(run.clueSystem.getAvailable(run.day).filter((c) => c.plain && !c.planted && c.night === run.lastNight.night && c.room !== here))[0];
  const cleaner = firstOf(run, run.getAliveTraitorNPCs(), 0x4cf5ad43 ^ run.day);
  if (!target || !cleaner) return null;
  target.expires = run.day - 1;
  target.washed = true;
  const kind = rng.pick(TRAIT_KINDS);
  const value = run.traits[cleaner.id][kind];
  const place = OPEN_AIR.has(target.room) ? 'outside' : 'inside';
  const trace = rng.pick(TRAILS[place][kind][value]);
  const left: Clue = {
    id: `clue_wash_${run.day}`, room: target.room, night: run.lastNight.night, traits: [{ kind, value }], planted: false, ownerId: cleaner.id,
    dayAvailable: run.day, collected: false, wash: true, description: `${fresh('lavado', WASHED)} ${trace.charAt(0).toLowerCase()}${trace.slice(1)}`,
  };
  run.clueSystem.add(left);
  return { gone: target.id, left, text: fresh('lavando', WASHING).replace('{onde}', inRoom(target.room)) };
}
