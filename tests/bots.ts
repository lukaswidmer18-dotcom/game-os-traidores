import { tally } from '../src/systems/Line';
import { Rng } from '../src/core/rng';
import { ask } from '../src/systems/InterrogationSystem';
import { verifyStory } from '../src/systems/InterrogationSystem';
import { accuse, alibiOptions, declareAlibi, evidenceAgainst, exposeLooseEvidence, hasProof, keepSilent, presentProof, PROOFS, replica, runDebate, settleVote, takeMemory, takeSides } from '../src/systems/CouncilSystem';
import { advanceDay, nightRisk, resolveNight } from '../src/systems/NightSystem';
import { newCampaign, startChapter } from '../src/systems/Campaign';
import { Difficulty } from '../src/systems/rules';
import { MAX_DAYS, PlayerRole, RunState } from '../src/systems/RunState';
import { Chat, drawChat, overhear } from '../src/systems/Household';
import { drawVisit, hearVisit, replyToVisit, Visit } from '../src/systems/Visits';
import { canSend, errandDue, errandReport, errandTargets, foundOut, sendAlly } from '../src/systems/Errands';
import { unseen } from '../src/systems/Lamp';
import { readChalk, rememberShape, sameShape, setTrap, usedLastNight } from '../src/systems/Traps';
import type { Clue } from '../src/data/clues';
import { drawHappening, happeningDue, settleHappening } from '../src/systems/Happenings';
import { washAway, washingDue } from '../src/systems/Plans';
import { canExamine, examineScene, giveOwner, possibleOwners, readPlace, sceneFinds } from '../src/systems/Search';
import { rememberCouncil } from '../src/systems/Memory';
import { computeVotes, Table } from '../src/systems/VoteSystem';

export type Bot = 'random' | 'gossip' | 'detective';

/** Quão suspeita é cada pessoa usando SÓ o que está no caderno. */
export function deduce(run: RunState, id: string): number {
  const book = run.notebook;
  if (book.isExposed(id)) return 100;
  if (book.isCleared(id)) return -100;
  let score = 0;
  score += Math.min(2, book.conflictsOf(id).length) * 1.6;
  if (book.claims.some((c) => c.npcId === id && c.revised)) score += 1.5;
  if (book.hidden.some((h) => h.npcId === id)) score += 1.3;
  if (book.hushed.some((h) => h.npcId === id)) score += 1.3;
  if (book.stumbles.some((s) => s.npcId === id)) score += 1.2;
  if (book.betrayals.some((b) => b.npcId === id)) score += 2;
  for (const claim of book.claims.filter((c) => c.npcId === id && !c.revised)) {
    const seen = book.places.find((p) => p.night === claim.night && p.room === claim.room);
    if (seen?.count === 0) score += 2.2;
    else if (seen && book.claimants(claim.night, claim.room).length > seen.count) score += 0.7;
    const lost = book.belongings.find((o) => o.night === claim.night && o.npcId === id);
    if (lost) score += lost.room === claim.room ? -1 : 1.6;
  }
  for (const p of book.passages) {
    const { said, state } = tally(run, p);
    if (state === 'over' && said.includes(id)) score += (1.4 * (said.length - p.count)) / said.length;
  }
  for (const s of book.shapes) if (s.shape !== 'veiled') score += sameShape(run, s.shape).includes(id) ? 0.8 : -0.6;
  const traits = run.traits[id];
  for (const clue of run.clueSystem.getCollected()) {
    if (clue.planted || clue.doubtedBy) continue; // a descrição denuncia
    if (clue.names) score += clue.names.includes(id) ? 1.4 : -0.3;
    for (const f of clue.not ?? []) if (traits[f.kind] === f.value) score -= 0.9;
    for (const f of clue.traits) score += traits[f.kind] === f.value ? 0.7 : -0.5;
  }
  for (const s of book.sightings) {
    const weight = s.npcId === 'player' ? 0.7 : 0.35;
    score += traits[s.trait.kind] === s.trait.value ? weight : -weight * 0.7;
  }
  return score;
}

/** Recebe quem o procura: aperta sempre, e aponta só o que de fato não bate. */
export function receive(run: RunState, made: number, clue = false): Visit | null {
  const visit = drawVisit(run, { made, visitors: [], clue, clash: run.notebook.conflicts().find((c) => c.night === run.lastNight.night) });
  if (!visit) return null;
  hearVisit(run, visit);
  if (visit.again) {
    replyToVisit(run, visit, 'press');
    replyToVisit(run, visit, visit.flawed ? 'point' : 'accept');
  } else replyToVisit(run, visit, visit.kind === 'motive' ? 'thank' : 'blame');
  return visit;
}

