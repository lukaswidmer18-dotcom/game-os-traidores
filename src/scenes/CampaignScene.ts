import Phaser from 'phaser';
import { ensureCharacterArt } from '../assets/characterArt';
import { ensurePortraits, portraitKey } from '../assets/portraits';
import { narration } from '../cinematics/narration';
import { arrival, dinner, safe, titleCard } from '../cinematics/shots';
import { CAMPAIGN_TITLE, CHAPTERS, ENDING_CHOICES, ENDINGS } from '../data/campaign';
import { g, joinNames, nameOf, NPC_DATA } from '../data/npcs';
import { UI, VIEW } from '../design/constants';
import { fadeOutTo, spawnDust } from '../design/effects';
import { audio } from '../systems/AudioSystem';
import { aftermathPages, CampaignState, chapterActions, chooseEnding, FINALE, newCampaign, rescue, retryFinale, startChapter, storyOf, takeBoon, withActions } from '../systems/Campaign';
import { Boon, BOONS, DIFFICULTIES, LEVELS } from '../systems/rules';
import { resumeRun } from '../systems/RunState';
import { clearSavedRun, loadCampaign, loadDifficulty, loadRun, saveCampaign } from '../systems/SaveSystem';
import { button, heading, label, panel, useLogicalView, vignette } from '../ui/kit';
import { LivePortrait } from '../ui/LivePortrait';
import { playFilm } from './CinematicScene';

const DIAL = { x: 236, y: 268, r: 108, ring: 178 };
const SIDE = { x: 476, y: 74, w: 304, h: 412 };

/** O relógio da casa: oito hóspedes em volta, seis capítulos até a meia-noite. */
export class CampaignScene extends Phaser.Scene {
  private state!: CampaignState;
  private page!: Phaser.GameObjects.Container;
  private leaving = false;
  /** Retrato escolhido no prólogo, ainda não confirmado. */
  private partner: string | null = null;

  constructor() {
    super({ key: 'CampaignScene' });
  }

  create(): void {
    this.leaving = false;
    this.partner = null;
    this.state = loadCampaign() ?? newCampaign(null, loadDifficulty());
    ensurePortraits(this);
    ensureCharacterArt(this);
    useLogicalView(this.cameras.main);
    audio.startAmbient('clock');
    this.drawRoom();
    this.page = this.add.container(0, 0);
    this.input.keyboard!.on('keydown-ESC', () => this.leave('BootScene'));

    const { aftermath, results } = this.state;
    if (aftermath) {
      this.draw();
      this.time.delayedCall(400, () => playFilm(this, [narration(aftermathPages(this.state), storyOf(this.state))], () => {
        this.commit({ ...this.state, aftermath: null });
        if (results.length === CHAPTERS.length && aftermath === 'lost') this.finish('ninth');
      }));
      return;
    }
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
    wall.fillGradientStyle(0x120a1e, 0x120a1e, 0x2a1226, 0x2a1226, 1).fillRect(0, 0, VIEW.w, VIEW.h);
    wall.fillStyle(0x000000, 0.14);
    for (let x = 0; x < VIEW.w; x += 44) wall.fillRect(x, 0, 22, VIEW.h);
    spawnDust(this, VIEW.w, VIEW.h, 14);
    vignette(this);
    heading(this, 26, 14, CAMPAIGN_TITLE, 30);
    button(this, VIEW.w - 62, 34, 92, 28, 'Início', () => this.leave('BootScene'), { size: 15 });
  }

  private draw(): void {
    this.page.each((child: Phaser.GameObjects.GameObject) => this.tweens.killTweensOf(child));
    this.page.removeAll(true);
    this.drawDial();
    this.drawProgress();
    this.put(panel(this, SIDE.x, SIDE.y, SIDE.w, SIDE.h, 0.96));
    if (!this.state.exId) this.drawPrologue();
    else if (this.state.ending) this.drawEnding();
    else if (this.state.offer) this.drawOffer();
    else if (this.state.results.length === CHAPTERS.length) this.drawLastChoice();
    else this.drawChapter();
    if (!this.state.ending && this.state.results.length < CHAPTERS.length) this.drawDifficulty();
  }

  /** Vale a partir do próximo capítulo começado; uma noite em curso mantém a sua. */
  private drawDifficulty(): void {
    const { difficulty } = this.state;
    const next = DIFFICULTIES[(DIFFICULTIES.indexOf(difficulty) + 1) % DIFFICULTIES.length];
    this.put(button(this, SIDE.x + 86, 526, 172, 30, `Dificuldade: ${LEVELS[difficulty].name}`, () => this.commit({ ...this.state, difficulty: next }), { size: 15 }).root);
    this.put(label(this, SIDE.x + 182, 526, LEVELS[difficulty].text, { size: 12, color: UI.dim, wrap: 134, lineSpacing: -3 }).setOrigin(0, 0.5));
  }

