import { g, joinNames, nameOf, NPCData } from '../data/npcs';
import { TRAIT_KINDS, TRAIT_LABEL, TraitKind } from '../data/traits';
import { findConflicts, NightRecord } from './CaseFile';
import { scapegoatOf, silencedOf } from './Plans';
import { remember } from './Memory';
import { RunState } from './RunState';
import { bellSaves, Glass, lookThroughGlass, springTrap } from './Traps';

export type NightAction =
  | { kind: 'lock' }
  | { kind: 'watch' }
  | { kind: 'guard'; targetId: string }
  | { kind: 'kill'; targetId: string };

export interface NightResult {
  message: string;
  playerDead: boolean;
  victimId: string | null;
  saved: boolean;
  /** De porta trancada, o que passou pelo vidro. */
  glass?: Glass;
}

/** Traidores calam quem os desmente e quem anda perto de você. */
function chooseVictim(run: RunState): NPCData {
  const traitorIds = new Set(run.getAliveTraitorNPCs().map((n) => n.id));
  const dangerous = new Set<string>();
  for (const c of findConflicts(Object.values(run.lastNight.claims))) {
    if (traitorIds.has(c.a)) dangerous.add(c.b);
    if (traitorIds.has(c.b)) dangerous.add(c.a);
  }
  // Quem foi ameaçado costuma ser o próximo
  const silenced = silencedOf(run);
  const goat = scapegoatOf(run);
  return run.rng.weighted(
    // Ninguém mata quem quer ver condenado
    run.getAliveFaithfulNPCs().filter((n, _, all) => n.id !== goat || all.length === 1),
    (n) => (n.id === silenced ? 9 : 0) + 1 + (dangerous.has(n.id) ? 1.2 : 0) + (run.allies.has(n.id) ? 1.2 : 0) + (run.tie.npcId === n.id ? 0.6 : 0) + (100 - run.suspicionOf(n.id)) / 80,
  );
}

/** Risco de morrer fora do quarto. A primeira noite nunca mata: ninguém perde sem ter jogado. */
export function nightRisk(run: RunState, kind: NightAction['kind']): number {
  if (kind === 'lock' || kind === 'kill' || run.day === 1) return 0;
  const light = kind === 'watch' && run.rules.boons.includes('candle') ? 0.5 : 1;
  return Math.min(0.4, (run.playerThreat / 100) * (kind === 'watch' ? 0.6 : 0.45)) * light * run.level.risk;
}

export function resolveNight(run: RunState, action: NightAction): NightResult {
  if (run.rng.chance(nightRisk(run, action.kind))) {
    return {
      message: 'Passos param atrás de você no corredor. A vela se apaga...',
      playerDead: true, victimId: null, saved: false,
    };
  }

  const culpritId = run.pickCulprit();
  const target = action.kind === 'kill' ? run.npc(action.targetId)! : chooseVictim(run);
  const guarded = action.kind === 'guard' && action.targetId === target.id;
  const rung = !guarded && action.kind !== 'kill' && bellSaves(run, run.day, target.id);
  const saved = guarded || rung;
  const record = run.recordNight(run.day, culpritId, saved ? null : target.id);
  if (!saved) run.removeNPC(target.id);

  const gone = `Ao amanhecer, ${target.name} não desceu para o café.`;
  let message = gone;

  if (action.kind === 'kill') {
    run.changeThreat(18);
    const partner = run.getAliveTraitorNPCs()[0];
    message = `${partner ? `Você e ${partner.name} conduzem` : 'Você conduz'} ${target.name} para longe dos outros. ${gone}`;
  } else if (rung) {
    message = rescueByBell(run, target);
  } else if (saved) {
    run.stats.saved++;
    remember(run, target.id, 'saved');
    run.trustSystem.changeTrust(target.id, 30);
    run.changeThreat(12);
    message =
      `De madrugada, alguém forçou a porta de ${target.name} e deu de cara com você. O vulto fugiu. ` +
      `${target.name} está ${g(target, 'vivo', 'viva')}. ${seeCulprit(run, record.night, culpritId)}`;
  } else if (action.kind === 'watch') {
    run.changeThreat(6);
    message = run.rng.chance(run.rules.boons.includes('candle') ? 0.85 : 0.6)
      ? `Um vulto cruza o corredor. ${seeCulprit(run, record.night, culpritId)} ${gone}`
      : `A vigília foi longa, fria e inútil. ${gone}`;
  } else if (action.kind === 'guard') {
    message = `Você passou a noite diante da porta de ${nameOf(action.targetId)}. Ninguém apareceu ali. ${gone}`;
  } else {
    message = `Sua maçaneta girou uma vez, devagar, e parou. ${gone}`;
  }

  run.logEvent(saved ? `Você salvou ${target.name} de um ataque.` : `${target.name} foi ${g(target, 'morto', 'morta')} durante a noite.`);
  if (!run.isPlayerTraitor()) run.changeThreat(-12);
  const found = action.kind === 'kill' ? '' : springTrap(run, record, target.id);
  return {
    message: found ? `${message} ${found}` : message, playerDead: false, victimId: saved ? null : target.id, saved,
    ...(action.kind === 'lock' && !run.isPlayerTraitor() ? { glass: lookThroughGlass(run, record) } : {}),
  };
}

