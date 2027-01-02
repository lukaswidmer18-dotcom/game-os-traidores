import { randomSeed, Rng } from '../core/rng';
import { generateHiddenClues, frame, generateNightClues } from '../data/clues';
import { guest, GUEST_POOL, HOUSE_POOL, NPC_DATA, NPCData, TABLE_SIZE } from '../data/npcs';
import { BOND_BIAS, drawRelations, drawTie, partnerIn, Relation, Tie, TIE_BIAS, TIE_TRUST } from '../data/relations';
import { Grudge, MOTIVES } from '../data/motives';
import { SagaId, sagaBy } from '../data/sagas';
import type { Bookmark } from './Bookmark';
import { falseFriendOf, scapegoatOf } from './Plans';
import type { Errand } from './Errands';
import { hideMarks } from './Lamp';
import type { Trap } from './Traps';
import type { Memory } from './Memory';
import type { Reply } from '../data/confidences';
import { CrimeId, crimeOf, CRIMES, trainCrimeOf } from '../data/crimes';
import { NIGHT_ROOMS } from '../data/rooms';
import { TRAIN_CAST } from '../data/train/cast';
import { useVenue, VenueId, venueNow } from '../data/venue';
import { SECRETS } from '../data/secrets';
import { assignTraits, HAIR_BY_NPC, TRAIT_VALUES, Traits } from '../data/traits';
import { NightRecord, SecretKeeper, simulateNight } from './CaseFile';
import { ClueSystem } from './ClueSystem';
import { Notebook } from './Notebook';
import { defaultRules, Level, LEVELS, Rules } from './rules';
import { TrustSystem } from './TrustSystem';

export const MAX_DAYS = 5;
export type PlayerRole = 'investigator' | 'traitor';

export interface RunOptions {
  seed?: number;
  daily?: boolean;
  rules?: Partial<Rules>;
  /** Capítulo da campanha, a partir de 0. Ausente no jogo avulso. */
  chapter?: number;
  /** Campanha: laços e motivos vêm da história, não do caso, e valem do começo ao fim. */
  story?: { seed: number; exId: string; echo?: Reply | null; saga?: SagaId; carry?: Record<string, 'hurt' | 'grateful'> };
  /** Quem está à mesa. Ausente: a campanha usa os oito da história, o avulso sorteia. */
  cast?: string[];
  /** Crime da véspera. Ausente: o número do caso decide; a campanha é sempre o cofre. */
  crime?: CrimeId;
  /** Documento do Arquivo escondido neste caso. */
  document?: number;
  /** Onde o caso se passa. Ausente: a mansão. */
  venue?: VenueId;
}

/**
 * Oito convidados entre doze. Cada cor de cabelo aparece em ao menos dois
 * rostos, para uma pista de cabelo nunca valer por um nome.
 */
export function drawCast(seed: number): NPCData[] {
  const rng = new Rng(seed ^ 0x5f356495);
  for (;;) {
    const ids = new Set(rng.shuffle(HOUSE_POOL).slice(0, TABLE_SIZE).map((n) => n.id));
    const cast = HOUSE_POOL.filter((n) => ids.has(n.id));
    if (TRAIT_VALUES.hair.every((hair) => cast.filter((n) => HAIR_BY_NPC[n.id] === hair).length >= 2)) return cast;
  }
}

/**
 * Estado de uma partida. Criado uma vez e compartilhado por todas as cenas.
 * A verdade do caso (papéis, noites) e o caderno do jogador vivem separados.
 */
