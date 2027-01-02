import { say } from '../remote/names';
import Phaser from 'phaser';
import { ensureCharacterArt } from '../assets/characterArt';
import { ensurePortraits, portraitKey } from '../assets/portraits';
import { narration } from '../cinematics/narration';
import { arrival, dinner, safe, titleCard, halo } from '../cinematics/shots';
import { endingTitle, Saga, SagaId, sagaBy } from '../data/sagas';
import { joinNames, nameOf } from '../data/npcs';
import { REPLY_NAME } from '../data/confidences';
import { UI, VIEW, WIDE } from '../design/constants';
import { fadeOutTo, spawnDust } from '../design/effects';
import { audio } from '../systems/AudioSystem';
import { aftermathPages, CampaignState, chapterActions, chooseEnding, consequences, embark, newCampaign, rescue, retryFinale, startChapter, storyOf, takeBoon, withActions } from '../systems/Campaign';
import { Boon, BOONS, DIFFICULTIES, LEVELS } from '../systems/rules';
import { crimeFilm } from '../cinematics/crimes';
import { trainArrival } from '../cinematics/train';
import { useVenue } from '../data/venue';
import { getRun, resumeRun, RunState } from '../systems/RunState';
import { clearSavedRun, loadCampaign, loadDifficulty, loadNotes, loadPast, epilogueOpen, loadRun, saveCampaign, saveNotes } from '../systems/SaveSystem';
import { sceneOf } from '../systems/Bookmark';
import { button, heading, label, useLogicalView, vignette } from '../ui/kit';
import { LivePortrait } from '../ui/LivePortrait';
import { playFilm } from './CinematicScene';

const DIAL = { x: 236, y: 292, r: 104, ring: 184 };
const SIDE = { x: 480, y: 88, w: 280, h: 412 };
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

/** O relógio da casa: oito hóspedes em volta, seis capítulos até a meia-noite. */
export class CampaignScene extends Phaser.Scene {
  private state!: CampaignState;
  private sagaId: SagaId = 'midnights';
  private page!: Phaser.GameObjects.Container;
  private leaving = false;
  /** Retrato escolhido no prólogo, ainda não confirmado. */
  private partner: string | null = null;
  /** Regras, dificuldade e lembranças: um passo atrás do capítulo. */
  private details = false;

  constructor() {
    super({ key: 'CampaignScene' });
  }

  init(data: { saga?: SagaId } = {}): void {
    if (data.saga) this.sagaId = data.saga;
    else if (getRun().chapter !== null) this.sagaId = getRun().story?.saga ?? 'midnights';
  }

  private get saga(): Saga {
    return sagaBy(this.sagaId);
  }

  create(): void {
    this.leaving = false;
    this.partner = null;
    this.details = false;
    // A tela fala do lugar da história, mesmo que a última partida tenha sido noutro
    useVenue(this.saga.venue ?? 'mansion');
    this.state = loadCampaign(this.sagaId) ?? newCampaign(null, loadDifficulty(), undefined, this.sagaId);
    ensurePortraits(this);
    ensureCharacterArt(this);
    useLogicalView(this.cameras.main);
    audio.startAmbient('clock', this.sagaId);
    this.drawRoom();
    this.page = this.add.container(0, 0);
    this.input.keyboard!.on('keydown-ESC', () => (this.details ? this.toggleDetails() : this.leave('BootScene')));
    this.input.keyboard!.on('keydown-ENTER', () => this.enter());

    const { aftermath, results } = this.state;
    if (aftermath) {
      this.draw();
      this.time.delayedCall(400, () => playFilm(this, [narration(aftermathPages(this.state), storyOf(this.state))], () => {
        this.commit({ ...this.state, aftermath: null });
        if (results.length === this.saga.chapters.length && aftermath === 'lost') this.finish('ninth');
      }));
      return;
    }
    this.draw();
  }

  /** O que Enter faz na página atual. */
  private enter: () => void = () => {};

  private toggleDetails(): void {
    this.details = !this.details;
    this.draw();
  }

  private commit(state: CampaignState): void {
    this.state = state;
    saveCampaign(state);
    this.draw();
  }

