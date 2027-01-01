import { Rng } from '../core/rng';
import { nameOf, NPCData } from './npcs';
import { inRoom, NIGHT_ROOMS } from './rooms';
import { BELONGINGS, CLOAKS, COMPANY, EXCLUSIONS, NOBODY, OPEN_AIR, PACTS, TRAIN_PACTS, PLANTED_TELLS, TRAILS } from './traces';
import { onTrain, venueNow } from './venue';
import { TRAIT_KINDS, TRAIT_VALUES, TraitFact, TraitKind, Traits } from './traits';
import { fresh } from '../systems/Lines';
import type { Rules } from '../systems/rules';
import type { CrimeId } from './crimes';
import type { TrapKind } from './traps';
import { falseTrait, NightRecord } from '../systems/CaseFile';

export interface Clue {
  id: string;
  room: string;
  description: string;
  night: number;
  /** Traços que a pista atribui ao autor. */
  traits: TraitFact[];
  /** Traços que o autor com certeza NÃO tem. */
  not?: TraitFact[];
  /** Quantas pessoas estiveram neste cômodo naquela noite. */
  count?: number;
  /** Objeto perdido. O dono é `ownerId`; o jogador dá um palpite. */
  lost?: boolean;
  guess?: string | null;
  /** Um Traidor limpou esta pista antes de você. */
  washed?: boolean;
  /** Deixada por quem limpou: `ownerId` é quem limpou, não quem matou. */
  wash?: boolean;
  /** Qual aviso de pista plantada foi usado. */
  tell?: string;
  /** Pacto da Cripta: exatamente um destes nomes é Traidor. */
  names?: string[];
  /** Plantada pelos Traidores para incriminar outra pessoa. */
  planted: boolean;
  /** Quem a pista realmente incrimina (nunca mostrado ao jogador). */
  ownerId: string;
  dayAvailable: number;
  collected: boolean;
  /** Pista comum: o texto pode ser dito de vários jeitos. As especiais têm o seu. */
  plain?: boolean;
  /** Nasceu de uma armadilha do jogador, armada para esta pessoa. */
  trap?: TrapKind;
  about?: string;
  /** Só a lanterna mostra. `hidden` até a luz bater nela. */
  lamp?: boolean;
  hidden?: boolean;
  /** Quem estudou a pista e disse que ela foi posta ali. */
  doubtedBy?: string;
  /** Último dia em que ainda existe. A chuva apaga alguns rastros. */
  expires?: number;
}

const place = (room: string): 'inside' | 'outside' => (OPEN_AIR.has(room) ? 'outside' : 'inside');

/** Todas as formas de contar esta pista, quando ela tem mais de uma. */
function phrasings(clue: Pick<Clue, 'room' | 'traits' | 'not' | 'count' | 'lost' | 'ownerId'>): string[] {
  if (clue.lost) return BELONGINGS[clue.ownerId];
  if (clue.count !== undefined) return clue.count === 0 ? NOBODY[place(clue.room)] : COMPANY[place(clue.room)][Math.min(3, clue.count)];
  if (clue.not?.length) return EXCLUSIONS[clue.not[0].kind]![clue.not[0].value];
  const [fact] = clue.traits;
  return TRAILS[place(clue.room)][fact.kind][fact.value];
}

/**
 * O caso decide O QUE a pista diz; as palavras são escolhidas quando ela é
 * lida, entre as que este jogador ainda não leu.
 */
export function reword(clue: Clue): void {
  if (!clue.plain) return;
  const [fact] = clue.not?.length ? clue.not : clue.traits;
  const group = clue.lost ? `objeto:${clue.ownerId}` : clue.count !== undefined ? `lugar:${clue.count}:${place(clue.room)}` : `${clue.not?.length ? 'exclui' : 'rastro'}:${fact.kind}:${fact.value}:${place(clue.room)}`;
  clue.description = fresh(group, phrasings(clue));
  if (clue.planted) {
    clue.tell = fresh('plantada', PLANTED_TELLS.filter((t) => place(clue.room) === 'inside' ? !t.startsWith('Choveu') : !/cômodo|poeira|pó|criada|vela/.test(t)));
    clue.description += ` ${clue.tell}`;
  }
}

