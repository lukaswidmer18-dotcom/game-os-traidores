import { NPCData } from '../data/npcs';
import { Ballot } from './Notebook';
import { feels } from './Memory';
import { falseFriendOf } from './Plans';
import { RunState } from './RunState';

export interface VoteResult {
  eliminatedId: string;
  ballots: Ballot[];
  counts: Record<string, number>;
  /** Quem dividiu o primeiro lugar. Vazio quando alguém venceu sozinho. */
  tied: string[];
}

/** O gosto sorteado de cada um, para a mesa continuar a mesma depois de salvar. */
export interface TableState {
  order: string[];
  tempers: Record<string, Temper>;
}

interface Temper {
  /** Simpatia fixa por cada nome neste Conselho. */
  taste: Record<string, number>;
  /** Abaixo da confiança, acompanha o jogador. */
  follow: number;
  /** Sorte de entregar o parceiro perdido. */
  betray: number;
  /** Traidor que anuncia um nome e vota noutro. */
  mask: boolean;
  /** Voto ao acaso de quem a casa tomou. */
  blank: number;
}

/**
 * A mesa durante um Conselho: em quem cada um pensa em votar AGORA. A opinião
 * sai da suspeita pública, dos laços e de um gosto sorteado uma vez; por isso
 * ela muda na hora quando uma prova pesa, e só então.
 *
 * O gosto é 1/Exp(1): escolher o maior produto equivale a sortear cada nome
 * na proporção do seu peso, sem que a opinião pule a cada consulta.
 */
export class Table {
  private readonly tempers: Record<string, Temper> = {};
  private readonly order: string[];
  /** Contra quem o jogador está falando: o falso amigo diz concordar. */
  courting: string | null = null;

  constructor(private readonly run: RunState, saved?: TableState) {
    if (saved) {
      this.order = saved.order;
      Object.assign(this.tempers, saved.tempers);
      return;
    }
    const { rng } = run;
    this.order = rng.shuffle(run.aliveNPCs).map((n) => n.id);
    const names = [...run.aliveNPCs.map((n) => n.id), 'player'];
    for (const id of this.order) {
      const taste: Record<string, number> = {};
      for (const name of names) taste[name] = 1 / Math.max(1e-6, -Math.log(1 - rng.next()));
      this.tempers[id] = { taste, follow: rng.next(), betray: rng.next(), mask: rng.chance(0.35), blank: rng.next() };
    }
  }

  state(): TableState {
    return { order: this.order, tempers: this.tempers };
  }

  /** Em quem a pessoa votaria se o voto fosse agora, sem contar o do jogador. */
  private mind(voter: NPCData): string {
    const { run } = this;
    const temper = this.tempers[voter.id];
    const others = run.aliveNPCs.filter((n) => n.id !== voter.id).map((n) => n.id);
    const candidates = run.isPlayerTraitor() ? [...others, 'player'] : others;
    if (run.isTaken(voter.id)) return candidates[Math.floor(temper.blank * candidates.length)];
    if (voter.role === 'traitor') {
      const top = this.ranked(run.aliveNPCs)[0];
      const partnerLost = top.role === 'traitor' && top.id !== voter.id && run.suspicionOf(top.id) >= 60;
      // Se o parceiro já está perdido, às vezes o entrega: um voto contra um Traidor não limpa ninguém
      if (partnerLost && temper.betray < 0.5) return top.id;
      // Os dois empurram o mesmo nome: o Fiel que o grupo já olha torto
      return this.ranked(run.getAliveFaithfulNPCs())[0].id;
    }
    const weight = (id: string) => Math.pow(Math.max(4, run.suspicionOf(id)), 1.6) * run.bias(voter.id, id) * temper.taste[id];
    return candidates.reduce((best, id) => (weight(id) > weight(best) ? id : best));
  }

  private ranked(people: NPCData[]): NPCData[] {
    return [...people].sort((a, b) => this.run.suspicionOf(b.id) - this.run.suspicionOf(a.id));
  }