/** O sino salva sem mostrar quem veio. */
function rescueByBell(run: RunState, target: NPCData): string {
  run.stats.saved++;
  remember(run, target.id, 'saved');
  run.trustSystem.changeTrust(target.id, 20);
  return `No meio da noite, o sino na porta de ${target.name} acordou a casa. Quem estava ali fugiu antes que alguém visse. ${target.name} está ${g(target, 'vivo', 'viva')}.`;
}

// --- A noite jogada ---

/** O que vai acontecer se ninguém se meter: quem age, contra quem, e onde cada um está. */
export interface NightPlan {
  culpritId: string;
  victimId: string;
  record: NightRecord;
  /** Traços que dá para notar, na ordem em que aparecem. */
  marks: TraitKind[];
}

/** O que o jogador fez andando pela casa. */
export interface NightDeeds {
  /** O ataque não se completou. */
  foiled: boolean;
  /** O vulto chegou à vítima, mesmo sem completar o ataque. */
  reached?: boolean;
  caught: 'no' | 'hurt' | 'dead';
  /** Quantos traços do vulto ele conseguiu ver. */
  marks: number;
  /** Hóspedes que ele reconheceu, onde estavam de verdade. */
  seen: string[];
  /** Hóspedes que o reconheceram. */
  noticedBy: string[];
}

export function planNight(run: RunState, killId?: string): NightPlan {
  const culpritId = run.pickCulprit();
  const victimId = killId ?? chooseVictim(run).id;
  return { culpritId, victimId, record: run.simulate(run.day, culpritId, victimId), marks: run.rng.shuffle(TRAIT_KINDS).slice(0, 2) };
}

/** Chance de não sobreviver se o vulto alcançar você. A primeira noite nunca mata. */
export function catchRisk(run: RunState): number {
  return run.day === 1 ? 0 : Math.min(0.75, (0.22 + run.playerThreat / 220) * run.level.risk);
}

