import { describe, expect, it } from 'vitest';
import type { Page, Story } from '../src/data/campaign';
import { CHAPTERS } from '../src/data/campaign';
import { CRIMES, TRAIN_CRIMES, trainCrimeOf } from '../src/data/crimes';
import { hasView } from '../src/assets/sceneArt';
import { local } from '../src/data/local';
import { chapterOf, endingTitle, SAGAS } from '../src/data/sagas';
import { onTrain, useVenue } from '../src/data/venue';
import { aftermathPages, chooseEnding, finishChapter, newCampaign, startChapter, storyOf, withActions } from '../src/systems/Campaign';
import { confessionOf } from '../src/systems/confession';
import { replyTo } from '../src/systems/InterrogationSystem';
import { RunState } from '../src/systems/RunState';
import { bedOf, happened, sceneMoments, sceneSummary } from '../src/systems/Search';
import { hasFinished, loadRun, notesFor, saveCampaign, saveRun } from '../src/systems/SaveSystem';
import { lineOf } from '../src/data/train/place';
import { play } from './bots';

const saga = SAGAS.journey;
const last = saga.chapters.length - 1;
const start = (ex: string) => newCampaign(ex, 'normal', 11, 'journey');
const clean = (page: Page) => {
  expect(page.text).not.toMatch(/undefined|\{|\}|^ | {2}/);
  // As páginas aparecem dentro e fora do trem: o texto não pode depender disso
  useVenue('train');
  expect(local(page.text)).toBe(page.text);
  if (['cabin.faded', 'stop.leave', 'stop.eight'].includes(page.scene)) expect(page.who?.length, page.scene).toBeGreaterThan(0);
};

