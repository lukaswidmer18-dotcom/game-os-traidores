/** Confiança de cada hóspede em você e suspeita PÚBLICA do grupo (0-100). */
export class TrustSystem {
  private trust: Record<string, number> = {};
  private suspicion: Record<string, number> = {};

  initialize(entries: Array<{ id: string; trust: number; suspicion: number }>): void {
    for (const entry of entries) {
      this.trust[entry.id] = entry.trust;
      this.suspicion[entry.id] = entry.suspicion;
    }
  }

  getTrust(id: string): number {
    return this.trust[id] ?? 50;
  }

  getSuspicion(id: string): number {
    return this.suspicion[id] ?? 25;
  }

  changeTrust(id: string, delta: number): void {
    this.trust[id] = clamp(this.getTrust(id) + delta);
  }

  changeSuspicion(id: string, delta: number): void {
    this.suspicion[id] = clamp(this.getSuspicion(id) + delta);
  }

  /** O burburinho esfria de um dia para o outro. */
  coolDown(factor = 0.75, baseline = 22): void {
    for (const id of Object.keys(this.suspicion)) {
      this.suspicion[id] = Math.round(baseline + (this.suspicion[id] - baseline) * factor);
    }
  }

  toJSON(): { trust: Record<string, number>; suspicion: Record<string, number> } {
    return { trust: this.trust, suspicion: this.suspicion };
  }

  restore(data: { trust: Record<string, number>; suspicion: Record<string, number> }): void {
    this.trust = { ...data.trust };
    this.suspicion = { ...data.suspicion };
  }
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}