export function finishNight(run: RunState, plan: NightPlan, deeds: NightDeeds): NightResult {
  if (deeds.caught === 'dead') {
    return { message: 'Uma mão cobre a sua boca. A lanterna rola pelo chão e se apaga.', playerDead: true, victimId: null, saved: false };
  }
  const { record, culpritId, victimId } = plan;
  const victim = run.npc(victimId)!;
  const reached = !deeds.foiled || deeds.reached === true;
  const rung = !deeds.foiled && !run.isPlayerTraitor() && bellSaves(run, record.night, victimId);
  if (rung) deeds.foiled = true;
  if (deeds.foiled) {
    // Quem escapou conta o que viveu: estava ali, sem mais ninguém
    record.victimId = null;
    record.claims[victimId] = { npcId: victimId, night: record.night, room: record.crimeRoom, with: [] };
  }
  run.commitNight(record);
  const parts: string[] = [];
  if (rung) {
    parts.push(rescueByBell(run, victim));
    run.logEvent(`O seu sino salvou ${victim.name} de um ataque.`);
  } else if (deeds.foiled) {
    if (run.isPlayerTraitor()) parts.push('O galo cantou antes de você chegar. Ninguém morreu esta noite, e amanhã vão perguntar por quê.');
    else {
      run.stats.saved++;
      remember(run, victimId, 'saved');
      run.trustSystem.changeTrust(victimId, 30);
      run.changeThreat(12);
      parts.push(`O vulto fugiu. ${victim.name} está ${g(victim, 'vivo', 'viva')}, e sabe a quem deve isso.`);
      run.logEvent(`Você salvou ${victim.name} de um ataque.`);
    }
  } else {
    run.removeNPC(victimId);
    if (run.isPlayerTraitor()) run.changeThreat(12);
    parts.push(`Ao amanhecer, ${victim.name} não desceu para o café.`);
    run.logEvent(`${victim.name} foi ${g(victim, 'morto', 'morta')} durante a noite.`);
  }
  if (!run.isPlayerTraitor()) {
    const seen = plan.marks.slice(0, deeds.marks);
    if (seen.length > 0) parts.push(seeCulprit(run, record.night, culpritId, seen));
    for (const id of deeds.seen) if (id !== culpritId && run.isAlive(id)) run.notebook.testimonies.push({ by: 'player', night: record.night, about: id, room: record.truth[id] });
    const known = deeds.seen.filter((id) => run.isAlive(id) && id !== culpritId);
    if (known.length > 0) parts.push(`Você reconheceu ${joinNames(known)} no escuro. Está no Livro.`);
    if (deeds.caught === 'hurt') {
      run.changeThreat(16);
      parts.push('Você acordou no tapete do corredor, com um galo na testa.');
    }
    run.changeThreat(6 + deeds.noticedBy.length * 3 - 12);
    const found = springTrap(run, record, reached ? victimId : null);
    if (found) parts.push(found);
  } else {
    run.changeThreat(deeds.noticedBy.length * 8);
    for (const id of deeds.noticedBy) {
      const kind = run.rng.pick(TRAIT_KINDS);
      record.sightings[id] = { npcId: id, night: record.night, trait: { kind, value: run.traits.player[kind] } };
    }
    parts.push(deeds.noticedBy.length > 0 ? `${joinNames(deeds.noticedBy)} viram alguém no escuro. Podem ter visto você.` : 'Ninguém viu você passar.');
  }
  return { message: parts.join(' '), playerDead: false, victimId: record.victimId, saved: deeds.foiled };
}

/** O jogador vê dois traços de quem agiu, com os próprios olhos: informação garantida. */
function seeCulprit(run: RunState, night: number, culpritId: string, seen = run.rng.shuffle(TRAIT_KINDS).slice(0, 2)): string {
  const labels = seen.map((kind) => {
    const value = run.traits[culpritId][kind];
    run.notebook.addSighting({ npcId: 'player', night, trait: { kind, value } });
    return TRAIT_LABEL[kind][value].toLowerCase();
  });
  return `Você não viu o rosto, mas guardou ${labels.length === 1 ? 'um detalhe' : 'dois detalhes'}: ${labels.join(' e ')}.`;
}

/** Vira o dia: a suspeita pública esfria e a história avança. */
export function advanceDay(run: RunState): void {
  run.trustSystem.coolDown();
  if (run.isPlayerTraitor()) run.playerThreat = Math.round(run.playerThreat * 0.9);
  run.day++;
}