/** Rastros de uma noite: um na cena, um no caminho e, às vezes, um falso. */
export function generateNightClues(rng: Rng, record: NightRecord, traits: Record<string, Traits>, plants: Rules['plants'] = 'sometimes', crime: CrimeId = 'theft', seed = 0): Clue[] {
  const { night, crimeRoom, culpritId } = record;
  const culprit = traits[culpritId];
  const kinds = rng.shuffle(TRAIT_KINDS);
  const trailRooms = rng.shuffle([...NIGHT_ROOMS, ...(onTrain() ? [] : ['foyer'])].filter((r) => r !== crimeRoom));
  const make = (id: string, room: string, fact: TraitFact, planted: boolean): Clue => ({
    id: `clue_${id}_${night}`,
    room,
    night,
    traits: [fact],
    planted,
    ownerId: culpritId,
    dayAvailable: night + 1,
    collected: false,
    plain: true,
    description: rng.pick(TRAILS[place(room)][fact.kind][fact.value]) + (planted ? ` ${PLANTED_TELLS[4]}` : ''),
    ...(planted ? { tell: PLANTED_TELLS[4] } : {}),
  });

  const clues = [
    make('scene', crimeRoom, { kind: kinds[0], value: culprit[kinds[0]] }, false),
    make('trail', trailRooms[0], { kind: kinds[1], value: culprit[kinds[1]] }, false),
  ];
  if (night === 0) openingClues(rng, clues, crime, culprit, culpritId, Object.keys(traits));
  const plant = plants === 'always' || (plants === 'sometimes' && night > 0 && rng.chance(0.4));
  if (plant) clues.push(make('plant', trailRooms[1], falseTrait(rng, culprit), true));
  if (culpritId !== 'player') varyClues(new Rng(seed ^ ((night + 1) * 0x3ade68b1)), clues, record, culprit, seed);
  return clues;
}

/**
 * Além do rastro, cada noite traz uma pista que se resolve de outro jeito: um
 * lugar para comparar com os álibis, um objeto que precisa de dono, ou os dois.
 * Depois da véspera, o segundo rastro às vezes só exclui.
 */
function varyClues(rng: Rng, clues: Clue[], record: NightRecord, culprit: Traits, seed: number): void {
  const { night, crimeRoom, culpritId, truth, claims, victimId } = record;
  const trail = clues[1];
  if (night > 0 && rng.chance(0.5)) {
    const kind = rng.pick<'hair' | 'scent'>(['hair', 'scent']);
    trail.not = [{ kind, value: rng.pick(TRAIT_VALUES[kind].filter((v) => v !== culprit[kind])) }];
    trail.traits = [];
  }
  const used = new Set([crimeRoom, ...clues.map((c) => c.room)]);
  const base = { night, traits: [], planted: false, dayAvailable: night + 1, collected: false, plain: true };
  const people = (room: string) => Object.values(truth).filter((r) => r === room).length;

  // Na véspera, só uma das duas, para não pesar no primeiro dia. Depois há mais a olhar do que tempo
  if (night > 0 || (seed & 1) === 0) {
    // O álibi do culpado é o que mais se quer conferir, mas nem sempre é ele
    const claimed = [...new Set(Object.values(claims).map((c) => c.room))].filter((r) => !used.has(r));
    const alibi = claims[culpritId]?.room;
    const room = alibi && !used.has(alibi) && rng.chance(0.5) ? alibi : claimed.length > 0 ? rng.pick(claimed) : null;
    if (room) used.add(room);
    if (room) clues.push({ ...base, id: `clue_place_${night}`, room, count: people(room), ownerId: culpritId, description: '' });
  }
  if (night > 0 || (seed & 1) === 1) {
    // O culpado passou por um cômodo vazio; os outros perderam o objeto onde de fato estavam
    const empty = NIGHT_ROOMS.filter((r) => !used.has(r) && people(r) === 0 && r !== claims[culpritId]?.room);
    const others = Object.keys(truth).filter((id) => id !== culpritId && id !== victimId && !used.has(truth[id]));
    const guilty = empty.length > 0 && (others.length === 0 || rng.chance(0.4));
    const ownerId = guilty ? culpritId : others.length > 0 ? rng.pick(others) : null;
    if (ownerId) clues.push({ ...base, id: `clue_lost_${night}`, room: guilty ? rng.pick(empty) : truth[ownerId], lost: true, guess: null, ownerId, description: '' });
  }
  for (const clue of clues) if (clue.plain && !clue.planted && (clue.description === '' || clue.not)) clue.description = rng.pick(phrasings(clue));
}

