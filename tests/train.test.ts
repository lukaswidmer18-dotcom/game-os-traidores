import { describe, expect, it } from 'vitest';
import { hasView } from '../src/assets/sceneArt';
import { MEMORIES } from '../src/cinematics/memories';
import { pieceNames } from '../src/assets/furnitureArt';
import { ALIBI_LINES, GREETINGS, NOTHING_SEEN, OPINION_LINES, SIGHTING_LINES } from '../src/data/dialogues';
import { DIARY, HIDDEN, KEEPSAKES, OBSERVATIONS } from '../src/data/evidence';
import { LAYOUT, WALL_PIECES } from '../src/data/layout';
import { local } from '../src/data/local';
import { MOTIVES } from '../src/data/motives';
import { NIGHT_ROOMS } from '../src/data/rooms';
import { ROUTINES } from '../src/data/routines';
import { SECRETS } from '../src/data/secrets';
import { STORY_DAYS } from '../src/data/storyDays';
import { CLOAKS, COMPANY, EXCLUSIONS, NOBODY, TRAILS } from '../src/data/traces';
import { TRAIN_CAST } from '../src/data/train/cast';
import { lineOf, TABLE_CAR } from '../src/data/train/place';
import { useVenue, venueNow } from '../src/data/venue';
import { SIGHTING_MORE, VOICES } from '../src/data/voices';
import { GATED_DOORS, KEY_ITEMS, PLAYER_SPAWN, ROOMS, SECRET_LEVERS, WINGS, WORLD_HEIGHT, WORLD_WIDTH } from '../src/data/world';
import { drawHappening, settleHappening } from '../src/systems/Happenings';
import { hauntOf, PHASES } from '../src/systems/Household';
import { ask } from '../src/systems/InterrogationSystem';
import { beyond, passageOf, tally, tallyText } from '../src/systems/Line';
import { RunState } from '../src/systems/RunState';
import { bedOf, sceneFinds, sceneMoments, sceneSummary } from '../src/systems/Search';
import { NavGrid } from '../src/world/nav';
import { play } from './bots';

const board = (seed: number, role: 'investigator' | 'traitor' = 'investigator') => new RunState(role, { seed, venue: 'train' });
const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);

