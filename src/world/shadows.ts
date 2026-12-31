/** Contas das sombras. Sem Phaser: os testes leem o mesmo arquivo que desenha a casa. */
export interface Point { x: number; y: number }
export interface Bounds extends Point { w: number; h: number }
/** Uma luz vista do chão: onde ela está apoiada, até onde alcança e com que força. */
export interface Source extends Point { reach: number; power: number }
export interface Cast { angle: number; length: number; alpha: number }

/** Perto demais da chama, a sombra some debaixo da própria pessoa. */
const UNDER = 10;

/** A sombra que uma luz faz de algo com altura `tall`, sem atravessar a parede do cômodo. */
export function cast(foot: Point, light: Source, room: Bounds, tall: number): Cast | null {
  const [dx, dy] = [foot.x - light.x, foot.y - light.y];
  const d = Math.hypot(dx, dy);
  if (d >= light.reach || d < 0.01) return null;
  const near = Math.min(1, Math.max(0, (d - UNDER) / 14));
  const alpha = light.power * near * (1 - d / light.reach);
  if (alpha < 0.02) return null;
  const angle = Math.atan2(dy, dx);
  // Quanto mais longe da luz, mais comprida; na vertical a vista de cima encurta
  const free = tall * Math.min(1.9, 0.6 + d / 75) * (1 - 0.3 * Math.abs(Math.sin(angle)));
  return { angle, length: Math.min(free, toWall(foot, angle, room)), alpha };
}

/** Distância do ponto até a parede do cômodo naquela direção. */
export function toWall(from: Point, angle: number, room: Bounds): number {
  const [cx, cy] = [Math.cos(angle), Math.sin(angle)];
  const x = cx > 1e-6 ? (room.x + room.w - from.x) / cx : cx < -1e-6 ? (room.x - from.x) / cx : Infinity;
  const y = cy > 1e-6 ? (room.y + room.h - from.y) / cy : cy < -1e-6 ? (room.y - from.y) / cy : Infinity;
  return Math.max(0, Math.min(x, y));
}

/**
 * As duas sombras mais fortes. Cada uma perde a força da terceira colocada,
 * então nenhuma aparece ou some de repente quando a ordem muda.
 */
export function strongest(all: Array<Cast | null>): Cast[] {
  const list = all.filter((c): c is Cast => c !== null).sort((a, b) => b.alpha - a.alpha);
  const third = list[2]?.alpha ?? 0;
  return list.slice(0, 2).map((c) => ({ ...c, alpha: c.alpha - third }));
}

/** Contorno da sombra de um móvel: a base e a base empurrada para longe da luz. */
export function sweep(base: Bounds, angle: number, length: number, room: Bounds, round = false): Point[] {
  const [ox, oy] = [Math.cos(angle) * length, Math.sin(angle) * length];
  const edge = round
    ? Array.from({ length: 12 }, (_, i) => [0.5 + Math.cos((i * Math.PI) / 6) / 2, 0.5 + Math.sin((i * Math.PI) / 6) / 2])
    : [[0, 0], [1, 0], [1, 1], [0, 1]];
  const corners = edge.map(([x, y]) => ({ x: base.x + x * base.w, y: base.y + y * base.h }));
  const inside = (p: Point): Point => ({
    x: Math.min(room.x + room.w, Math.max(room.x, p.x)),
    y: Math.min(room.y + room.h, Math.max(room.y, p.y)),
  });
  return hull([...corners, ...corners.map((p) => ({ x: p.x + ox, y: p.y + oy }))].map(inside));
}

/** Envoltória convexa, em ordem. */
function hull(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const half = (list: Point[]): Point[] => {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length > 1) {
        const [a, b] = [out[out.length - 2], out[out.length - 1]];
        if ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}