const CRIME_SCENE: Partial<Record<CrimeId, { kind: TraitKind; text: Record<string, string> }>> = {
  poison: { kind: 'scent', text: {
    tabaco: 'No fundo da taça, uma borra amarga. Na haste, onde a mão segurou, cheiro de tabaco.',
    lavanda: 'No fundo da taça, uma borra amarga. O guardanapo em volta dela cheira a lavanda.',
    canela: 'No fundo da taça, uma borra amarga. Por cima do vinho, um cheiro de canela que não é da receita.',
  } },
  arson: { kind: 'shoes', text: {
    botas: 'Na cinza ainda morna, pegadas de solado grosso saindo da última baia. Botas.',
    sapatos: 'Na cinza ainda morna, pegadas estreitas e lisas saindo da última baia. Sapatos, não botas.',
  } },
};

/** Lugares longe de tudo, bons para esconder um homem amarrado. */
const HIDEAWAYS = ['boathouse', 'observatory', 'cemetery', 'laundry', 'theater'];

/** Cada crime troca uma das duas pistas da véspera por outra do mesmo valor. */
function openingClues(rng: Rng, clues: Clue[], crime: CrimeId, culprit: Traits, culpritId: string, everyone: string[]): void {
  const [scene, trail] = clues;
  const special = CRIME_SCENE[crime];
  if (special) {
    // O rastro não pode repetir o traço que a cena já entrega
    if (trail.traits[0].kind === special.kind) {
      const [{ kind }] = scene.traits;
      const other = kind === special.kind ? TRAIT_KINDS.find((k) => k !== special.kind)! : kind;
      trail.traits = [{ kind: other, value: culprit[other] }];
      trail.description = rng.pick(TRAILS[place(trail.room)][other][culprit[other]]);
    }
    scene.traits = [{ kind: special.kind, value: culprit[special.kind] }];
    scene.description = special.text[culprit[special.kind]];
    scene.plain = false;
  }
  if (crime === 'arson') trail.expires = 1;
  if (culpritId === 'player') return;
  if (crime === 'blackmail') {
    const others = rng.shuffle(everyone.filter((id) => id !== culpritId && id !== 'player')).slice(0, 2);
    trail.names = rng.shuffle([culpritId, ...others]);
    trail.traits = [];
    trail.plain = false;
    trail.description = `Uma folha do mesmo papel da ameaça, ainda com restos de cola. Só três quartos têm deste bloco: ${trail.names.map(nameOf).join(', ')}.`;
  }
  if (crime === 'kidnap') {
    const kinds = rng.shuffle(TRAIT_KINDS).slice(0, 2);
    trail.room = rng.pick(HIDEAWAYS);
    trail.plain = false;
    trail.traits = kinds.map((kind) => ({ kind, value: culprit[kind] }));
    trail.description = `O caseiro está amarrado, com frio, vivo. Não viu o rosto de quem o carregou, mas se lembra de duas coisas. ${kinds.map((kind) => MEMORY_TEXT[kind][culprit[kind]]).join(' ')}`;
  }
}