describe('o trem é um lugar inteiro', () => {
  it('trocar de lugar troca o mapa, e voltar devolve a mansão como era', () => {
    const house = JSON.stringify(new RunState('investigator', { seed: 12 }));
    const rooms = ROOMS.length;
    board(3);
    expect(ROOMS.length).toBe(17);
    expect([WORLD_WIDTH % 8, WORLD_HEIGHT % 8]).toEqual([0, 0]);
    expect(JSON.stringify(new RunState('investigator', { seed: 12 }))).toBe(house);
    expect(ROOMS.length).toBe(rooms);
  });

  it('uma partida salva no trem volta ao trem', () => {
    const raw = JSON.stringify(board(8));
    useVenue('mansion');
    const again = RunState.fromJSON(raw);
    expect(again.venue).toBe('train');
    expect(venueNow().id).toBe('train');
    expect(JSON.stringify(again)).toBe(raw);
  });

  it('anda-se de ponta a ponta, e só há um caminho', () => {
    board(1);
    const nav = new NavGrid(new Set(GATED_DOORS.map((d) => d.id)));
    expect(nav.isFree(PLAYER_SPAWN)).toBe(true);
    for (const room of ROOMS) {
      const spot = nav.nearestFree({ x: room.x + room.w / 2, y: room.y + 100 }, room);
      expect(nav.path(PLAYER_SPAWN, spot).length, room.id).toBeGreaterThan(0);
      for (let x = room.x + 20; x < room.x + room.w - 20; x += 20) for (let y = room.y + 40; y < room.y + room.h - 20; y += 20) {
        if (nav.isFree({ x, y })) expect(nav.path(PLAYER_SPAWN, { x, y }).length, `${room.id} ${x - room.x},${y - room.y}`).toBeGreaterThan(0);
      }
    }
    for (const t of [...KEY_ITEMS, ...SECRET_LEVERS]) expect(Math.hypot(nav.nearestFree(t).x - t.x, nav.nearestFree(t).y - t.y)).toBeLessThan(34);
    const shut = new NavGrid();
    for (const id of ['engine', 'sealed']) {
      const r = ROOMS.find((room) => room.id === id)!;
      expect(shut.path(PLAYER_SPAWN, { x: r.x + r.w / 2, y: r.y + 104 })).toEqual([]);
    }
    for (const room of ROOMS) expect(room.doorways.length).toBe(room === ROOMS[0] || room === ROOMS[ROOMS.length - 1] ? 1 : 2);
  });

  it('todo móvel existe, todo vagão onde pode haver crime está pintado, e as alas citam vagões de verdade', () => {
    board(1);
    const pieces = new Set(pieceNames().map((p) => p.name));
    for (const room of ROOMS) for (const [piece, x, y] of LAYOUT[room.id]) {
      expect(pieces.has(piece), `${piece} em ${room.id}`).toBe(true);
      expect(x > 8 && x < room.w - 8 && y > 20 && y < room.h, `${piece} em ${room.id}`).toBe(true);
      // O corredor do meio fica livre
      if (!WALL_PIECES.has(piece)) expect(y < 84 || y > 150, `${piece} no caminho em ${room.id}`).toBe(true);
    }
    for (const room of [...NIGHT_ROOMS, 'mail']) expect(hasView(room), room).toBe(true);
    for (const wing of WINGS) for (const id of wing.rooms) expect(lineOf(id)).toBeGreaterThan(0);
    for (const s of SECRETS) expect(NIGHT_ROOMS).toContain(s.room);
  });

  it('há uma cama por passageiro, com chão livre ao lado, no próprio vagão', () => {
    const run = board(5);
    const nav = new NavGrid();
    const beds = run.roster.map((n) => bedOf(run, n.id));
    expect(new Set(beds.map((b) => `${b.room}${b.x}`)).size).toBe(8);
    for (const bed of beds) {
      const room = ROOMS.find((r) => r.id === bed.room)!;
      const spot = nav.bedside(bed);
      expect(spot.x > room.x && spot.x < room.x + room.w).toBe(true);
      expect(nav.path(PLAYER_SPAWN, spot).length).toBeGreaterThan(0);
    }
  });
});

describe('os oito do trem', () => {
  it('têm tudo que os da mansão têm', () => {
    board(1);
    const nav = new NavGrid();
    for (const npc of TRAIN_CAST) {
      expect(GREETINGS[npc.id]).toHaveLength(5);
      expect(ALIBI_LINES[npc.id]).toHaveLength(2);
      expect(NOTHING_SEEN[npc.id] && KEEPSAKES[npc.id] && VOICES[npc.id]).toBeTruthy();
      for (const g of MOTIVES[npc.id].grudges) expect(MEMORIES[g.art], g.title).toBeTypeOf('function');
      expect(ROUTINES[npc.id][0].room).toBe(npc.startRoom);
      for (const haunt of ROUTINES[npc.id]) {
        const room = ROOMS.find((r) => r.id === haunt.room)!;
        const piece = LAYOUT[haunt.room].find(([name]) => name === haunt.piece)!;
        expect(piece, `${npc.id}: ${haunt.piece} em ${haunt.room}`).toBeDefined();
        const spot = nav.nearestFree({ x: room.x + piece[1], y: room.y + piece[2] + 16 }, room);
        expect(nav.path(PLAYER_SPAWN, spot).length).toBeGreaterThan(0);
      }
    }
  });

  it('nenhuma cor de cabelo isola alguém, e rotina e reação cabem no trem', () => {
    for (const seed of SEEDS.slice(0, 60)) {
      const { run } = play(seed, 'random', 'investigator', board(seed));
      const hair = run.roster.map((n) => run.traits[n.id].hair);
      for (const h of new Set(hair)) expect(hair.filter((x) => x === h).length).toBeGreaterThan(1);
      for (const npc of run.aliveNPCs) for (let phase = 0; phase < PHASES; phase++) {
        const haunt = hauntOf(run, npc.id, phase);
        expect(ROOMS.some((r) => r.id === haunt.room)).toBe(true);
        expect(haunt.doing).not.toMatch(/[{}]|undefined|lápide/);
      }
    }
  });
});