export class RunState {
  readonly seed: number;
  readonly daily: boolean;
  readonly rules: Rules;
  readonly chapter: number | null;
  readonly rng: Rng;
  readonly playerRole: PlayerRole;
  /** Elenco completo, inclusive eliminados. */
  readonly roster: NPCData[];
  readonly traits: Record<string, Traits>;
  readonly keepers: SecretKeeper[];
  readonly relations: Relation[];
  /** O laço de um hóspede com o jogador. */
  readonly tie: Tie;
  readonly story: RunOptions['story'];
  readonly crime: CrimeId;
  readonly venue: VenueId;
  /** O que se respondeu ao ex neste capítulo da campanha. */
  reply: Reply | null = null;
  readonly document: { page: number; room: string } | null;
  /** Cômodos já conhecidos: o mapa leva até eles. */
  readonly visited: Set<string>;
  readonly trustSystem = new TrustSystem();
  readonly clueSystem = new ClueSystem();
  readonly notebook = new Notebook();

  aliveNPCs: NPCData[];
  nights: NightRecord[] = [];
  day = 1;

  /** Fiel: quanto os Traidores te temem. Traidor: quanto o grupo suspeita de você. */
  playerThreat = 0;

  readonly allies = new Set<string>();
  /** Gestos do jogador que cada hóspede não esqueceu. */
  memories: Record<string, Memory> = {};
  readonly items = new Set<string>();
  readonly openedDoors = new Set<string>();
  readonly eventLog: Array<{ day: number; text: string }> = [];
  /** O que já interrompeu um dia desta partida, no formato "dia:acontecimento". */
  readonly happened: string[] = [];
  /** De onde a partida continua. Nulo: do começo do dia. */
  bookmark: Bookmark | null = null;
  /** O que o jogador armou, uma por noite. */
  traps: Trap[] = [];
  /** Tarefas dadas aos aliados, uma por dia. */
  errands: Errand[] = [];
  stats = { actions: 0, contradictions: 0, rightVotes: 0, wrongVotes: 0, saved: 0 };

  constructor(playerRole: PlayerRole = 'investigator', options: RunOptions = {}) {
    this.playerRole = playerRole;
    this.venue = options.venue ?? 'mansion';
    useVenue(this.venue);
    this.seed = options.seed ?? randomSeed();
    this.daily = options.daily ?? false;
    this.rules = { ...defaultRules(playerRole === 'traitor'), ...options.rules };
    this.chapter = options.chapter ?? null;
    this.rng = new Rng(this.seed);

    this.story = options.story;
    this.crime = options.crime ?? (this.venue === 'train' ? trainCrimeOf(this.seed) : this.story ? 'theft' : crimeOf(this.seed));
    this.visited = new Set([...venueNow().known, CRIMES[this.crime].room]);
    this.document = options.document === undefined ? null : {
      page: options.document, room: new Rng(this.seed ^ 0x6c62272e).pick(NIGHT_ROOMS.filter((r) => !this.visited.has(r))),
    };
    const past = this.story?.seed ?? this.seed;
    const cast = options.cast ? options.cast.map((id) => guest(id)!) : this.story ? sagaBy(this.story.saga).cast : this.venue === 'train' ? TRAIN_CAST : drawCast(this.seed);
    this.relations = drawRelations(cast.map((n) => n.id), past, this.story?.exId);
    this.tie = this.story ? { npcId: this.story.exId, kind: sagaBy(this.story.saga).tie } : drawTie(this.relations, past);
    const traitorIds = this.rng.shuffle(cast).slice(0, this.rules.traitors).map((n) => n.id);
    this.roster = cast.map((n) => ({ ...n, role: traitorIds.includes(n.id) ? 'traitor' : 'faithful' }));
    this.aliveNPCs = [...this.roster];
    this.traits = assignTraits([...cast.map((n) => n.id), 'player'], this.rng);

    const faithful = this.roster.filter((n) => n.role === 'faithful');
    this.keepers = [{ npcId: this.rng.pick(faithful).id, secretId: this.rng.pick(SECRETS).id }];
    while (this.keepers.length < this.rules.keepers) {
      const [first] = this.keepers;
      this.keepers.push({
        npcId: this.rng.pick(faithful.filter((n) => n.id !== first.npcId)).id,
        secretId: this.rng.pick(SECRETS.filter((s) => s.id !== first.secretId)).id,
      });
    }

    this.trustSystem.initialize(
      this.roster.map((n) => ({ id: n.id, trust: n.trustLevel, suspicion: 14 + Math.floor(this.rng.next() * 18) })),
    );

    this.trustSystem.changeTrust(this.tie.npcId, TIE_TRUST[this.tie.kind]);
    // A última resposta a essa pessoa ainda pesa, mesmo onde ninguém se lembra dela
    const echo = this.story?.echo;
    if (echo === 'truth' || echo === 'lie') this.trustSystem.changeTrust(this.tie.npcId, echo === 'truth' ? 12 : -12);
    for (const [id, kind] of Object.entries(this.story?.carry ?? {})) {
      if (this.isTaken(id)) continue;
      const recalls = this.story!.saga === 'theater';
      this.memories[id] = { score: kind === 'hurt' ? -2 : 2, deed: kind === 'hurt' ? (recalls ? 'grudge' : 'uneasy') : recalls ? 'kept' : 'warm' };
      this.trustSystem.changeTrust(id, kind === 'hurt' ? -8 : 10);
    }
    // Quem finge amizade começa um pouco mais simpático
    const friend = falseFriendOf(this);
    if (friend) this.trustSystem.changeTrust(friend, 12);

    const allTraitors = playerRole === 'traitor' ? ['player', ...traitorIds] : traitorIds;
    this.clueSystem.add(...generateHiddenClues(this.rng, this.roster, this.traits, allTraitors));
    if (playerRole === 'traitor') this.playerThreat = 18;
    this.recordNight(0, this.pickCulprit(), null);
    this.applyBoons();
  }

