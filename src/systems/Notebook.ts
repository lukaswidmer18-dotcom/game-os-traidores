import type { Shape } from '../data/shapes';
import { beyond, type Passage } from './Line';
import { Claim, Conflict, findConflicts, Sighting, Testimony, Verification } from './CaseFile';

/** Quem contradiz é a casa: um cômodo, um objeto. */
export const HOUSE = 'house';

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
  /** O que já se olhou em cada cena, no formato "dia:momento". */
  looked: string[] = [];
  /** Malas abertas, no formato "dia:npc". */
  searched: string[] = [];
  /** O que se achou escondido na mala de alguém. */
  hidden: Array<{ npcId: string; item: string }> = [];
  /** Quanta gente esteve num cômodo, lido no próprio cômodo. */
  places: Array<{ night: number; room: string; count: number }> = [];
  /** No trem: quantos cada um viu passar. */
  passages: Passage[] = [];
  /** Objetos a que o jogador deu um dono, certo ou errado. */
  belongings: Array<{ night: number; room: string; npcId: string; item: string }> = [];
  /** Quem se calou por medo, e em que dia. */
  afraid: Array<{ npcId: string; day: number }> = [];
  /** O que chegou por escrito ou por acaso. */
  notes: Array<{ day: number; title: string; text: string }> = [];
  /** O contorno visto pelo vidro da porta, como o jogador o lembra. */
  shapes: Array<{ night: number; shape: Shape }> = [];
  /** Álibis que chegaram pela boca de um aliado. */
  relays: Array<Claim & { by: string; struck?: boolean }> = [];
  /** Aliados cobrados por um recado que não batia. */
  betrayals: Array<{ npcId: string; day: number; why: string }> = [];
  met: string[] = [];
  marks: Record<string, Mark> = {};
  /** Laços já percebidos, por um dos dois ids. */
  bonds: string[] = [];
  /** Pessoas cujo motivo contra Velhart já se conhece. */
  motives: string[] = [];
  councils: Array<{ day: number; eliminatedId: string; ballots: Ballot[]; silent?: boolean; tied?: string[]; runoff?: Ballot[] }> = [];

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
      return [{ night: t.night, a: t.about, b: t.by, room: t.room, ...(t.chalk ? { chalk: true } : {}) }];
    });
    return [...findConflicts(this.claims), ...fromTalk, ...this.passedNobody()];
  }

  /** Diz ter ido mais longe que alguém por quem ninguém passou. */
  private passedNobody(): Conflict[] {
    return this.passages.filter((p) => p.count === 0).flatMap((p) => this.claims.filter((c) => c.night === p.night && !c.revised && beyond(c.room, p.room))
      .map((c) => ({ night: p.night, a: c.npcId, b: p.by, room: p.room, line: true })));
  }

  conflictsOf(npcId: string): Conflict[] {
    return this.conflicts().filter((c) => c.a === npcId || c.b === npcId);
  }

  /** Conflito ainda não usado contra esta pessoa. Só responde por um relato quem foi visto. */
  confrontable(npcId: string): Conflict | undefined {
    const between = findConflicts(this.claims).filter((c) => c.a === npcId || c.b === npcId);
    const seen = this.conflicts().filter((c) => c.a === npcId && this.testimonies.some((t) => t.about === c.a && t.by === c.b && t.night === c.night));
    const passed = this.passedNobody().filter((c) => c.a === npcId);
    return [...seen, ...between, ...passed, ...this.houseSays(npcId)].find((c) => !this.confronted.includes(`${c.night}:${npcId}`));
  }

  /** O álibi que os próprios cômodos desmentem: ninguém esteve lá, ou um objeto da pessoa ficou em outro lugar. */
  houseSays(npcId: string): Conflict[] {
    return this.claims.filter((c) => c.npcId === npcId && !c.revised).flatMap((c) => [
      ...this.places.filter((p) => p.night === c.night && p.room === c.room && p.count === 0),
      ...this.belongings.filter((o) => o.night === c.night && o.npcId === npcId && o.room !== c.room),
    ].map(({ night, room }) => ({ night, a: npcId, b: HOUSE, room })));
  }

  /** Quem diz ter passado aquela noite no cômodo. */
  claimants(night: number, room: string): string[] {
    return this.claims.filter((c) => c.night === night && c.room === room && !c.revised).map((c) => c.npcId);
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