  // --- Antes de tudo: quem já foi casado com o jogador ---

  private drawPrologue(): void {
    const x = SIDE.x + 20;
    const chosen = NPC_DATA.find((n) => n.id === this.partner);
    this.put(heading(this, x, SIDE.y + 20, 'Antes da carta', 29));
    this.put(label(this, x, SIDE.y + 66, 'Seis capítulos, uma noite que se repete. Uma destas oito pessoas já foi casada com você.', { size: 17, color: '#d9c7b4', wrap: SIDE.w - 40 }));
    this.put(label(this, x, SIDE.y + 142, 'Quem é essa pessoa? Toque num retrato.', { size: 17, fontStyle: 'bold', color: UI.gold, wrap: SIDE.w - 40 }));
    if (chosen) {
      this.put(heading(this, x, SIDE.y + 204, chosen.name, 34));
      this.put(label(this, x, SIDE.y + 250, `${g(chosen, 'Seu ex-marido', 'Sua ex-mulher')}. ${chosen.personality}`, { size: 16, wrap: SIDE.w - 40 }));
    }
    const start = button(this, SIDE.x + SIDE.w / 2, SIDE.y + SIDE.h - 36, 250, 42, 'Começar a história', () => {
      this.commit({ ...this.state, exId: this.partner });
    }, { size: 19, tone: 'gold' });
    start.setEnabled(chosen !== undefined);
    this.put(start.root);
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
      const size = i % 5 === 0 ? 4 : 1.5;
      face.fillCircle(x + Math.sin(a) * (r - 11), y - Math.cos(a) * (r - 11), size);
    }
    // A hora anda com a campanha: seis capítulos, das seis à meia-noite
    const progress = Math.min(CHAPTERS.length, this.state.results.length);
    const hour = this.put(this.add.rectangle(x, y, 8, 66, 0x241420).setOrigin(0.5, 0.94).setAngle(180 + (progress / CHAPTERS.length) * 180));
    const minute = this.put(this.add.rectangle(x, y, 5, 94, 0x241420).setOrigin(0.5, 0.95));
    this.tweens.add({ targets: minute, angle: 360, duration: 60_000, repeat: -1 });
    this.tweens.add({ targets: hour, angle: '+=2', duration: 1000, yoyo: true, repeat: -1, ease: 'Bounce.easeOut' });
    this.put(this.add.circle(x, y, 8, 0xa87c34).setStrokeStyle(2, 0x241420));