/** Escolhe em quem confia, ouve o recado de ontem e dá a tarefa de hoje. */
export function partner(run: RunState): void {
  for (let e = errandDue(run, 99); e; e = errandDue(run, 99)) {
    const visit = errandReport(run, e);
    hearVisit(run, visit);
    if (!visit.again) continue;
    replyToVisit(run, visit, 'press');
    replyToVisit(run, visit, visit.flawed ? 'point' : 'accept');
  }
  for (const id of [...run.allies]) if (foundOut(run, id)) ask(run, run.npc(id)!, 'alliance');
  const doubt = [...run.aliveNPCs].sort((a, b) => deduce(run, b.id) - deduce(run, a.id));
  if (![...run.allies].some((id) => canSend(run, id))) {
    const friend = [...doubt].reverse().find((n) => run.trustSystem.getTrust(n.id) >= 60 && !run.notebook.betrayals.some((b) => b.npcId === n.id));
    if (friend) ask(run, friend, 'alliance');
  }
  const ally = [...doubt].reverse().find((n) => canSend(run, n.id));
  if (!ally) return;
  const [clue] = errandTargets(run, ally.id, 'study');
  if (clue && run.day % 2 === 0) sendAlly(run, ally.id, 'study', clue, 7);
  else sendAlly(run, ally.id, 'follow', doubt.find((n) => n !== ally)!.id, 7);
}

/** Escuta uma conversa às escondidas, sem ser notado. */
export function eavesdrop(run: RunState, made: number): Chat | null {
  const chat = drawChat(run, made, [], ['hall']);
  if (chat) overhear(run, chat);
  return chat;
}

/** Lê a cena direito, e abre uma mala por dia quando sobra tempo. */
function search(run: RunState): void {
  const [find] = sceneFinds(run);
  if (canExamine(run)) examineScene(run, find);
}

/** Alterna os tipos: ninguém olha só pegada. */
function pickClues(run: RunState): Clue[] {
  const all = run.clueSystem.getAvailable(run.day);
  const extra = all.filter((c) => c.lost || c.count !== undefined);
  const plain = all.filter((c) => !extra.includes(c));
  const mine = plain.filter((c) => c.trap || c.lamp);
  return [...mine, ...[plain.filter((c) => !c.trap && !c.lamp)[0], extra[extra.length - 1], ...plain.filter((c) => !c.trap && !c.lamp).slice(1), ...extra.slice(0, -1)].filter(Boolean)];
}

function investigate(run: RunState, bot: Bot, rng: Rng, visits: boolean, listens: boolean): void {
  const npcs = rng.shuffle(run.aliveNPCs);
  let left = run.actionsPerDay;
  if (bot === 'random') return;
  if (bot === 'gossip') {
    for (const n of npcs.slice(0, left)) ask(run, n, 'opinion');
    return;
  }
  // Humano atento: metade do dia em pistas e confrontos, metade em álibis
  for (const clue of pickClues(run).slice(0, listens ? 2 : 3)) {
    run.clueSystem.collect(clue.id);
    if (clue.trap) readChalk(run, clue);
    if (clue.count !== undefined) readPlace(run, clue);
    // Quem conversa reconhece o dono quase sempre
    if (clue.lost) giveOwner(run, clue, rng.chance(0.85) ? clue.ownerId : rng.pick(possibleOwners(run, clue)));
    left--;
  }
  if (washingDue(run, 4)) washAway(run, '');
  if (listens) {
    search(run);
    left--;
  }
  if (visits) receive(run, 0, true);
  if (listens && happeningDue(run, 3)) {
    const event = drawHappening(run);
    const choice = event && rng.pick(event.choices);
    if (event && choice) {
      const out = settleHappening(run, event, choice.id);
      left += (out.bonus ? 1 : 0) - (choice.cost ? 1 : 0);
    }
  }
  if (listens) eavesdrop(run, 0);
  for (const n of npcs) {
    if (left <= 0) break;
    if (visits && left === 2) receive(run, 1);
    if (listens && left === 1) eavesdrop(run, 1);
    if (!run.notebook.claimOf(n.id, run.lastNight.night)) {
      ask(run, n, 'alibi');
      left--;
    }
    const conflict = run.notebook.conflictsOf(n.id)[0];
    if (!conflict) continue;
    for (const id of [conflict.a, conflict.b]) {
      const target = run.aliveNPCs.find((x) => x.id === id);
      if (left <= 0 || !target || !run.notebook.confrontable(id)) continue;
      ask(run, target, 'confront');
      left--;
      const pending = run.notebook.verifications.find((v) => v.npcId === id && !v.done);
      if (pending && left > 0) {
        verifyStory(run, pending.id);
        left--;
      }
    }
  }
}

/** Quando o robô prefere calar a acusar e votar. */
export type Hush = 'never' | 'noProof' | 'always';

