import type { CrimeId } from '../data/crimes';
import { NPCData } from '../data/npcs';
import { confessionOf } from '../systems/confession';
import { RunState } from '../systems/RunState';
import { firstTime } from '../systems/SaveSystem';
import { confession } from './confession';
import { crimeFilm } from './crimes';
import { solutionFilm } from './solution';
import { trainArrival, trainDawn, trainExile, trainFall } from './train';
import { arrival, dawn, dinner, exile, fall, murder, Shot } from './shots';

/** A chegada toca uma vez. O jantar, sempre: o elenco muda a cada caso. */
export function openingFilm(run: RunState): Shot[] {
  const table = dinner(run.roster, run.isPlayerTraitor() ? 'Oito hóspedes à mesa. Um deles é seu cúmplice.' : 'Oito hóspedes à mesa. Dois deles já sabiam como a noite terminaria.');
  return [...(run.venue === 'train' ? [trainArrival] : firstTime('abertura') ? [arrival] : []), table, crimeFilm(run.crime)];
}

export function nightFilm(saved: boolean): Shot[] {
  return [murder(saved)];
}

/** Traidor descoberto confessa antes de sair; inocente só sai. */
export function exileFilm(run: RunState, npc: NPCData): Shot[] {
  const speech = npc.role === 'traitor' ? [confession(npc.id, run.grudgeOf(npc.id).art, confessionOf(run, npc.id, false))] : [];
  const leave = run.venue === 'train' ? trainExile : exile;
  return [...speech, leave(npc.id, npc.role === 'traitor'
    ? run.venue === 'train' ? `${npc.name} desceu na parada seguinte, sem olhar para trás.` : `${npc.name} saiu sem olhar para trás.`
    : run.venue === 'train' ? `${npc.name} jurou inocência até o trem partir.` : `${npc.name} jurou inocência até a porta se fechar.`)];
}

const ARRIVED: Partial<Record<CrimeId, string>> = {
  mail: 'O trem chegou. No envelope, oito nomes e um endereço: Mansão Velhart.',
  stoker: 'O trem chegou. Na estação, um telegrama: o foguista está vivo, com frio, e quer falar com alguém.',
  brake: 'O trem gemeu, soltou faísca e parou onde devia: na estação de Velhart.',
};

/** Quando os Traidores vencem o investigador, um deles conta por quê. */
export function endingFilm(run: RunState, playerWon: boolean): Shot[] {
  const playerTraitor = run.isPlayerTraitor();
  const survivors = run.aliveNPCs.map((n) => n.id);
  const winner = playerTraitor || playerWon ? undefined : run.getAliveTraitorNPCs()[0];
  const speech = winner ? [confession(winner.id, run.grudgeOf(winner.id).art, confessionOf(run, winner.id, true))] : [];
  const faithfulWon = playerWon !== playerTraitor;
  if (run.venue === 'train') {
    const shot = faithfulWon
      ? trainDawn(run.chapter !== null ? 'Clareou do lado de fora. Por um instante, a noite pareceu ter acabado.' : playerTraitor ? 'O trem chegou no horário. O seu lugar ficou vazio.' : ARRIVED[run.crime] ?? 'O trem chegou no horário.')
      : trainFall(run.chapter !== null ? 'Vagão por vagão, as luzes se apagaram.' : 'Vagão por vagão, as luzes se apagaram. O trem passou pela estação sem parar.');
    return [...(faithfulWon ? [] : speech), shot, ...solutionFilm(run, playerWon)];
  }
  if (faithfulWon) {
    return [dawn(survivors, playerTraitor ? 'A tempestade passou. Eles partiram sem você.' : 'A tempestade passou. Quem restou caminhou até o sol.'), ...solutionFilm(run, playerWon)];
  }
  return [...speech, fall(playerTraitor ? 'Uma a uma, as luzes se apagaram. As últimas eram suas.' : 'Uma a uma, as luzes se apagaram. Só os culpados ficaram.'), ...solutionFilm(run, playerWon)];
}
