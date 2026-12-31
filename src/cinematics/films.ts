import { NPCData } from '../data/npcs';
import { confessionOf } from '../systems/confession';
import { RunState } from '../systems/RunState';
import { firstTime } from '../systems/SaveSystem';
import { confession } from './confession';
import { crimeFilm } from './crimes';
import { solutionFilm } from './solution';
import { arrival, dawn, dinner, exile, fall, murder, Shot } from './shots';

/** A chegada toca uma vez. O jantar, sempre: o elenco muda a cada caso. */
export function openingFilm(run: RunState): Shot[] {
  const table = dinner(run.roster, run.isPlayerTraitor() ? 'Oito hóspedes à mesa. Um deles é seu cúmplice.' : 'Oito hóspedes à mesa. Dois deles já sabiam como a noite terminaria.');
  return [...(firstTime('abertura') ? [arrival] : []), table, crimeFilm(run.crime)];
}

export function nightFilm(saved: boolean): Shot[] {
  return [murder(saved)];
}

/** Traidor descoberto confessa antes de sair; inocente só sai. */
export function exileFilm(run: RunState, npc: NPCData): Shot[] {
  const speech = npc.role === 'traitor' ? [confession(npc.id, run.grudgeOf(npc.id).art, confessionOf(run, npc.id, false))] : [];
  return [...speech, exile(npc.id, npc.role === 'traitor'
    ? `${npc.name} saiu sem olhar para trás.`
    : `${npc.name} jurou inocência até a porta se fechar.`)];
}

/** Quando os Traidores vencem o investigador, um deles conta por quê. */
export function endingFilm(run: RunState, playerWon: boolean): Shot[] {
  const playerTraitor = run.isPlayerTraitor();
  const survivors = run.aliveNPCs.map((n) => n.id);
  const winner = playerTraitor || playerWon ? undefined : run.getAliveTraitorNPCs()[0];
  const speech = winner ? [confession(winner.id, run.grudgeOf(winner.id).art, confessionOf(run, winner.id, true))] : [];
  const faithfulWon = playerWon !== playerTraitor;
  if (faithfulWon) {
    return [dawn(survivors, playerTraitor ? 'A tempestade passou. Eles partiram sem você.' : 'A tempestade passou. Quem restou caminhou até o sol.'), ...solutionFilm(run, playerWon)];
  }
  return [...speech, fall(playerTraitor ? 'Uma a uma, as luzes se apagaram. As últimas eram suas.' : 'Uma a uma, as luzes se apagaram. Só os culpados ficaram.'), ...solutionFilm(run, playerWon)];
}