export function play(seed: number, bot: Bot, role: PlayerRole = 'investigator', run = new RunState(role, { seed }), visits = true, listens = true, hush: Hush = 'never', traps = false, allies = false, lamp = false): { won: boolean; day: number; run: RunState } {
  const rng = new Rng(seed ^ 0x5bd1e995);
  const end = (won: boolean) => ({ won, day: run.day, run });

  for (;;) {
    let vote: string;
    if (role === 'traitor') {
      if (bot === 'detective') {
        for (const clue of run.clueSystem.getAvailable(run.day).slice(0, 3)) run.clueSystem.collect(clue.id);
        for (const n of run.getAliveFaithfulNPCs().slice(0, 5)) ask(run, n, 'alibi');
      }
      exposeLooseEvidence(run);
      const options = alibiOptions(run).map((o) => o.room);
      const taken = new Set(run.notebook.claims.filter((c) => c.night === run.lastNight.night).map((c) => c.room));
      declareAlibi(run, bot === 'detective' ? (options.find((r) => !taken.has(r)) ?? options[0]) : rng.pick(options));
      for (const speech of runDebate(run)) replica(run, speech);
      const faithful = run.getAliveFaithfulNPCs();
      vote = bot === 'random' ? rng.pick(faithful).id
        : [...faithful].sort((a, b) => run.suspicionOf(b.id) - run.suspicionOf(a.id))[0].id;
    } else {
      // Achar as marcas custa tempo de quem joga, não ação; examinar custa
      if (lamp) for (const clue of unseen(run)) clue.hidden = false;
      investigate(run, bot, rng, visits, listens);
      if (allies) partner(run);
      for (const speech of runDebate(run)) replica(run, speech);
      const score = (id: string) => (bot === 'detective' ? deduce(run, id) : run.suspicionOf(id));
      vote = bot === 'random' ? rng.pick(run.aliveNPCs).id
        : [...run.aliveNPCs].sort((a, b) => score(b.id) - score(a.id))[0].id;
    }
    const table = new Table(run);
    const silent = hush === 'always' || (hush === 'noProof' && !hasProof(run));
    if (silent) keepSilent(run);
    else if (bot !== 'random') {
      const proofs = evidenceAgainst(run, vote).sort((a, b) => b.weight - a.weight).slice(0, PROOFS);
      if (proofs.reduce((sum, p) => sum + p.weight, 0) < 10) accuse(run, vote);
      else {
        proofs.forEach((proof, i) => presentProof(run, vote, proof, i));
        takeSides(run, vote);
        if (proofs.length > 1) takeMemory(run, vote);
      }
    }
    const first = computeVotes(run, silent ? null : vote, table);
    const pick = (id: string) => (bot === 'random' ? 0 : id === 'player' ? -1 : role === 'traitor' ? (run.npc(id)?.role === 'traitor' ? -1 : run.suspicionOf(id)) : bot === 'detective' ? deduce(run, id) : run.suspicionOf(id));
    const final = first.tied.length > 0 ? table.runoff(first.tied, silent || first.tied.includes('player') ? null : [...first.tied].sort((a, b) => pick(b) - pick(a))[0]) : first;
    const result = { ...first, eliminatedId: final.eliminatedId };
    settleVote(run, silent ? null : vote, result.eliminatedId);
    run.notebook.councils.push({ day: run.day, eliminatedId: result.eliminatedId, ballots: result.ballots, ...(silent ? { silent } : {}) });
    if (result.eliminatedId === 'player') return end(false);
    run.removeNPC(result.eliminatedId);
    rememberCouncil(run, { accusedId: bot === 'random' || silent ? undefined : vote, votedId: silent ? null : vote, outId: result.eliminatedId });
    if (run.outcome()) return end(run.outcome() === 'victory');

    if (traps && role !== 'traitor') {
      // Giz no mais suspeito; na noite seguinte, sino em quem corre mais perigo
      const byDoubt = [...run.aliveNPCs].sort((a, b) => deduce(run, b.id) - deduce(run, a.id));
      if (usedLastNight(run, 'chalk')) setTrap(run, usedLastNight(run, 'bell') ? 'flour' : 'bell', ([...run.allies].find((id) => run.isAlive(id))) ?? byDoubt[byDoubt.length - 1].id);
      else setTrap(run, 'chalk', byDoubt[0].id);
    }
    const night = role === 'traitor'
      ? resolveNight(run, { kind: 'kill', targetId: rng.pick(run.getAliveFaithfulNPCs()).id })
      : resolveNight(run, bot === 'detective' && nightRisk(run, 'watch') < 0.15 ? { kind: 'watch' } : { kind: 'lock' });
    if (night.playerDead) return end(false);
    // De memória, acerta quase sempre
    if (traps && night.glass && rng.chance(0.85)) rememberShape(run, night.glass.night, night.glass.shape);
    if (run.outcome()) return end(run.outcome() === 'victory');
    if (run.day >= MAX_DAYS) return end(role === 'traitor');
    advanceDay(run);
  }
}

export function winRate(bot: Bot, role: PlayerRole, games: number, difficulty: Difficulty = 'normal'): number {
  let wins = 0;
  for (let seed = 1; seed <= games; seed++) if (play(seed, bot, role, new RunState(role, { seed, rules: { difficulty } })).won) wins++;
  return wins / games;
}

/** Taxa de vitória do bom detetive num capítulo, com certos hóspedes já tomados. */
export function chapterRate(chapter: number, taken: string[], games: number, bot: Bot = 'detective', difficulty: Difficulty = 'normal'): number {
  let wins = 0;
  for (let seed = 1; seed <= games; seed++) {
    const run = startChapter({ ...newCampaign('davi', difficulty, seed), chapter, taken }, seed);
    if (play(seed, bot, run.playerRole, run).won) wins++;
  }
  return wins / games;
}
