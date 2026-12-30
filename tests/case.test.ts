import { describe, expect, it } from 'vitest';
import { PLANTED_TELL } from '../src/data/clues';
import { findConflicts } from '../src/systems/CaseFile';
import { ALLIANCE_TRUST, ask, verifyStory } from '../src/systems/InterrogationSystem';
import { computeVotes } from '../src/systems/VoteSystem';
import { nightRisk, resolveNight } from '../src/systems/NightSystem';
import { RunState } from '../src/systems/RunState';
import { MOTIVES } from '../src/data/motives';
import { nameOf } from '../src/data/npcs';
import { confessionOf } from '../src/systems/confession';
import { CLUE_POSITIONS, GATED_DOORS, KEY_ITEMS, PLAYER_SPAWN, ROOMS, SECRET_LEVERS } from '../src/data/world';
import { NavGrid } from '../src/world/nav';
import { CHAPTERS } from '../src/data/campaign';
import { chooseEnding, finishChapter, FINALE, newCampaign, rescue, startChapter, takeBoon } from '../src/systems/Campaign';
import { chapterRate, play, winRate } from './bots';

const SEEDS = Array.from({ length: 400 }, (_, i) => i + 1);
const cases = () => SEEDS.map((seed) => new RunState('investigator', { seed }));

describe('o caso é justo', () => {
  it('a mesma semente gera o mesmo mistério', () => {
    expect(JSON.stringify(new RunState('investigator', { seed: 77 }))).toBe(JSON.stringify(new RunState('investigator', { seed: 77 })));
  });

  it('só o culpado, o cúmplice e quem guarda segredo mentem', () => {
    for (const run of cases()) {
      const { claims, truth } = run.lastNight;
      for (const npc of run.roster) {
        if (npc.role === 'faithful' && !run.keepers.some((k) => k.npcId === npc.id)) expect(claims[npc.id].room).toBe(truth[npc.id]);
      }
    }
  });

  it('toda contradição envolve ao menos um mentiroso', () => {
    for (const run of cases()) {
      const { claims } = run.lastNight;
      const liar = (id: string) => run.npc(id)!.role === 'traitor' || run.keepers.some((k) => k.npcId === id);
      for (const c of findConflicts(Object.values(claims))) expect(liar(c.a) || liar(c.b)).toBe(true);
    }
  });

  it('pista não plantada sempre descreve o culpado; plantada nunca, e tem o sinal no texto', () => {
    for (const run of cases()) {
      resolveNight(run, { kind: 'lock' });
      for (const clue of run.clueSystem.all().filter((c) => c.night >= 0)) {
        for (const fact of clue.traits) {
          expect(run.traits[clue.ownerId][fact.kind] === fact.value).toBe(!clue.planted);
        }
        expect(clue.description.includes(PLANTED_TELL)).toBe(clue.planted);
      }
    }
  });
});

