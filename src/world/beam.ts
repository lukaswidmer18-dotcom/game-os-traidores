import type { Point } from './shadows';

/** Contas do feixe da lanterna. Sem Phaser, para os testes. */
export interface Box { x: number; y: number; w: number; h: number }

/** Metade da abertura do feixe e até onde ele chega. */
export const SPREAD = 0.46;
export const REACH = 178;
const RAYS = 36;

/** Diferença entre dois ângulos, de -π a π. */
export function turn(from: number, to: number): number {
  const d = (to - from) % (Math.PI * 2);
  return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d;
}

/** Até onde um raio vai antes da primeira parede. Quem segura a lanterna dentro da grossura de uma parede não a acende. */
export function ray(from: Point, angle: number, walls: Box[], reach = REACH): number {
  const [cx, cy] = [Math.cos(angle), Math.sin(angle)];
  let best = reach;
  for (const b of walls) {
    let [near, far] = [-Infinity, Infinity];
    for (const [o, c, lo, hi] of [[from.x, cx, b.x, b.x + b.w], [from.y, cy, b.y, b.y + b.h]]) {
      if (Math.abs(c) < 1e-9) {
        if (o < lo || o > hi) near = Infinity;
        continue;
      }
      const [p, q] = [(lo - o) / c, (hi - o) / c];
      near = Math.max(near, Math.min(p, q));
      far = Math.min(far, Math.max(p, q));
    }
    if (near <= far && near > 0 && near < best) best = near;
  }
  return best;
}

/** O contorno do feixe: a lanterna e a ponta de cada raio. `part` estreita o leque. */
export function fan(from: Point, angle: number, walls: Box[], part = 1): Point[] {
  const close = walls.filter((b) => b.x < from.x + REACH && b.x + b.w > from.x - REACH && b.y < from.y + REACH && b.y + b.h > from.y - REACH);
  return [from, ...Array.from({ length: RAYS + 1 }, (_, i) => {
    const a = angle + (i / RAYS - 0.5) * 2 * SPREAD * part;
    const d = ray(from, a, close);
    return { x: from.x + Math.cos(a) * d, y: from.y + Math.sin(a) * d };
  })];
}

/** Quanto o feixe pega neste ponto: 1 no meio, 0 fora dele, na borda do alcance ou atrás de uma parede. */
export function litBy(from: Point, angle: number, at: Point, walls: Box[]): number {
  const d = Math.hypot(at.x - from.x, at.y - from.y);
  if (d >= REACH) return 0;
  const toward = Math.atan2(at.y - from.y, at.x - from.x);
  // De perto, a pessoa ocupa mais do que o centro dela
  const off = Math.max(0, Math.abs(turn(angle, toward)) - Math.atan2(9, Math.max(9, d)));
  const across = 1 - off / SPREAD;
  if (across <= 0 || ray(from, toward, walls, d) < d - 6) return 0;
  return Math.min(1, across * 1.8) * Math.min(1, (1 - d / REACH) * 2.4);
}
