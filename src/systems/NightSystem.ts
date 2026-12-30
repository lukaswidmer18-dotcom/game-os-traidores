import { g, nameOf, NPCData } from '../data/npcs';
import { TRAIT_KINDS, TRAIT_LABEL } from '../data/traits';
import { findConflicts } from './CaseFile';
import { RunState } from './RunState';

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
}

/** Traidores calam quem os desmente e quem anda perto de você. */
function chooseVictim(run: RunState): NPCData {
  const traitorIds = new Set(run.getAliveTraitorNPCs().map((n) => n.id));
  const dangerous = new Set<string>();
  for (const c of findConflicts(Object.values(run.lastNight.claims))) {
    if (traitorIds.has(c.a)) dangerous.add(c.b);
    if (traitorIds.has(c.b)) dangerous.add(c.a);
  }
  return run.rng.weighted(
    run.getAliveFaithfulNPCs(),
    (n) => 1 + (dangerous.has(n.id) ? 1.2 : 0) + (run.allies.has(n.id) ? 1.2 : 0) + (run.tie.npcId === n.id ? 0.6 : 0) + (100 - run.suspicionOf(n.id)) / 80,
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
  const saved = action.kind === 'guard' && action.targetId === target.id;
  const record = run.recordNight(run.day, culpritId, saved ? null : target.id);
  if (!saved) run.removeNPC(target.id);

  const gone = `Ao amanhecer, ${target.name} não desceu para o café.`;
  let message = gone;

  if (action.kind === 'kill') {
    run.changeThreat(18);
    const partner = run.getAliveTraitorNPCs()[0];
    message = `${partner ? `Você e ${partner.name} conduzem` : 'Você conduz'} ${target.name} para longe dos outros. ${gone}`;
  } else if (saved) {
    run.stats.saved++;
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
  return { message, playerDead: false, victimId: saved ? null : target.id, saved };
}

/** O jogador vê dois traços de quem agiu, com os próprios olhos: informação garantida. */
function seeCulprit(run: RunState, night: number, culpritId: string): string {
  const seen = run.rng.shuffle(TRAIT_KINDS).slice(0, 2);
  const labels = seen.map((kind) => {
    const value = run.traits[culpritId][kind];
    run.notebook.addSighting({ npcId: 'player', night, trait: { kind, value } });
    return TRAIT_LABEL[kind][value].toLowerCase();
  });
  return `Você não viu o rosto, mas guardou dois detalhes: ${labels.join(' e ')}.`;
}

/** Vira o dia: a suspeita pública esfria e a história avança. */
export function advanceDay(run: RunState): void {
  run.trustSystem.coolDown();
  if (run.isPlayerTraitor()) run.playerThreat = Math.round(run.playerThreat * 0.9);
  run.day++;
}
