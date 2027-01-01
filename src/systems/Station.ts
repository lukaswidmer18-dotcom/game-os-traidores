import { Rng } from '../core/rng';
import { Clue, reword } from '../data/clues';
import { nameOf } from '../data/npcs';
import { inRoom } from '../data/rooms';
import { lineOf, STATION_TEXT, STATIONS, TABLE_CAR } from '../data/train/line';
import { onTrain } from '../data/venue';
import type { Happening, Outcome } from './Happenings';
import { ask } from './InterrogationSystem';
import { fill, fresh } from './Lines';
import type { RunState } from './RunState';
import { readPlace } from './Search';

/** A prova que pode ir embora na parada de hoje, e por que porta. */
function atRisk(run: RunState): { clue: Clue; side: 'front' | 'rear' } | null {
  const rng = new Rng(run.seed ^ (run.day * 0x2c1b3c6d) ^ 0x7a);
  const loose = rng.shuffle(run.clueSystem.getAvailable(run.day).filter((c) => c.plain && c.night >= 0 && lineOf(c.room) !== lineOf(TABLE_CAR)));
  return loose[0] ? { clue: loose[0], side: lineOf(loose[0].room) > lineOf(TABLE_CAR) ? 'front' : 'rear' } : null;
}

/** Todo dia, no meio das perguntas, o trem para. É o que interrompe o dia neste lugar. */
export function drawStation(run: RunState): Happening | null {
  if (!onTrain()) return null;
  const station = STATIONS[(run.day - 1) % STATIONS.length];
  const risk = atRisk(run);
  const seeker = !run.isPlayerTraitor();
  const about = askAbout(run);
  const wire = about && seeker ? [{ id: 'wire', label: `Usar o telégrafo e perguntar por ${nameOf(about)}` }] : [];
  if (!seeker) {
    return { id: 'station', title: station, who: [], clues: risk ? [risk.clue.id] : [], text: fill(fresh('parada:calma', STATION_TEXT.calm), { estacao: station }),
      choices: [...(risk ? [{ id: 'dump', label: 'Jogar um rastro seu entre os trilhos' }] : []), { id: 'legs', label: 'Andar na plataforma, à vista de todos' }] };
  }
  const text = fill(fresh(risk ? 'parada:prova' : 'parada:calma', risk ? STATION_TEXT.loose : STATION_TEXT.calm), { estacao: station });
  return {
    id: 'station', title: station, who: [], clues: risk ? [risk.clue.id] : [], text: risk ? `${text} ${STATION_TEXT.hint}` : text,
    choices: risk ? [{ id: 'rear', label: 'Vigiar a porta da cauda' }, { id: 'front', label: 'Vigiar a porta da frente' }, ...wire] : [...wire, { id: 'legs', label: 'Esticar as pernas na plataforma' }],
  };
}

/** De quem ainda não se conhece o motivo. */
function askAbout(run: RunState): string | undefined {
  return new Rng(run.seed ^ (run.day * 0x5bd1e995)).shuffle(run.aliveNPCs).find((n) => !run.notebook.motives.includes(n.id) && !run.isTaken(n.id))?.id;
}

export function settleStation(run: RunState, choice: string): Outcome {
  const risk = atRisk(run);
  const gone = (): string[] => {
    if (!risk) return [];
    risk.clue.expires = run.day - 1;
    return [risk.clue.id];
  };
  if (choice === 'legs') {
    run.aliveNPCs.forEach((n) => run.trustSystem.changeTrust(n.id, 4));
    return { text: STATION_TEXT.legs, note: 'Todos confiam um pouco mais em você.' };
  }
  if (choice === 'dump') {
    run.changeThreat(7);
    return { gone: gone(), text: 'Você desce, abaixa-se como quem amarra o sapato e volta sem o embrulho.', note: `O rastro ${inRoom(risk!.clue.room)} sumiu. Alguém na janela pode ter visto.` };
  }
  if (choice === 'wire') {
    const about = askAbout(run)!;
    ask(run, run.npc(about)!, 'motive');
    const lost = gone();
    return { gone: lost, text: `${fill(STATION_TEXT.wire, { nome: nameOf(about), dica: run.grudgeOf(about).title })}${lost.length > 0 ? ` ${STATION_TEXT.wireLost}` : ''}`, note: `Motivo de ${nameOf(about)} no Livro.` };
  }
  const side = choice === 'front' ? 'da frente' : 'da cauda';
  if (!risk || risk.side !== choice) return { gone: gone(), text: fill(STATION_TEXT.missed, { lado: side }), note: risk ? `O que havia ${inRoom(risk.clue.room)} se perdeu.` : undefined };
  const saved = run.clueSystem.collect(risk.clue.id) as Clue;
  reword(saved);
  const more = saved.count !== undefined ? ` ${readPlace(run, saved)}` : saved.lost ? ' De quem é? Decida no Livro.' : '';
  return { gone: [saved.id], text: `${fill(STATION_TEXT.caught, { lado: side, pista: saved.description })}${more}`, note: `Estava ${inRoom(saved.room)}. Agora está no Livro.` };
}
