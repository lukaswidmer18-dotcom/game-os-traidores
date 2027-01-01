import { describe, expect, it } from 'vitest';
import { HAPPENINGS, HappeningId } from '../src/data/happenings';
import { drawHappening, happeningDue, settleHappening } from '../src/systems/Happenings';
import { PLANS, PlanId } from '../src/data/plans';
import { BRAVE, falseFriendOf, isSilenced, planOf, scapegoatOf, silencedOf, washAway, washingDue } from '../src/systems/Plans';
import { solve, whatWasMissed } from '../src/systems/Solution';
import { reword } from '../src/data/clues';
import { BELONGINGS, PLANTED_TELLS } from '../src/data/traces';
import { giveOwner, placeCheck, possibleOwners, readPlace } from '../src/systems/Search';
import { ALIBI_LINES, GREETINGS, NOTHING_SEEN } from '../src/data/dialogues';
import { CRIME_ORDER, CRIMES } from '../src/data/crimes';
import { findConflicts } from '../src/systems/CaseFile';
import { ALLIANCE_TRUST, ask, pendingConfidence, replyTo, verifyStory } from '../src/systems/InterrogationSystem';
import { VOICES } from '../src/data/voices';
import { fresh } from '../src/systems/Lines';
import { greet } from '../src/systems/InterrogationSystem';
import { ago, recap, sceneOf, whereLeft } from '../src/systems/Bookmark';
import { clearSavedRun, lastRun, loadRun, saveRun } from '../src/systems/SaveSystem';
import { hasProof, keepSilent } from '../src/systems/CouncilSystem';
import { computeVotes, Table } from '../src/systems/VoteSystem';
import { catchRisk, finishNight, nightRisk, planNight, resolveNight } from '../src/systems/NightSystem';
import { RunState } from '../src/systems/RunState';
import { MEMORIES } from '../src/cinematics/memories';
import { MOTIVES } from '../src/data/motives';
import { GUEST_POOL, HOUSE_POOL, nameOf, NPC_DATA } from '../src/data/npcs';
import { confessionOf } from '../src/systems/confession';
import { CLUE_POSITIONS, GATED_DOORS, KEY_ITEMS, PLAYER_SPAWN, ROOMS, SECRET_LEVERS, WINGS } from '../src/data/world';
import { NavGrid } from '../src/world/nav';
import { TRAIT_KINDS, TRAIT_VALUES } from '../src/data/traits';
import { OBSERVATIONS, OPEN_SIGNS } from '../src/data/evidence';
import { bedOf, alreadyKnown, canExamine, examineScene, happened, isRebuilt, lookAt, sceneFinds, sceneMoments, sceneSummary, searchLuggage, whoFits } from '../src/systems/Search';
import { NIGHT_ROOMS } from '../src/data/rooms';
import { hasView } from '../src/assets/sceneArt';
import { feels, makeAmends, memoryGreeting, memoryLine, owesTalk, remember, rememberCouncil } from '../src/systems/Memory';
import { evidenceAgainst, interrupt, interruptions, lastWord, presentProof, PROOFS, replica, runDebate, takeSides } from '../src/systems/CouncilSystem';
import { drawVisit, hearVisit, replyToVisit, Visit } from '../src/systems/Visits';
import { LAYOUT } from '../src/data/layout';
import { ROUTINES } from '../src/data/routines';
import { caughtListening, drawChat, hauntOf, heardUse, muffle, overhear, PHASES } from '../src/systems/Household';
import { SIDE_MAX } from '../src/design/constants';
import { marginFor } from '../src/design/screen';
import { BLEED, PIXEL } from '../src/cinematics/paint';
import { councilNote, explorationNote, lessonPair, nightNote } from '../src/systems/Guide';
import { passages } from '../src/ui/floorPlan';
import { CONFIDENCES, ECHOES } from '../src/data/confidences';
import { CHAPTERS, ENDINGS } from '../src/data/campaign';
import { chapterOf, endingTitle, SAGAS, sagaBy } from '../src/data/sagas';
import { aftermathPages, chooseEnding, finishChapter, newCampaign, rescue, startChapter, storyOf, takeBoon } from '../src/systems/Campaign';
import { bellSaves, lookThroughGlass, readChalk, rememberShape, sameShape, setTrap, shapeOf, trapTonight, usedLastNight } from '../src/systems/Traps';
import { callOut, canSend, errandDue, errandReport, errandTargets, foundOut, sendAlly } from '../src/systems/Errands';
import type { ErrandKind } from '../src/data/errands';
import { hearVisit as hearNews } from '../src/systems/Visits';
import { tracksTo, unseen } from '../src/systems/Lamp';
import { candlesLeft, gaitOf, noteSight } from '../src/systems/Prowl';
import { ROOMS as HOUSE_ROOMS } from '../src/data/world';
import { TRAP_ORDER } from '../src/data/traps';
import { SHAPE_BY_NPC } from '../src/data/shapes';
import { bedOf as bedFor } from '../src/systems/Search';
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
        for (let i = 0; i < 3; i++) {
          expect(PLANTED_TELLS.some((t) => clue.description.includes(t))).toBe(clue.planted);
          reword(clue);
        }
      }
    }
  });
});

