import { describe, expect, it } from 'vitest';
import { fan, litBy, ray, REACH, SPREAD, turn } from '../src/world/beam';

const from = { x: 0, y: 0 };
/** Uma parede a 60, com um vão de porta no meio. */
const wall = [{ x: 60, y: -200, w: 10, h: 180 }, { x: 60, y: 20, w: 10, h: 180 }];

describe('feixe da lanterna', () => {
  it('para na parede e passa pela porta aberta', () => {
    expect(ray(from, 0, wall)).toBe(REACH);
    expect(ray(from, 0, [...wall, { x: 60, y: -20, w: 8, h: 40 }])).toBeCloseTo(60);
    expect(ray(from, 0.6, wall) * Math.cos(0.6)).toBeCloseTo(60);
    for (const p of fan(from, 0, wall)) if (p.x > 60.01) expect(Math.abs((p.y / p.x) * 60)).toBeLessThanOrEqual(20);
  });

  it('só alcança quem está no leque, com a visão livre', () => {
    expect(litBy(from, 0, { x: 50, y: 0 }, wall)).toBeGreaterThan(0.9);
    expect(litBy(from, 0, { x: 110, y: 0 }, wall)).toBeGreaterThan(0.5);
    expect(litBy(from, 0, { x: 110, y: 45 }, wall)).toBe(0);
    expect(litBy(from, 0, { x: -50, y: 0 }, wall)).toBe(0);
    expect(litBy(from, 0, { x: 0, y: 60 }, [])).toBe(0);
    expect(litBy(from, 0, { x: REACH + 1, y: 0 }, [])).toBe(0);
  });

  it('gira pelo lado mais curto', () => {
    expect(turn(3, -3)).toBeCloseTo(0.283, 2);
    expect(turn(-3, 3)).toBeCloseTo(-0.283, 2);
    expect(turn(0, 14 * Math.PI + 0.2)).toBeCloseTo(0.2);
    expect(SPREAD).toBeLessThan(Math.PI / 4);
  });
});
