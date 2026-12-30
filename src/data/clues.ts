import { Rng } from '../core/rng';
import { nameOf, NPCData } from './npcs';
import { inRoom, NIGHT_ROOMS } from './rooms';
import { TRAIT_KINDS, TraitFact, TraitKind, Traits } from './traits';
import type { Rules } from '../systems/rules';
import { falseTrait, NightRecord } from '../systems/CaseFile';

export interface Clue {
  id: string;
  room: string;
  description: string;
  night: number;
  /** Traços que a pista atribui ao autor. */
  traits: TraitFact[];
  /** Pacto da Cripta: exatamente um destes nomes é Traidor. */
  names?: string[];
  /** Plantada pelos Traidores para incriminar outra pessoa. */
  planted: boolean;
  /** Quem a pista realmente incrimina (nunca mostrado ao jogador). */
  ownerId: string;
  dayAvailable: number;
  collected: boolean;
}

const TRAIT_TEXT: Record<TraitKind, Record<string, string[]>> = {
  hair: {
    escuro: ['Preso numa farpa da porta, um fio de cabelo escuro.', 'Um fio de cabelo escuro sobre o mármore claro.'],
    castanho: ['Preso numa farpa da porta, um fio de cabelo castanho.', 'Um fio de cabelo castanho sobre o mármore claro.'],
    grisalho: ['Preso numa farpa da porta, um fio de cabelo grisalho.', 'Um fio de cabelo grisalho sobre o tapete escuro.'],
  },
  shoes: {
    botas: ['Pegadas de solado grosso, com lama nos sulcos: botas.', 'Marca de salto largo no assoalho. Alguém de botas parou aqui.'],
    sapatos: ['Pegadas lisas e estreitas: sapatos sociais, não botas.', 'O pó guarda a marca de um sapato fino, de sola lisa.'],
  },
  hand: {
    destra: ['O ferrolho foi forçado da esquerda para a direita: trabalho de mão direita.', 'Um risco de faca na madeira, no ângulo de quem usa a mão direita.'],
    canhota: ['O ferrolho foi forçado da direita para a esquerda: trabalho de mão esquerda.', 'A tinta borrada num bilhete denuncia: quem escreveu é canhoto.'],
  },
  scent: {
    tabaco: ['Um cheiro de tabaco ainda preso na cortina.', 'Cinza de cachimbo esmagada no chão, cheirando a tabaco.'],
    lavanda: ['Um lenço caído, com perfume de lavanda.', 'O ar parado guarda um rastro de lavanda.'],
    canela: ['Um cheiro doce de canela, fora de lugar aqui.', 'Um papel de bala de canela, amassado às pressas.'],
  },
};

/** Marca discreta das pistas plantadas: quem lê com atenção percebe. */
export const PLANTED_TELL = 'Está bem à vista, no centro do cômodo, como se quisesse ser encontrado.';

/** Rastros de uma noite: um na cena, um no caminho e, às vezes, um falso. */
export function generateNightClues(rng: Rng, record: NightRecord, traits: Record<string, Traits>, plants: Rules['plants'] = 'sometimes'): Clue[] {
  const { night, crimeRoom, culpritId } = record;
  const culprit = traits[culpritId];
  const kinds = rng.shuffle(TRAIT_KINDS);
  const trailRooms = rng.shuffle([...NIGHT_ROOMS, 'foyer'].filter((r) => r !== crimeRoom));
  const make = (id: string, room: string, fact: TraitFact, planted: boolean): Clue => ({
    id: `clue_${id}_${night}`,
    room,
    night,
    traits: [fact],
    planted,
    ownerId: culpritId,
    dayAvailable: night + 1,
    collected: false,
    description: rng.pick(TRAIT_TEXT[fact.kind][fact.value]) + (planted ? ` ${PLANTED_TELL}` : ''),
  });

  const clues = [
    make('scene', crimeRoom, { kind: kinds[0], value: culprit[kinds[0]] }, false),
    make('trail', trailRooms[0], { kind: kinds[1], value: culprit[kinds[1]] }, false),
  ];
  const plant = plants === 'always' || (plants === 'sometimes' && night > 0 && rng.chance(0.4));
  if (plant) clues.push(make('plant', trailRooms[1], falseTrait(rng, culprit), true));
  return clues;
}

/** Provas das salas ocultas: exigem explorar a mansão e recompensam bem. */
export function generateHiddenClues(rng: Rng, npcs: NPCData[], traits: Record<string, Traits>, traitorIds: string[]): Clue[] {
  const [first, second = first] = rng.shuffle(traitorIds);
  const [ka, kb] = rng.shuffle(TRAIT_KINDS);
  const cloak = [ka, kb].map((kind) => TRAIT_TEXT[kind][traits[first][kind]][0]).join(' ');
  const decoys = rng.shuffle(npcs.filter((n) => n.role === 'faithful')).slice(0, 2).map((n) => n.id);
  const names = rng.shuffle([second, ...decoys]);
  return [
    {
      id: 'clue_ritual', room: 'basement', night: -1, planted: false, ownerId: first,
      traits: [ka, kb].map((kind) => ({ kind, value: traits[first][kind] })),
      dayAvailable: 2, collected: false,
      description: `Um manto negro dobrado atrás dos caixotes, de quem jurou lealdade e mentiu. Junto dele: ${cloak}`,
    },
    {
      id: 'clue_crypt', room: 'crypt', night: -1, planted: false, ownerId: second, traits: [], names,
      dayAvailable: 3, collected: false,
      description:
        `Um pacto sobre o túmulo central. Três nomes no papel: ${names.map(nameOf).join(', ')}. ` +
        'Só um deles tem ao lado uma gota de sangue seco, mas a umidade apagou qual.',
    },
  ];
}

export function clueOrigin(clue: Clue): string {
  if (clue.night < 0) return inRoom(clue.room);
  return `${clue.night === 0 ? 'véspera' : `noite ${clue.night}`}, ${inRoom(clue.room)}`;
}