describe('o interrogatório não entrega o papel', () => {
  it('o álibi usa as mesmas palavras para Fiéis e Traidores', () => {
    const shapes = { faithful: new Set<string>(), traitor: new Set<string>() };
    for (const run of cases()) {
      const npc = run.npc('davi')!;
      const { text } = ask(run, npc, 'alibi');
      shapes[npc.role].add(run.lastNight.claims.davi.with.length > 0 ? 'com' : text.split('.')[1]);
    }
    expect(shapes.traitor).toEqual(shapes.faithful);
  });

  it('a aliança depende só da confiança', () => {
    for (const run of cases().slice(0, 100)) {
      for (const npc of run.aliveNPCs) {
        const enough = run.trustSystem.getTrust(npc.id) >= ALLIANCE_TRUST;
        ask(run, npc, 'alliance');
        expect(run.allies.has(npc.id)).toBe(enough);
      }
    }
  });

  it('a verificação confirma o Fiel com segredo e derruba o Traidor', () => {
    let checked = 0;
    for (const run of cases()) {
      for (const npc of run.aliveNPCs) ask(run, npc, 'alibi');
      for (const npc of run.aliveNPCs) ask(run, npc, 'confront');
      for (const v of run.notebook.verifications) {
        verifyStory(run, v.id);
        expect(run.notebook.isExposed(v.npcId)).toBe(run.npc(v.npcId)!.role === 'traitor');
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(100);
  });
});

describe('conselho e noite', () => {
  it('o aliado Fiel acompanha o voto e ninguém vota em si', () => {
    for (const run of cases().slice(0, 100)) {
      const [ally, target] = run.getAliveFaithfulNPCs();
      run.allies.add(ally.id);
      const { ballots } = computeVotes(run, target.id);
      expect(ballots.find((b) => b.voterId === ally.id)!.targetId).toBe(target.id);
      expect(ballots.every((b) => b.voterId !== b.targetId)).toBe(true);
      expect(ballots).toHaveLength(9);
    }
  });

  it('proteger a vítima certa salva a vida dela', () => {
    let saves = 0;
    for (const run of cases()) {
      const target = run.getAliveFaithfulNPCs()[0].id;
      const result = resolveNight(run, { kind: 'guard', targetId: target });
      expect(run.isAlive(target)).toBe(result.saved || result.victimId !== target);
      if (result.saved) saves++;
    }
    expect(saves).toBeGreaterThan(20);
  });

  it('a primeira noite nunca mata o jogador, e porta trancada é sempre segura', () => {
    const run = new RunState('investigator', { seed: 5 });
    run.playerThreat = 100;
    expect(nightRisk(run, 'watch')).toBe(0);
    run.day = 3;
    expect(nightRisk(run, 'watch')).toBeGreaterThan(0);
    expect(nightRisk(run, 'lock')).toBe(0);
  });
});

describe('confissões', () => {
  it('todo hóspede tem motivo', () => {
    const run = new RunState('investigator', { seed: 1 });
    expect(Object.keys(MOTIVES).sort()).toEqual(run.roster.map((n) => n.id).sort());
  });

  it('cita os fatos da partida e nunca o nome do cúmplice livre', () => {
    for (const run of cases()) {
      resolveNight(run, { kind: 'lock' });
      const [caught, partner] = run.getAliveTraitorNPCs();
      run.removeNPC(caught.id);
      const speech = confessionOf(run, caught.id, false).map((b) => b.text).join(' ');
      expect(speech).not.toContain(nameOf(partner.id));
      const crime = run.nights.filter((n) => n.culpritId === caught.id).pop();
      if (crime?.victimId) expect(speech).toContain(nameOf(crime.victimId));
    }
  });
});

describe('salvar e continuar', () => {
  it('a partida restaurada segue exatamente igual', () => {
    const run = new RunState('investigator', { seed: 1234 });
    ask(run, run.npc('rosa')!, 'alibi');
    resolveNight(run, { kind: 'watch' });
    const copy = RunState.fromJSON(JSON.stringify(run));
    expect(JSON.stringify(copy)).toBe(JSON.stringify(run));
    expect(computeVotes(copy, 'otto')).toEqual(computeVotes(run, 'otto'));
  });
});

describe('balanceamento', () => {
  it('deduzir vale muito mais do que chutar', () => {
    const luck = winRate('random', 'investigator', 1500);
    const skill = winRate('detective', 'investigator', 1500);
    expect(luck).toBeLessThan(0.17);
    expect(skill).toBeGreaterThan(0.62);
    expect(skill).toBeLessThan(0.85);
  });

  it('o Traidor cuidadoso vence mais que o descuidado, mas não sempre', () => {
    const careless = winRate('random', 'traitor', 1500);
    const careful = winRate('detective', 'traitor', 1500);
    expect(careful).toBeGreaterThan(careless + 0.25);
    expect(careful).toBeLessThan(0.9);
  });

  it('nenhuma partida trava', () => {
    for (const seed of SEEDS) expect(play(seed, 'detective').day).toBeLessThanOrEqual(5);
  });
});

describe('a mansão é percorrível', () => {
  const open = new Set(GATED_DOORS.map((d) => d.id));
  const reachable = (nav: NavGrid, to: { x: number; y: number }) => nav.path(PLAYER_SPAWN, to).length > 0;

  it('com portas abertas, chega-se a todo cômodo, pista, chave e alavanca, mesmo com o cemitério cheio', () => {
    for (const graves of [0, 8]) {
      const nav = new NavGrid(open, graves);
      expect(nav.isFree(PLAYER_SPAWN)).toBe(true);
      const targets = [...Object.values(CLUE_POSITIONS), ...KEY_ITEMS, ...SECRET_LEVERS, ...ROOMS.map((r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 }))];
      for (const t of targets) {
        const spot = nav.nearestFree(t);
        expect(Math.hypot(spot.x - t.x, spot.y - t.y)).toBeLessThan(34);
        expect(reachable(nav, spot)).toBe(true);
      }
    }
  });

  it('nenhum canto livre fica isolado', () => {
    const nav = new NavGrid(open, 8);
    for (const room of ROOMS) {
      for (let x = room.x + 20; x < room.x + room.w - 20; x += 24) {
        for (let y = room.y + 40; y < room.y + room.h - 24; y += 24) {
          if (nav.isFree({ x, y })) expect(reachable(nav, { x, y }), `${room.id} ${x - room.x},${y - room.y}`).toBe(true);
        }
      }
    }
  });

  it('Porão e Cripta continuam fechados até serem abertos', () => {
    const nav = new NavGrid();
    for (const id of ['basement', 'crypt']) {
      const r = ROOMS.find((room) => room.id === id)!;
      expect(nav.path(PLAYER_SPAWN, { x: r.x + 60, y: r.y + 90 })).toEqual([]);
    }
  });
});

describe('laços entre hóspedes', () => {
  it('ligam seis pessoas diferentes e não dependem do papel', () => {
    let withTraitor = 0;
    for (const run of cases()) {
      const people = run.relations.flatMap((r) => [r.a, r.b]);
      expect(new Set(people).size).toBe(6);
      withTraitor += people.filter((id) => run.npc(id)!.role === 'traitor').length;
    }
    // 2 Traidores x 6/8 de chance de estar num laço = 1,5 por caso
    expect(withTraitor / SEEDS.length).toBeGreaterThan(1.35);
    expect(withTraitor / SEEDS.length).toBeLessThan(1.65);
  });
});

describe('campanha', () => {
  it('perder entrega um hóspede à casa e a história segue até o fim', () => {
    let state = newCampaign();
    for (let i = 0; i < FINALE; i++) {
      state = finishChapter(state, startChapter(state, 100 + i), false);
      expect(state.chapter).toBe(i + 1);
      expect(new Set(state.taken).size).toBe(i + 1);
    }
    state = finishChapter(state, startChapter(state, 200), false);
    expect(state.chapter).toBe(FINALE);
    expect(state.results).toHaveLength(CHAPTERS.length);
    expect(chooseEnding(state, 'truth').ending).toBeNull();
  });

  it('o mesmo caso não conta duas vezes', () => {
    const state = newCampaign();
    const run = startChapter(state, 7);
    const once = finishChapter(state, run, true);
    expect(finishChapter(once, run, true)).toEqual(once);
  });

  it('vencer oferece lembrança ou resgate, nunca os dois', () => {
    let state = newCampaign();
    state = finishChapter(state, startChapter(state, 1), false);
    state = finishChapter(state, startChapter(state, 2), true);
    expect(state.offer).toHaveLength(2);
    const saved = rescue(state, state.taken[0]);
    expect(saved.taken).toEqual([]);
    expect(takeBoon(saved, state.offer![0])).toEqual(saved);
    expect(takeBoon(state, state.offer![0]).boons).toEqual([state.offer![0]]);
  });

  it('cada capítulo aplica as próprias regras e sobrevive ao salvamento', () => {
    for (let chapter = 0; chapter < CHAPTERS.length; chapter++) {
      const run = startChapter({ ...newCampaign(), chapter, taken: ['rosa', 'davi'], boons: ['hour', 'friend', 'memory', 'bonds'] }, 40 + chapter);
      const rules = CHAPTERS[chapter].rules;
      expect(run.getAliveTraitorNPCs()).toHaveLength(rules.traitors ?? (run.isPlayerTraitor() ? 1 : 2));
      expect(run.keepers).toHaveLength(rules.keepers ?? 1);
      expect(run.actionsPerDay).toBe((rules.actions ?? 7) + 1);
      expect(run.allies.size).toBe(1);
      expect(run.isTaken([...run.allies][0])).toBe(false);
      expect(JSON.stringify(RunState.fromJSON(JSON.stringify(run)))).toBe(JSON.stringify(run));
    }
  });

  it('o primeiro capítulo é o mais ameno e nenhum é impossível, mesmo com três tomados', () => {
    const rates = CHAPTERS.map((_, i) => chapterRate(i, [], 500));
    for (const rate of rates.slice(1)) expect(rates[0]).toBeGreaterThan(rate);
    for (let i = 0; i < CHAPTERS.length; i++) expect(chapterRate(i, ['helena', 'otto', 'rosa'], 500)).toBeGreaterThan(0.4);
  });
});
