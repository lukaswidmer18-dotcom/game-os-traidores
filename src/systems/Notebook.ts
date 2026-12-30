import { Claim, Conflict, findConflicts, Sighting, Testimony, Verification } from './CaseFile';

export type Mark = 'none' | 'suspect' | 'clear';

/** Um voto revelado no Conselho. */
export interface Ballot {
  voterId: string;
  targetId: string;
  /** Nome que a pessoa anunciava antes de votar em outro. */
  said?: string;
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
  /** Quem disse ter visto quem, e onde. */
  testimonies: Testimony[] = [];
  /** Quem se atrapalhou ao repetir um relato. Pode ser mentira, pode ser medo. */
  stumbles: Array<{ npcId: string; night: number }> = [];
  /** Quem foi ouvido pedindo segredo sobre a própria noite. */
  hushed: Array<{ npcId: string; night: number }> = [];
  /** Conversas ouvidas às escondidas, por inteiro. */
  overheard: Array<{ day: number; ids: [string, string]; text: string }> = [];
  /** Dias em que a cena do crime já foi examinada de perto. */
  examined: number[] = [];
  /** Malas abertas, no formato "dia:npc". */
  searched: string[] = [];
  /** O que se achou escondido na mala de alguém. */
  hidden: Array<{ npcId: string; item: string }> = [];
  met: string[] = [];
  marks: Record<string, Mark> = {};
  /** Laços já percebidos, por um dos dois ids. */
  bonds: string[] = [];
  /** Pessoas cujo motivo contra Velhart já se conhece. */
  motives: string[] = [];
  councils: Array<{ day: number; eliminatedId: string; ballots: Ballot[]; silent?: boolean }> = [];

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
    const fromTalk = this.testimonies.flatMap((t) => {
      const claim = this.claimOf(t.about, t.night);
      // Quem já mudou a história não responde mais pelo próprio deslize
      if (!claim || t.struck || claim.room === t.room || (t.by === t.about && claim.revised)) return [];
      return [{ night: t.night, a: t.about, b: t.by, room: t.room }];
    });
    return [...findConflicts(this.claims), ...fromTalk];
  }

  conflictsOf(npcId: string): Conflict[] {
    return this.conflicts().filter((c) => c.a === npcId || c.b === npcId);
  }

  /** Conflito ainda não usado contra esta pessoa. Só responde por um relato quem foi visto. */
  confrontable(npcId: string): Conflict | undefined {
    const between = findConflicts(this.claims).filter((c) => c.a === npcId || c.b === npcId);
    const seen = this.conflicts().filter((c) => c.a === npcId && this.testimonies.some((t) => t.about === c.a && t.by === c.b && t.night === c.night));
    return [...seen, ...between].find((c) => !this.confronted.includes(`${c.night}:${npcId}`));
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