  /** Lembranças da campanha. Usam sorteio próprio para não mudar o caso. */
  private applyBoons(): void {
    const { boons } = this.rules;
    const rng = new Rng(this.seed ^ 0x2f0b4c47);
    if (boons.includes('friend')) {
      const friends = this.getAliveFaithfulNPCs().filter((n) => !this.isTaken(n.id));
      const friend = rng.pick(friends);
      this.allies.add(friend.id);
      this.trustSystem.changeTrust(friend.id, 20);
    }
    if (boons.includes('memory')) for (const npc of rng.shuffle(this.roster).slice(0, 2)) this.notebook.addClaim(this.lastNight.claims[npc.id]);
    if (boons.includes('bonds')) {
      for (const r of this.relations) this.notebook.learnBond(r.a, r.b);
      for (const npc of this.roster) this.trustSystem.changeTrust(npc.id, 8);
    }
  }

  get actionsPerDay(): number {
    return this.rules.actions + this.level.actions + (this.rules.boons.includes('hour') ? 1 : 0);
  }

  get level(): Level {
    return LEVELS[this.rules.difficulty];
  }

  /** O que liga esta pessoa a Velhart neste caso. Existe para todos, Fiéis ou não. */
  grudgeOf(npcId: string): Grudge {
    const pick = new Rng((this.story?.seed ?? this.seed) ^ 0x1b873593 ^ (GUEST_POOL.findIndex((n) => n.id === npcId) * 0x9e3779b1));
    return MOTIVES[npcId].grudges[pick.chance(0.5) ? 0 : 1];
  }

  /** Hóspede tomado pela casa: um corpo educado, sem opinião. */
  isTaken(npcId: string): boolean {
    return this.rules.taken.includes(npcId);
  }

  /** Quem age esta noite. Com o jogador Traidor, é sempre ele. */
  pickCulprit(): string {
    if (this.isPlayerTraitor()) return 'player';
    const traitors = this.getAliveTraitorNPCs();
    const last = this.nights[this.nights.length - 1]?.culpritId;
    const fresh = traitors.filter((t) => t.id !== last);
    return this.rng.pick(fresh.length > 0 && this.rng.chance(0.65) ? fresh : traitors).id;
  }