    NPC_DATA.forEach((npc, i) => {
      const a = ((i + 0.5) / NPC_DATA.length) * Math.PI * 2;
      const px = x + Math.sin(a) * ring;
      const py = y - Math.cos(a) * ring * 0.98;
      const taken = this.state.taken.includes(npc.id) && this.state.ending !== 'host';
      const mine = npc.id === (this.state.exId ?? this.partner);
      const frame = this.put(this.add.rectangle(px, py, 56, 68, 0x0c0712).setStrokeStyle(mine ? 3 : 2, taken ? 0x5d4a58 : mine ? 0xf0cd84 : UI.brass));
      if (!this.state.exId) {
        frame.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
          this.partner = npc.id;
          audio.click();
          this.draw();
        });
      }
      if (taken) this.put(this.add.image(px, py, portraitKey(npc.id, 'neutral', 'blink')).setScale(1.1).setTint(0x6a7088));
      else this.put(new LivePortrait(this, px, py, npc.id, 2.2));
      this.put(label(this, px, py + 36, mine ? `${npc.name}, ${g(npc, 'seu ex', 'sua ex')}` : npc.name, { size: 13, color: taken ? '#8a8098' : mine ? UI.gold : UI.text, stroke: '#0a0510', strokeThickness: 3 }).setOrigin(0.5, 0));
    });
  }

  private drawProgress(): void {
    CHAPTERS.forEach((_, i) => {
      const x = 126 + i * 44;
      const result = this.state.results[i];
      const current = i === this.state.results.length;
      const color = result === 'won' ? 0xd6a548 : result === 'lost' ? 0x8a2c34 : 0x2a1a30;
      this.put(this.add.circle(x, 526, current ? 13 : 11, color).setStrokeStyle(2, current ? 0xf0cd84 : UI.brass, current ? 1 : 0.5));
      this.put(label(this, x, 526, `${i + 1}`, { size: 14, fontStyle: 'bold', color: result === 'won' ? '#241420' : UI.text }).setOrigin(0.5));
      if (i < CHAPTERS.length - 1) this.put(this.add.rectangle(x + 22, 526, 16, 2, UI.brass, 0.5));
    });
  }

  private boonsLine(y: number): void {
    const { boons, taken, knownMotives } = this.state;
    const lines = [
      ...(knownMotives.length > 0 && this.state.chapter < 4 ? [`Motivos que você já sabe: ${knownMotives.length} de 8.`] : []),
      ...(boons.length > 0 ? [`Lembranças: ${boons.map((b) => BOONS[b].title.toLowerCase()).join(', ')}.`] : []),
      ...(taken.length > 0 ? [`A casa ficou com ${joinNames(taken)}.`] : []),
    ];
    this.put(label(this, SIDE.x + 20, y, lines.join('\n'), { size: 14, color: UI.dim, wrap: SIDE.w - 40 }).setOrigin(0, 1));
  }

  private drawChapter(): void {
    const chapter = CHAPTERS[this.state.chapter];
    const x = SIDE.x + 20;
    this.put(label(this, x, SIDE.y + 18, `Capítulo ${this.state.chapter + 1} de ${CHAPTERS.length}`, { size: 15, color: UI.dim }));
    const title = this.put(heading(this, x, SIDE.y + 38, chapter.title, 27).setWordWrapWidth(SIDE.w - 40));
    const quote = this.put(label(this, x, SIDE.y + 46 + title.height, chapter.epigraph, { size: 16, color: '#d9c7b4', wrap: SIDE.w - 40 }));
    let y = quote.y + quote.height + 18;
    this.put(label(this, x, y, chapter.role === 'traitor' ? 'Você joga como Traidor' : 'Você joga como Investigador', {
      size: 16, fontStyle: 'bold', color: chapter.role === 'traitor' ? UI.danger : UI.gold,
    }));
    y += 28;
    for (const change of chapter.changes) {
      const text = this.put(label(this, x + 14, y, withActions(change, chapterActions(this.state)), { size: 16, wrap: SIDE.w - 56, lineSpacing: 0 }));
      this.put(this.add.rectangle(x + 3, y + 10, 5, 5, UI.brass).setAngle(45));
      y += text.height + 6;
    }
    this.boonsLine(SIDE.y + SIDE.h - 72);

    const saved = loadRun();
    const inProgress = saved?.chapter === this.state.chapter ? saved : null;
    const by = SIDE.y + SIDE.h - 36;
    if (inProgress) {
      this.put(button(this, SIDE.x + 204, by, 164, 42, `Continuar, dia ${inProgress.day}`, () => {
        resumeRun(inProgress);
        this.leave('GameScene');
      }, { size: 17, tone: 'gold' }).root);
      this.put(button(this, SIDE.x + 66, by, 96, 42, 'Do início', () => this.begin(), { size: 15 }).root);
    } else {
      this.put(button(this, SIDE.x + SIDE.w / 2, by, 250, 42, 'Começar a noite', () => this.begin(), { size: 19, tone: 'gold' }).root);
    }
  }

  private begin(): void {
    if (this.leaving) return;
    this.leaving = true;
    resumeRun(startChapter(this.state));
    const story = storyOf(this.state);
    const pages = CHAPTERS[this.state.chapter].intro(story);
    // O primeiro capítulo segue a ordem dos fatos: carta, estrada, saguão, jantar, crime
    const { title, epigraph } = CHAPTERS[this.state.chapter];
    const card = titleCard(['I', 'II', 'III', 'IV', 'V', 'VI'][this.state.chapter], title, epigraph);
    const film = this.state.chapter > 0 ? [card, narration(pages, story)] : [
      card, narration(pages.slice(0, 2), story), arrival, narration(pages.slice(2), story),
      { ...dinner, caption: 'Oito hóspedes à mesa. Um deles já sabia como a noite terminaria.' }, safe,
    ];
    playFilm(this, film, () => fadeOutTo(this, 'GameScene'));
  }

  // --- Depois de vencer: uma lembrança ou alguém de volta ---

  private drawOffer(): void {
    const { offer, taken } = this.state;
    const x = SIDE.x + SIDE.w / 2;
    this.put(heading(this, x, SIDE.y + 16, 'Algo atravessou a meia-noite', 21).setOrigin(0.5, 0));
    this.put(label(this, x, SIDE.y + 48, taken.length > 0 ? 'Leve uma lembrança ou traga alguém de volta.' : 'Escolha o que levar para a próxima noite.', { size: 15, color: UI.dim }).setOrigin(0.5, 0));
    let y = SIDE.y + 82;
    for (const boon of offer!) {
      this.card(y, 84, BOONS[boon].title, BOONS[boon].text, () => this.choose(takeBoon(this.state, boon as Boon)));
      y += 94;
    }
    if (taken.length > 0) {
      this.put(label(this, x, y + 2, 'Trazer de volta', { size: 15, color: UI.gold, fontStyle: 'bold' }).setOrigin(0.5, 0));
      taken.forEach((id, i) => {
        const col = i % 3;
        const px = SIDE.x + 56 + col * 96;
        const py = y + 44 + Math.floor(i / 3) * 40;
        this.put(button(this, px, py, 90, 32, nameOf(id), () => this.choose(rescue(this.state, id)), { size: 15 }).root);
      });
    }
  }

  private choose(state: CampaignState): void {
    audio.chime(true);
    this.cameras.main.flash(260, 90, 70, 30);
    this.commit(state);
  }

  private card(y: number, h: number, title: string, text: string, act: () => void, danger = false): void {
    const x = SIDE.x + 14;
    const w = SIDE.w - 28;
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
    if (this.state.results[FINALE] === 'lost') return;
    const { taken } = this.state;
    this.put(heading(this, SIDE.x + SIDE.w / 2, SIDE.y + 16, 'Um minuto para a meia-noite', 21).setOrigin(0.5, 0));
    this.card(SIDE.y + 60, 130, ENDING_CHOICES.truth.title, ENDING_CHOICES.truth.text, () => this.finish('truth'));
    this.card(SIDE.y + 204, 130, ENDING_CHOICES.host.title, ENDING_CHOICES.host.text, () => this.finish('host'), true);
    this.put(label(this, SIDE.x + SIDE.w / 2, SIDE.y + 352, taken.length > 0 ? `Nos retratos: ${joinNames(taken)}.` : 'Você não perdeu ninguém.', {
      size: 15, color: taken.length > 0 ? UI.danger : UI.good, wrap: SIDE.w - 40, align: 'center',
    }).setOrigin(0.5, 0));
  }

  private finish(ending: 'truth' | 'host' | 'ninth'): void {
    playFilm(this, [narration(ENDINGS[ending].pages(storyOf(this.state)), storyOf(this.state))], () => {
      audio.startAmbient(ending === 'truth' ? 'dawn' : ending === 'host' ? 'clock' : 'ruin');
      audio.stinger(ending === 'truth' ? 'victory' : ending === 'host' ? 'discovery' : 'defeat');
      this.commit(ending === 'ninth' ? { ...this.state, ending } : chooseEnding(this.state, ending));
    });
  }

  private drawEnding(): void {
    const { ending, results, taken } = this.state;
    const x = SIDE.x + SIDE.w / 2;
    this.put(label(this, x, SIDE.y + 24, 'Fim', { size: 17, color: UI.dim }).setOrigin(0.5, 0));
    this.put(heading(this, x, SIDE.y + 48, ENDINGS[ending!].title, 31).setOrigin(0.5, 0));
    const free = ending === 'host' || taken.length === 0;
    const lines = [
      `${results.filter((r) => r === 'won').length} de ${CHAPTERS.length} noites vencidas.`,
      free ? 'Os oito saíram da casa.' : `Ficaram nos retratos: ${joinNames(taken)}.`,
      ending === 'truth' && free ? 'Este é o melhor desfecho possível.' : 'Há outros desfechos.',
    ];
    this.put(label(this, x, SIDE.y + 112, lines.join('\n\n'), { size: 17, wrap: SIDE.w - 44, align: 'center' }).setOrigin(0.5, 0));
    if (free && ending === 'truth') NPC_DATA.forEach((npc, i) => this.put(label(this, x - 96 + (i % 4) * 64, SIDE.y + 258 + Math.floor(i / 4) * 20, npc.name, { size: 14, color: UI.good }).setOrigin(0.5, 0)));
    this.put(button(this, x, SIDE.y + SIDE.h - 82, 250, 38, 'Refazer a última noite', () => this.commit(retryFinale(this.state)), { size: 16 }).root);
    this.put(button(this, x, SIDE.y + SIDE.h - 36, 250, 38, 'Recomeçar a campanha', () => {
      clearSavedRun();
      this.partner = null;
      this.commit(newCampaign(null, this.state.difficulty));
    }, { size: 16 }).root);
  }
}