  private leave(to: string): void {
    if (this.leaving) return;
    this.leaving = true;
    fadeOutTo(this, to);
  }

  private put<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.page.add(object);
    return object;
  }

  private drawRoom(): void {
    const wall = this.add.graphics();
    wall.fillGradientStyle(0x120a1e, 0x120a1e, 0x2a1226, 0x2a1226, 1).fillRect(WIDE.x, 0, WIDE.w, VIEW.h);
    wall.fillStyle(0x000000, 0.14);
    for (let x = -264; x < WIDE.x + WIDE.w; x += 44) wall.fillRect(x, 0, 22, VIEW.h);
    spawnDust(this, VIEW.w, VIEW.h, 14);
    vignette(this);
    // Só o relógio tem luz própria
    const glow = halo(this, DIAL.x, DIAL.y, 300, '#8a5a34', 0.3);
    this.tweens.add({ targets: glow, alpha: 0.2, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    heading(this, 26, 16, this.saga.title, 22, '#a8909c');
    button(this, VIEW.w - 56, 32, 80, 28, 'Voltar', () => this.leave('BootScene'), { size: 15 });
  }

  private draw(): void {
    this.page.each((child: Phaser.GameObjects.GameObject) => this.tweens.killTweensOf(child));
    this.page.removeAll(true);
    this.drawDial();
    this.enter = () => {};
    if (!this.state.exId) this.drawPrologue();
    else if (this.state.ending) this.drawEnding();
    else if (this.state.offer) this.drawOffer();
    else if (this.state.results.length === this.saga.chapters.length) this.drawLastChoice();
    else if (this.details) this.drawDetails();
    else this.drawChapter();
  }

  // --- Antes de tudo: quem já foi casado com o jogador ---

  private drawPrologue(): void {
    const { x, w } = SIDE;
    const chosen = this.saga.cast.find((n) => n.id === this.partner);
    const other = this.spoken();
    this.put(heading(this, x, 150, this.saga.prologue.title, 34));
    const asked = this.put(label(this, x, 200, this.saga.prologue.question, { size: 19, color: '#e0d2cc', wrap: w }));
    const y = Math.max(268, asked.y + asked.height + 14);
    if (!chosen) {
      this.put(label(this, x, y, 'Toque num retrato.', { size: 16, color: UI.gold }));
      if (other) this.put(label(this, x, y + 34, `${nameOf(other)} já tem outra história com você, ${this.sagaId === 'theater' ? 'nas Meias-Noites' : 'no Teatro'}.`, { size: 15, color: UI.dim, wrap: w }));
      return;
    }
    this.put(heading(this, x, y + 4, chosen.name, 38));
    this.put(label(this, x, y + 54, `${this.saga.prologue.label(chosen)}. ${chosen.personality}`, { size: 16, color: '#c9b5ac', wrap: w }));
    const start = () => this.commit(embark(this.state, this.partner!, loadPast()));
    this.put(button(this, x + 115, y + 164, 230, 46, 'Começar a história', start, { size: 19, tone: 'gold' }).root);
    this.enter = start;
  }

  /** Quem foi casado com o jogador não pode ser também da família dele, e vice-versa. */
  private spoken(): string | null {
    const other = ({ theater: 'midnights', midnights: 'theater' } as const)[this.sagaId as 'theater' | 'midnights'];
    if (!other || this.state.exId) return null;
    const id = loadCampaign(other)?.exId ?? loadPast()[other]?.ex ?? null;
    return this.saga.cast.some((n) => n.id === id) ? id : null;
  }

  /** O relógio com os oito em volta. Quem a casa tomou fica sem cor. */
  private drawDial(): void {
    const { x, y, r, ring } = DIAL;
    const face = this.put(this.add.graphics());
    face.fillStyle(0x0c0712, 0.7).fillCircle(x, y, r + 14);
    face.fillStyle(0x8a6428, 1).fillCircle(x, y, r + 7).fillStyle(0xd6a548, 1).fillCircle(x, y, r + 4).fillStyle(0xe8d8b4, 1).fillCircle(x, y, r);
    face.fillStyle(0x3a2030, 1);
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      face.fillCircle(x + Math.sin(a) * (r - 12), y - Math.cos(a) * (r - 12), i % 5 === 0 ? 3 : 1);
    }
    // As horas de 7 a 12 são os capítulos: dourada se vencida, vermelha se perdida
    this.saga.chapters.forEach((_, i) => {
      const a = ((13 - this.saga.chapters.length + i) / 12) * Math.PI * 2;
      const result = this.state.results[i];
      const spot = this.put(this.add.circle(x + Math.sin(a) * (r - 14), y - Math.cos(a) * (r - 14), 8, result === 'won' ? 0xd6a548 : result === 'lost' ? 0xa83038 : 0xe8d8b4).setStrokeStyle(2, 0x3a2030));
      if (i === this.state.results.length && this.state.exId) {
        spot.setFillStyle(0x3a2030);
        this.tweens.add({ targets: spot, scale: 1.3, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    });
    // A hora anda com a campanha: seis capítulos, das seis à meia-noite
    const progress = Math.min(this.saga.chapters.length, this.state.results.length);
    const hour = this.put(this.add.rectangle(x, y, 8, 66, 0x241420).setOrigin(0.5, 0.94).setAngle(360 - (this.saga.chapters.length - progress) * 30));
    const minute = this.put(this.add.rectangle(x, y, 5, 94, 0x241420).setOrigin(0.5, 0.95));
    this.tweens.add({ targets: minute, angle: 360, duration: 60_000, repeat: -1 });
    this.tweens.add({ targets: hour, angle: '+=2', duration: 1000, yoyo: true, repeat: -1, ease: 'Bounce.easeOut' });
    this.put(this.add.circle(x, y, 8, 0xa87c34).setStrokeStyle(2, 0x241420));

    const spoken = this.spoken();
    this.saga.cast.forEach((npc, i) => {
      const a = ((i + 0.5) / this.saga.cast.length) * Math.PI * 2;
      const px = x + Math.sin(a) * ring;
      const py = y - Math.cos(a) * ring * 0.98;
      const taken = this.state.taken.includes(npc.id) && this.state.ending !== 'host';
      const mine = npc.id === (this.state.exId ?? this.partner);
      const frame = this.put(this.add.rectangle(px, py, 56, 68, 0x0c0712).setStrokeStyle(mine ? 3 : 2, taken ? 0x5d4a58 : mine ? 0xf0cd84 : UI.brass));
      const rescuable = taken && this.state.offer !== null;
      if (taken || npc.id === spoken) this.put(this.add.image(px, py, portraitKey(npc.id, 'neutral', 'blink')).setScale(1.1).setTint(rescuable ? 0xa0a8c8 : 0x6a7088));
      else this.put(new LivePortrait(this, px, py, npc.id, 2.2));
      // Fora do prólogo os nomes só aparecem quando alguém procura por eles
      const always = !this.state.exId || mine || rescuable;
      const name = this.put(label(this, px, py + 37, npc.name, { size: 14, color: mine ? UI.gold : taken ? '#a8a0b8' : UI.text, stroke: '#0a0510', strokeThickness: 3 }).setOrigin(0.5, 0).setAlpha(always ? 1 : 0));
      frame.setInteractive({ useHandCursor: (!this.state.exId && npc.id !== spoken) || rescuable });
      say(frame, () => ((!this.state.exId && npc.id !== spoken) || rescuable ? npc.name : ''), () => (rescuable ? 'trazer de volta' : mine ? 'sua escolha' : ''));
      if (!always) {
        frame.on('pointerover', () => this.tweens.add({ targets: name, alpha: 1, duration: 120 }));
        frame.on('pointerout', () => this.tweens.add({ targets: name, alpha: 0, duration: 200 }));
      }
      if (rescuable) {
        frame.setStrokeStyle(2, 0xa0a8c8);
        this.tweens.add({ targets: frame, strokeAlpha: 0.35, duration: 800, yoyo: true, repeat: -1 });
        frame.on('pointerdown', () => this.choose(rescue(this.state, npc.id)));
      }
      if (!this.state.exId && npc.id !== spoken) {
        frame.on('pointerdown', () => {
          this.partner = npc.id;
          audio.click();
          this.draw();
        });
      }
    });
  }

  private savedNight(): RunState | null {
    const saved = loadRun(this.sagaId);
    return saved?.chapter === this.state.chapter && (saved.story?.saga ?? 'midnights') === this.sagaId ? saved : null;
  }

  /** Só o que chama para a próxima noite. */
  private drawChapter(): void {
    const chapter = this.saga.chapters[this.state.chapter];
    const { x, w } = SIDE;
    const saved = this.savedNight();
    const [act, name] = chapter.title.includes(': ') ? chapter.title.split(': ') : [`Capítulo ${ROMAN[this.state.chapter]}`, chapter.title];
    this.put(heading(this, x, 138, act, 20, '#a8909c'));
    const title = this.put(heading(this, x, 166, name, 36).setWordWrapWidth(w));
    const quote = this.put(label(this, x, 178 + title.height, chapter.epigraph, { size: 18, color: '#e0d2cc', wrap: w }));
    let y = quote.y + quote.height + 16;
    if (chapter.role === 'traitor') {
      this.put(label(this, x, y, 'Desta vez, o Traidor é você.', { size: 17, fontStyle: 'bold', color: UI.danger }));
      y += 34;
    }
    // O que mudou por causa de antes: aqui, as frases que couberem; todas, numa página própria
    const news = consequences(this.state);
    const lowest = news.length > 1 ? 420 : 456;
    let shown = Math.min(2, news.length);
    if (shown > 0) {
      const said = this.put(label(this, x + 12, y, news.slice(0, shown).join('\n'), { size: 15, color: '#d9b98a', wrap: w - 12, lineSpacing: 2 }));
      while (shown > 0 && y + said.height + 42 > lowest) said.setText(news.slice(0, --shown).join('\n'));
      if (shown > 0) {
        this.put(this.add.rectangle(x, y + 2, 2, said.height - 4, UI.brass).setOrigin(0));
        y += said.height + 8;
      }
    }
    y = Math.min(Math.max(y + 34, 376), lowest);
    const go = saved ? () => {
      resumeRun(saved);
      this.leave(sceneOf(saved));
    } : () => this.begin();
    this.put(button(this, x + 115, y, 230, 48, saved ? (saved.bookmark?.scene === 'night' ? `Continuar, noite ${saved.day}` : `Continuar, dia ${saved.day}`) : this.saga.words.begin, go, { size: 20, tone: 'gold' }).root);
    this.put(button(this, x + 115, y + 54, 230, 34, 'Regras e dificuldade', () => this.toggleDetails(), { size: 15 }).root);
    if (news.length > shown) this.put(button(this, x + 115, y + 96, 230, 34, `O que mudou (${news.length})`, () => this.showPast(), { size: 15 }).root);
    this.enter = go;
  }

  /** Tudo o que os capítulos e as campanhas anteriores mudaram nesta noite. */
  private showPast(): void {
    const { x, w } = SIDE;
    this.page.each((child: Phaser.GameObjects.GameObject) => this.tweens.killTweensOf(child));
    this.page.removeAll(true);
    this.drawDial();
    this.put(heading(this, x, 104, 'O que mudou', 30));
    let y = 156;
    for (const text of consequences(this.state)) {
      this.put(this.add.rectangle(x + 4, y + 11, 6, 6, UI.brass).setAngle(45));
      const row = this.put(label(this, x + 18, y, text, { size: 16, wrap: w - 18, lineSpacing: 1 }));
      y += row.height + 12;
    }
    const back = () => this.draw();
    this.put(button(this, x + 50, 522, 100, 32, 'Voltar', back, { size: 15 }).root);
    this.enter = back;
  }

  private drawDetails(): void {
    const chapter = this.saga.chapters[this.state.chapter];
    const { boons, taken, difficulty } = this.state;
    const { x, w } = SIDE;
    const saved = this.savedNight();
    let y = 82;
    const section = (name: string) => {
      this.put(label(this, x, y, name, { size: 14, color: UI.dim }));
      y += 22;
    };
    const line = (text: string) => {
      const row = this.put(label(this, x, y, text, { size: 16, wrap: w, lineSpacing: 0 }));
      y += row.height + 4;
    };

    section('Regras desta noite');
    chapter.changes.forEach((change) => line(withActions(change, chapterActions(this.state))));
    y += 12;
    section(saved ? 'Dificuldade, a partir da próxima noite' : 'Dificuldade');
    DIFFICULTIES.forEach((id, i) => {
      const on = id === difficulty;
      const option = button(this, x + 44 + i * 96, y + 17, 88, 32, LEVELS[id].name, () => this.commit({ ...this.state, difficulty: id }), { size: 15, tone: on ? 'gold' : 'plain' });
      (option.root.list[0] as Phaser.GameObjects.Rectangle).setStrokeStyle(on ? 2 : 1, on ? 0xf0cd84 : UI.brass, on ? 1 : 0.4);
      this.put(option.root);
    });
    y += 42;
    const about = this.put(label(this, x, y, LEVELS[difficulty].text, { size: 14, color: '#c9b5ac', wrap: w, lineSpacing: 0 }));
    y += about.height + 16;
    if (this.state.chapter === 0 && this.sagaId !== 'theater') {
      section('Bilhetes que ensinam a jogar');
      [true, false].forEach((on, i) => {
        const active = loadNotes() === on;
        const option = button(this, x + 44 + i * 96, y + 17, 88, 32, on ? 'Ligados' : 'Desligados', () => {
          saveNotes(on);
          this.draw();
        }, { size: 15, tone: active ? 'gold' : 'plain' });
        (option.root.list[0] as Phaser.GameObjects.Rectangle).setStrokeStyle(active ? 2 : 1, active ? 0xf0cd84 : UI.brass, active ? 1 : 0.4);
        this.put(option.root);
      });
      y += 50;
    }
    if (boons.length > 0) {
      section('O que você trouxe');
      line(`${boons.map((b) => BOONS[b].title).join(', ')}.`);
      y += 8;
    }
    const replies = (this.state.replies ?? []).filter((r) => r !== null);
    if (replies.length > 0) {
      section(`O que você disse a ${storyOf(this.state).ex.name}`);
      line(`${replies.map((r) => REPLY_NAME[r].toLowerCase()).join(', ').replace(/^./, (c) => c.toUpperCase())}.`);
      y += 8;
    }
    if (taken.length > 0) {
      section(this.saga.words.lost);
      line(`${joinNames(taken)}.`);
    }
    this.put(button(this, x + 50, 522, 100, 32, 'Pronto', () => this.toggleDetails(), { size: 15 }).root);
    if (saved) this.put(button(this, x + 190, 522, 164, 32, this.saga.words.restart, () => this.begin(), { size: 15 }).root);
    this.enter = () => this.toggleDetails();
  }

  private begin(): void {
    if (this.leaving) return;
    this.leaving = true;
    resumeRun(startChapter(this.state));
    const story = storyOf(this.state, loadPast());
    const pages = this.saga.chapters[this.state.chapter].intro(story);
    // O primeiro capítulo segue a ordem dos fatos: carta, estrada, saguão, jantar, crime
    const { title, epigraph } = this.saga.chapters[this.state.chapter];
    const card = titleCard(ROMAN[this.state.chapter], title.split(': ').pop()!, epigraph);
    const film = this.sagaId === 'journey' && this.state.chapter === 0
      ? [card, narration(pages.slice(0, 2), story), trainArrival, narration(pages.slice(2), story), crimeFilm(getRun().crime)]
      : this.sagaId !== 'midnights' ? [card, narration(pages, story), crimeFilm(getRun().crime)] : this.state.chapter > 0 ? [card, narration(pages, story)] : [
      card, narration(pages.slice(0, 2), story), arrival, narration(pages.slice(2), story),
      dinner(this.saga.cast, 'Oito hóspedes à mesa. Um deles já sabia como a noite terminaria.'), safe,
    ];
    playFilm(this, film, () => fadeOutTo(this, 'GameScene'));
  }

  // --- Depois de vencer: uma lembrança ou alguém de volta ---

  private drawOffer(): void {
    const { offer, taken } = this.state;
    const { x, w } = SIDE;
    this.put(heading(this, x, 104, this.saga.offerTitle, 28).setWordWrapWidth(w));
    let y = 190;
    for (const boon of offer!) {
      this.card(y, 88, BOONS[boon].title, BOONS[boon].text, () => this.choose(takeBoon(this.state, boon as Boon)));
      y += 100;
    }
    this.put(label(this, x, y + 8, taken.length > 0 ? 'Escolha uma lembrança. Ou toque num retrato apagado para trazer a pessoa de volta.' : 'Escolha uma lembrança para levar.', { size: 16, color: '#c9b5ac', wrap: w }));
  }

  private choose(state: CampaignState): void {
    audio.chime(true);
    this.cameras.main.flash(260, 90, 70, 30);
    this.commit(state);
  }

  private card(y: number, h: number, title: string, text: string, act: () => void, danger = false): void {
    const { x, w } = SIDE;
    const bg = this.put(this.add.rectangle(x, y, w, h, UI.button).setOrigin(0).setStrokeStyle(1, danger ? UI.blood : UI.brass, 0.9).setInteractive({ useHandCursor: true }));
    bg.on('pointerover', () => {
      bg.setFillStyle(UI.buttonHover);
      audio.hover();
    });
    bg.on('pointerout', () => bg.setFillStyle(UI.button));
    bg.on('pointerdown', () => {
      audio.click();
      act();
    });
    this.put(label(this, x + 14, y + 8, title, { size: 18, fontStyle: 'bold', color: danger ? '#ffb3a8' : UI.gold }));
    this.put(label(this, x + 14, y + 33, text, { size: 15, wrap: w - 28, lineSpacing: 0 }));
  }

  // --- Desfechos ---

  private drawLastChoice(): void {
    if (this.state.results[this.saga.chapters.length - 1] === 'lost') return;
    this.put(heading(this, SIDE.x, 104, this.saga.lastChoiceTitle, 28).setWordWrapWidth(SIDE.w));
    this.card(192, 118, this.saga.choices.truth.title, this.saga.choices.truth.text, () => this.finish('truth'));
    this.card(324, 118, this.saga.choices.host.title, this.saga.choices.host.text, () => this.finish('host'), true);
  }

  private finish(ending: 'truth' | 'host' | 'ninth'): void {
    playFilm(this, [narration(this.saga.endings[ending].pages(storyOf(this.state)), storyOf(this.state))], () => {
      audio.startAmbient(ending === 'truth' ? 'dawn' : ending === 'host' ? 'clock' : 'ruin', this.sagaId);
      audio.stinger(ending === 'truth' ? 'victory' : ending === 'host' ? 'discovery' : 'defeat');
      this.commit(ending === 'ninth' ? { ...this.state, ending } : chooseEnding(this.state, ending));
    });
  }

  private drawEnding(): void {
    const { ending, results, taken } = this.state;
    const { x, w } = SIDE;
    const bond = storyOf(this.state).closeness;
    const best = ending === 'host' && bond === 'close';
    const free = ending === 'host' || taken.length === 0;
    this.put(heading(this, x, 138, 'Fim', 20, '#a8909c'));
    const title = this.put(heading(this, x, 166, endingTitle(this.saga, ending!, bond), 38).setWordWrapWidth(w));
    const lines = [
      `${results.filter((r) => r === 'won').length} de ${this.saga.chapters.length} ${this.saga.words.won}.`,
      free ? this.saga.words.free : `${this.saga.words.kept}: ${joinNames(taken)}.`,
      best ? this.saga.words.best : 'Há outros desfechos.',
      ...(epilogueOpen() ? ['O epílogo se abriu, no menu Campanha.'] : []),
    ];
    this.put(label(this, x, 182 + title.height, lines.join('\n'), { size: 18, color: '#e0d2cc', wrap: w, lineSpacing: 6 }));
    this.put(button(this, x + 115, 410, 230, 42, 'Refazer a última noite', () => this.commit(retryFinale(this.state)), { size: 17, tone: 'gold' }).root);
    this.put(button(this, x + 115, 460, 230, 34, 'Recomeçar a campanha', () => {
      clearSavedRun(this.sagaId);
      this.partner = null;
      this.commit(newCampaign(null, this.state.difficulty, undefined, this.sagaId));
    }, { size: 15 }).root);
  }
}
