import { nameOf } from '../data/npcs';
import { PLANS } from '../data/plans';
import { inRoom } from '../data/rooms';
import { CRIMES } from '../data/crimes';
import { TRAIT_LABEL } from '../data/traits';
import { evidenceAgainst } from './CouncilSystem';
import { falseFriendOf, planOf, scapegoatOf } from './Plans';
import type { RunState } from './RunState';

/** Uma noite vista de cima: quem estava onde, e de onde o culpado jurou não ter saído. */
export interface NightBeat {
  kind: 'night';
  caption: string;
  detail: string;
  people: Array<{ id: string; room: string }>;
  culpritId: string;
  victimId: string | null;
  said: string | null;
  crimeRoom: string;
}

/** O plano, o que faltou ver, ou o que bastou. */
export interface FaceBeat {
  kind: 'plan' | 'missed' | 'proof' | 'nothing';
  caption: string;
  detail: string;
  faces: string[];
  room?: string;
}

export type Beat = NightBeat | FaceBeat;

const nightName = (night: number): string => (night === 0 ? 'Na véspera' : `Na noite ${night}`);

/**
 * A história verdadeira do caso, em poucos quadros. Só conta fatos: onde cada
 * um esteve, qual era o plano e o que o jogador teve ao alcance e não viu.
 */
export function solve(run: RunState, won: boolean): Beat[] {
  if (run.isPlayerTraitor()) return [];
  const beats: Beat[] = [];
  const nights = run.nights.length <= 3 ? run.nights : [run.nights[0], ...run.nights.slice(-2)];
  for (const record of nights) {
    const { night, culpritId, victimId, crimeRoom, truth, claims } = record;
    const deed = night === 0 ? CRIMES[run.crime].deed : victimId ? `matou ${nameOf(victimId)}` : 'atacou, e fracassou';
    const said = claims[culpritId]?.room ?? null;
    beats.push({
      kind: 'night', culpritId, victimId, crimeRoom, said, people: Object.entries(truth).map(([id, room]) => ({ id, room })),
      caption: `${nightName(night)}, ${nameOf(culpritId)} ${deed}.`,
      detail: said ? `De manhã, jurou que tinha passado a noite ${inRoom(said)}. Foi ${inRoom(crimeRoom)}.` : `Foi ${inRoom(crimeRoom)}.`,
    });
  }

  const plan = planOf(run);
  if (plan) {
    const traitors = run.roster.filter((n) => n.role === 'traitor').map((n) => n.id);
    // Quem já saiu da casa não tem mais papel no plano: procura-se quem o cumpriu
    const a = falseFriendOf(run) ?? traitors[0];
    const b = scapegoatOf(run);
    const tell = (text: string) => text.split('{a}').join(nameOf(a)).split('{b}').join(b ? nameOf(b) : 'uma pessoa inocente');
    beats.push({ kind: 'plan', caption: PLANS[plan].title, detail: `${tell(PLANS[plan].story)} ${tell(PLANS[plan].tell)}`, faces: plan === 'framer' && b ? [...traitors, b] : traitors });
  }

  const missed = whatWasMissed(run);
  if (won) {
    const caught = run.roster.filter((n) => n.role === 'traitor')
      .map((n) => ({ id: n.id, proofs: evidenceAgainst(run, n.id).sort((x, y) => y.weight - x.weight) })).sort((x, y) => (y.proofs[0]?.weight ?? 0) - (x.proofs[0]?.weight ?? 0))[0];
    if (caught?.proofs.length) beats.push({ kind: 'proof', caption: `O que entregou ${nameOf(caught.id)}`, detail: `${caught.proofs.slice(0, 2).map((p) => p.text).join('. ')}.`, faces: [caught.id] });
    if (missed[0]) beats.push(missed[0]);
  } else beats.push(...missed.slice(0, 2));
  if (missed.length === 0) beats.push({ kind: 'nothing', caption: 'Nada ficou para trás', detail: won ? 'Você leu tudo que a casa tinha para mostrar.' : 'Você viu tudo o que havia para ver. Às vezes, a mesa é que não quer escutar.', faces: [] });
  return beats;
}

/** O que esteve ao alcance e passou. As mais reveladoras primeiro. */
export function whatWasMissed(run: RunState): FaceBeat[] {
  const out: Array<FaceBeat & { weight: number }> = [];
  for (const record of run.nights) {
    const { night, culpritId, sightings, claims } = record;
    const when = night === 0 ? 'desde a véspera' : `desde a noite ${night}`;
    for (const clue of run.clueSystem.all()) {
      if (clue.night !== night || clue.collected || clue.planted || clue.wash || clue.dayAvailable > run.day) continue;
      const empty = clue.count === 0 && claims[culpritId]?.room === clue.room;
      const guilty = clue.lost && clue.ownerId === culpritId;
      if (!empty && !guilty && clue.traits.length === 0 && !clue.names) continue;
      const what = empty ? `Ninguém tinha entrado lá. E era lá que ${nameOf(culpritId)} dizia ter estado.` : guilty ? `${clue.description} Era de ${nameOf(culpritId)}.`
        : clue.names ? clue.description : `${clue.traits.map((t) => TRAIT_LABEL[t.kind][t.value]).join(', ')}, como ${nameOf(culpritId)}.`;
      out.push({
        kind: 'missed', faces: [culpritId], room: clue.room, weight: (empty ? 5 : guilty ? 4 : clue.names ? 3 : 2) + night * 0.1,
        caption: clue.washed ? 'Limparam antes de você' : 'Você passou perto', detail: `${clue.washed ? 'Isto esteve' : 'Isto ficou'} ${inRoom(clue.room)} ${when}. ${clue.hidden ? 'Só a lanterna mostrava. ' : ''}${what}`,
      });
    }
    for (const seen of Object.values(sightings)) {
      if (run.npc(seen.npcId)?.role !== 'faithful' || run.notebook.sightings.some((s) => s.npcId === seen.npcId && s.night === night)) continue;
      const scared = run.notebook.afraid.some((a) => a.npcId === seen.npcId && a.day === night + 1);
      out.push({
        kind: 'missed', faces: [seen.npcId, culpritId], weight: (scared ? 3.5 : 2.5) + night * 0.1, caption: scared ? `${nameOf(seen.npcId)} teve medo de contar` : `${nameOf(seen.npcId)} sabia`,
        detail: `${nightName(night)}, reparou em alguém: ${TRAIT_LABEL[seen.trait.kind][seen.trait.value].toLowerCase()}. Era ${nameOf(culpritId)}.${scared ? '' : ' Faltou perguntar.'}`,
      });
    }
  }
  // Uma de cada tipo: duas testemunhas seguidas dizem a mesma coisa
  const sorted = out.sort((a, b) => b.weight - a.weight);
  const first = sorted[0];
  const second = sorted.find((m) => first && Boolean(m.room) !== Boolean(first.room)) ?? sorted[1];
  return [first, second].filter(Boolean);
}
