import { LAYOUT } from '../data/layout';
import { ROOMS } from '../data/world';
import type { Emitter } from '../systems/AudioSystem';

const LOOPS: Record<string, Emitter['loop']> = { fireplace: 'fire', stove: 'fire', clock: 'clock', fountain: 'water' };

/** Lareiras, relógios e fontes da casa, no lugar em que estão. */
export function houseEmitters(): Emitter[] {
  return ROOMS.flatMap((room) => (LAYOUT[room.id] ?? [])
    .filter(([piece]) => LOOPS[piece])
    .map(([piece, x, y]) => ({ loop: LOOPS[piece], x: room.x + x, y: room.y + y, roomId: room.id })));
}