const MEMORY_TEXT: Record<TraitKind, Record<string, string>> = {
  hair: { escuro: 'O cabelo era escuro.', castanho: 'O cabelo era castanho.', grisalho: 'O cabelo era grisalho.' },
  shoes: { botas: 'Andava de botas.', sapatos: 'Andava de sapatos, sem fazer barulho.' },
  hand: { destra: 'Deu o nó com a mão direita.', canhota: 'Deu o nó com a mão esquerda.' },
  scent: { tabaco: 'Cheirava a tabaco.', lavanda: 'Cheirava a lavanda.', canela: 'Cheirava a canela.' },
};

/** Provas das salas ocultas: exigem explorar a mansão e recompensam bem. */
export function generateHiddenClues(rng: Rng, npcs: NPCData[], traits: Record<string, Traits>, traitorIds: string[]): Clue[] {
  const [first, second = first] = rng.shuffle(traitorIds);
  const [ka, kb] = rng.shuffle(TRAIT_KINDS);
  const cloak = [ka, kb].map((kind) => rng.pick(TRAILS.inside[kind][traits[first][kind]].slice(0, 4))).join(' ');
  const decoys = rng.shuffle(npcs.filter((n) => n.role === 'faithful')).slice(0, 2).map((n) => n.id);
  const names = rng.shuffle([second, ...decoys]);
  return [
    {
      id: 'clue_ritual', room: venueNow().vault, night: -1, planted: false, ownerId: first,
      traits: [ka, kb].map((kind) => ({ kind, value: traits[first][kind] })),
      dayAvailable: 2, collected: false,
      description: `${rng.pick(CLOAKS)} ${cloak}`,
    },
    {
      id: 'clue_crypt', room: venueNow().crypt, night: -1, planted: false, ownerId: second, traits: [], names,
      dayAvailable: 3, collected: false,
      description:
        rng.pick(onTrain() ? TRAIN_PACTS : PACTS)(names.map(nameOf).join(', ')),
    },
  ];
}

export function clueOrigin(clue: Clue): string {
  if (clue.night < 0) return inRoom(clue.room);
  return `${clue.night === 0 ? 'véspera' : `noite ${clue.night}`}, ${inRoom(clue.room)}`;
}

/** Com um bode expiatório escolhido, a pista falsa descreve essa pessoa, e às vezes sobra um objeto dela. */
export function frame(clues: Clue[], record: NightRecord, traits: Record<string, Traits>, goat: string, rng: Rng): void {
  const culprit = traits[record.culpritId];
  const kinds = rng.shuffle(TRAIT_KINDS.filter((k) => traits[goat][k] !== culprit[k]));
  const plant = clues.find((c) => c.planted);
  if (plant && kinds.length > 0) {
    plant.traits = [{ kind: kinds[0], value: traits[goat][kinds[0]] }];
    plant.description = `${rng.pick(phrasings(plant))} ${plant.tell}`;
  }
  const used = new Set([record.crimeRoom, ...clues.map((c) => c.room), record.claims[goat]?.room]);
  const empty = NIGHT_ROOMS.filter((r) => !used.has(r) && !Object.values(record.truth).includes(r));
  if (record.night === 0 || empty.length === 0 || clues.some((c) => c.lost && c.ownerId === goat)) return;
  const tell = PLANTED_TELLS[4];
  clues.push({
    id: `clue_frame_${record.night}`, room: rng.pick(empty), night: record.night, traits: [], planted: true, plain: true, lost: true, guess: null, ownerId: goat,
    tell, dayAvailable: record.night + 1, collected: false, description: `${rng.pick(BELONGINGS[goat])} ${tell}`,
  });
}