describe('a linha', () => {
  it('quem diz a verdade sobre onde estava conta certo, e quem mente repete a conta dos álibis', () => {
    let off = 0;
    for (const seed of SEEDS) {
      const run = board(seed);
      const { truth, claims } = run.lastNight;
      for (const npc of run.roster) {
        const p = passageOf(run, npc.id)!;
        expect(p.room).toBe(claims[npc.id].room);
        const honest = npc.role === 'faithful' && truth[npc.id] === claims[npc.id].room;
        const real = run.roster.filter((n) => n.id !== npc.id && beyond(truth[n.id], p.room)).length;
        const told = run.roster.filter((n) => n.id !== npc.id && beyond(claims[n.id].room, p.room)).length;
        expect(p.count).toBe(honest ? real : told);
        if (real !== told && honest) off++;
      }
    }
    expect(off).toBeGreaterThan(SEEDS.length * 0.5);
  });

  it('conta que não fecha é sempre mentira de alguém, e ninguém honesto é acusado quando ninguém passou', () => {
    let caught = 0;
    for (const seed of SEEDS) {
      const run = board(seed);
      for (const npc of run.roster) ask(run, npc, 'alibi');
      const { truth, claims } = run.lastNight;
      const liars = run.roster.filter((n) => truth[n.id] !== claims[n.id].room).map((n) => n.id);
      for (const p of run.notebook.passages) {
        const { said, missing, state } = tally(run, p);
        expect(missing).toEqual([]);
        expect(state).not.toBe('open');
        if (state !== 'fits') expect(liars.length).toBeGreaterThan(0);
        if (state === 'over') expect(said.some((id) => liars.includes(id))).toBe(true);
        expect(tallyText(run, p)).not.toMatch(/undefined|[{}]/);
      }
      for (const c of run.notebook.conflicts().filter((x) => x.line)) {
        expect(liars).toContain(c.a);
        caught++;
      }
    }
    expect(caught).toBeGreaterThan(20);
  });

  it('enquanto falta ouvir alguém, a conta fica aberta, e na mansão ninguém conta nada', () => {
    const run = board(4);
    const watcher = run.roster.find((n) => passageOf(run, n.id)!.count > 0)!;
    ask(run, watcher, 'alibi');
    expect(tally(run, run.notebook.passages[0]).state).toBe('open');
    const house = new RunState('investigator', { seed: 4 });
    for (const n of house.roster) ask(house, n, 'alibi');
    expect(house.notebook.passages).toEqual([]);
  });
});

describe('as paradas', () => {
  it('uma por dia: a porta certa salva a prova, a errada perde, e o texto não entrega qual', () => {
    const sides = { front: 0, rear: 0 };
    for (const seed of SEEDS) {
      const run = board(seed);
      const event = drawHappening(run)!;
      expect(event.id).toBe('station');
      expect(event.text).not.toMatch(/[{}]|undefined/);
      if (!event.clues?.length) continue;
      const clue = run.clueSystem.all().find((c) => c.id === event.clues![0])!;
      const right = lineOf(clue.room) > lineOf(TABLE_CAR) ? 'front' : 'rear';
      sides[right]++;
      const again = RunState.fromJSON(JSON.stringify(run));
      const good = settleHappening(run, event, right);
      expect(run.clueSystem.getCollected().map((c) => c.id)).toContain(clue.id);
      expect(good.gone).toEqual([clue.id]);
      const bad = settleHappening(again, event, right === 'front' ? 'rear' : 'front');
      expect(again.clueSystem.getAvailable(1).some((c) => c.id === clue.id)).toBe(false);
      expect(again.clueSystem.getCollected()).toHaveLength(0);
      for (const o of [good, bad]) expect(`${o.text}${o.note}`).not.toMatch(/[{}]|undefined/);
      expect(drawHappening(again)).not.toBeNull();
    }
    expect(Math.min(sides.front, sides.rear)).toBeGreaterThan(60);
  });
});