  /** Simula a noite com quem estava vivo ao anoitecer e espalha os rastros dela. */
  recordNight(night: number, culpritId: string, victimId: string | null): NightRecord {
    return this.commitNight(this.simulate(night, culpritId, victimId));
  }

  /** Como a noite será, sem que ela ainda tenha acontecido. */
  simulate(night: number, culpritId: string, victimId: string | null): NightRecord {
    return simulateNight({
      rng: this.rng, night, alive: this.aliveNPCs, traits: this.traits, culpritId, victimId, keepers: this.keepers, scene: CRIMES[this.crime].room,
    });
  }

  commitNight(record: NightRecord): NightRecord {
    this.nights.push(record);
    const clues = generateNightClues(this.rng, record, this.traits, this.rules.plants, this.crime, this.seed);
    const goat = scapegoatOf(this);
    if (goat && goat !== record.victimId && record.culpritId !== 'player') frame(clues, record, this.traits, goat, new Rng(this.seed ^ ((record.night + 1) * 0x7fb5d329)));
    this.clueSystem.add(...clues, ...hideMarks(record, this.traits, clues, this.seed));
    return record;
  }

  get lastNight(): NightRecord {
    return this.nights[this.nights.length - 1];
  }

  get lastNightVictim(): NPCData | null {
    return this.npc(this.lastNight.victimId ?? '') ?? null;
  }

  npc(id: string): NPCData | undefined {
    return this.roster.find((n) => n.id === id);
  }

  relationOf(npcId: string): Relation | undefined {
    return this.relations.find((r) => r.a === npcId || r.b === npcId);
  }

  /** Multiplica a desconfiança de um hóspede por outro conforme o laço entre eles. */
  bias(fromId: string, toId: string): number {
    if (toId === 'player') return fromId === this.tie.npcId ? TIE_BIAS[this.tie.kind] : 1;
    const relation = this.relationOf(fromId);
    return relation && partnerIn(relation, fromId) === toId ? BOND_BIAS[relation.bond] : 1;
  }

  /** "Os Traidores já são tantos..." no número certo para o caso. */
  downfall(): string {
    return this.roster.filter((n) => n.role === 'traitor').length === 1
      ? 'Só restaram o Traidor e uma última pessoa Fiel. A mansão caiu.'
      : 'Os Traidores já são tantos quanto os Fiéis. A mansão caiu.';
  }

  logEvent(text: string): void {
    this.eventLog.push({ day: this.day, text });
  }

  isAlive(npcId: string): boolean {
    return this.aliveNPCs.some((n) => n.id === npcId);
  }

  removeNPC(npcId: string): void {
    this.aliveNPCs = this.aliveNPCs.filter((n) => n.id !== npcId);
    this.allies.delete(npcId);
  }

  changeThreat(delta: number): void {
    this.playerThreat = Math.max(0, Math.min(100, this.playerThreat + delta));
  }

  /** Suspeita pública, incluindo a que recai sobre o jogador Traidor. */
  suspicionOf(id: string): number {
    return id === 'player' ? this.playerThreat : this.trustSystem.getSuspicion(id);
  }

  addSuspicion(id: string, delta: number): void {
    if (id === 'player') this.changeThreat(delta);
    else this.trustSystem.changeSuspicion(id, delta);
  }

  isPlayerTraitor(): boolean {
    return this.playerRole === 'traitor';
  }

  getAliveTraitorNPCs(): NPCData[] {
    return this.aliveNPCs.filter((n) => n.role === 'traitor');
  }

  getAliveFaithfulNPCs(): NPCData[] {
    return this.aliveNPCs.filter((n) => n.role === 'faithful');
  }

