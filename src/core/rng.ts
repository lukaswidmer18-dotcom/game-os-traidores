/**
 * Gerador pseudoaleatório com semente (mulberry32). Tudo que decide o CASO
 * (papéis, álibis, pistas, votos) usa este gerador: a mesma semente produz o
 * mesmo mistério, o que permite Caso do Dia, partidas salvas e testes.
 * Efeitos puramente visuais continuam livres para usar Math.random.
 */
export class Rng {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  chance(p: number): boolean {
    return this.next() < p;
  }

  pick<T>(items: readonly T[]): T {
    return items[Math.floor(this.next() * items.length)];
  }

  shuffle<T>(items: readonly T[]): T[] {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  /** Sorteio proporcional ao peso; itens de peso zero só saem se todos forem zero. */
  weighted<T>(items: readonly T[], weight: (item: T) => number): T {
    const weights = items.map((item) => Math.max(0, weight(item)));
    let roll = this.next() * weights.reduce((sum, w) => sum + w, 0);
    for (let i = 0; i < items.length; i++) {
      roll -= weights[i];
      if (roll < 0) return items[i];
    }
    return items[items.length - 1];
  }

  getState(): number {
    return this.state;
  }
}

/** Semente curta (até 6 dígitos): dá para ditar o número do caso a um amigo. */
export function randomSeed(): number {
  return 1 + Math.floor(Math.random() * 999_999);
}

/** Todos que jogarem hoje recebem o mesmo mistério. */
export function dailySeed(date = new Date()): number {
  return date.getFullYear() * 10_000 + (date.getMonth() + 1) * 100 + date.getDate();
}