describe('as palavras do trem', () => {
  const WRONG = /mans(ão|ões)|\bcasas?\b|jardim|escada|estufa|capela|castelo|estábulo|hóspede|saguão|cômodo|cripta|túmulo|lareira|caseiro|estrada/i;

  it('a troca acerta o gênero das frases que sobram na tela', () => {
    board(1);
    expect(local('Último Conselho. Sobreviva a ele e a mansão é sua.')).toBe('Último Conselho. Sobreviva a ele e o trem é seu.');
    expect(local('Os Fiéis perderam a maioria. A mansão agora é sua.')).toBe('Os Fiéis perderam a maioria. O trem agora é seu.');
    expect(local('Os Traidores já são tantos quanto os Fiéis. A mansão caiu.')).toBe('Os Traidores já são tantos quanto os Fiéis. O trem é deles.');
    expect(local('A estrada reabriu e ninguém descobriu quem você é.')).toBe('O trem chegou e ninguém descobriu quem você é.');
    useVenue('mansion');
    expect(local('A mansão é sua.')).toBe('A mansão é sua.');
  });

  it('nenhuma fala geral fala da mansão quando o lugar é o trem', () => {
    const run = board(1);
    const flat = (v: unknown): string[] => (typeof v === 'string' ? [v] : typeof v === 'function' ? [] : v && typeof v === 'object' ? Object.values(v).flatMap(flat) : []);
    const mine = Object.fromEntries(TRAIN_CAST.map((n) => [n.id, [VOICES[n.id], GREETINGS[n.id], ALIBI_LINES[n.id], MOTIVES[n.id].grudges.map((g) => g.hint)]]));
    const all = flat([mine, SIGHTING_LINES, SIGHTING_MORE, OPINION_LINES, DIARY, HIDDEN, OBSERVATIONS, STORY_DAYS.slice(1), CLOAKS, COMPANY, EXCLUSIONS, NOBODY, TRAILS, sceneMoments(run), sceneSummary(run)]);
    expect(all.length).toBeGreaterThan(400);
    expect([...new Set(all.map(local).filter((t) => WRONG.test(t)))]).toEqual([]);
  });

  it('nem o que se escreve durante uma partida inteira', () => {
    const bad = new Set<string>();
    const flat = (v: unknown): string[] => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(flat) : []);
    for (const seed of SEEDS.slice(0, 120)) {
      const { run } = play(seed, 'detective', seed % 3 ? 'investigator' : 'traitor', board(seed, seed % 3 ? 'investigator' : 'traitor'));
      for (const t of [...flat(JSON.parse(JSON.stringify(run))), ...sceneFinds(run).map((f) => f.text)].map(local)) if (WRONG.test(t)) bad.add(t);
    }
    expect([...bad]).toEqual([]);
  });
});

describe('o trem é justo', () => {
  it('o detetive vence quase como na mansão, o acaso não, e o Traidor tem chance', () => {
    const rate = (bot: 'detective' | 'random', role: 'investigator' | 'traitor', lamp = false) => SEEDS.filter((seed) => play(seed, bot, role, board(seed, role), true, true, 'never', lamp, lamp, lamp).won).length / SEEDS.length;
    const [good, full, luck, villain] = [rate('detective', 'investigator'), rate('detective', 'investigator', true), rate('random', 'investigator'), rate('detective', 'traitor')];
    console.log('trem', good, 'com tudo', full, 'acaso', luck, 'traidor', villain);
    expect(good).toBeGreaterThan(0.7);
    expect(full).toBeLessThan(0.97);
    expect(luck).toBeLessThan(0.35);
    expect(villain).toBeGreaterThan(0.4);
  }, 60_000);
});
