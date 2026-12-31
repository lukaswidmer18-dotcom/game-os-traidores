import { Rng } from '../core/rng';
import type { Clue } from '../data/clues';
import { DUST, STASHED } from '../data/lamp';
import { NIGHT_ROOMS } from '../data/rooms';
import { TRAIT_KINDS, Traits } from '../data/traits';
import type { NightRecord } from './CaseFile';
import type { RunState } from './RunState';

/**
 * O que só a lanterna mostra. Da cena do crime saem as pegadas de quem agiu,
 * até onde largou alguma coisa; e, num cômodo que alguém citou, a poeira conta
 * quantos estiveram lá. Sempre verdade. Sorteio próprio: o caso não muda.
 */
export function hideMarks(record: NightRecord, traits: Record<string, Traits>, clues: Clue[], seed: number): Clue[] {
  const { night, culpritId, crimeRoom, truth, claims } = record;
  if (culpritId === 'player') return [];
  const rng = new Rng(seed ^ ((night + 1) * 0x4cf5ad43));
  const base = { night, planted: false, dayAvailable: night + 1, collected: false, hidden: true, lamp: true, ownerId: culpritId };
  const used = new Set([crimeRoom, ...clues.map((c) => c.room)]);
  const out: Clue[] = [];

  const known = new Set(clues.filter((c) => !c.planted).flatMap((c) => c.traits.map((f) => f.kind)));
  const kind = rng.pick(TRAIT_KINDS.filter((k) => !known.has(k)));
  const empty = NIGHT_ROOMS.filter((r) => !used.has(r) && !Object.values(truth).includes(r) && r !== claims[culpritId]?.room);
  if (kind && empty.length > 0) {
    const room = rng.pick(empty);
    used.add(room);
    const value = traits[culpritId][kind];
    // A criada varre: as pegadas duram só até a noite seguinte
    out.push({ ...base, id: `clue_lamp_${night}`, room, traits: [{ kind, value }], expires: night + 1, description: rng.pick(STASHED[kind][value]) });
  }

  const alibi = claims[culpritId]?.room;
  const cited = [...new Set(Object.values(claims).map((c) => c.room))].filter((r) => !used.has(r));
  const room = alibi && !used.has(alibi) && rng.chance(0.5) ? alibi : cited.length > 0 ? rng.pick(cited) : null;
  if (room) {
    const count = Math.min(3, Object.values(truth).filter((r) => r === room).length);
    out.push({ ...base, id: `clue_dust_${night}`, room, traits: [], count, description: rng.pick(DUST[count]) });
  }
  return out;
}

/** As marcas que hoje ainda esperam a luz. */
export function unseen(run: RunState): Clue[] {
  return run.isPlayerTraitor() ? [] : run.clueSystem.all().filter((c) => c.hidden && !c.collected && c.dayAvailable <= run.day && run.day <= (c.expires ?? Infinity));
}

/** As pegadas saem da cena de ontem e levam a esta pista, até que ela seja recolhida. */
export function tracksTo(run: RunState): Clue | undefined {
  return run.isPlayerTraitor() ? undefined : run.clueSystem.all().find((c) => c.id === `clue_lamp_${run.lastNight.night}` && !c.collected && run.day <= (c.expires ?? Infinity));
}
