import { FOOTPRINT, GRAVES, LAYOUT, WALL_PIECES } from '../data/layout';
import { DOOR_SIZE, GATED_DOORS, getGatedDoorCenter, ROOMS, WORLD_HEIGHT, WORLD_WIDTH } from '../data/world';

export interface Point {
  x: number;
  y: number;
}

export interface Block {
  x: number;
  y: number;
  w: number;
  h: number;
}

const CELL = 8;
/** Meia largura do corpo: folga mínima até qualquer obstáculo. */
const BODY = 7;
/** Do centro do boneco até os pés, que são o que ocupa o chão. */
export const FEET = 10;

/** Base de cada móvel que bloqueia, em coordenadas do mundo. */
export function furnitureBlocks(graves = 0): Block[] {
  const out: Block[] = [];
  const add = (roomX: number, roomY: number, piece: string, x: number, y: number) => {
    const size = FOOTPRINT[piece];
    if (size) out.push({ x: roomX + x - size[0] / 2, y: roomY + y - size[1], w: size[0], h: size[1] });
  };
  for (const room of ROOMS) {
    for (const [piece, x, y] of LAYOUT[room.id] ?? []) if (!WALL_PIECES.has(piece)) add(room.x, room.y, piece, x, y);
    if (room.id === 'cemetery') for (const [x, y] of GRAVES.slice(0, graves)) add(room.x, room.y, 'tomb', x, y);
  }
  return out;
}

/** Malha de passagem da mansão inteira: quem anda por ela desvia de paredes e móveis. */
export class NavGrid {
  private readonly cols = WORLD_WIDTH / CELL;
  private readonly rows = WORLD_HEIGHT / CELL;
  private readonly blocked = new Uint8Array(this.cols * this.rows);

  constructor(openGates: ReadonlySet<string> = new Set(), graves = 0) {
    this.blocked.fill(1);
    for (const r of ROOMS) this.paint({ x: r.x + 5 + BODY, y: r.y + 24, w: r.w - 10 - BODY * 2, h: r.h - 29 - BODY }, 0);
    const shut = GATED_DOORS.filter((d) => !openGates.has(d.id)).map(getGatedDoorCenter);
    for (const room of ROOMS) {
      for (const way of room.doorways) {
        const horizontal = way.side === 'top' || way.side === 'bottom';
        const x = horizontal ? room.x + way.offset : room.x + (way.side === 'right' ? room.w : 0);
        const y = horizontal ? room.y + (way.side === 'bottom' ? room.h : 0) : room.y + way.offset;
        if (shut.some((g) => Math.abs(g.x - x) < 2 && Math.abs(g.y - y) < 2)) continue;
        const half = DOOR_SIZE / 2 - BODY - 1;
        this.paint(horizontal ? { x: x - half, y: y - 26, w: half * 2, h: 56 } : { x: x - 26, y: y - half, w: 52, h: half * 2 }, 0);
      }
    }
    for (const b of furnitureBlocks(graves)) this.paint({ x: b.x - BODY, y: b.y - 5, w: b.w + BODY * 2, h: b.h + 10 }, 1);
  }

  private paint(b: Block, value: 0 | 1): void {
    for (let row = 0; row < this.rows; row++) {
      const cy = row * CELL + CELL / 2;
      if (cy < b.y || cy > b.y + b.h) continue;
      for (let col = 0; col < this.cols; col++) {
        const cx = col * CELL + CELL / 2;
        if (cx >= b.x && cx <= b.x + b.w) this.blocked[row * this.cols + col] = value;
      }
    }
  }

  private cell(p: Point): number {
    const col = Math.max(0, Math.min(this.cols - 1, Math.floor(p.x / CELL)));
    const row = Math.max(0, Math.min(this.rows - 1, Math.floor((p.y + FEET) / CELL)));
    return row * this.cols + col;
  }

  private center(cell: number): Point {
    return { x: (cell % this.cols) * CELL + CELL / 2, y: Math.floor(cell / this.cols) * CELL + CELL / 2 - FEET };
  }

  isFree(p: Point): boolean {
    return this.blocked[this.cell(p)] === 0;
  }

  /** Ponto livre mais próximo; o próprio ponto, se já estiver livre. */
  /** O pé de uma cama, sempre dentro do quarto dela: o ponto livre mais próximo pode estar do outro lado da parede. */
  bedside(bed: { room: string; x: number; y: number }): Point {
    const room = ROOMS.find((r) => r.id === bed.room)!;
    return this.nearestFree({ x: room.x + bed.x, y: room.y + bed.y }, room);
  }

  nearestFree(p: Point, inside?: { x: number; y: number; w: number; h: number }): Point {
    if (this.isFree(p)) return p;
    let best = p;
    let bestDistance = Infinity;
    for (let i = 0; i < this.blocked.length; i++) {
      if (this.blocked[i]) continue;
      const c = this.center(i);
      if (inside && (c.x < inside.x || c.y < inside.y || c.x > inside.x + inside.w || c.y > inside.y + inside.h)) continue;
      const d = (c.x - p.x) ** 2 + (c.y - p.y) ** 2;
      if (d < bestDistance) [best, bestDistance] = [c, d];
    }
    return best;
  }

  /** Caminho em pontos do boneco, já sem curvas desnecessárias. Vazio se não houver passagem. */
  path(from: Point, to: Point): Point[] {
    const start = this.cell(this.nearestFree(from));
    const goalPoint = this.nearestFree(to);
    const goal = this.cell(goalPoint);
    if (start === goal) return [goalPoint];
    const came = new Int32Array(this.cols * this.rows).fill(-1);
    came[start] = start;
    let frontier = [start];
    while (frontier.length > 0 && came[goal] < 0) {
      const next: number[] = [];
      for (const at of frontier) {
        const col = at % this.cols;
        for (const step of [1, -1, this.cols, -this.cols]) {
          const to2 = at + step;
          if ((step === 1 && col === this.cols - 1) || (step === -1 && col === 0) || to2 < 0 || to2 >= came.length) continue;
          if (this.blocked[to2] || came[to2] >= 0) continue;
          came[to2] = at;
          next.push(to2);
        }
      }
      frontier = next;
    }
    if (came[goal] < 0) return [];
    const cells: Point[] = [goalPoint];
    for (let at = came[goal]; at !== start; at = came[at]) cells.push(this.center(at));
    cells.reverse();

    const out: Point[] = [];
    let anchor = this.center(start);
    let i = 0;
    while (i < cells.length) {
      let far = i;
      for (let j = cells.length - 1; j > i; j--) {
        if (this.clearLine(anchor, cells[j])) {
          far = j;
          break;
        }
      }
      out.push(cells[far]);
      anchor = cells[far];
      i = far + 1;
    }
    return out;
  }

  private clearLine(a: Point, b: Point): boolean {
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3);
    for (let i = 0; i <= steps; i++) {
      if (!this.isFree({ x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps })) return false;
    }
    return true;
  }
}
