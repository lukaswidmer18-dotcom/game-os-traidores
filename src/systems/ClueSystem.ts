import { Clue } from '../data/clues';

/** Pistas físicas da partida. Coletar não altera a opinião do grupo: só apresentá-las no Conselho altera. */
export class ClueSystem {
  private clues: Clue[] = [];

  getAvailable(day: number): Clue[] {
    return this.clues.filter((c) => !c.collected && !c.hidden && c.dayAvailable <= day && day <= (c.expires ?? Infinity));
  }

  add(...clues: Clue[]): void {
    for (const clue of clues) {
      if (!this.clues.some((c) => c.id === clue.id)) this.clues.push({ ...clue });
    }
  }

  collect(clueId: string): Clue | null {
    const clue = this.clues.find((c) => c.id === clueId && !c.collected);
    if (!clue) return null;
    clue.collected = true;
    return clue;
  }

  getCollected(): Clue[] {
    return this.clues.filter((c) => c.collected);
  }

  all(): Clue[] {
    return this.clues;
  }

  restore(clues: Clue[]): void {
    this.clues = clues.map((c) => ({ ...c }));
  }
}
