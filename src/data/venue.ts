import { HOUSE_LAYOUT_BEDS } from './beds';
import { NIGHT_ROOMS } from './rooms';
import { SECRETS } from './secrets';
import { TRAIN_BEDS, TRAIN_GATES, TRAIN_KEYS, TRAIN_KNOWN, TRAIN_LEVERS, TRAIN_NIGHT_ROOMS, TRAIN_ROOMS, TRAIN_SECRETS, TRAIN_SPAWN, TRAIN_WINGS, TRAIN_WORLD } from './train/place';
import { GATED_DOORS, KEY_ITEMS, PLAYER_SPAWN, ROOMS, SECRET_LEVERS, setWorldSize, WINGS, WORLD_HEIGHT, WORLD_WIDTH } from './world';

/**
 * Onde o caso se passa. O jogo inteiro lê `ROOMS`, `NIGHT_ROOMS` e companhia:
 * trocar de lugar é trocar o conteúdo dessas listas. Um lugar novo entra aqui.
 */
export type VenueId = 'mansion' | 'train';

interface Places {
  rooms: typeof ROOMS; wings: typeof WINGS; gates: typeof GATED_DOORS; keys: typeof KEY_ITEMS; levers: typeof SECRET_LEVERS; night: string[]; secrets: typeof SECRETS;
  size: { w: number; h: number }; spawn: { x: number; y: number };
}

/** O que muda de lugar para lugar sem passar pelo mapa. */
export interface Venue {
  id: VenueId;
  title: string;
  /** O que todo convidado conhece ao chegar. */
  known: string[];
  beds: Array<{ room: string; x: number; y: number }>;
  /** Cômodos escondidos: o do manto e o do pacto. */
  vault: string;
  crypt: string;
  /** Onde se chora um morto, e onde se foge dos outros. */
  mourn: { room: string; piece: string };
  shun: { room: string; piece: string };
  /** De onde o jogador sai quando vigia de madrugada. */
  watch: { x: number; y: number };
}

export const VENUES: Record<VenueId, Venue> = {
  mansion: {
    id: 'mansion', title: 'Mansão Velhart', known: ['foyer', 'hall', 'library', 'office', 'corridor', 'kitchen', 'council'], beds: HOUSE_LAYOUT_BEDS, vault: 'basement', crypt: 'crypt',
    mourn: { room: 'cemetery', piece: 'statue' }, shun: { room: 'observatory', piece: 'chairFront' }, watch: { x: 368, y: 470 },
  },
  train: {
    id: 'train', title: 'Noturno de Velhart', known: TRAIN_KNOWN, beds: TRAIN_BEDS, vault: 'engine', crypt: 'sealed',
    mourn: { room: 'mirador', piece: 'armchair' }, shun: { room: 'freight', piece: 'hay' }, watch: { x: TRAIN_ROOMS[5].x + 20, y: TRAIN_ROOMS[5].y + 104 },
  },
};

const PLACES: Record<VenueId, Places> = {
  mansion: { rooms: [...ROOMS], wings: [...WINGS], gates: [...GATED_DOORS], keys: [...KEY_ITEMS], levers: [...SECRET_LEVERS], night: [...NIGHT_ROOMS], secrets: [...SECRETS], size: { w: WORLD_WIDTH, h: WORLD_HEIGHT }, spawn: { ...PLAYER_SPAWN } },
  train: { rooms: TRAIN_ROOMS, wings: TRAIN_WINGS, gates: TRAIN_GATES, keys: TRAIN_KEYS, levers: TRAIN_LEVERS, night: TRAIN_NIGHT_ROOMS, secrets: TRAIN_SECRETS, size: TRAIN_WORLD, spawn: TRAIN_SPAWN },
};

let current: VenueId = 'mansion';
export const venueNow = (): Venue => VENUES[current];
export const onTrain = (): boolean => current === 'train';

const swap = <T>(list: T[], next: T[]): void => {
  list.splice(0, list.length, ...next);
};

/** Muda o jogo de lugar. Quem começa ou retoma uma partida chama antes de qualquer sorteio. */
export function useVenue(id: VenueId): void {
  if (id === current) return;
  current = id;
  const p = PLACES[id];
  swap(ROOMS, p.rooms);
  swap(WINGS, p.wings);
  swap(GATED_DOORS, p.gates);
  swap(KEY_ITEMS, p.keys);
  swap(SECRET_LEVERS, p.levers);
  swap(NIGHT_ROOMS, p.night);
  swap(SECRETS, p.secrets);
  setWorldSize(p.size.w, p.size.h);
  Object.assign(PLAYER_SPAWN, p.spawn);
}