describe('O Noturno de Velhart', () => {
  it('cada capítulo embarca no trem, com o crime dele, e sobrevive ao salvamento', () => {
    expect(saga.confidences).toHaveLength(saga.chapters.length);
    expect(saga.echoes).toHaveLength(saga.chapters.length);
    saga.chapters.forEach((chapter, i) => {
      useVenue('mansion');
      const run = startChapter({ ...start('noemia'), chapter: i }, 30 + i);
      expect(onTrain()).toBe(true);
      expect(run.venue).toBe('train');
      expect(run.crime).toBe(chapter.crime);
      expect(run.lastNight.crimeRoom).toBe(CRIMES[chapter.crime!].room);
      expect(run.roster.map((n) => n.id)).toEqual(saga.cast.map((n) => n.id));
      expect(run.tie).toEqual({ npcId: 'noemia', kind: 'shelter' });
      expect(run.getAliveTraitorNPCs()).toHaveLength(chapter.role === 'traitor' ? 1 : 2);
      expect(notesFor(run)).toBe(i === 0);
      for (const n of run.roster) expect(lineOf(bedOf(run, n.id).room)).toBeGreaterThan(0);
      const raw = JSON.stringify(run);
      useVenue('mansion');
      const back = RunState.fromJSON(raw);
      expect(back.venue).toBe('train');
      expect(chapterOf(back)).toBe(chapter);
      expect(JSON.stringify(back)).toBe(raw);
      const spoken = [chapter.opening, ...chapter.changes, chapter.morning, chapter.second, chapter.greeting, chapter.epigraph];
      for (const text of spoken) expect(local(text)).toBe(text);
      if (chapter.role === 'investigator') expect(spoken.join(' ')).toMatch(/[Dd]ois( dos oito passageiros são)? Traidores/);
      expect(chapter.opening.includes('{acoes}') || chapter.changes.some((c) => c.includes('{acoes}'))).toBe(true);
      expect(withActions(chapter.opening, run.actionsPerDay).length).toBeLessThan(260);
    });
  });

  it('nenhuma página fica com buraco nem troca de palavra, seja quem for que abriu a porta', () => {
    for (const { id: ex } of saga.cast) for (let seed = 1; seed <= 8; seed++) {
      let state = start(ex);
      for (let i = 0; i <= last; i++) {
        const intro = saga.chapters[i].intro(storyOf(state));
        const run = startChapter(state, seed * 41 + i);
        const { won } = play(seed + i, seed % 2 ? 'detective' : 'random', run.playerRole, run);
        state = finishChapter(state, run, won);
        [...intro, ...aftermathPages(state)].forEach(clean);
        expect(state.taken).not.toContain(ex);
        state = { ...state, offer: null, aftermath: null };
      }
      for (const e of Object.values(saga.endings)) e.pages(storyOf(state)).forEach(clean);
    }
  });

  it('as conversas mudam o fim, e a verdade abre o desfecho escondido', () => {
    const answering = (reply: 'truth' | 'lie' | 'silence'): Story => {
      let state = start('tome');
      for (let i = 0; i <= last; i++) {
        const run = startChapter(state, 900 + i);
        replyTo(run, run.npc('tome')!, reply);
        state = { ...finishChapter(state, run, true), offer: null };
      }
      expect(chooseEnding(state, 'truth').ending).toBe('truth');
      return storyOf(state);
    };
    for (const ending of ['truth', 'host', 'ninth'] as const) {
      const texts = (['truth', 'silence', 'lie'] as const).map((r) => saga.endings[ending].pages(answering(r)).map((p) => p.text).join('|'));
      expect(new Set(texts).size, ending).toBe(3);
      useVenue('train');
    }
    expect(endingTitle(saga, 'host', answering('truth').closeness)).toBe('Duas Passagens');
    for (const q of saga.confidences) for (const text of [q.question, ...Object.values(q.options), ...Object.values(q.reactions)]) expect(local(text)).toBe(text);
    for (const e of saga.echoes) for (const text of Object.values(e)) expect(local(text)).toBe(text);
  });

  it('a combinação do envelope é a do cofre das Meias-Noites, e a ordem de Velhart é a mesma', () => {
    const numbers = 'Quatro à direita, dois à esquerda, cinco à direita.';
    const s = storyOf(start('irina'));
    const text = (pages: Page[]) => pages.map((p) => p.text).join(' ');
    expect(text(CHAPTERS[3].intro(s))).toContain(numbers);
    expect(text(saga.chapters[2].won(s))).toContain(numbers);
    expect(text(saga.chapters[2].lost(s))).toContain(numbers);
    expect(text(CHAPTERS[3].won(s)).toLowerCase()).toContain('abra o meu cofre e queime o que está dentro');
    expect(text(saga.endings.truth.pages(s)).toLowerCase()).toContain('abra o meu cofre e queime o que está dentro');
  });

  it('cada parada é vencível, e nenhuma é de graça', () => {
    const rates = saga.chapters.map((_, chapter) => {
      let wins = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const run = startChapter({ ...start('irina'), chapter }, seed);
        if (play(seed, 'detective', run.playerRole, run).won) wins++;
      }
      return wins / 300;
    });
    console.info('paradas', rates.map((r) => r.toFixed(2)).join(' '));
    for (const rate of rates) {
      expect(rate).toBeGreaterThan(0.5);
      expect(rate).toBeLessThan(0.97);
    }
  });

  it('a noite salva e o fim ficam guardados à parte das outras campanhas', () => {
    const store = new Map<string, string>();
    const global = globalThis as { window?: unknown };
    const old = global.window;
    const localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) };
    global.window = { localStorage };
    try {
      saveRun(startChapter(start('heitor'), 77));
      useVenue('mansion');
      expect(loadRun('journey')?.seed).toBe(77);
      expect(loadRun('midnights')).toBeNull();
      saveCampaign({ ...newCampaign('davi'), ending: 'truth' });
      saveCampaign(newCampaign('davi'));
      expect(hasFinished('midnights')).toBe(true);
      expect(hasFinished('journey')).toBe(false);
    } finally {
      global.window = old;
    }
  });
});

describe('os crimes do trem', () => {
  it('os três aparecem nos casos avulsos, cada um com a sua cena e a sua confissão', () => {
    const seen = new Map<string, number>();
    for (let seed = 1; seed <= 300; seed++) {
      const run = new RunState('investigator', { seed, venue: 'train' });
      expect(run.crime).toBe(trainCrimeOf(seed));
      seen.set(run.crime, (seen.get(run.crime) ?? 0) + 1);
      expect(happened(run)).toBe(run.crime);
      expect(hasView(run.lastNight.crimeRoom)).toBe(true);
      expect(sceneMoments(run)).toHaveLength(3);
      expect(sceneSummary(run)).not.toMatch(/undefined|[{}]/);
      const culprit = run.lastNight.culpritId;
      expect(confessionOf(run, culprit, false).map((b) => b.text).join(' ')).toContain(CRIMES[run.crime].confession);
    }
    for (const crime of TRAIN_CRIMES) expect(seen.get(crime)).toBeGreaterThan(70);
  });
});