describe('o interrogatório não entrega o papel', () => {
  it('o álibi usa as mesmas palavras para Fiéis e Traidores', () => {
    const shapes = { faithful: new Set<string>(), traitor: new Set<string>() };
    for (const run of cases()) {
      const npc = run.npc('davi');
      if (!npc) continue;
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
  it('todo hóspede tem dois motivos, com pintura própria', () => {
    const run = new RunState('investigator', { seed: 1 });
    for (const m of Object.values(MOTIVES)) for (const gr of m.grudges) expect(MEMORIES[gr.art]).toBeTypeOf('function');
    expect(run.roster).toHaveLength(8);
    expect(Object.keys(MOTIVES).sort()).toEqual(GUEST_POOL.map((n) => n.id).sort());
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

  it('a planta só mostra vãos de cômodos conhecidos, e nunca entrega uma porta fechada', () => {
    const all = new Set(ROOMS.map((r) => r.id));
    const count = (opened: string[], visited = all) => passages({ visited, opened: new Set(opened) }).length;
    expect(count(['door_basement', 'door_crypt']) - count([])).toBe(2);
    expect(count([], new Set(['foyer']))).toBe(3);
    expect(count([], new Set(['council']))).toBe(2);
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
  it('ligam os oito em quatro pares e não dependem do papel', () => {
    let withTraitor = 0;
    for (const run of cases()) {
      const people = run.relations.flatMap((r) => [r.a, r.b]);
      expect(new Set(people).size).toBe(8);
      expect(run.relations.filter((r) => ['lovers', 'married', 'divorced'].includes(r.bond))).toHaveLength(2);
      withTraitor += people.filter((id) => run.npc(id)!.role === 'traitor').length;
    }
    // Todos têm um laço, então os 2 Traidores também: o laço não distingue ninguém
    expect(withTraitor / SEEDS.length).toBe(2);
  });
});

describe('motivos e passado do jogador', () => {
  it('Fiéis e Traidores respondem ao motivo com o mesmo texto', () => {
    const said: Record<string, Set<string>> = { faithful: new Set(), traitor: new Set() };
    for (const run of cases()) {
      const npc = run.npc('otto');
      if (!npc) continue;
      said[npc.role].add(ask(run, npc, 'motive').text);
    }
    expect(said.faithful).toEqual(said.traitor);
    expect(said.faithful.size).toBe(2);
  });

  it('quem tem história com o jogador é Traidor tanto quanto qualquer outro', () => {
    const guilty = cases().filter((run) => run.npc(run.tie.npcId)!.role === 'traitor').length / SEEDS.length;
    expect(guilty).toBeGreaterThan(0.19);
    expect(guilty).toBeLessThan(0.31);
  });
});

describe('elenco', () => {
  it('senta oito dos doze, todos aparecem, e nenhuma cor de cabelo isola alguém', () => {
    const seen: Record<string, number> = {};
    for (const run of cases()) {
      expect(new Set(run.roster.map((n) => n.id)).size).toBe(8);
      for (const n of run.roster) seen[n.id] = (seen[n.id] ?? 0) + 1;
      const hair = run.roster.map((n) => run.traits[n.id].hair);
      for (const h of new Set(hair)) expect(hair.filter((x) => x === h).length).toBeGreaterThan(1);
      expect(new Set(hair).size).toBe(3);
    }
    expect(Object.keys(seen).sort()).toEqual(HOUSE_POOL.map((n) => n.id).sort());
    for (const count of Object.values(seen)) expect(count / SEEDS.length).toBeGreaterThan(0.5);
  });

  it('todo convidado possível tem falas, álibis e cinco saudações', () => {
    for (const { id } of GUEST_POOL) {
      expect(GREETINGS[id], id).toHaveLength(5);
      expect(ALIBI_LINES[id], id).toHaveLength(2);
      expect(NOTHING_SEEN[id], id).toBeTruthy();
    }
  });

  it('a campanha usa sempre os oito da história, e saves antigos ainda abrem', () => {
    const story = startChapter(newCampaign('rosa'), 3);
    expect(story.roster.map((n) => n.id)).toEqual(NPC_DATA.map((n) => n.id));
    const { cast, ...old } = JSON.parse(JSON.stringify(new RunState('investigator', { seed: 9, cast: NPC_DATA.map((n) => n.id) })));
    expect(cast).toHaveLength(8);
    expect(RunState.fromJSON(JSON.stringify(old)).roster.map((n) => n.id)).toEqual(NPC_DATA.map((n) => n.id));
  });
});

describe('investigação de perto', () => {
  it('a cena diz com todas as letras o que se achou, e é sempre verdade', () => {
    const plain: Record<string, RegExp> = {
      escuro: /escuro/, castanho: /castanho/, grisalho: /grisalho/, botas: /bota/, sapatos: /sapato/, destra: /direita/, canhota: /esquerda/, tabaco: /tabaco/, lavanda: /lavanda/, canela: /canela/,
    };
    for (const kind of TRAIT_KINDS) {
      expect(Object.keys(OBSERVATIONS[kind].signs).sort()).toEqual([...TRAIT_VALUES[kind]].sort());
      for (const [value, lines] of Object.entries(OBSERVATIONS[kind].signs)) for (const line of lines) expect(line).toMatch(plain[value]);
    }
    for (const run of cases()) {
      for (const npc of run.roster.slice(0, 5)) run.notebook.meet(npc.id);
      const [find] = sceneFinds(run);
      expect(find.value).toBe(run.traits[run.lastNight.culpritId][find.kind]);
      const people = whoFits(run, find);
      for (const { id, fits } of people) expect(fits).toBe(run.notebook.hasMet(id) ? run.traits[id][find.kind] === find.value : null);
      expect(alreadyKnown(run, find.kind)).toBe(false);
      examineScene(run, find);
      expect(alreadyKnown(run, find.kind)).toBe(true);
      expect(run.notebook.sightings.at(-1)).toMatchObject({ npcId: 'player', trait: { kind: find.kind, value: find.value } });
      expect(canExamine(RunState.fromJSON(JSON.stringify(run)))).toBe(false);
    }
  });

  it('olhar a cena é de graça, e os três momentos contam a noite uma vez só', () => {
    for (const run of cases()) {
      const spent = run.stats.actions;
      const moments = sceneMoments(run);
      expect(moments).toHaveLength(3);
      for (const { title, text } of moments) expect(title + text).not.toMatch(/[{}]|undefined/);
      expect(sceneSummary(run)).not.toMatch(/[{}]|undefined/);
      expect(lookAt(run, 0)).toBe(false);
      expect(lookAt(run, 0)).toBe(false);
      expect(lookAt(run, 2)).toBe(false);
      expect(isRebuilt(run)).toBe(false);
      expect(lookAt(run, 1)).toBe(true);
      expect(lookAt(run, 1)).toBe(false);
      const again = RunState.fromJSON(JSON.stringify(run));
      expect(isRebuilt(again)).toBe(true);
      expect(again.notebook.notes.filter((n) => n.title === 'A noite, inteira')).toHaveLength(1);
      expect(run.stats.actions).toBe(spent);
      expect(canExamine(run)).toBe(true);
    }
    const run = new RunState('investigator', { seed: 5 });
    expect(happened(run)).toBe(run.crime);
  });

  it('toda cena possível tem um cômodo pintado, e ao ar livre nada cita parede', () => {
    for (const room of [...NIGHT_ROOMS, ...Object.values(CRIMES).map((c) => c.room)]) expect(hasView(room)).toBe(true);
    for (const signs of Object.values(OPEN_SIGNS)) for (const line of Object.values(signs).flat()) expect(line).not.toMatch(/parede|cortina|tapete|rodapé|assoalho/);
  });

  it('só quem mentiu esconde algo na mala, e nem sempre é culpa', () => {
    const hid = { faithful: 0, traitor: 0 };
    for (let seed = 1; seed <= 600; seed++) {
      const run = new RunState('investigator', { seed });
      for (const npc of run.aliveNPCs) {
        expect(searchLuggage(run, npc.id, false).text).not.toMatch(/[{}]|undefined/);
        if (!run.notebook.hidden.some((h) => h.npcId === npc.id)) continue;
        expect(run.lastNight.truth[npc.id]).not.toBe(run.lastNight.claims[npc.id].room);
        hid[npc.role]++;
      }
    }
    expect(hid.faithful).toBeGreaterThan(hid.traitor * 0.4);
  });

  it('há uma cama por hóspede, e o diário de quem morreu diz a verdade', () => {
    const run = new RunState('investigator', { seed: 21 });
    expect(new Set(run.roster.map((n) => JSON.stringify(bedOf(run, n.id)))).size).toBe(8);
    const plan = planNight(run);
    finishNight(run, plan, { foiled: false, caught: 'no', marks: 0, seen: [], noticedBy: [] });
    searchLuggage(run, plan.victimId, true);
    const [note] = run.notebook.testimonies;
    expect(note.room).toBe(run.lastNight.truth[note.about]);
  });
});

describe('hóspedes que se lembram', () => {
  it('mágoa fecha o voto e a aliança; desculpa abre de novo', () => {
    const run = new RunState('investigator', { seed: 3 });
    const { id } = run.getAliveFaithfulNPCs()[0];
    run.allies.add(id);
    remember(run, id, 'accused');
    expect(feels(run, id)).toBe('hurt');
    expect(run.allies.has(id)).toBe(false);
    run.day = 2;
    expect(owesTalk(run, id)).toBe(true);
    makeAmends(run, id, 'sorry');
    expect(feels(run, id)).toBeNull();
    expect(RunState.fromJSON(JSON.stringify(run)).memories[id]).toEqual(run.memories[id]);
  });

  it('quem foi salvo vem pagar o favor uma vez, seja qual for o papel', () => {
    const paid = { faithful: 0, traitor: 0 };
    for (let seed = 1; seed <= 300; seed++) {
      const run = new RunState('investigator', { seed });
      const npc = run.aliveNPCs[seed % 8];
      remember(run, npc.id, 'saved');
      const visit = drawVisit(run, { made: 0, visitors: [] });
      if (visit?.npcId !== npc.id || !visit.debt) continue;
      paid[npc.role]++;
      expect(visit.text).not.toMatch(/[{}]|undefined/);
      hearVisit(run, visit);
      expect(run.memories[npc.id].paid).toBe(true);
      expect(drawVisit(run, { made: 0, visitors: [] })?.debt).toBeUndefined();
    }
    expect(paid.faithful).toBeGreaterThan(20);
    expect(paid.traitor).toBeGreaterThan(5);
  });

  it('condenar um inocente magoa quem gostava dele', () => {
    const run = new RunState('investigator', { seed: 11 });
    const relation = run.relations.find((r) => r.bond === 'friends')!;
    const [out, friend] = run.npc(relation.a)!.role === 'faithful' ? [relation.a, relation.b] : [relation.b, relation.a];
    run.removeNPC(out);
    rememberCouncil(run, { votedId: out, outId: out });
    expect(memoryLine(run, friend)).toContain(nameOf(out));
    expect(memoryGreeting(run, friend)).not.toMatch(/[{}]|undefined/);
  });
});

describe('a noite jogada', () => {
  const quiet = { foiled: false, caught: 'no' as const, marks: 0, seen: [], noticedBy: [] };

  it('o plano é a verdade da noite, e só vale quando ela termina', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const run = new RunState('investigator', { seed });
      const plan = planNight(run);
      expect(run.nights).toHaveLength(1);
      expect(plan.record.truth[plan.victimId]).toBe(plan.record.crimeRoom);
      expect(plan.record.truth[plan.culpritId]).toBe(plan.record.crimeRoom);
      const seen = run.aliveNPCs.map((n) => n.id).filter((id) => id !== plan.victimId && id !== plan.culpritId).slice(0, 3);
      finishNight(run, plan, { ...quiet, marks: 2, seen });
      expect(run.isAlive(plan.victimId)).toBe(false);
      for (const t of run.notebook.testimonies) expect(t.room).toBe(run.lastNight.truth[t.about]);
      for (const s of run.notebook.sightings) expect(run.traits[plan.culpritId][s.trait.kind]).toBe(s.trait.value);
      // Só quem mente sobre a noite entra em conflito com os olhos do jogador
      for (const id of seen) {
        run.notebook.addClaim(run.lastNight.claims[id]);
        const caught = run.notebook.conflicts().some((c) => c.a === id && c.b === 'player');
        expect(caught).toBe(run.lastNight.claims[id].room !== run.lastNight.truth[id]);
      }
    }
  });

  it('impedir o ataque salva a pessoa, que conta onde estava', () => {
    const run = new RunState('investigator', { seed: 4 });
    const plan = planNight(run);
    const result = finishNight(run, plan, { ...quiet, foiled: true, marks: 2 });
    expect(result.saved).toBe(true);
    expect(run.aliveNPCs).toHaveLength(8);
    expect(run.lastNight.victimId).toBeNull();
    expect(run.lastNight.claims[plan.victimId].room).toBe(plan.record.crimeRoom);
    expect(RunState.fromJSON(JSON.stringify(run)).lastNight.victimId).toBeNull();
  });

  it('a primeira noite não mata, e a dificuldade pesa nas outras', () => {
    const run = new RunState('investigator', { seed: 4 });
    expect(catchRisk(run)).toBe(0);
    run.day = 2;
    const hard = new RunState('investigator', { seed: 4, rules: { difficulty: 'hard' } });
    hard.day = 2;
    expect(catchRisk(run)).toBeGreaterThan(0.1);
    expect(catchRisk(hard)).toBeGreaterThan(catchRisk(run));
  });
});

describe('Conselho vivo', () => {
  it('as opiniões só mudam quando algo pesa, e uma prova forte muda a mesa', () => {
    let moved = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const run = new RunState('investigator', { seed });
      const table = new Table(run);
      const before = table.leanings();
      expect(table.leanings()).toEqual(before);
      const target = run.aliveNPCs[seed % 8].id;
      presentProof(run, target, { text: 'x', weight: 34, kind: 'exposed' }, 0);
      const count = (all: Record<string, string | null>) => Object.values(all).filter((t) => t === target).length;
      if (count(table.leanings()) > count(before)) moved++;
      // Traidores não se deixam levar pelo público contra si mesmos; ninguém deixa de suspeitar por causa de uma prova
      // São dois Traidores, e os dois podem mudar de nome ao mesmo tempo
      expect(count(table.leanings())).toBeGreaterThanOrEqual(count(before) - 2);
    }
    expect(moved).toBeGreaterThan(120);
  });

  it('dizer um nome e votar em outro é indício, não prova', () => {
    const broke = { faithful: 0, traitor: 0 };
    for (let seed = 1; seed <= 1200; seed++) {
      const run = new RunState('investigator', { seed });
      for (const b of computeVotes(run, run.aliveNPCs[0].id).ballots) if (b.said) broke[run.npc(b.voterId)!.role]++;
    }
    const share = broke.traitor / (broke.traitor + broke.faithful);
    expect(share).toBeGreaterThan(0.25);
    expect(share).toBeLessThan(0.7);
  });

  it('toda fala da mesa sai inteira, e quem cede deixa um cômodo para verificar', () => {
    let cracked = 0;
    for (const role of ['investigator', 'traitor'] as const) for (let seed = 1; seed <= 500; seed++) {
      const run = new RunState(role, { seed });
      run.playerThreat = Math.max(run.playerThreat, 30);
      for (const n of run.aliveNPCs) run.notebook.addClaim(run.lastNight.claims[n.id]);
      const replies = [];
      for (const speech of runDebate(run)) {
        const options = interruptions(run, speech);
        replies.push(seed % 2 ? replica(run, speech) : interrupt(run, speech, options[seed % 3].id));
        options.forEach((o) => expect(o.label).not.toMatch(/[{}]|undefined/));
      }
      const accused = run.aliveNPCs[seed % 8].id;
      evidenceAgainst(run, accused).slice(0, PROOFS).forEach((proof, i) => {
        const before = run.notebook.verifications.length;
        const reply = presentProof(run, accused, proof, i);
        replies.push(reply);
        if (run.notebook.verifications.length > before) {
          cracked++;
          expect(reply.note).toContain('verifique');
        }
      });
      replies.push(takeSides(run, accused), lastWord(run, accused));
      for (const r of replies) if (r) expect(`${r.text} ${r.note ?? ''}`).not.toMatch(/[{}]|undefined/);
    }
    expect(cracked).toBeGreaterThan(20);
  });
});

describe('vida da casa', () => {
  const nav = new NavGrid();

  it('todo hóspede tem um dia inteiro, em cômodos e móveis que existem e aos quais se chega', () => {
    for (const npc of HOUSE_POOL) {
      expect(ROUTINES[npc.id], npc.id).toHaveLength(PHASES);
      expect(ROUTINES[npc.id][0].room, npc.id).toBe(npc.startRoom);
      for (const haunt of ROUTINES[npc.id]) {
        const room = ROOMS.find((r) => r.id === haunt.room)!;
        const piece = LAYOUT[haunt.room].find(([name]) => name === haunt.piece);
        expect(piece, `${npc.id}: ${haunt.piece} em ${haunt.room}`).toBeDefined();
        const spot = nav.nearestFree({ x: room.x + piece![1], y: room.y + piece![2] + 16 });
        expect(Math.hypot(spot.x - room.x - piece![1], spot.y - room.y - piece![2]), `${npc.id} longe de ${haunt.piece}`).toBeLessThan(60);
        expect(nav.path(PLAYER_SPAWN, spot).length, `${npc.id} em ${haunt.room}`).toBeGreaterThan(0);
      }
    }
  });

  it('rotina e reação não dependem do papel', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const { run } = play(seed, 'random');
      const swapped = Object.create(run, { roster: { value: run.roster.map((n) => ({ ...n, role: n.role === 'traitor' ? 'faithful' : 'traitor' })) } });
      for (const npc of run.aliveNPCs) for (let phase = 0; phase < PHASES; phase++) {
        const haunt = hauntOf(run, npc.id, phase);
        expect(hauntOf(swapped, npc.id, phase).doing).toBe(haunt.doing);
        expect(haunt.doing).not.toMatch(/[{}]|undefined/);
        expect(ROOMS.some((r) => r.id === haunt.room)).toBe(true);
      }
    }
  });

  it('o que se ouve às escondidas é verdade, e pedir segredo não é prova', () => {
    const hushed = { faithful: 0, traitor: 0 };
    for (let seed = 1; seed <= 2500; seed++) {
      const run = new RunState('investigator', { seed });
      const chat = drawChat(run, 0, [], ['hall'])!;
      expect(chat.lines.map((l) => l.text).join()).not.toMatch(/[{}]|undefined/);
      expect(chat.lines.map((l) => l.text).join()).not.toMatch(/dividiram|estudaram|dariam/);
      expect(chat.ids[0]).not.toBe(chat.ids[1]);
      const { truth, claims } = run.lastNight;
      if (chat.kind === 'cover') {
        expect(claims[chat.ids[0]].room).not.toBe(truth[chat.ids[0]]);
        hushed[run.npc(chat.ids[0])!.role]++;
      }
      if (chat.claim) expect(chat.claim).toBe(claims[chat.ids[0]]);
      overhear(run, chat);
      const back = RunState.fromJSON(JSON.stringify(run));
      expect(back.notebook.overheard).toHaveLength(1);
      expect(back.notebook.hushed).toEqual(run.notebook.hushed);
    }
    const share = hushed.traitor / (hushed.traitor + hushed.faithful);
    expect(share).toBeGreaterThan(0.35);
    expect(share).toBeLessThan(0.75);
  });

  it('ser notado custa confiança e não ensina nada', () => {
    const run = new RunState('investigator', { seed: 9 });
    const chat = drawChat(run, 0, [], ['hall'])!;
    const before = run.trustSystem.getTrust(chat.ids[0]);
    caughtListening(run, chat);
    expect(run.trustSystem.getTrust(chat.ids[0])).toBe(before - 5);
    expect(run.notebook.overheard).toHaveLength(0);
  });
});

describe('tela larga', () => {
  it('a janela vira margem dos lados, sem mudar a área central nem passar do cenário pintado', () => {
    expect(marginFor(800, 560)).toBe(0);
    expect(marginFor(1024, 768)).toBe(0); // mais quadrada que o jogo: faixas em cima e embaixo
    expect(marginFor(1920, 1080)).toBe(97);
    expect(marginFor(1917, 880)).toBe(209);
    expect(marginFor(5120, 1440)).toBe(SIDE_MAX);
    expect(BLEED * PIXEL).toBeGreaterThanOrEqual(SIDE_MAX);
  });
});

describe('bilhetes do primeiro capítulo', () => {
  /** Joga o primeiro dia fazendo só o que o bilhete manda. */
  const obey = (difficulty: 'easy' | 'normal' | 'hard') => {
    const run = startChapter(newCampaign('davi', difficulty));
    const seen: string[] = [];
    const notes: string[] = [];
    let [left, moved, bookRead] = [run.actionsPerDay, false, false];
    for (let i = 0; i < 40; i++) {
      const clue = run.clueSystem.getAvailable(1)[0];
      const note = explorationNote(run, { touch: i % 2 === 0, moved, bookRead, actionsLeft: left, nearest: 'rosa', clueLeft: Boolean(clue) });
      if (!note || note.id === 'council') return { run, seen: [...seen, note?.id ?? 'livre'], notes, left };
      seen.push(note.id);
      notes.push(`${note.text} ${note.how}`);
      if (note.id === 'move') moved = true;
      else if (note.id === 'book') bookRead = true;
      else {
        left--;
        if (note.id === 'clue') run.clueSystem.collect(clue.id);
        else if (note.id === 'verify') verifyStory(run, run.notebook.verifications.find((v) => !v.done)!.id);
        else ask(run, run.npc(note.people![0])!, note.id === 'confront' ? 'confront' : 'alibi');
      }
    }
    throw new Error(`bilhete sem fim: ${seen.join(', ')}`);
  };

  it('seguir os bilhetes ensina a comparar, confrontar e examinar antes de o dia acabar', () => {
    for (const difficulty of ['easy', 'normal', 'hard'] as const) {
      for (let i = 0; i < 40; i++) {
        const { run, seen, notes, left } = obey(difficulty);
        for (const id of ['move', 'alibi', 'pair', 'confront', 'book', 'clue']) expect(seen, seen.join()).toContain(id);
        expect(left).toBeGreaterThanOrEqual(1);
        expect(run.notebook.confronted.length).toBeGreaterThan(0);
        expect(notes.join()).not.toMatch(/undefined|null|Traidor/);
      }
    }
  });

  it('o primeiro caso sempre tem duas histórias que se chocam, uma delas a do culpado', () => {
    for (let i = 0; i < 60; i++) {
      const run = startChapter(newCampaign('rosa'));
      const pair = lessonPair(run)!;
      expect([pair.a, pair.b]).toContain(run.lastNight.culpritId);
    }
  });

  it('só acompanham o começo: no Conselho e na noite do primeiro dia, e um lembrete no segundo', () => {
    const run = startChapter(newCampaign('davi'));
    expect(councilNote(run, false)?.id).toBe('seat');
    expect(nightNote(run)?.id).toBe('night');
    run.day = 2;
    expect(councilNote(run, true)).toBeNull();
    expect(nightNote(run)).toBeNull();
  });
});

describe('visitas', () => {
  const visits = (games: number, difficulty: 'easy' | 'normal' | 'hard' = 'normal') => Array.from({ length: games }, (_, i) => {
    const run = new RunState('investigator', { seed: i + 1, rules: { difficulty } });
    return { run, visit: drawVisit(run, { made: 0, visitors: [], clue: i % 2 === 0 }) };
  }).filter((v): v is { run: RunState; visit: Visit } => v.visit !== null);

  it('Fiéis só contam o que é verdade; o que se ouve nunca tem buraco e cabe no painel', () => {
    for (const { run, visit } of visits(800)) {
      expect(`${visit.text} ${visit.again ?? ''}`).not.toMatch(/undefined|\{|\}/);
      expect(visit.text.length).toBeLessThan(205);
      if (run.npc(visit.npcId)!.role === 'traitor') continue;
      const { truth, culpritId } = run.lastNight;
      if (visit.testimony) expect(visit.testimony.room).toBe(truth[visit.testimony.about]);
      if (visit.sighting) expect(run.traits[culpritId][visit.sighting.trait.kind]).toBe(visit.sighting.trait.value);
      if (visit.slip) expect(visit.slip).toBe(truth[visit.npcId]);
    }
  });

  it('tropeçar pesa contra alguém, mas não prova nada: inocentes também tropeçam', () => {
    const flawed = visits(3000).filter(({ visit }) => visit.flawed && visit.kind !== 'defense');
    const traitors = flawed.filter(({ run, visit }) => run.npc(visit.npcId)!.role === 'traitor').length / flawed.length;
    expect(traitors).toBeGreaterThan(0.45); // ao acaso seria 0,25
    expect(traitors).toBeLessThan(0.85);
  });

  it('os dois papéis trazem os mesmos tipos de conversa', () => {
    const kinds = { faithful: new Set<string>(), traitor: new Set<string>() };
    for (const { run, visit } of visits(1500)) kinds[run.npc(visit.npcId)!.role].add(visit.kind);
    expect([...kinds.traitor].sort()).toEqual([...kinds.faithful].sort());
  });

  it('apontar o deslize abre um confronto com a própria pessoa, e a nova versão parte dele', () => {
    let seen = 0;
    for (const { run, visit } of visits(4000)) {
      if (visit.kind !== 'defense' || !visit.flawed) continue;
      hearVisit(run, visit);
      expect(run.notebook.confrontable(visit.npcId)?.room ?? null).toBeNull();
      replyToVisit(run, visit, 'press');
      replyToVisit(run, visit, 'point');
      expect(run.notebook.confrontable(visit.npcId)).toMatchObject({ a: visit.npcId, b: visit.npcId, room: visit.slip });
      expect(evidenceAgainst(run, visit.npcId)[0].text).toContain('própria história');
      ask(run, run.npc(visit.npcId)!, 'confront');
      const check = run.notebook.verifications[0];
      if (check) expect(check.room).toBe(visit.slip);
      seen++;
    }
    expect(seen).toBeGreaterThan(10);
  });

  it('relato derrubado deixa de valer contra os outros, e tudo sobrevive ao salvamento', () => {
    const { run, visit } = visits(2000).find(({ visit: v }) => v.kind === 'report' && v.flawed)!;
    hearVisit(run, visit);
    run.notebook.addClaim(run.lastNight.claims[visit.testimony!.about]);
    replyToVisit(run, visit, 'point');
    expect(run.notebook.conflicts()).toHaveLength(0);
    const back = RunState.fromJSON(JSON.stringify(run));
    expect(back.notebook.testimonies[0].struck).toBe(true);
    expect(back.notebook.stumbles).toHaveLength(1);
  });

  it('com o jogador Traidor, o cúmplice nunca vem se explicar', () => {
    for (let seed = 1; seed < 300; seed++) {
      const run = new RunState('traitor', { seed });
      const visit = drawVisit(run, { made: 0, visitors: [] });
      if (visit) expect(run.npc(visit.npcId)!.role).toBe('faithful');
    }
  });
});

const FINALE = CHAPTERS.length - 1;

describe('respostas ao ex', () => {
  const answering = (reply: 'truth' | 'lie' | 'silence' | null, upTo = CHAPTERS.length) => {
    let state = newCampaign('davi');
    for (let i = 0; i < CHAPTERS.length; i++) {
      const run = startChapter(state, 700 + i);
      if (reply && i < upTo) replyTo(run, run.npc('davi')!, reply);
      state = { ...finishChapter(state, RunState.fromJSON(JSON.stringify(run)), true), offer: null };
    }
    return state;
  };

  it('mudam os três finais', () => {
    for (const ending of ['truth', 'host', 'ninth'] as const) {
      const texts = (['truth', 'silence', 'lie'] as const).map((r) => ENDINGS[ending].pages(storyOf(answering(r))).map((p) => p.text).join('|'));
      expect(new Set(texts).size, ending).toBe(3);
    }
    expect(endingTitle(SAGAS.midnights, 'host', storyOf(answering('truth', 3)).closeness)).toBe('As Duas Cadeiras');
    expect(endingTitle(SAGAS.midnights, 'host', storyOf(answering('truth', 2)).closeness)).toBe('O Novo Anfitrião');
  });

  it('cada resposta tem seu preço, e só se responde uma vez por capítulo', () => {
    const at = (reply: 'truth' | 'lie' | 'silence') => {
      const run = startChapter({ ...newCampaign('davi'), chapter: 1 }, 5);
      const npc = run.npc('davi')!;
      const [trust, threat] = [run.trustSystem.getTrust('davi'), run.playerThreat];
      const answer = replyTo(run, npc, reply);
      expect(pendingConfidence(run, 'davi')).toBeNull();
      return { trust: run.trustSystem.getTrust('davi') - trust, threat: run.playerThreat - threat, free: Boolean(answer.free) };
    };
    expect(at('truth')).toEqual({ trust: 16, threat: 24, free: false });
    expect(at('lie')).toEqual({ trust: 16, threat: 0, free: false });
    expect(at('silence')).toMatchObject({ threat: 0, free: true });
  });

  it('o ex lembra sem saber: a resposta volta na saudação seguinte', () => {
    let state = newCampaign('davi');
    const run = startChapter(state, 8);
    replyTo(run, run.npc('davi')!, 'lie');
    state = { ...finishChapter(state, run, true), offer: null };
    expect(startChapter(state, 9).story?.echo).toBe('lie');
    expect(CONFIDENCES).toHaveLength(CHAPTERS.length);
    expect(ECHOES).toHaveLength(CHAPTERS.length);
  });

  it('campanhas salvas antes das respostas continuam', () => {
    const { replies, ...old } = { ...newCampaign('davi'), chapter: 3, results: ['won', 'won', 'lost'] };
    expect(replies).toEqual([]);
    const state = old as unknown as ReturnType<typeof newCampaign>;
    const run = startChapter(state, 12);
    replyTo(run, run.npc('davi')!, 'truth');
    expect(finishChapter(state, run, true).replies).toEqual([null, null, null, 'truth']);
    expect(storyOf(state).closeness).toBe('apart');
  });
});

describe('crimes e arquivo', () => {
  it('cada crime acontece no próprio cômodo, e suas pistas descrevem o culpado', () => {
    for (const crime of CRIME_ORDER) {
      for (const seed of SEEDS.slice(0, 120)) {
        const run = new RunState('investigator', { seed, crime });
        const { culpritId, crimeRoom, claims } = run.lastNight;
        expect(crimeRoom).toBe(CRIMES[crime].room);
        // Ninguém inocente passou a noite na cena
        for (const c of Object.values(claims)) expect(c.room === crimeRoom && c.npcId !== culpritId).toBe(false);
        const kinds: string[] = [];
        for (const clue of run.clueSystem.all().filter((c) => c.night === 0 && !c.planted)) {
          if (clue.names) expect(clue.names).toContain(culpritId);
          for (const f of clue.traits) {
            expect(run.traits[culpritId][f.kind]).toBe(f.value);
            kinds.push(f.kind);
          }
        }
        if (crime === 'poison' || crime === 'arson') expect(new Set(kinds).size).toBe(kinds.length);
      }
    }
  });

  it('o rastro do incêndio some no segundo dia', () => {
    const run = new RunState('investigator', { seed: 4, crime: 'arson' });
    expect(run.clueSystem.getAvailable(1).map((c) => c.id)).toContain('clue_trail_0');
    expect(run.clueSystem.getAvailable(2).map((c) => c.id)).not.toContain('clue_trail_0');
  });

  it('nenhum crime é muito mais fácil ou mais difícil que os outros', () => {
    for (const crime of CRIME_ORDER) {
      let wins = 0;
      for (let seed = 1; seed <= 800; seed++) if (play(seed, 'detective', 'investigator', new RunState('investigator', { seed, crime })).won) wins++;
      expect(wins / 800, crime).toBeGreaterThan(0.66);
      // O robô nunca perde um deslize nem uma conversa às escondidas: é um teto, não o jogador médio
      expect(wins / 800, crime).toBeLessThan(0.89);
    }
  });

  it('o documento fica num cômodo ainda desconhecido, e tudo sobrevive ao salvamento', () => {
    for (const seed of SEEDS.slice(0, 100)) {
      const run = new RunState('investigator', { seed, document: 3 });
      expect(run.visited.has(run.document!.room)).toBe(false);
      expect(WINGS.filter((w) => w.rooms.includes(run.document!.room))).toHaveLength(1);
      run.visited.add('lake');
      const copy = RunState.fromJSON(JSON.stringify(run));
      expect(JSON.stringify(copy)).toBe(JSON.stringify(run));
      expect(copy.document).toEqual(run.document);
    }
    expect(startChapter(newCampaign('rosa'), 5)).toMatchObject({ crime: 'theft', document: null });
  });
});

describe('dificuldade', () => {
  it('não muda o mistério, só a margem de erro', () => {
    for (const seed of SEEDS.slice(0, 50)) {
      const [easy, hard] = (['easy', 'hard'] as const).map((difficulty) => new RunState('investigator', { seed, rules: { difficulty } }));
      expect(easy.nights).toEqual(hard.nights);
      expect(easy.roster).toEqual(hard.roster);
      expect(easy.actionsPerDay - hard.actionsPerDay).toBe(2);
    }
  });

  it('fácil é mais fácil e difícil é mais difícil, sem ser impossível', () => {
    const [easy, normal, hard] = (['easy', 'normal', 'hard'] as const).map((d) => winRate('detective', 'investigator', 1500, d));
    expect(easy).toBeGreaterThan(normal + 0.04);
    expect(normal).toBeGreaterThan(hard + 0.04);
    expect(hard).toBeGreaterThan(0.4);
  });
});

describe('a história da campanha acompanha o jogo', () => {
  const ALL = SEEDS.slice(0, 60);

  it('o número de Traidores do texto é o do caso', () => {
    for (let chapter = 0; chapter < CHAPTERS.length; chapter++) {
      const run = startChapter({ ...newCampaign('davi'), chapter }, 9 + chapter);
      if (run.isPlayerTraitor()) continue;
      const { opening, changes } = CHAPTERS[chapter];
      const text = [opening, ...changes].join(' ').toLowerCase();
      const count = run.getAliveTraitorNPCs().length;
      expect(/um dos oito hóspedes é o traidor/.test(text)).toBe(count === 1);
      expect(/dois( dos)? traidores|agora são dois/.test(text)).toBe(count === 2);
    }
  });

  it('laços, motivos e ex são os mesmos do primeiro ao último capítulo', () => {
    let state = newCampaign('cassia');
    const first = startChapter(state, 1);
    for (let i = 0; i < CHAPTERS.length; i++) {
      const run = startChapter(state, 50 + i);
      expect(run.relations).toEqual(first.relations);
      expect(run.tie).toEqual({ npcId: 'cassia', kind: 'ex' });
      for (const n of run.roster) expect(run.grudgeOf(n.id)).toEqual(first.grudgeOf(n.id));
      state = { ...finishChapter(state, run, i % 2 === 0), offer: null };
    }
  });

  it('o que se descobre atravessa a meia-noite, e o ex nunca é tomado', () => {
    for (const seed of ALL) {
      let state = newCampaign('otto');
      const run = startChapter(state, seed);
      run.notebook.learnBond(run.relations[0].a, run.relations[0].b);
      ask(run, run.npc('rosa')!, 'motive');
      state = finishChapter(state, run, false);
      for (let i = 1; i < FINALE; i++) {
        const next = startChapter(state, seed * 100 + i);
        expect(next.notebook.bonds).toContain(run.relations[0].a);
        expect(next.notebook.motives).toContain('rosa');
        state = finishChapter(state, next, false);
      }
      expect(state.taken).not.toContain('otto');
    }
  });

  it('nenhuma página fica com buraco, seja quem for o ex, o culpado ou o tomado', () => {
    for (const seed of ALL) {
      for (const ex of ['helena', 'bento', 'tulio', 'rosa']) {
        let state = newCampaign(ex);
        for (let i = 0; i < CHAPTERS.length; i++) {
          const intro = CHAPTERS[i].intro(storyOf(state));
          const run = startChapter(state, seed * 31 + i);
          const { won } = play(seed + i, 'detective', run.playerRole, run);
          state = finishChapter(state, run, won);
          for (const page of [...intro, ...aftermathPages(state)]) {
            const need = ['table.taken', 'stairs.taken', 'dawn.culprit', 'dark.face'].includes(page.scene);
            if (need) expect(page.who?.length, page.scene).toBeGreaterThan(0);
            expect(page.text).not.toMatch(/undefined|\{|\}|^ | {2}/);
          }
          state = { ...state, offer: null, aftermath: null };
        }
        for (const e of Object.values(ENDINGS)) for (const page of e.pages(storyOf(state))) expect(page.text).not.toMatch(/undefined|\{|\}/);
      }
    }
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

describe('a segunda campanha', () => {
  const saga = SAGAS.theater;
  const last = saga.chapters.length - 1;
  const start = (ex: string) => newCampaign(ex, 'normal', 11, 'theater');

  it('tem elenco, crimes e falas próprios, com os quatro que faltavam', () => {
    const ids = saga.cast.map((n) => n.id);
    expect(new Set(ids).size).toBe(8);
    for (const id of ['amalia', 'inacio', 'vicente', 'zilda']) expect(ids).toContain(id);
    expect(new Set(saga.chapters.map((c) => c.crime)).size).toBe(saga.chapters.length);
    expect(saga.confidences).toHaveLength(saga.chapters.length);
    expect(saga.echoes).toHaveLength(saga.chapters.length);
    saga.chapters.forEach((chapter, i) => {
      const run = startChapter({ ...start('zilda'), chapter: i }, 30 + i);
      expect(run.roster.map((n) => n.id)).toEqual(ids);
      expect(run.crime).toBe(chapter.crime);
      expect(run.tie).toEqual({ npcId: 'zilda', kind: 'sibling' });
      const back = RunState.fromJSON(JSON.stringify(run));
      expect(chapterOf(back)).toBe(chapter);
      expect(JSON.stringify(back)).toBe(JSON.stringify(run));
      if (chapter.role === 'investigator') {
        expect([chapter.opening, ...chapter.changes].join(' ').toLowerCase()).toMatch(/dois( dos)? traidores/);
        expect(run.getAliveTraitorNPCs()).toHaveLength(2);
      }
    });
  });

  it('nenhuma página fica com buraco, seja quem for da família', () => {
    for (const { id: ex } of saga.cast) {
      for (const seed of SEEDS.slice(0, 12)) {
        let state = start(ex);
        for (let i = 0; i <= last; i++) {
          const intro = saga.chapters[i].intro(storyOf(state));
          const run = startChapter(state, seed * 37 + i);
          const { won } = play(seed + i, 'detective', run.playerRole, run);
          state = finishChapter(state, run, won);
          for (const page of [...intro, ...aftermathPages(state)]) expect(page.text).not.toMatch(/undefined|\{|\}|^ | {2}/);
          expect(state.taken).not.toContain(ex);
          state = { ...state, offer: null, aftermath: null };
        }
        for (const e of Object.values(saga.endings)) for (const page of e.pages(storyOf(state))) expect(page.text).not.toMatch(/undefined|\{|\}/);
      }
    }
  });

  it('contar a verdade abre o desfecho escondido, e os finais mudam com as respostas', () => {
    const answering = (reply: 'truth' | 'lie' | 'silence') => {
      let state = start('inacio');
      for (let i = 0; i <= last; i++) {
        const run = startChapter(state, 900 + i);
        replyTo(run, run.npc('inacio')!, reply);
        state = { ...finishChapter(state, run, true), offer: null };
      }
      return state;
    };
    for (const ending of ['truth', 'host', 'ninth'] as const) {
      const texts = (['truth', 'silence', 'lie'] as const).map((r) => saga.endings[ending].pages(storyOf(answering(r))).map((p) => p.text).join('|'));
      expect(new Set(texts).size, ending).toBeGreaterThan(1);
    }
    expect(endingTitle(saga, 'host', storyOf(answering('truth')).closeness)).toBe('Duas Vozes');
    expect(chooseEnding(answering('truth'), 'truth').ending).toBe('truth');
  });

  it('campanha salva antes de haver duas continua nas Meias-Noites', () => {
    const { saga: _, ...old } = newCampaign('davi');
    expect(sagaBy(undefined).id).toBe('midnights');
    expect(startChapter({ ...old, chapter: 2 }, 5).roster.map((n) => n.id)).toEqual(NPC_DATA.map((n) => n.id));
    const run = JSON.parse(JSON.stringify(startChapter({ ...old, chapter: 2 }, 5)));
    delete run.story.saga;
    const back = RunState.fromJSON(JSON.stringify(run));
    expect(back.tie.kind).toBe('ex');
    expect(chapterOf(back)).toBe(CHAPTERS[2]);
  });

  it('nenhum ato é impossível', () => {
    const rate = (chapter: number) => {
      const N = 400;
      let wins = 0;
      for (let seed = 1; seed <= N; seed++) {
        const run = startChapter({ ...start('zilda'), chapter }, seed);
        if (play(seed, 'detective', run.playerRole, run).won) wins++;
      }
      return wins / N;
    };
    const rates = saga.chapters.map((_, i) => rate(i));
    console.info('atos', rates.join(' '));
    for (const value of rates) {
      expect(value).toBeGreaterThan(0.5);
      expect(value).toBeLessThan(0.95);
    }
  });
});

describe('ficar em silêncio no Conselho', () => {
  it('ninguém vota pelo jogador, e a mesa ainda elimina alguém', () => {
    for (const seed of SEEDS.slice(0, 80)) {
      for (const role of ['investigator', 'traitor'] as const) {
        const run = new RunState(role, { seed });
        const replies = keepSilent(run);
        const { ballots, eliminatedId } = computeVotes(run, null);
        expect(ballots).toHaveLength(run.aliveNPCs.length);
        expect(ballots.some((b) => b.voterId === 'player')).toBe(false);
        expect(eliminatedId).toBeTruthy();
        for (const r of replies) expect(r.text).not.toMatch(/undefined|\{|\}/);
      }
    }
  });

  it('empate leva a uma segunda votação só entre os empatados, e ela sempre decide', () => {
    let ties = 0;
    let again = 0;
    for (let seed = 1; seed <= 700; seed++) for (const role of ['investigator', 'traitor'] as const) {
      const run = new RunState(role, { seed });
      for (const n of run.aliveNPCs) run.addSuspicion(n.id, (seed * 7 + n.id.length * 13) % 30);
      if (role === 'traitor') run.changeThreat(40);
      const table = new Table(run);
      const first = table.vote(run.aliveNPCs[0].id);
      const most = Math.max(...Object.values(first.counts));
      const leaders = Object.keys(first.counts).filter((id) => first.counts[id] === most);
      expect(first.tied).toEqual(leaders.length > 1 ? leaders : []);
      if (first.tied.length === 0) continue;
      ties++;
      const choice = first.tied.includes('player') ? null : first.tied[0];
      const second = table.runoff(first.tied, choice);
      expect(first.tied).toContain(second.eliminatedId);
      for (const b of second.ballots) {
        expect(first.tied).toContain(b.targetId);
        expect(first.tied).not.toContain(b.voterId);
        expect(b.said).toBeUndefined();
      }
      expect(second.ballots.some((b) => b.voterId === 'player')).toBe(choice !== null);
      if (second.tied.length > 0) {
        again++;
        for (const id of second.tied) expect(run.suspicionOf(second.eliminatedId)).toBeGreaterThanOrEqual(run.suspicionOf(id));
      }
      // Retomada no meio do desempate, a mesa vota igual
      expect(new Table(run, JSON.parse(JSON.stringify(table.state()))).runoff(first.tied, choice)).toEqual(second);
    }
    expect(ties).toBeGreaterThan(60);
    expect(again).toBeGreaterThan(0);
  });

  it('sem ninguém livre para votar, a suspeita decide', () => {
    const run = new RunState('investigator', { seed: 3 });
    const [a, b] = run.aliveNPCs;
    run.aliveNPCs = [a, b];
    run.addSuspicion(b.id, 60);
    const end = new Table(run).runoff([a.id, b.id], null);
    expect(end.ballots).toEqual([]);
    expect(end.eliminatedId).toBe(b.id);
  });

  it('calar sem provas quase não custa; calar com provas, ou de novo, custa mais', () => {
    const drop = (setup: (run: RunState) => void) => {
      const run = new RunState('investigator', { seed: 21 });
      setup(run);
      const id = run.aliveNPCs[0].id;
      const before = run.trustSystem.getTrust(id);
      keepSilent(run);
      return before - run.trustSystem.getTrust(id);
    };
    const honest = drop((run) => expect(hasProof(run)).toBe(false));
    const hiding = drop((run) => {
      run.notebook.hushed.push({ npcId: run.aliveNPCs[1].id, day: 1 } as never);
      expect(hasProof(run)).toBe(true);
    });
    const again = drop((run) => run.notebook.councils.push({ day: 1, eliminatedId: 'x', ballots: [], silent: true }));
    expect(honest).toBeLessThanOrEqual(1);
    expect(hiding).toBeGreaterThan(honest);
    expect(again).toBeGreaterThan(hiding);
  });

  it('o silêncio sobrevive ao salvamento e não conta como voto errado', () => {
    const { run } = play(5, 'detective', 'investigator', new RunState('investigator', { seed: 5 }), true, true, 'always');
    expect(run.stats.rightVotes + run.stats.wrongVotes).toBe(0);
    expect(RunState.fromJSON(JSON.stringify(run)).notebook.councils[0].silent).toBe(true);
  });

  it('é uma saída honesta, nunca a melhor estratégia', () => {
    const rate = (hush: 'never' | 'noProof' | 'always') => {
      let wins = 0;
      for (let seed = 1; seed <= 600; seed++) if (play(seed, 'detective', 'investigator', new RunState('investigator', { seed }), true, true, hush).won) wins++;
      return wins / 600;
    };
    const [never, noProof, always] = [rate('never'), rate('noProof'), rate('always')];
    const gossip = (hush: 'never' | 'noProof') => { let w = 0; for (let s = 1; s <= 600; s++) if (play(s, 'gossip', 'investigator', new RunState('investigator', { seed: s }), true, true, hush).won) w++; return w / 600; };
    console.info('silêncio', never, noProof, always, 'sem investigar', gossip('never'), gossip('noProof'));
    expect(Math.abs(never - noProof)).toBeLessThan(0.05);
    expect(always).toBeLessThan(never - 0.15);
  });
});

describe('ouvir de longe', () => {
  it('traz palavras da fala, nunca a frase inteira, e insistir não completa', () => {
    let seen = 0;
    for (const seed of SEEDS.slice(0, 120)) {
      const run = new RunState('investigator', { seed });
      const chat = drawChat(run, 0, [], ['hall']);
      if (!chat) continue;
      seen++;
      expect(heardUse(chat).length).toBeGreaterThan(10);
      for (const { text } of chat.lines) {
        const heard = muffle(text, seed);
        expect(muffle(text, seed)).toBe(heard);
        const words = heard.split(' ').filter((w) => w !== '...');
        expect(words.length).toBeGreaterThan(0);
        expect(words.length).toBeLessThanOrEqual(Math.max(1, text.split(' ').length * 0.35));
        for (const w of words) expect(text.toLowerCase()).toContain(w);
      }
    }
    expect(seen).toBeGreaterThan(50);
  });
});

describe('vozes dos hóspedes', () => {
  const texts = Object.entries(VOICES).flatMap(([id, voice]) => Object.entries(voice).flatMap(([kind, lines]) => (lines as string[]).map((line) => ({ id, kind, line }))));

  it('cada pessoa tem todas as falas, e nenhuma é de outro', () => {
    expect(Object.keys(VOICES).sort()).toEqual(GUEST_POOL.map((n) => n.id).sort());
    for (const { id, kind, line } of texts) {
      expect(line.length, `${id}:${kind}`).toBeLessThan(150);
      const allowed = { alone: ['onde'], together: ['onde', 'com'], suspect: ['nome'], council: ['nome'], firm: ['outro'] }[kind] ?? [];
      const used = [...line.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
      for (const name of used) expect(allowed, `${id}:${kind}: ${line}`).toContain(name);
      if (['alone', 'together', 'suspect', 'council'].includes(kind)) for (const name of allowed) expect(used, `${id}:${kind}: ${line}`).toContain(name);
      // {com} pode ser mais de uma pessoa: nunca é sujeito de um verbo no singular
      if (kind === 'together') expect(line).not.toMatch(/\{com\} (estava|pode|me|falou|ficou|disse|e eu)/);
    }
    expect(new Set(texts.map((t) => t.line)).size).toBe(texts.length);
  });

  it('nenhuma frase volta antes de as outras terem a vez, e nunca duas vezes seguidas', () => {
    const options = ['a', 'b', 'c', 'd'];
    const heard = Array.from({ length: 12 }, () => fresh('teste', options));
    for (let i = 0; i < 12; i += 4) expect(new Set(heard.slice(i, i + 4)).size).toBe(4);
    for (let i = 1; i < 12; i++) expect(heard[i]).not.toBe(heard[i - 1]);
  });

  it('toda conversa sai sem lacuna e com maiúscula', () => {
    for (const seed of SEEDS.slice(0, 80)) {
      const run = new RunState(seed % 2 ? 'investigator' : 'traitor', { seed });
      for (const npc of run.aliveNPCs) {
        for (const q of ['alibi', 'sighting', 'opinion', 'alliance'] as const) {
          const { text } = ask(run, npc, q);
          expect(text).not.toMatch(/undefined|\{|\}|""/);
          expect(text, text).toMatch(/^"?[\p{Lu}]/u);
        }
        expect(greet(run, npc, false)).not.toMatch(/undefined|\{/);
        expect(greet(run, npc, true)).not.toMatch(/undefined|\{/);
      }
    }
  });
});

describe('a partida guarda o lugar', () => {
  const store = new Map<string, string>();
  const withStorage = (act: () => void) => {
    const localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    store.clear();
    (globalThis as { window?: unknown }).window = { localStorage };
    try {
      act();
    } finally {
      delete (globalThis as { window?: unknown }).window;
    }
  };

  it('caso avulso e campanhas não apagam um ao outro, e Continuar abre o mais recente', () => withStorage(() => {
    const campaign = startChapter({ ...newCampaign('davi'), chapter: 2 }, 5);
    const theater = startChapter(newCampaign('zilda', 'normal', 3, 'theater'), 6);
    const single = new RunState('investigator', { seed: 9 });
    for (const run of [campaign, theater, single]) saveRun(run, { scene: 'council' });
    expect(loadRun('case')?.seed).toBe(9);
    expect(loadRun('midnights')?.chapter).toBe(2);
    expect(loadRun('theater')?.seed).toBe(6);
    const later = JSON.parse(store.get('traidores.partida.midnights')!);
    store.set('traidores.partida.midnights', JSON.stringify({ ...later, savedAt: later.savedAt + 5000 }));
    expect(lastRun()?.run.chapter).toBe(2);
    clearSavedRun('midnights');
    expect(loadRun('midnights')).toBeNull();
    expect(loadRun('case')?.seed).toBe(9);
  }));

  it('a noite de campanha salva na gaveta antiga continua valendo', () => withStorage(() => {
    const old = JSON.parse(JSON.stringify(startChapter({ ...newCampaign('davi'), chapter: 1 }, 5)));
    delete old.bookmark;
    store.set('traidores.partida', JSON.stringify(old));
    expect(loadRun('case')).toBeNull();
    expect(loadRun('midnights')?.chapter).toBe(1);
    expect(sceneOf(loadRun('midnights')!)).toBe('GameScene');
  }));

  it('a mesa retomada pensa e vota igual', () => {
    for (const seed of SEEDS.slice(0, 40)) {
      const run = new RunState('investigator', { seed });
      const table = new Table(run);
      run.bookmark = { scene: 'council', table: table.state(), spoke: true };
      const back = RunState.fromJSON(JSON.stringify(run));
      const again = new Table(back, back.bookmark!.scene === 'council' ? back.bookmark!.table : undefined);
      expect(again.leanings()).toEqual(table.leanings());
      expect(again.vote(run.aliveNPCs[2].id)).toEqual(table.vote(run.aliveNPCs[2].id));
      expect(sceneOf(back)).toBe('CouncilScene');
    }
  });

  it('o lembrete diz onde se parou', () => {
    const run = new RunState('investigator', { seed: 4 });
    run.bookmark = { scene: 'day', at: { x: 1, y: 1 }, room: 'office', used: run.actionsPerDay - 1, asked: [], events: 0, chats: 0, today: { made: 0, visitors: [] }, guests: {} };
    expect(whereLeft(run)).toBe('Dia 1, no Escritório, 1 ação restante');
    expect(recap(run, run.actionsPerDay)).toContain('O dia acabou');
    expect([ago(0), ago(60_000), ago(3 * 3_600_000), ago(50 * 3_600_000)]).toEqual(['agora há pouco', 'há 1 minuto', 'há 3 horas', 'há 2 dias']);
  });
});

describe('pistas de tipos diferentes', () => {
  const nights = (n = 200) => SEEDS.slice(0, n).map((seed) => {
    const run = new RunState('investigator', { seed });
    resolveNight(run, { kind: 'lock' });
    return run;
  });

  it('toda pista diz a verdade sobre a noite, e nenhum texto sai com buraco', () => {
    const kinds = { place: 0, lost: 0, not: 0, trait: 0 };
    for (const run of nights()) {
      for (const clue of run.clueSystem.all()) {
        for (let i = 0; i < 2; i++) {
          expect(clue.description.length, clue.id).toBeGreaterThan(8);
          expect(clue.description).not.toMatch(/undefined|\{|\}/);
          reword(clue);
        }
        const record = run.nights.find((r) => r.night === clue.night);
        if (!record) continue;
        for (const f of clue.not ?? []) expect(run.traits[record.culpritId][f.kind]).not.toBe(f.value);
        if (clue.count !== undefined) {
          kinds.place++;
          expect(clue.count).toBe(Object.values(record.truth).filter((r) => r === clue.room).length);
        } else if (clue.lost && clue.planted) {
          // Deixado pelos Traidores para incriminar: onde a pessoa nunca esteve
          expect(record.truth[clue.ownerId]).not.toBe(clue.room);
          expect(clue.ownerId).toBe(scapegoatOf(run));
        } else if (clue.lost) {
          kinds.lost++;
          expect(BELONGINGS[clue.ownerId]).toContain(clue.description);
          expect(possibleOwners(run, clue)).toContain(clue.ownerId);
          // Inocente perde a coisa onde esteve; o culpado, onde ninguém estava
          if (clue.ownerId !== record.culpritId) expect(record.truth[clue.ownerId]).toBe(clue.room);
          else expect(Object.values(record.truth)).not.toContain(clue.room);
        } else if (clue.not?.length) kinds.not++;
        else kinds.trait++;
      }
    }
    console.info('famílias', JSON.stringify(kinds));
    for (const n of Object.values(kinds)) expect(n).toBeGreaterThan(40);
  });

  it('a véspera traz um tipo extra, e as noites seguintes misturam pelo menos três', () => {
    let rich = 0;
    for (const run of nights(120)) {
      const of = (night: number) => run.clueSystem.all().filter((c) => c.night === night && !c.planted && !c.lamp).map((c) => (c.lost ? 'objeto' : c.count !== undefined ? 'lugar' : c.not?.length ? 'exclui' : 'rastro'));
      expect(of(0).filter((k) => k === 'objeto' || k === 'lugar').length).toBeLessThanOrEqual(1);
      if (new Set(of(1)).size >= 3) rich++;
      const rooms = run.clueSystem.all().filter((c) => c.night === 1 && !c.lamp && (c.lost || c.count !== undefined)).map((c) => c.room);
      expect(new Set(rooms).size).toBe(rooms.length);
    }
    expect(rich).toBeGreaterThan(95);
  });

  it('um cômodo vazio desmente quem diz ter estado lá, e nunca um inocente que falou a verdade', () => {
    let caught = 0;
    for (const run of nights()) {
      const clue = run.clueSystem.all().find((c) => c.count === 0);
      if (!clue) continue;
      const record = run.nights.find((r) => r.night === clue.night)!;
      for (const c of Object.values(record.claims)) run.notebook.addClaim(c);
      readPlace(run, clue);
      for (const id of run.notebook.claimants(clue.night, clue.room)) {
        caught++;
        expect(record.truth[id]).not.toBe(clue.room);
        expect(run.notebook.houseSays(id)).toHaveLength(1);
        if (run.isAlive(id)) expect(evidenceAgainst(run, id).some((e) => e.kind === 'place')).toBe(true);
      }
      expect(placeCheck(run, clue)).not.toMatch(/undefined/);
    }
    expect(caught).toBeGreaterThan(20);
  });

  it('dar o dono certo a um objeto confirma quem falou a verdade; o errado pode acusar um inocente', () => {
    for (const run of nights()) {
      const clue = run.clueSystem.all().find((c) => c.lost && c.night === 0);
      if (!clue) continue;
      const record = run.nights[0];
      for (const c of Object.values(record.claims)) run.notebook.addClaim(c);
      const note = giveOwner(run, clue, clue.ownerId);
      const honest = record.truth[clue.ownerId] === record.claims[clue.ownerId].room;
      expect(note.includes('Bate com o álibi')).toBe(honest);
      expect(run.notebook.houseSays(clue.ownerId).length > 0).toBe(!honest);
      giveOwner(run, clue, null);
      expect(run.notebook.houseSays(clue.ownerId)).toHaveLength(0);
    }
  });

  it('partida salva antes disto continua com os mesmos segredos', () => {
    for (const seed of SEEDS.slice(0, 40)) {
      const run = new RunState('investigator', { seed });
      const { keepers, ...old } = JSON.parse(JSON.stringify(run));
      const back = RunState.fromJSON(JSON.stringify(old));
      expect(back.keepers).toEqual(keepers);
      expect(RunState.fromJSON(JSON.stringify(run)).keepers).toEqual(run.keepers);
    }
  });
});

describe('acontecimentos do dia', () => {
  it('cabem em toda situação, não se repetem na partida, e toda escolha termina', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS.slice(0, 300)) {
      for (const role of ['investigator', 'traitor'] as const) {
        for (let pick = 0; pick < 3; pick++) {
          const run = new RunState(role, { seed });
          for (let day = 1; day <= 4; day++) {
            run.day = day;
            expect(happeningDue(run, 2)).toBe(false);
            expect(happeningDue(run, 3)).toBe(true);
            const event = drawHappening(run);
            if (!event) continue;
            seen.add(event.id);
            expect(event.text).not.toMatch(/undefined|\{|\}/);
            expect(event.choices.length).toBeGreaterThan(1);
            expect(event.choices.some((c) => !c.cost), event.id).toBe(true);
            for (const id of event.who) expect(run.isAlive(id) && !run.isTaken(id)).toBe(true);
            const out = settleHappening(run, event, event.choices[pick % event.choices.length].id);
            expect(`${out.text}${out.note ?? ''}`).not.toMatch(/undefined|\{|\}/);
            expect(happeningDue(run, 3)).toBe(false);
          }
          const ids = run.happened.map((h) => h.split(':')[1]);
          expect(new Set(ids).size).toBe(ids.length);
          expect(RunState.fromJSON(JSON.stringify(run)).happened).toEqual(run.happened);
        }
      }
    }
    expect([...seen].sort()).toEqual((Object.keys(HAPPENINGS) as HappeningId[]).sort());
  });

  it('a carta diz a verdade, e a mala aberta à força só expõe quem mentiu', () => {
    let letters = 0;
    let bags = 0;
    for (let seed = 1; seed <= 900; seed++) {
      const run = new RunState('investigator', { seed });
      const event = drawHappening(run);
      const { truth, claims } = run.lastNight;
      const lied = (id: string) => truth[id] !== claims[id].room;
      if (event?.id === 'letter') {
        letters++;
        expect(event.who.filter(lied)).toHaveLength(1);
      }
      if (event?.id === 'luggage') {
        settleHappening(run, event, 'support');
        for (const { npcId } of run.notebook.hidden) {
          bags++;
          expect(lied(npcId)).toBe(true);
        }
      }
    }
    expect(letters).toBeGreaterThan(20);
    expect(bags).toBeGreaterThan(20);
  });
});

describe('planos dos Traidores', () => {
  const byPlan = (plan: PlanId, n = 400) => Array.from({ length: n }, (_, i) => new RunState('investigator', { seed: i + 1 })).filter((run) => planOf(run) === plan);

  it('todo caso de investigador tem um plano, que não muda ao salvar; o jogador Traidor e o primeiro capítulo, nenhum', () => {
    const counts: Record<string, number> = {};
    for (let seed = 1; seed <= 400; seed++) {
      const run = new RunState('investigator', { seed });
      const plan = planOf(run)!;
      counts[plan] = (counts[plan] ?? 0) + 1;
      expect(planOf(RunState.fromJSON(JSON.stringify(run)))).toBe(plan);
      expect(planOf(new RunState('traitor', { seed }))).toBeNull();
    }
    expect(Object.keys(counts).sort()).toEqual(Object.keys(PLANS).sort());
    for (const n of Object.values(counts)) expect(n).toBeGreaterThan(60);
    expect(planOf(startChapter(newCampaign('davi'), 3))).toBeNull();
    for (let story = 1; story <= 40; story++) {
      const campaign = newCampaign('davi', 'normal', story);
      const chapters = [1, 2, 3].map((chapter) => planOf(startChapter({ ...campaign, chapter }, 50)));
      for (let i = 1; i < 3; i++) if (chapters[i]) expect(chapters[i]).not.toBe(chapters[i - 1]);
    }
  });

  it('a limpeza leva uma pista comum, longe do jogador, e deixa o traço de um Traidor vivo', () => {
    let done = 0;
    for (const run of byPlan('cleaner')) {
      expect(washingDue(run, 3)).toBe(false);
      expect(washingDue(run, 4)).toBe(true);
      const here = run.clueSystem.getAvailable(1)[0].room;
      const washed = washAway(run, here);
      expect(washingDue(run, 6)).toBe(false);
      if (!washed) continue;
      done++;
      expect(washed.left.room).not.toBe(here);
      expect(run.clueSystem.getAvailable(1).map((c) => c.id)).not.toContain(washed.gone);
      const [fact] = washed.left.traits;
      expect(run.npc(washed.left.ownerId)!.role).toBe('traitor');
      expect(run.traits[washed.left.ownerId][fact.kind]).toBe(fact.value);
      expect(washed.left.description).not.toMatch(/undefined|\{|\}/);
    }
    expect(done).toBeGreaterThan(40);
  });

  it('o bode expiatório é Fiel, as pistas falsas falam dele, e quem o quer condenado não o mata', () => {
    for (const run of byPlan('framer')) {
      const goat = scapegoatOf(run)!;
      expect(run.npc(goat)!.role).toBe('faithful');
      const { victimId } = resolveNight(run, { kind: 'lock' });
      expect(victimId).not.toBe(goat);
      for (const clue of run.clueSystem.all().filter((c) => c.planted && c.night === 1)) {
        for (const f of clue.traits) if (run.traits[goat][f.kind] !== f.value) expect(TRAIT_KINDS.every((k) => run.traits[goat][k] === run.traits[run.nights[1].culpritId][k])).toBe(true);
      }
    }
  });

  it('quem foi ameaçado sabe mesmo de alguma coisa, corre perigo, e fala se confiar', () => {
    let all = 0;
    for (const run of byPlan('silencer')) {
      const id = silencedOf(run);
      if (!id) continue;
      all++;
      expect(run.npc(id)!.role).toBe('faithful');
      expect(run.lastNight.sightings[id]).toBeTruthy();
      if (isSilenced(run, id)) {
        const answer = ask(run, run.npc(id)!, 'sighting');
        expect(answer.free).toBe(true);
        expect(answer.text).not.toMatch(/\{/);
        expect(run.notebook.afraid).toHaveLength(1);
        run.trustSystem.changeTrust(id, BRAVE);
        ask(run, run.npc(id)!, 'sighting');
        expect(run.notebook.sightings.some((s) => s.npcId === id)).toBe(true);
      }
    }
    expect(all).toBeGreaterThan(40);
    let killed = 0;
    let runs = 0;
    for (const run of byPlan('silencer')) {
      const id = silencedOf(run);
      if (!id) continue;
      runs++;
      if (resolveNight(run, { kind: 'lock' }).victimId === id) killed++;
    }
    expect(killed / runs).toBeGreaterThan(0.35);
    expect(killed / runs).toBeLessThan(0.75);
  });

  it('o falso amigo diz concordar com o jogador e vota em outra pessoa', () => {
    let broken = 0;
    for (const run of byPlan('friend')) {
      const friend = falseFriendOf(run)!;
      const other = run.getAliveTraitorNPCs().find((n) => n.id !== friend)!;
      const table = new Table(run);
      table.courting = other.id;
      expect(table.leaning(friend)).toBe(other.id);
      const ballot = table.vote(other.id).ballots.find((b) => b.voterId === friend)!;
      if (ballot.said === other.id) broken++;
    }
    expect(broken).toBeGreaterThan(50);
  });

  it('nenhum plano torna o caso impossível nem fácil demais', () => {
    const rate: Record<string, [number, number]> = {};
    for (let seed = 1; seed <= 2400; seed++) {
      const run = new RunState('investigator', { seed });
      const plan = planOf(run)!;
      rate[plan] ??= [0, 0];
      rate[plan][1]++;
      if (play(seed, 'detective', 'investigator', run).won) rate[plan][0]++;
    }
    console.info('planos', Object.entries(rate).map(([p, [w, n]]) => `${p} ${(w / n).toFixed(3)}`).join('  '));
    for (const [won, n] of Object.values(rate)) {
      expect(won / n).toBeGreaterThan(0.68);
      expect(won / n).toBeLessThan(0.93);
    }
  });
});

describe('o filme da solução', () => {
  it('conta a noite como ela foi, cabe em poucos quadros e não deixa lacuna', () => {
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 250; seed++) {
      const { won, run } = play(seed, seed % 3 ? 'detective' : 'gossip', 'investigator', new RunState('investigator', { seed }));
      const beats = solve(run, won);
      expect(beats.length).toBeGreaterThan(2);
      expect(beats.length).toBeLessThanOrEqual(6);
      for (const beat of beats) {
        kinds.add(beat.kind);
        expect(`${beat.caption} ${beat.detail}`).not.toMatch(/undefined|null|\{|\}|\.\./);
        expect(beat.caption.length, beat.caption).toBeLessThan(62);
        expect(beat.detail.length, beat.detail).toBeLessThan(260);
        if (beat.kind === 'night') {
          expect(run.npc(beat.culpritId)!.role).toBe('traitor');
          expect(beat.people.find((p) => p.id === beat.culpritId)!.room).toBe(beat.crimeRoom);
        }
      }
      for (const miss of whatWasMissed(run)) if (miss.room) expect(run.clueSystem.all().some((c) => c.room === miss.room && !c.collected)).toBe(true);
    }
    expect([...kinds].sort()).toEqual(expect.arrayContaining(['missed', 'night', 'plan', 'proof']));
    expect(solve(new RunState('traitor', { seed: 3 }), true)).toEqual([]);
  });
});

describe('armadilhas e sombras', () => {
  const nights = (kind: (typeof TRAP_ORDER)[number], pick: (run: RunState, victim: string) => string) => SEEDS.slice(0, 200).map((seed) => {
    const run = new RunState('investigator', { seed });
    const plan = planNight(run);
    const targetId = pick(run, plan.victimId);
    setTrap(run, kind, targetId);
    const result = finishNight(run, plan, { foiled: false, caught: 'no', marks: 0, seen: [], noticedBy: [] });
    run.day++;
    return { run, plan, targetId, result, clue: run.clueSystem.all().find((c) => c.trap) };
  });

  it('o giz termina onde a pessoa esteve, e desmente só quem mentiu', () => {
    let lies = 0;
    for (const { run, plan, targetId, clue } of nights('chalk', (r, victim) => r.aliveNPCs.find((n) => n.id !== victim)!.id)) {
      expect(clue!.room).toBe(plan.record.truth[targetId]);
      expect(clue!.description).not.toMatch(/[{}]|undefined/);
      const claim = plan.record.claims[targetId];
      run.notebook.addClaim(claim);
      const before = run.notebook.conflictsOf(targetId).length;
      const note = readChalk(run, clue!);
      const lied = claim.room !== plan.record.truth[targetId];
      expect(run.notebook.conflictsOf(targetId).length > before).toBe(lied);
      expect(note.includes('Não bate')).toBe(lied);
      if (lied) {
        lies++;
        expect(run.notebook.confrontable(targetId)?.chalk).toBe(true);
        expect(evidenceAgainst(run, targetId).some((e) => e.text.startsWith('O giz'))).toBe(true);
      }
    }
    expect(lies).toBeGreaterThan(15);
  });

  it('a farinha só marca quem veio atrás da pessoa, com os traços de verdade', () => {
    for (const { run, plan, targetId, clue, result } of nights('flour', (_, victim) => victim)) {
      expect(clue!.room).toBe(bedFor(run, targetId).room);
      for (const f of clue!.traits) expect(run.traits[plan.culpritId][f.kind]).toBe(f.value);
      expect(result.message).toContain('tem pegadas');
    }
    for (const { clue, result } of nights('flour', (r, victim) => r.aliveNPCs.find((n) => n.id !== victim)!.id)) {
      expect(clue).toBeUndefined();
      expect(result.message).toContain('amanheceu lisa');
    }
  });

  it('o sino salva em pouco mais da metade das vezes, e nunca outra pessoa', () => {
    const hit = nights('bell', (_, victim) => victim);
    const saved = hit.filter((n) => n.result.saved);
    expect(saved.length / hit.length).toBeGreaterThan(0.48);
    expect(saved.length / hit.length).toBeLessThan(0.72);
    for (const { run, targetId, result } of hit) expect(run.isAlive(targetId)).toBe(result.saved);
    for (const { result } of nights('bell', (r, victim) => r.aliveNPCs.find((n) => n.id !== victim)!.id)) expect(result.saved).toBe(false);
  });

  it('é uma por noite, não repete na seguinte e sobrevive ao salvamento', () => {
    const run = new RunState('investigator', { seed: 5 });
    setTrap(run, 'chalk', run.roster[0].id);
    setTrap(run, 'bell', run.roster[1].id);
    rememberShape(run, 1, 'bun');
    const back = RunState.fromJSON(JSON.stringify(run));
    expect(back.traps).toHaveLength(1);
    expect(trapTonight(back)).toEqual({ night: 1, kind: 'bell', targetId: run.roster[1].id });
    expect(back.notebook.shapes).toEqual([{ night: 1, shape: 'bun' }]);
    expect(bellSaves(back, 1, run.roster[1].id)).toBe(bellSaves(run, 1, run.roster[1].id));
    back.day++;
    expect(usedLastNight(back, 'bell')).toBe(true);
    expect(usedLastNight(back, 'chalk')).toBe(false);
  });

  it('a sombra que para é a do culpado, e o contorno nunca vale por um nome', () => {
    expect(Object.keys(SHAPE_BY_NPC).sort()).toEqual(GUEST_POOL.map((n) => n.id).sort());
    let veiled = 0;
    for (const run of cases()) {
      const { victimId } = resolveNight(run, { kind: 'lock' });
      const glass = lookThroughGlass(run, run.lastNight);
      if (glass.shape === 'veiled') veiled++;
      else expect(glass.shape).toBe(shapeOf(run.lastNight.culpritId));
      for (const shape of [glass.shape, ...glass.passers]) expect(sameShape(run, shape).length).not.toBe(1);
      expect(glass.at).toBeLessThanOrEqual(glass.passers.length);
      expect(victimId).not.toBeNull();
    }
    expect(veiled / SEEDS.length).toBeLessThan(0.5);
  });

  it('ajudam um bom detetive, sem resolver o caso por ele', () => {
    const rate = (traps: boolean) => SEEDS.filter((seed) => play(seed, 'detective', 'investigator', new RunState('investigator', { seed }), true, true, 'never', traps).won).length / SEEDS.length;
    const [without, using] = [rate(false), rate(true)];
    console.log('armadilhas', without, using);
    expect(using).toBeGreaterThanOrEqual(without - 0.02);
    expect(using).toBeLessThan(0.94);
  });
});

describe('aliado com tarefas', () => {
  /** Manda um aliado e devolve o recado, já na manhã seguinte. */
  const sent = (kind: ErrandKind, role: 'faithful' | 'traitor') => SEEDS.flatMap((seed) => {
    const run = new RunState('investigator', { seed });
    for (const clue of run.clueSystem.getAvailable(1)) run.clueSystem.collect(clue.id);
    const ally = run.aliveNPCs.find((n) => n.role === role)!;
    run.allies.add(ally.id);
    const [target] = run.rng.shuffle(errandTargets(run, ally.id, kind));
    if (!target) return [];
    sendAlly(run, ally.id, kind, target, 0);
    const errand = run.errands[0];
    if (kind !== 'ask') {
      resolveNight(run, { kind: 'lock' });
      run.day++;
      if (!run.isAlive(ally.id)) return [];
    }
    return [{ run, ally, target, errand, visit: errandReport(run, errand) }];
  });

  it('o Fiel conta a verdade, com um engano de vez em quando; o Traidor, bem menos', () => {
    const honest = (role: 'faithful' | 'traitor') => {
      const told = sent('follow', role).filter(({ visit }) => visit.testimony);
      return told.filter(({ run, visit }) => run.lastNight.truth[visit.testimony!.about] === visit.testimony!.room).length / told.length;
    };
    expect(honest('faithful')).toBeGreaterThan(0.85);
    expect(honest('faithful')).toBeLessThan(1);
    expect(honest('traitor')).toBeLessThan(0.65);
  });

  it('nenhum recado sai com buraco, denuncia o papel ou muda o caso', () => {
    for (const kind of ['follow', 'ask', 'study'] as const) for (const role of ['faithful', 'traitor'] as const) {
      for (const { run, visit, errand, ally } of sent(kind, role).slice(0, 120)) {
        const before = JSON.stringify(run);
        expect(`${visit.text} ${visit.again ?? ''}`).not.toMatch(/[{}]|undefined|Traidor|Fiel/);
        expect(errandReport(run, errand)).toEqual(visit);
        expect(JSON.stringify(run)).toBe(before);
        hearNews(run, visit);
        expect(errandDue(run, 99)).toBeUndefined();
        expect(RunState.fromJSON(JSON.stringify(run)).errands[0].allyId).toBe(ally.id);
      }
    }
  });

  it('é uma tarefa por dia, só para aliados, e nunca com o jogador Traidor', () => {
    const run = new RunState('investigator', { seed: 3 });
    const [a, b] = run.aliveNPCs;
    expect(canSend(run, a.id)).toBe(false);
    run.allies.add(a.id).add(b.id);
    expect(canSend(run, a.id)).toBe(true);
    sendAlly(run, a.id, 'follow', b.id, 0);
    expect(canSend(run, b.id)).toBe(false);
    const traitor = new RunState('traitor', { seed: 3 });
    traitor.allies.add(traitor.aliveNPCs[0].id);
    expect(canSend(traitor, traitor.aliveNPCs[0].id)).toBe(false);
  });

  it('o recado pode ser conferido: giz e a própria pessoa desmentem, e cobrar desfaz a aliança', () => {
    let caught = 0;
    for (const { run, ally, visit, target } of sent('follow', 'traitor')) {
      hearNews(run, visit);
      if (!visit.testimony) continue;
      const truth = run.lastNight.truth[target];
      run.notebook.testimonies.push({ by: 'player', night: run.lastNight.night, about: target, room: truth, chalk: true });
      expect(foundOut(run, ally.id) !== null).toBe(visit.testimony.room !== truth);
      if (visit.testimony.room === truth) continue;
      caught++;
      callOut(run, ally.id);
      expect(run.allies.has(ally.id)).toBe(false);
      expect(visit.testimony.struck).toBe(true);
      expect(foundOut(run, ally.id)).toBeNull();
      expect(evidenceAgainst(run, ally.id).some((e) => e.text.includes('recado'))).toBe(true);
    }
    expect(caught).toBeGreaterThan(40);
    for (const { run, ally, visit, target } of sent('ask', 'traitor')) {
      hearNews(run, visit);
      const answer = ask(run, run.npc(target)!, 'alibi');
      const same = visit.relay!.room === run.lastNight.claims[target].room;
      expect(answer.note).toContain(same ? 'É o que' : 'Não foi isso');
      expect(foundOut(run, ally.id) === null).toBe(same);
    }
  });

  it('quem morre com um recado o deixa por escrito', () => {
    let notes = 0;
    for (const seed of SEEDS) {
      const run = new RunState('investigator', { seed });
      const plan = planNight(run);
      run.allies.add(plan.victimId);
      const other = run.aliveNPCs.find((n) => n.id !== plan.victimId)!;
      sendAlly(run, plan.victimId, 'follow', other.id, 0);
      finishNight(run, plan, { foiled: false, caught: 'no', marks: 0, seen: [], noticedBy: [] });
      run.day++;
      expect(errandDue(run, 99)).toBeUndefined();
      expect(searchLuggage(run, plan.victimId, false).text).toContain('papel dobrado com o seu nome');
      expect(searchLuggage(run, plan.victimId, false).text).not.toContain('papel dobrado com o seu nome');
      notes++;
    }
    expect(notes).toBe(SEEDS.length);
  });

  it('ajuda um bom detetive, sem resolver o caso por ele', () => {
    const rate = (traps: boolean, allies: boolean) => SEEDS.filter((seed) => play(seed, 'detective', 'investigator', new RunState('investigator', { seed }), true, true, 'never', traps, allies).won).length / SEEDS.length;
    const [without, using, both] = [rate(false, false), rate(false, true), rate(true, true)];
    console.log('aliado', without, using, 'com armadilhas', both);
    expect(using).toBeGreaterThanOrEqual(without - 0.03);
    expect(both).toBeLessThan(0.95);
  });
});

describe('o que só a lanterna mostra', () => {
  it('diz a verdade, não repete o traço das outras pistas e fica fora do caminho comum', () => {
    let dust = 0;
    let trails = 0;
    for (const seed of SEEDS) {
      const run = new RunState('investigator', { seed });
      resolveNight(run, { kind: 'lock' });
      run.day++;
      for (const clue of run.clueSystem.all().filter((c) => c.lamp)) {
        const { truth, crimeRoom, culpritId } = run.nights.find((n) => n.night === clue.night)!;
        const others = run.clueSystem.all().filter((c) => c !== clue && c.night === clue.night);
        expect(run.clueSystem.getAvailable(run.day)).not.toContain(clue);
        expect(clue.description).not.toMatch(/undefined|[{}]/);
        expect(clue.room).not.toBe(crimeRoom);
        expect(others.map((c) => c.room)).not.toContain(clue.room);
        if (clue.count !== undefined) {
          dust++;
          expect(clue.count).toBe(Math.min(3, Object.values(truth).filter((r) => r === clue.room).length));
          continue;
        }
        trails++;
        const [{ kind, value }] = clue.traits;
        expect(run.traits[culpritId][kind]).toBe(value);
        expect(others.filter((c) => !c.planted).flatMap((c) => c.traits.map((t) => t.kind))).not.toContain(kind);
        expect(Object.values(truth)).not.toContain(clue.room);
      }
    }
    expect(dust).toBeGreaterThan(SEEDS.length);
    expect(trails).toBeGreaterThan(SEEDS.length);
  });

  it('as pegadas duram um dia, e a luz fica gravada no salvamento', () => {
    const run = new RunState('investigator', { seed: 4 });
    const first = tracksTo(run)!;
    expect(unseen(run)).toContain(first);
    first.hidden = false;
    const back = RunState.fromJSON(JSON.stringify(run));
    expect(unseen(back).map((c) => c.id)).not.toContain(first.id);
    expect(back.clueSystem.getAvailable(1).map((c) => c.id)).toContain(first.id);
    resolveNight(back, { kind: 'lock' });
    back.day++;
    expect(back.clueSystem.getAvailable(2).map((c) => c.id)).not.toContain(first.id);
    expect(tracksTo(back)?.id).toBe('clue_lamp_1');
    expect(unseen(new RunState('traitor', { seed: 4 }))).toEqual([]);
  });

  it('ajuda quem procura, sem resolver o caso', () => {
    const rate = (traps: boolean, allies: boolean, lamp: boolean) => SEEDS.filter((seed) => play(seed, 'detective', 'investigator', new RunState('investigator', { seed }), true, true, 'never', traps, allies, lamp).won).length / SEEDS.length;
    const [without, using, all] = [rate(false, false, false), rate(false, false, true), rate(true, true, true)];
    console.log('lanterna', without, using, 'com tudo', all);
    expect(using).toBeGreaterThanOrEqual(without - 0.03);
    expect(all).toBeLessThan(0.95);
  });
});

describe('o jeito do vulto', () => {
  it('vem do plano: quem incrimina passa pela cama do bode, quem finge amizade recua', () => {
    const seen = new Set<string>();
    for (const run of cases()) {
      const plan = planOf(run)!;
      const victim = run.aliveNPCs[0].id;
      const gait = gaitOf(run, victim);
      seen.add(plan);
      expect(Boolean(gait.shy)).toBe(plan === 'friend');
      expect(gait.detour ?? null).toBe(plan === 'framer' && scapegoatOf(run) !== victim ? scapegoatOf(run) : null);
      expect(gaitOf(run, scapegoatOf(run) ?? victim).detour).toBeUndefined();
      expect(gaitOf(RunState.fromJSON(JSON.stringify(run)), victim)).toEqual(gait);
    }
    expect(seen.size).toBe(4);
    // O jogador corre a 125: ninguém o alcança em linha reta
    for (const run of cases().slice(0, 40)) expect(gaitOf(run, '').chase).toBeLessThan(125);
  });

  it('deixa parte das velas acesas, as mesmas ao recarregar, e anota só o que se viu', () => {
    const run = new RunState('investigator', { seed: 8 });
    const rooms = ['a', 'b', 'c', 'd', 'e', 'a', 'b'];
    const left = candlesLeft(run, rooms);
    expect(left).toHaveLength(3);
    expect(candlesLeft(RunState.fromJSON(JSON.stringify(run)), rooms)).toEqual(left);
    const [a] = run.roster;
    noteSight(run, 'detour', a.id);
    noteSight(run, 'detour', a.id);
    noteSight(run, 'fled');
    expect(run.notebook.notes).toHaveLength(2);
    for (const n of run.notebook.notes) expect(n.text).not.toMatch(/Traidor|Fiel|undefined/);
  });
});

describe('camas', () => {
  it('o pé de cada cama fica no próprio quarto, e dá para chegar lá', () => {
    const run = new RunState('investigator', { seed: 2 });
    for (const gates of [new Set<string>(), new Set(['basement', 'crypt', 'cellar_basement', 'chapel_crypt'])]) {
      const nav = new NavGrid(gates);
      const spots = run.roster.map((n) => {
        const bed = bedFor(run, n.id);
        const room = HOUSE_ROOMS.find((r) => r.id === bed.room)!;
        const at = nav.bedside(bed);
        expect(at.x > room.x && at.x < room.x + room.w && at.y > room.y && at.y < room.y + room.h).toBe(true);
        expect(nav.path(nav.nearestFree({ x: 368, y: 470 }), at).length).toBeGreaterThan(0);
        return `${Math.round(at.x)},${Math.round(at.y)}`;
      });
      expect(new Set(spots).size).toBe(8);
    }
  });
});
