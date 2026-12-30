import type { Mood } from '../assets/portraits';
import { MOTIVES } from '../data/motives';
import { nameOf } from '../data/npcs';
import { CRIMES } from '../data/crimes';
import { inRoom } from '../data/rooms';
import { RunState } from './RunState';

export interface Beat {
  text: string;
  mood: Mood;
  /** Mostra a lembrança ilustrada ao lado do rosto. */
  memory?: boolean;
}

/**
 * Confissão montada com os fatos desta partida. Nunca aponta o cúmplice: o
 * jogador ainda precisa descobri-lo.
 */
export function confessionOf(run: RunState, npcId: string, won: boolean): Beat[] {
  const motive = MOTIVES[npcId];
  const grudge = run.grudgeOf(npcId);
  const partnerFree = run.getAliveTraitorNPCs().some((n) => n.id !== npcId);
  const beats: Beat[] = [
    { text: won ? motive.triumph : motive.caught, mood: won ? 'smile' : motive.mood },
    { text: grudge.memory[0], mood: 'sad', memory: true },
    { text: grudge.memory[1], mood: 'angry', memory: true },
    { text: deeds(run, npcId), mood: 'neutral' },
  ];
  if (!won && run.isPlayerTraitor()) {
    beats.push({ text: 'Agi por conta própria. Podem parar de procurar.', mood: 'neutral' });
  } else if (partnerFree) {
    beats.push({ text: won ? 'E eu não agi só. Mas isso você já não vai contar a ninguém.' : 'E não, eu não agi só. Olhe em volta desta mesa e durma bem.', mood: 'smile' });
  }
  if (npcId === run.tie.npcId && !run.isPlayerTraitor()) {
    beats.push({ text: won ? 'Pensei em você antes. Pensei muito. E fiz assim mesmo.' : 'De todos nesta mesa, eu só não queria que fosse você a ouvir isto.', mood: 'sad' });
  }
  beats.push({ text: grudge.farewell, mood: motive.mood });
  return beats;
}

/** O crime mais recente da pessoa, o álibi que deu e quem podia desmentir. */
function deeds(run: RunState, npcId: string): string {
  const nights = run.nights.filter((n) => n.culpritId === npcId);
  const record = nights[nights.length - 1];
  if (!record) return 'Nunca sujei as mãos. Vigiei a escada, sustentei a mentira, e isso bastou.';

  const act = record.victimId
    ? `Fui eu quem matou ${nameOf(record.victimId)}, ${inRoom(record.crimeRoom)}.`
    : record.night === 0
      ? CRIMES[run.crime].confession
      : 'Fui eu diante daquela porta, na noite em que você estava do outro lado.';
  const claim = record.claims[npcId];
  // Só um Fiel serve de testemunha: citar um Traidor entregaria o cúmplice
  const witness = Object.values(record.claims).find(
    (c) => run.npc(c.npcId)?.role === 'faithful' && c.room === claim.room && !c.with.includes(npcId) && record.truth[c.npcId] === c.room,
  );
  const lie = `Eu disse que estava ${inRoom(claim.room)}.`;
  return witness ? `${act} ${lie} ${nameOf(witness.npcId)} estava lá, e sabia que não.` : `${act} ${lie} Ninguém tinha como negar.`;
}
