import type { Boon } from '../systems/rules';
import type { Page } from './campaign';
import type { Past } from './epilogue';
import { joinNames, NPCData } from './npcs';
import type { SagaId } from './sagas';

/**
 * O que uma campanha deixa para a seguinte. Cada herança muda a partida e vem
 * com uma frase, mostrada na tela da campanha: nenhuma regra fica escondida.
 */
export interface Legacy {
  boons: Boon[];
  /** Quem já começa tomado. */
  taken: string[];
  /** Confiança a mais ou a menos, por pessoa, em todos os capítulos. */
  trust: Record<string, number>;
  /** O mapa já começa conhecido. */
  rooms: boolean;
  lines: string[];
}

/** Do Noturno vem um objeto, ou a falta dele. Acompanha o jogador dali em diante. */
function fromTheJourney(past: Past, cast: NPCData[], legacy: Legacy): void {
  const done = past.journey;
  if (!done) return;
  if (done.bond === 'close') {
    legacy.boons.push('memory');
    legacy.lines.push('O livro que lhe deram no trem: dois álibis já aparecem anotados.');
  } else if (done.bond === 'apart') {
    legacy.boons.push('candle');
    legacy.lines.push('A lanterna que lhe deram no trem: vigiar à noite arrisca metade.');
  } else {
    for (const { id } of cast) legacy.trust[id] = (legacy.trust[id] ?? 0) - 6;
    legacy.lines.push('Você mentiu a quem lhe abriu a porta. Ninguém sabe, mas todos confiam um pouco menos.');
  }
}

/** Das Meias-Noites voltam quatro convidados, e a casa. */
function fromTheMidnights(past: Past, cast: NPCData[], legacy: Legacy): void {
  const done = past.midnights;
  if (!done) return;
  const kept = done.ending === 'host' ? [] : (done.taken ?? []).filter((id) => cast.some((n) => n.id === id));
  if (kept.length > 0) {
    legacy.taken.push(...kept);
    legacy.lines.push(`${joinNames(kept)} ${kept.length === 1 ? 'ficou nos retratos, e chega' : 'ficaram nos retratos, e chegam'} sem vontade própria.`);
  }
  if (done.ending === 'truth') {
    // Quem ouviu a verdade naquela madrugada
    const back = cast.filter((n) => RETURNING.includes(n.id) && !kept.includes(n.id));
    for (const { id } of back) legacy.trust[id] = (legacy.trust[id] ?? 0) + 12;
    if (back.length > 0) legacy.lines.push(`${joinNames(back.map((n) => n.id))} ${back.length === 1 ? 'ouviu' : 'ouviram'} a sua confissão, e ${back.length === 1 ? 'confia' : 'confiam'} mais em você.`);
  } else {
    legacy.rooms = true;
    legacy.lines.push(done.ending === 'host' ? 'Você mandou na casa: o mapa já começa aberto.' : 'Você olhou a casa de dentro de um retrato: o mapa já começa aberto.');
  }
}

/** Estão nas Meias-Noites e no Teatro. */
export const RETURNING = ['tulio', 'rosa', 'helena', 'bento'];

export function legacyFor(saga: SagaId, past: Past, cast: NPCData[]): Legacy {
  const legacy: Legacy = { boons: [], taken: [], trust: {}, rooms: false, lines: [] };
  if (saga !== 'journey') fromTheJourney(past, cast, legacy);
  if (saga === 'theater') fromTheMidnights(past, cast, legacy);
  return legacy;
}

/** No saguão das Meias-Noites, o que sobrou da viagem. Quem chega não se lembra de nada. */
export function inThePocket(past?: Past): Page[] {
  const done = past?.journey;
  if (!done) return [];
  return [{
    scene: 'clock.tick',
    text: {
      close: 'No bolso do casaco havia um livro em branco. Você não se lembrava de ter comprado. Mesmo assim, procurou uma pena.',
      apart: 'Na sua mala havia uma lanterna. Você não se lembrava de ter comprado. A alça estava gasta por outra mão.',
      broken: 'Você chegou com os bolsos vazios, e com a impressão de dever um pedido de desculpas. Só não sabia a quem.',
    }[done.bond],
  }];
}

/** No quarto capítulo, a combinação do cofre ganha origem. */
export function theNumbers(past?: Past): Page[] {
  return past?.journey ? [{ scene: 'seal.burn', text: 'Então voltou uma imagem: um papel queimando, e o barulho de um trem. Foi ali que você aprendeu os números.' }] : [];
}

/** Quem a casa guardou e mesmo assim aparece no Teatro. */
export function stillInFrames(past: Past | undefined, taken: string[]): Page[] {
  const done = past?.midnights;
  const ids = (done && done.ending !== 'host' ? done.taken ?? [] : []).filter((id) => taken.includes(id));
  if (ids.length === 0) return [];
  return [{
    scene: 'table.taken', who: [ids[0]],
    text: ids.length === 1
      ? `O nome de ${joinNames(ids)} estava na lista. Você se lembrava do retrato na escada, e ele continuava lá. No jantar, a pessoa sorria para o prato.`
      : `Os nomes de ${joinNames(ids)} estavam na lista. Você se lembrava dos retratos na escada, e eles continuavam lá. No jantar, as pessoas sorriam para o prato.`,
  }];
}