  /**
   * Desfecho atual, se houver. A mansão cai quando os Traidores igualam em
   * número os hóspedes Fiéis: cada vida salva à noite vale um Conselho a mais.
   */
  outcome(): 'victory' | 'defeat' | null {
    const traitor = this.isPlayerTraitor();
    const traitors = this.getAliveTraitorNPCs().length + (traitor ? 1 : 0);
    const faithful = this.getAliveFaithfulNPCs().length;
    if (traitors === 0) return 'victory';
    if (traitors >= faithful) return traitor ? 'victory' : 'defeat';
    return null;
  }

  toJSON(): object {
    return {
      v: 1, seed: this.seed, daily: this.daily, rules: this.rules, chapter: this.chapter ?? undefined, story: this.story, cast: this.roster.map((n) => n.id), crime: this.crime, venue: this.venue === 'mansion' ? undefined : this.venue, document: this.document?.page, visited: [...this.visited], reply: this.reply, memories: this.memories, playerRole: this.playerRole, rng: this.rng.getState(),
      alive: this.aliveNPCs.map((n) => n.id), nights: this.nights, day: this.day, playerThreat: this.playerThreat,
      allies: [...this.allies], items: [...this.items], openedDoors: [...this.openedDoors], eventLog: this.eventLog,
      stats: this.stats, trust: this.trustSystem.toJSON(), clues: this.clueSystem.all(), notebook: { ...this.notebook }, bookmark: this.bookmark ?? undefined, keepers: this.keepers, happened: this.happened, traps: this.traps, errands: this.errands,
    };
  }

  /** Papéis e traços renascem da semente; o resto vem do arquivo salvo. */
  static fromJSON(raw: string): RunState {
    const data = JSON.parse(raw);
    if (data.v !== 1) throw new Error('Versão de partida salva desconhecida');
    const run = new RunState(data.playerRole, { seed: data.seed, daily: data.daily, rules: data.rules, chapter: data.chapter, story: data.story, cast: data.cast ?? NPC_DATA.map((n) => n.id), crime: data.crime ?? 'theft', document: data.document, venue: data.venue });
    for (const id of data.visited ?? []) run.visited.add(id);
    run.reply = data.reply ?? null;
    run.memories = data.memories ?? {};
    run.allies.clear();
    Object.assign(run, { rng: new Rng(data.rng) });
    run.aliveNPCs = run.roster.filter((n) => data.alive.includes(n.id));
    run.nights = data.nights;
    run.day = data.day;
    run.playerThreat = data.playerThreat;
    for (const id of data.allies) run.allies.add(id);
    for (const id of data.items) run.items.add(id);
    for (const id of data.openedDoors) run.openedDoors.add(id);
    run.eventLog.push(...data.eventLog);
    run.stats = data.stats;
    run.trustSystem.restore(data.trust);
    run.clueSystem.restore(data.clues);
    Object.assign(run.notebook, data.notebook);
    run.bookmark = data.bookmark ?? null;
    run.happened.push(...(data.happened ?? []));
    run.traps = data.traps ?? [];
    run.errands = data.errands ?? [];
    // Os segredos possíveis aumentaram: numa partida antiga, vale o cômodo em que a pessoa de fato estava
    const keepers: SecretKeeper[] = data.keepers ?? run.keepers.map((k) => ({ ...k, secretId: SECRETS.find((s) => s.room === data.nights[0].truth[k.npcId])?.id ?? k.secretId }));
    run.keepers.splice(0, run.keepers.length, ...keepers);
    return run;
  }
}

let currentRun: RunState | null = null;

export function startNewRun(playerRole: PlayerRole = 'investigator', options: RunOptions = {}): RunState {
  currentRun = new RunState(playerRole, options);
  return currentRun;
}

export function resumeRun(run: RunState): void {
  useVenue(run.venue);
  currentRun = run;
}

/** Partida atual. Cria uma se nenhuma existir (ex.: hot reload no meio do jogo). */
export function getRun(): RunState {
  currentRun ??= new RunState();
  return currentRun;
}
