import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Ending, Page } from '../src/data/campaign';
import type { Closeness } from '../src/data/confidences';
import { beforeTheWill, Done, epilogue, fromTheTrain, Past } from '../src/data/epilogue';
import { SagaId, SAGAS } from '../src/data/sagas';
import { newCampaign, storyOf } from '../src/systems/Campaign';

const ENDINGS: Ending[] = ['truth', 'host', 'ninth'];
const BONDS: Closeness[] = ['close', 'apart', 'broken'];
const done = (ending: Ending, bond: Closeness, ex: string | null): Done => ({ ending, bond, ex });
const text = (pages: Page[]) => pages.map((p) => p.text).join(' ');

describe('o que liga as três campanhas', () => {
  it('sem ter jogado as outras, o Teatro é como sempre foi', () => {
    const state = newCampaign('zilda', 'normal', 1, 'theater');
    for (const chapter of SAGAS.theater.chapters) expect(text(chapter.intro(storyOf(state, {})))).toBe(text(chapter.intro(storyOf(state))));
    expect(SAGAS.theater.chapters[0].intro(storyOf(state))[0].text).toContain('desta vez, tinha assinatura');
  });

  it('a carta do tabelião encontra o jogador onde as Meias-Noites o deixaram', () => {
    const open = (ending: Ending, bond: Closeness) => text(beforeTheWill({ midnights: done(ending, bond, 'davi') }));
    expect(open('ninth', 'close')).toContain('retrato');
    expect(open('host', 'apart')).toContain('na cadeira');
    expect(open('host', 'close')).toBe(open('truth', 'apart'));
    const past: Past = { midnights: done('truth', 'close', 'davi'), journey: done('truth', 'close', 'tome') };
    const state = newCampaign('zilda', 'normal', 1, 'theater');
    expect(text(SAGAS.theater.chapters[1].intro(storyOf(state, past)))).toContain('Mandem ajuda');
    expect([0, 1, 2, 3, 4].map((act) => fromTheTrain(act, past).length)).toEqual([1, 1, 0, 0, 1]);
  });

  it('o epílogo fecha com qualquer combinação de finais, sem buraco e sem contradizer', () => {
    for (const a of ENDINGS) for (const b of ENDINGS) for (const x of BONDS) for (const y of BONDS) for (const z of BONDS) {
      const parts = epilogue({ midnights: done(a, x, 'davi'), theater: done(b, y, 'zilda'), journey: done('truth', z, 'tome') });
      const pages = parts.flatMap((p) => p.pages);
      for (const page of pages) {
        expect(page.text).not.toMatch(/undefined|[{}]/);
        expect(page.text.length).toBeLessThan(215);
      }
      for (const name of ['Davi', 'Zilda', 'Tomé']) expect(text(pages)).toContain(name);
      expect(text(pages).includes('A tampa da caixa se abriu')).toBe(b === 'ninth' || (b === 'host' && y !== 'close'));
      expect(pages[pages.length - 1].scene).toBe('letter.sign');
    }
    const same = epilogue({ midnights: done('truth', 'close', 'helena'), theater: done('truth', 'close', 'helena'), journey: done('truth', 'close', null) });
    expect(text(same.flatMap((p) => p.pages)).match(/Helena/g)).toHaveLength(1);
  });
});

describe('o que já se viveu fica guardado', () => {
  const store = new Map<string, string>();
  const global = globalThis as { window?: unknown };
  const old = global.window;
  const save = async () => {
    vi.resetModules();
    return import('../src/systems/SaveSystem');
  };
  beforeEach(() => {
    store.clear();
    global.window = { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } };
  });
  afterEach(() => void (global.window = old));
  const finished = (saga: SagaId, ex: string) => ({ ...newCampaign(ex, 'normal' as const, 1, saga), ending: 'host' as const, replies: ['truth', 'truth', 'truth'] as Array<'truth'> });

  it('o epílogo só abre com as três, e recomeçar uma não o fecha', async () => {
    let s = await save();
    s.saveCampaign(finished('midnights', 'davi'));
    s.saveCampaign(finished('theater', 'zilda'));
    expect(s.epilogueOpen()).toBe(false);
    s.saveCampaign(finished('journey', 'tome'));
    expect(s.epilogueOpen()).toBe(true);
    s.saveCampaign(newCampaign(null, 'normal', 2, 'theater'));
    s = await save();
    expect(s.epilogueOpen()).toBe(true);
    expect(s.loadPast().theater).toEqual({ ending: 'host', bond: 'close', ex: 'zilda', taken: [] });
  });

  it('quem terminou antes desta versão não perde o fim ao recomeçar, e a marca antiga vale', async () => {
    store.set('traidores.campanha', JSON.stringify(finished('midnights', 'davi')));
    store.set('traidores.campanha.journey.fim', 'sim');
    const s = await save();
    s.saveCampaign(newCampaign());
    const past = (await save()).loadPast();
    expect(past.midnights).toEqual({ ending: 'host', bond: 'close', ex: 'davi', taken: [] });
    expect(past.journey).toEqual({ ending: 'truth', bond: 'apart', ex: null });
  });
});
