import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../src/data/campaign';
import type { Closeness } from '../src/data/confidences';
import type { Done, Past } from '../src/data/epilogue';
import { legacyFor } from '../src/data/legacy';
import { SagaId, SAGAS } from '../src/data/sagas';
import { aftermathPages, CampaignState, consequences, embark, finishChapter, newCampaign, startChapter, storyOf } from '../src/systems/Campaign';
import { explorationNote, lessonPair } from '../src/systems/Guide';
import { replyTo } from '../src/systems/InterrogationSystem';
import { carried, feels, memoryGreeting, memoryLine, remember } from '../src/systems/Memory';
import { RunState } from '../src/systems/RunState';
import { local } from '../src/data/local';
import { useVenue } from '../src/data/venue';
import { play } from './bots';

const done = (ending: Done['ending'], bond: Closeness, ex: string, taken: string[] = []): Done => ({ ending, bond, ex, taken });
const begin = (saga: SagaId, ex: string, past: Past = {}) => embark(newCampaign(null, 'normal', 7, saga), ex, past);
const text = (pages: Array<{ text: string }>) => pages.map((p) => p.text).join(' ');

describe('a ordem dos acontecimentos', () => {
  it('o menu segue a história: a viagem, a mansão, o teatro', () => {
    expect(Object.keys(SAGAS)).toEqual(['journey', 'midnights', 'theater']);
  });

  it('quem começa pelo trem aprende a jogar nele', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const run = startChapter(newCampaign('tome', 'normal', seed, 'journey'));
      const pair = lessonPair(run)!;
      expect([pair.a, pair.b]).toContain(run.lastNight.culpritId);
      const note = explorationNote(run, { touch: false, moved: true, bookRead: false, actionsLeft: 7, nearest: 'tome', clueLeft: true })!;
      expect(note.id).toBe('alibi');
    }
  });
});

describe('uma campanha muda a seguinte', () => {
  it('sem passado, nada muda', () => {
    for (const saga of Object.keys(SAGAS) as SagaId[]) {
      const state = begin(saga, SAGAS[saga].cast[0].id);
      expect(state.boons).toEqual([]);
      expect(state.taken).toEqual([]);
      expect(consequences(state)).toEqual([]);
    }
    expect(legacyFor('journey', { midnights: done('truth', 'close', 'davi', ['rosa']) }, SAGAS.journey.cast).lines).toEqual([]);
  });

  it('o que se disse no trem chega à mansão, no bolso e nas regras', () => {
    const arrive = (bond: Closeness) => begin('midnights', 'davi', { journey: done('truth', bond, 'noemia') });
    expect(arrive('close').boons).toEqual(['memory']);
    expect(arrive('apart').boons).toEqual(['candle']);
    expect(arrive('broken').boons).toEqual([]);
    const cold = startChapter(arrive('broken'), 9);
    const plain = startChapter(begin('midnights', 'davi'), 9);
    for (const n of cold.roster) expect(cold.trustSystem.getTrust(n.id)).toBe(plain.trustSystem.getTrust(n.id) - 6);
    expect(startChapter(arrive('close'), 9).notebook.claims).toHaveLength(2);
    const intros = (['close', 'apart', 'broken'] as const).map((bond) => text(CHAPTERS[0].intro(storyOf(arrive(bond), { journey: done('truth', bond, 'noemia') }))));
    expect(new Set(intros).size).toBe(3);
    expect(intros[0]).toContain('livro em branco');
    expect(text(CHAPTERS[3].intro(storyOf(arrive('close'), { journey: done('truth', 'close', 'noemia') })))).toContain('barulho de um trem');
  });

  it('quem a mansão guardou chega ao Teatro tomado, menos quem é da família, e pode ser resgatado', () => {
    const past: Past = { midnights: done('truth', 'close', 'davi', ['rosa', 'otto', 'tulio']) };
    const state = begin('theater', 'zilda', past);
    expect(state.taken).toEqual(['rosa', 'tulio']);
    expect(startChapter(state, 4).isTaken('rosa')).toBe(true);
    expect(begin('theater', 'rosa', past).taken).toEqual(['tulio']);
    expect(text(SAGAS.theater.chapters[0].intro(storyOf(state, past)))).toContain('Rosa e Túlio estavam na lista');
    // Quem ouviu a verdade confia mais; quem ficou no retrato não ouviu nada
    expect(state.legacy!.trust).toEqual({ helena: 12, bento: 12 });
    const host = begin('theater', 'zilda', { midnights: done('host', 'apart', 'davi', ['rosa']) });
    expect(host.taken).toEqual([]);
    expect(host.knownRooms.length).toBeGreaterThan(15);
    const after = finishChapter(state, startChapter(state, 4), true);
    expect(after.offer).not.toBeNull();
    expect(after.taken).toContain('rosa');
  });

  it('toda consequência é dita, sem buraco, e o texto do Noturno não troca de palavra', () => {
    for (const ending of ['truth', 'host', 'ninth'] as const) for (const bond of ['close', 'apart', 'broken'] as const) for (const taken of [[], ['rosa'], ['rosa', 'helena']]) {
      const past: Past = { journey: done(ending, bond, 'tome'), midnights: done(ending, bond, 'davi', taken) };
      const legacy = legacyFor('theater', past, SAGAS.theater.cast);
      expect(legacy.lines.length).toBeGreaterThan(1);
      for (const line of legacy.lines) expect(line).not.toMatch(/undefined|[{}]|^ | {2}/);
      const state = begin('theater', 'zilda', past);
      for (const page of SAGAS.theater.chapters[0].intro(storyOf(state, past))) expect(page.text).not.toMatch(/undefined|[{}]/);
    }
  });
});

