import { NPCData } from '../data/npcs';
import { firstTime } from '../systems/SaveSystem';
import { arrival, dawn, dinner, exile, fall, murder, safe, Shot } from './shots';

/** A abertura completa toca uma vez; depois, só o crime que abre o caso. */
export function openingFilm(): Shot[] {
  return firstTime('abertura') ? [arrival, dinner, safe] : [safe];
}

export function nightFilm(saved: boolean): Shot[] {
  return [murder(saved)];
}

export function exileFilm(npc: NPCData): Shot[] {
  return [exile(npc.id, npc.role === 'traitor'
    ? `${npc.name} saiu sem olhar para trás.`
    : `${npc.name} jurou inocência até a porta se fechar.`)];
}

export function endingFilm(playerWon: boolean, playerTraitor: boolean, survivors: string[]): Shot[] {
  const faithfulWon = playerWon !== playerTraitor;
  if (faithfulWon) {
    return [dawn(survivors, playerTraitor ? 'A tempestade passou. Eles partiram sem você.' : 'A tempestade passou. Quem restou caminhou até o sol.')];
  }
  return [fall(playerTraitor ? 'Uma a uma, as luzes se apagaram. As últimas eram suas.' : 'Uma a uma, as luzes se apagaram. Só os culpados ficaram.')];
}