  /** O nome que a pessoa deixa transparecer. Nulo para quem a casa tomou. */
  leaning(voterId: string): string | null {
    const { run } = this;
    const voter = run.npc(voterId)!;
    if (run.isTaken(voterId)) return null;
    const mind = this.mind(voter);
    if (this.courting && this.courting !== voterId && run.isAlive(this.courting) && falseFriendOf(run) === voterId) return this.courting;
    if (voter.role !== 'traitor' || !this.tempers[voterId].mask) return mind;
    const decoy = this.ranked(run.aliveNPCs).find((n) => n.id !== voterId && n.id !== mind);
    return decoy?.id ?? mind;
  }

  leanings(): Record<string, string | null> {
    return Object.fromEntries(this.run.aliveNPCs.map((n) => [n.id, this.leaning(n.id)]));
  }

  /** Votos de verdade. Nulo: o jogador não votou, e ninguém o acompanha. Aliado Fiel acompanha o jogador; os outros, conforme a confiança. */
  vote(playerVote: string | null): VoteResult {
    const { run } = this;
    const ballots: Ballot[] = playerVote === null ? [] : [{ voterId: 'player', targetId: playerVote }];
    for (const id of this.order) {
      const voter = run.npc(id)!;
      const said = this.leaning(id);
      const follows = playerVote !== null && voter.role === 'faithful' && !run.isTaken(id) && playerVote !== id
        // Quem guarda mágoa não acompanha
        && feels(run, id) !== 'hurt' && (run.allies.has(id) || this.tempers[id].follow < run.trustSystem.getTrust(id) / 230);
      const targetId = follows ? playerVote : this.mind(voter);
      ballots.push(said !== null && said !== targetId ? { voterId: id, targetId, said } : { voterId: id, targetId });
    }
    return this.count(ballots);
  }

  /**
   * O desempate: a mesa vota de novo, em voz alta, só entre os empatados, que
   * não votam. Ninguém finge: não há outro nome para anunciar.
   */
  runoff(tied: string[], playerVote: string | null): VoteResult {
    const { run } = this;
    const ballots: Ballot[] = playerVote === null || tied.includes('player') ? [] : [{ voterId: 'player', targetId: playerVote }];
    for (const id of this.order) {
      if (tied.includes(id) || !run.isAlive(id)) continue;
      const voter = run.npc(id)!;
      const follows = ballots[0]?.voterId === 'player' && voter.role === 'faithful' && !run.isTaken(id) && feels(run, id) !== 'hurt'
        && (run.allies.has(id) || this.tempers[id].follow < run.trustSystem.getTrust(id) / 230);
      ballots.push({ voterId: id, targetId: follows ? playerVote! : this.choose(voter, tied) });
    }
    return this.count(ballots, tied);
  }

  private choose(voter: NPCData, tied: string[]): string {
    const { run } = this;
    const temper = this.tempers[voter.id];
    if (run.isTaken(voter.id)) return tied[Math.floor(temper.blank * tied.length)];
    const top = (ids: string[], weight: (id: string) => number) => ids.reduce((best, id) => (weight(id) > weight(best) ? id : best));
    if (voter.role === 'traitor') {
      const ours = tied.filter((id) => id === 'player' || run.npc(id)?.role === 'traitor');
      const theirs = tied.filter((id) => !ours.includes(id));
      const lost = ours.find((id) => id !== 'player' && run.suspicionOf(id) >= 60);
      if (lost && temper.betray < 0.5) return lost;
      return top(theirs.length > 0 ? theirs : ours, (id) => run.suspicionOf(id));
    }
    return top(tied, (id) => Math.pow(Math.max(4, run.suspicionOf(id)), 1.6) * run.bias(voter.id, id) * temper.taste[id]);
  }

  /** Mais votos sai. Se empatar, sai quem a mesa mais suspeita: no desempate, essa é a regra final. */
  private count(ballots: Ballot[], among: string[] = []): VoteResult {
    const counts: Record<string, number> = Object.fromEntries(among.map((id) => [id, 0]));
    for (const { targetId } of ballots) counts[targetId] = (counts[targetId] ?? 0) + 1;
    const most = Math.max(...Object.values(counts));
    const first = Object.keys(counts).filter((id) => counts[id] === most);
    const eliminatedId = first.reduce((best, id) => (this.run.suspicionOf(id) > this.run.suspicionOf(best) ? id : best));
    return { eliminatedId, ballots, counts, tied: first.length > 1 ? first : [] };
  }
}

export function computeVotes(run: RunState, playerVote: string | null, table = new Table(run)): VoteResult {
  return table.vote(playerVote);
}