describe('um capítulo muda o seguinte', () => {
  const next = (state: CampaignState, act: (run: RunState) => void) => {
    const run = startChapter(state, 31);
    act(run);
    return { run, state: { ...finishChapter(state, run, true), offer: null } };
  };

  it('quem foi posto para fora inocente volta com mágoa; quem foi salvo, com dívida', () => {
    for (const saga of Object.keys(SAGAS) as SagaId[]) {
      const ex = SAGAS[saga].cast[0].id;
      const { state, run } = next(begin(saga, ex), (r) => {
        const [out, friend] = r.getAliveFaithfulNPCs().filter((n) => n.id !== ex);
        r.notebook.councils.push({ day: 1, eliminatedId: out.id, ballots: [{ voterId: 'player', targetId: out.id }] });
        remember(r, friend.id, 'defended');
      });
      const [out, friend] = run.getAliveFaithfulNPCs().filter((n) => n.id !== ex);
      expect(state.carry).toEqual({ [out.id]: 'hurt', [friend.id]: 'grateful' });
      const after = startChapter(state, 32);
      expect(feels(after, out.id)).toBe('hurt');
      expect(feels(after, friend.id)).toBe('grateful');
      expect(after.memories[out.id].deed).toBe(saga === 'theater' ? 'grudge' : 'uneasy');
      for (const id of [out.id, friend.id]) {
        for (const said of [memoryGreeting(after, id)!, memoryLine(after, id)]) expect(said).not.toMatch(/undefined|[{}]|^$/);
      }
      expect(consequences(state).join(' ')).toContain(out.name);
      const back = RunState.fromJSON(JSON.stringify(after));
      expect(JSON.stringify(back)).toBe(JSON.stringify(after));
    }
  });

  it('a verdade e a mentira pesam na confiança do capítulo seguinte, sem mudar o caso', () => {
    const trust = (reply: 'truth' | 'lie' | 'silence') => {
      const { state } = next(begin('midnights', 'davi'), (r) => replyTo(r, r.npc('davi')!, reply));
      const run = startChapter({ ...state, carry: {}, knownBonds: [], knownMotives: [] }, 55);
      return { level: run.trustSystem.getTrust('davi'), culprit: run.lastNight.culpritId, lines: consequences({ ...state, carry: {} }).length };
    };
    const [truth, silence, lie] = [trust('truth'), trust('silence'), trust('lie')];
    expect(truth.level).toBe(silence.level + 12);
    expect(lie.level).toBe(silence.level - 12);
    expect(new Set([truth.culprit, silence.culprit, lie.culprit]).size).toBe(1);
    expect([truth.lines, silence.lines, lie.lines]).toEqual([1, 0, 1]);
  });

  it('nunca sobram mágoas demais, e as frases cabem em qualquer lugar', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const saga = (['journey', 'midnights', 'theater'] as const)[seed % 3];
      let state = begin(saga, SAGAS[saga].cast[seed % 8].id);
      for (let i = 0; i < SAGAS[saga].chapters.length; i++) {
        const run = startChapter(state, seed * 97 + i);
        const { won } = play(seed + i, seed % 2 ? 'detective' : 'random', run.playerRole, run);
        expect(Object.values(carried(run)).filter((k) => k === 'hurt').length).toBeLessThan(4);
        state = finishChapter(state, run, won);
        for (const page of aftermathPages(state)) expect(page.text).not.toMatch(/undefined/);
        state = { ...state, offer: null, aftermath: null };
        for (const line of consequences(state)) {
          expect(line).not.toMatch(/undefined|[{}]/);
          if (saga === 'journey') {
            useVenue('train');
            expect(local(line)).toBe(line);
          }
        }
      }
    }
  });

  it('o passado pesa, mas não decide: com tudo contra, ainda se vence', () => {
    const rate = (past: Past, carry: CampaignState['carry'], chapter: number) => {
      let wins = 0;
      for (let seed = 1; seed <= 250; seed++) {
        const run = startChapter({ ...begin('theater', 'zilda', past), chapter, carry }, seed);
        if (play(seed, 'detective', run.playerRole, run).won) wins++;
      }
      return wins / 250;
    };
    const worst: Past = { journey: done('truth', 'broken', 'tome'), midnights: done('ninth', 'broken', 'davi', ['rosa', 'tulio', 'bento']) };
    const best: Past = { journey: done('truth', 'close', 'tome'), midnights: done('truth', 'close', 'davi') };
    const rows = [0, 1, 4].map((chapter) => [rate(worst, { helena: 'hurt', vicente: 'hurt', amalia: 'hurt' }, chapter), rate({}, {}, chapter), rate(best, { helena: 'grateful', rosa: 'grateful' }, chapter)]);
    console.info('passado', rows.map((r) => r.map((v) => v.toFixed(2)).join('/')).join('  '));
    for (const [low, , high] of rows) {
      expect(low).toBeGreaterThan(0.4);
      expect(high).toBeLessThan(0.97);
    }
  });
});
