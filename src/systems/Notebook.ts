import { Claim, Conflict, findConflicts, Sighting, Verification } from './CaseFile';

export type Mark = 'none' | 'suspect' | 'clear';

/** Um voto revelado no Conselho. */
export interface Ballot {
  voterId: string;
  targetId: string;
}

/**
 * Tudo que o JOGADOR sabe. O quadro de álibis, os confrontos e as acusações
 * leem daqui, nunca da verdade do caso.
 */
export class Notebook {
  claims: Claim[] = [];
  sightings: Sighting[] = [];
  verifications: Verification[] = [];
  /** Conflitos já usados num confronto, no formato "noite:npc". */
  confronted: string[] = [];
  met: string[] = [];
  marks: Record<string, Mark> = {};
  /** Laços já percebidos, por um dos dois ids. */
  bonds: string[] = [];
  /** Pessoas cujo motivo contra Velhart já se conhece. */
  motives: string[] = [];
  councils: Array<{ day: number; eliminatedId: string; ballots: Ballot[] }> = [];

  addClaim(claim: Claim): void {
    const known = this.claims.findIndex((c) => c.npcId === claim.npcId && c.night === claim.night);
    if (known < 0) {
      this.claims.push(claim);
    } else if (claim.revised) {
      this.claims[known] = claim;
    }
  }

  addSighting(sighting: Sighting): void {
    const same = (s: Sighting) =>
      s.npcId === sighting.npcId && s.night === sighting.night && s.trait.kind === sighting.trait.kind;
    if (!this.sightings.some(same)) this.sightings.push(sighting);
  }

  claimOf(npcId: string, night: number): Claim | undefined {
    return this.claims.find((c) => c.npcId === npcId && c.night === night);
  }

  conflicts(): Conflict[] {
    return findConflicts(this.claims);
  }

  conflictsOf(npcId: string): Conflict[] {
    return this.conflicts().filter((c) => c.a === npcId || c.b === npcId);
  }

  /** Conflito ainda não usado contra esta pessoa. */
  confrontable(npcId: string): Conflict | undefined {
    return this.conflictsOf(npcId).find((c) => !this.confronted.includes(`${c.night}:${npcId}`));
  }

  /** Mudou a história e o cômodo provou que a nova versão também era mentira. */
  isExposed(npcId: string): boolean {
    return this.verifications.some((v) => v.npcId === npcId && v.done && !v.holds);
  }

  isCleared(npcId: string): boolean {
    return this.verifications.some((v) => v.npcId === npcId && v.done && v.holds);
  }

  learnBond(a: string, b: string): boolean {
    if (this.bonds.includes(a)) return false;
    this.bonds.push(a, b);
    return true;
  }

  learnMotive(npcId: string): void {
    if (!this.motives.includes(npcId)) this.motives.push(npcId);
  }

  hasMet(npcId: string): boolean {
    return this.met.includes(npcId);
  }

  meet(npcId: string): void {
    if (!this.hasMet(npcId)) this.met.push(npcId);
  }

  markOf(npcId: string): Mark {
    return this.marks[npcId] ?? 'none';
  }

  cycleMark(npcId: string): Mark {
    const next: Record<Mark, Mark> = { none: 'suspect', suspect: 'clear', clear: 'none' };
    this.marks[npcId] = next[this.markOf(npcId)];
    return this.marks[npcId];
  }
}
