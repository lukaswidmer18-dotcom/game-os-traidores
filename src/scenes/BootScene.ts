import { asDecor } from '../remote/names';
import { tv } from '../remote/tv';
import { canFullscreen, toggleFullscreen } from '../design/screen';
import Phaser from 'phaser';
import { ensureCharacterArt } from '../assets/characterArt';
import { ensurePortraits } from '../assets/portraits';
import { ensureRuntimeTextures } from '../assets/runtimeTextures';
import { openingFilm } from '../cinematics/films';
import { disc, dither, glow, hill, layer, mansion, PH, pine, PIXEL, PW, rect, WINDOWS } from '../cinematics/paint';
import { halo } from '../cinematics/shots';
import { dailySeed } from '../core/rng';
import { SagaId, SAGAS } from '../data/sagas';
import { ARCHIVE } from '../data/archive';
import { EPILOGUE, epilogue } from '../data/epilogue';
import { narration } from '../cinematics/narration';
import { titleCard } from '../cinematics/shots';
import { useVenue, VenueId } from '../data/venue';
import { UI, VIEW, WIDE } from '../design/constants';
import { fadeOutTo } from '../design/effects';
import { audio } from '../systems/AudioSystem';
import { DIFFICULTIES, Difficulty, LEVELS } from '../systems/rules';
import { ago, sceneOf, titleOf, whereLeft } from '../systems/Bookmark';
import { getRun, PlayerRole, resumeRun, RunOptions, RunState, startNewRun } from '../systems/RunState';
import { epilogueOpen, freshCase, loadArchive, loadPast, hasFinished, loadCampaign, loadCareer, lastRun, loadDifficulty, nextDocument, saveDifficulty } from '../systems/SaveSystem';
import { button, heading, label, useLogicalView } from '../ui/kit';
import { SoundPanel } from '../ui/SoundPanel';
import { playFilm } from './CinematicScene';

const LEFT = 56;
const ROLES: Array<{ role: PlayerRole; title: string; text: string }> = [
  { role: 'investigator', title: 'Investigador', text: 'Cruze álibis, ache a mentira e convença a mesa.' },
  { role: 'traitor', title: 'Traidor', text: 'Mate, invente um álibi e deixe outro levar a culpa.' },
];
const CONTROLS: Array<[string, string]> = [
  ['Andar', 'W A S D'], ['Correr', 'Shift'], ['Agir', 'E'], ['Livro', 'J'], ['Mapa', 'Q'], ['Lanterna', 'L'], ['Silenciar', 'M'],
];
/** O botão Voltar fica sempre no mesmo lugar. */
const BACK_Y = 522;

interface Item {
  text: string;
  hint: string;
  act: () => void;
}

/** Tela inicial: a mansão, o título e poucas escolhas. O resto fica um passo adiante. */
export class BootScene extends Phaser.Scene {
  private role: PlayerRole = 'investigator';
  private difficulty: Difficulty = 'normal';
  private leaving = false;
  private venue: VenueId = 'mansion';
  private page!: Phaser.GameObjects.Container;
  private items: Array<Item & { name: Phaser.GameObjects.Text }> = [];
  private focus = 0;
  /** O que Enter faz na página atual. */
  private enter: () => void = () => {};
  private marker!: Phaser.GameObjects.Rectangle;
  private hint!: Phaser.GameObjects.Text;
  private volume!: SoundPanel;

  constructor() {
    super({ key: 'BootScene' });
  }

  create(): void {
    this.leaving = false;
    this.venue = 'mansion';
    // O menu fala da mansão, venha de onde vier
    useVenue('mansion');
    this.difficulty = loadDifficulty();
    ensureRuntimeTextures(this);
    ensurePortraits(this);
    ensureCharacterArt(this);
    useLogicalView(this.cameras.main);
    audio.startAmbient('title');

    this.drawNight();
    asDecor(heading(this, LEFT + 2, 62, 'Entre Fiéis e', 27, UI.text));
    const title = asDecor(heading(this, LEFT, 82, 'Traidores', 84)).setTint(0xffe7ac, 0xffe7ac, 0xb9702f, 0xb9702f).setAlpha(0);
    this.tweens.add({ targets: title, alpha: 1, duration: 900, ease: 'Sine.easeOut' });

    this.page = this.add.container(0, 0);
    this.volume = new SoundPanel(this);
    const keys = this.input.keyboard!;
    keys.on('keydown-UP', () => this.moveFocus(-1));
    keys.on('keydown-DOWN', () => this.moveFocus(1));
    keys.on('keydown-W', () => this.moveFocus(-1));
    keys.on('keydown-S', () => this.moveFocus(1));
    keys.on('keydown-ENTER', () => this.enter());
    keys.on('keydown-ESC', () => this.showMenu());

    // Quem chega por um link de caso já cai na escolha dele
    if (this.requested()) this.showCase();
    else this.showMenu();
  }

  private requested(): number | undefined {
    return Number(new URLSearchParams(window.location.search).get('caso')) || undefined;
  }

  // --- Cenário ---

  private drawNight(): void {
    layer(this, 'title-sky', (ctx, w, h) => {
      dither(ctx, 0, 0, w, h, ['#070512', '#141030', '#2e1c44', '#4a2444']);
      glow(ctx, 206, 44, 60, '#5a5a94', 0.7);
      disc(ctx, 206, 44, 17, '#d8d4e4');
      disc(ctx, 201, 40, 3, '#b4b0cc');
      disc(ctx, 211, 50, 4, '#b4b0cc');
      disc(ctx, 209, 36, 2, '#c0bcd4');
    });
    const clouds = layer(this, 'title-clouds', (ctx) => {
      for (const [x, y, n] of [[30, 34, 9], [150, 52, 11], [250, 30, 8], [330, 58, 10]]) {
        for (let i = 0; i < n; i++) {
          const r = 3 + Math.round(Math.sin(((i + 0.5) / n) * Math.PI) * (4 + (i % 3)));
          disc(ctx, x + i * 7, y - r + 5, r, '#1c1534');
          rect(ctx, x + i * 7 - r + 1, y - r + 2, r, 1, '#2c2248');
        }
        rect(ctx, x - 3, y, n * 7, 5, '#1c1534');
      }
    }, 420, 80);
    this.tweens.add({ targets: clouds, x: -400, duration: 90_000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    layer(this, 'title-far', (ctx, w, h) => hill(ctx, w, h, '#1a1230', (x) => 134 + Math.sin(x / 27) * 7));

    const flash = this.add.rectangle(WIDE.x, 0, WIDE.w, VIEW.h, 0xbfc8ff, 0).setOrigin(0);
    const [hx, hy] = [142 * PIXEL, 66 * PIXEL];
    layer(this, 'title-house', (ctx) => mansion(ctx, '#0b0716', '#3c2a50'), 126, 90).setPosition(hx, hy);
    // Oito janelas acesas, uma por hóspede. De vez em quando, uma se apaga
    const lit = WINDOWS.filter((_, i) => ![3, 6, 9].includes(i)).map(([x, y]) => {
      const glowing = halo(this, hx + (x + 2.5) * PIXEL, hy + (y + 4) * PIXEL, 42, '#ff9a40', 0.3);
      const pane = this.add.rectangle(hx + x * PIXEL, hy + y * PIXEL, 5 * PIXEL, 8 * PIXEL, 0xffb560).setOrigin(0);
      this.tweens.add({ targets: pane, alpha: 0.8, duration: 700 + ((x * 37) % 800), yoyo: true, repeat: -1 });
      return [glowing, pane];
    });
    this.time.addEvent({
      delay: 5200, loop: true,
      callback: () => {
        const parts = Phaser.Utils.Array.GetRandom(lit);
        parts.forEach((part) => part.setVisible(false));
        this.time.delayedCall(2600, () => parts.forEach((part) => part.setVisible(true)));
      },
    });
    layer(this, 'title-near', (ctx, w, h) => {
      hill(ctx, w, h, '#0a0613', (x) => 149 + Math.sin(x / 34 + 2) * 4 * Math.min(1, Math.abs(x - 205) / 90));
      for (let y = 149; y < h; y++) rect(ctx, 202 - (y - 149) * 0.85, y, 9 + (y - 149) * 1.25, 1, y % 4 ? '#2a1a30' : '#38223a');
      for (const [x, tall] of [[128, 50], [140, 34], [262, 62]]) pine(ctx, x, 166, tall, '#07040d');
    });
    const trees = layer(this, 'title-trees', (ctx) => {
      for (const [x, tall] of [[8, 74], [30, 52], [256, 58], [282, 88]]) pine(ctx, x, PH + 4, tall, '#040208');
    }, PW + 24, PH).setPosition(-24, 0);
    this.tweens.add({ targets: trees, x: -44, duration: 14_000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    this.fallRain();
    // Sombra à esquerda, para o texto respirar
    const shade = this.add.graphics();
    shade.fillGradientStyle(0x05030b, 0x05030b, 0x05030b, 0x05030b, 0.78, 0, 0.78, 0).fillRect(60, 0, 460, VIEW.h).fillStyle(0x05030b, 0.78).fillRect(WIDE.x, 0, 60 - WIDE.x, VIEW.h);

    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    this.time.addEvent({
      delay: 11_000, loop: true, startAt: 7000,
      callback: () => {
        this.tweens.add({ targets: flash, fillAlpha: { from: calm ? 0.08 : 0.5, to: 0 }, duration: 620, ease: 'Expo.easeOut' });
        this.time.delayedCall(700, () => audio.thunder());
      },
    });
  }

  private fallRain(): void {
    const rain = this.add.graphics();
    const drops = Array.from({ length: 130 }, () => ({ x: WIDE.x + Math.random() * (WIDE.w + 100), y: Math.random() * VIEW.h, v: 9 + Math.random() * 7 }));
    this.time.addEvent({
      delay: 33, loop: true,
      callback: () => {
        rain.clear().fillStyle(0xa9b4dc, 0.2);
        for (const d of drops) {
          d.y += d.v * 1.6;
          d.x -= d.v * 0.35;
          if (d.y > VIEW.h) Object.assign(d, { y: -14, x: WIDE.x + Math.random() * (WIDE.w + 100) });
          rain.fillRect(Math.round(d.x / PIXEL) * PIXEL, Math.round(d.y / PIXEL) * PIXEL, PIXEL, d.v);
        }
      },
    });
  }

  // --- Páginas ---

  private turn(): void {
    this.page.removeAll(true);
    this.items = [];
    this.focus = 0;
    this.enter = () => this.items[this.focus]?.act();
    this.tweens.killTweensOf(this.page);
    this.page.setAlpha(0).setX(-14);
    this.tweens.add({ targets: this.page, alpha: 1, x: 0, duration: 260, ease: 'Cubic.easeOut' });
  }

  private put<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.page.add(object);
    return object;
  }

  private showMenu(): void {
    if (this.leaving) return;
    this.turn();
    const saved = lastRun();
    // Ler uma partida salva muda o jogo para o lugar dela
    useVenue('mansion');
    this.list(saved && loadArchive() > 0 ? 222 : 238, [
      ...(saved ? [{ text: 'Continuar', hint: `${titleOf(saved.run)}\n${whereLeft(saved.run)}. Salvo ${saved.savedAt ? ago(Date.now() - saved.savedAt) : 'antes'}.`, act: () => this.resume(saved.run) }] : []),
      { text: 'Campanha', hint: 'Três histórias de uma casa só.', act: () => this.showCampaigns() },
      { text: 'Caso avulso', hint: 'Na mansão ou no trem. Um mistério novo a cada partida.', act: () => this.showPlaces() },
      ...(loadArchive() > 0 ? [{ text: 'Arquivo', hint: `${loadArchive()} de ${ARCHIVE.length} documentos sobre os Velhart.`, act: () => this.showArchive(loadArchive() - 1) }] : []),
      { text: 'Opções', hint: 'Som e controles.', act: () => this.showOptions() },
    ]);
  }

  /** As duas campanhas, cada uma com o próprio progresso. */
  private showCampaigns(): void {
    if (this.leaving) return;
    this.turn();
    this.put(label(this, LEFT, 206, 'Campanha', { size: 15, color: UI.dim }));
    const open = epilogueOpen();
    this.list(252, [...Object.values(SAGAS).map((saga, i) => {
      const story = loadCampaign(saga.id);
      const where = !story?.exId ? saga.tagline : story.ending ? 'História concluída.' : `Capítulo ${story.chapter + 1} de ${saga.chapters.length}: ${saga.chapters[story.chapter].title}.`;
      const before = { midnights: 'journey', theater: 'midnights' }[saga.id as string] as SagaId | undefined;
      const name = before && SAGAS[before].title.replace(' de Velhart', '').replace(/^As /, 'as ').replace(/^O /, 'o ');
      const note = story?.exId || !before ? '' : hasFinished(before) ? `\nO que você fez n${name} muda esta história.` : `\nAcontece depois d${name}.`;
      return { text: `${['I', 'II', 'III'][i]}. ${saga.title.replace(' de Velhart', '')}`, hint: `${where}${note}`, act: () => this.openCampaign(saga.id) };
    }), ...(open ? [{ text: 'Epílogo', hint: 'Quem escreveu a primeira carta.', act: () => this.playEpilogue() }] : [])]);
    this.back();
  }

  private playEpilogue(): void {
    const past = loadPast();
    if (this.leaving || !epilogueOpen(past)) return;
    this.leaving = true;
    audio.startAmbient('memory');
    const film = epilogue(past).map(({ ex, pages }) => narration(pages, { ex, taken: [] }));
    playFilm(this, [titleCard('', EPILOGUE.title, EPILOGUE.epigraph), ...film, titleCard('', 'Fim', 'Entre Fiéis e Traidores')], () => fadeOutTo(this, 'BootScene'));
  }

  /** Menu em texto: a marca dourada segue o foco, e uma linha explica só o item em foco. */
  private list(top: number, items: Item[]): void {
    const step = 50;
    this.marker = this.put(this.add.rectangle(LEFT + 5, top, 9, 9, UI.brass).setAngle(45));
    this.items = items.map((item, i) => {
      const y = top + i * step;
      const zone = this.put(this.add.rectangle(LEFT - 14, y, 330, step - 4, 0xffffff, 0).setOrigin(0, 0.5).setInteractive({ useHandCursor: true }));
      const name = this.put(heading(this, LEFT + 24, y, item.text, 31, UI.text).setOrigin(0, 0.5));
      zone.on('pointerover', () => this.setFocus(i));
      zone.on('pointerdown', () => {
        if (this.volume.isVisible()) return;
        this.setFocus(i);
        audio.click();
        item.act();
      });
      return { ...item, name };
    });
    this.hint = this.put(label(this, LEFT, top + items.length * step + 14, '', { size: 16, color: '#c9b5ac', wrap: 344 }));
    this.setFocus(0, true);
  }

  private moveFocus(by: number): void {
    if (this.items.length > 0) this.setFocus((this.focus + by + this.items.length) % this.items.length);
  }

  private setFocus(index: number, silent = false): void {
    if (index === this.focus && !silent) return;
    this.focus = index;
    if (!silent) audio.hover();
    this.items.forEach(({ name }, i) => {
      name.setColor(i === index ? UI.gold : '#b8a8b4');
      this.tweens.add({ targets: name, x: LEFT + (i === index ? 28 : 22), duration: 140, ease: 'Quad.easeOut' });
    });
    this.tweens.add({ targets: this.marker, y: this.items[index].name.y, duration: silent ? 1 : 140, ease: 'Quad.easeOut' });
    this.hint.setText(this.items[index].hint);
  }

  private back(to: () => void = () => this.showMenu()): void {
    this.put(button(this, LEFT + 46, BACK_Y, 92, 32, 'Voltar', to, { size: 15 }).root);
  }

  /** Onde o caso se passa. Cada lugar tem gente e regras próprias. */
  private showPlaces(): void {
    if (this.leaving) return;
    this.turn();
    this.put(label(this, LEFT, 206, 'Caso avulso', { size: 15, color: UI.dim }));
    const go = (venue: VenueId) => () => {
      this.venue = venue;
      this.showCase();
    };
    this.list(252, [
      { text: 'A mansão', hint: 'Oito hóspedes entre doze, cinco crimes possíveis e uma propriedade inteira para revistar.', act: go('mansion') },
      { text: 'O trem noturno', hint: 'Oito passageiros novos e dezessete vagões em linha. Ninguém vai longe sem que alguém o veja passar.', act: go('train') },
    ]);
    this.back();
  }

  /** Papel, dificuldade e começar: só o que um caso avulso pede. */
  private showCase(): void {
    if (this.leaving) return;
    this.turn();
    const seed = this.requested();
    const pick = <T extends string>(y: number, name: string, options: Array<{ id: T; text: string }>, current: T, choose: (id: T) => void, about: string) => {
      this.put(label(this, LEFT, y, name, { size: 15, color: UI.dim }));
      const w = (344 - (options.length - 1) * 8) / options.length;
      options.forEach(({ id, text }, i) => {
        const option = button(this, LEFT + w / 2 + i * (w + 8), y + 42, w, 36, text, () => {
          choose(id);
          this.showCase();
          this.tweens.killTweensOf(this.page);
          this.page.setAlpha(1).setX(0);
        }, { size: 16, tone: id === current ? 'gold' : 'plain' });
        (option.root.list[0] as Phaser.GameObjects.Rectangle).setStrokeStyle(id === current ? 2 : 1, id === current ? 0xf0cd84 : UI.brass, id === current ? 1 : 0.4);
        this.put(option.root);
      });
      this.put(label(this, LEFT, y + 66, about, { size: 15, color: '#c9b5ac', wrap: 344, lineSpacing: 0 }));
    };
    const career = loadCareer(this.role);
    pick(206, 'Papel', ROLES.map(({ role, title }) => ({ id: role, text: title })), this.role, (role) => { this.role = role; },
      ROLES.find(({ role }) => role === this.role)!.text);
    if (career.played > 0) this.put(label(this, LEFT + 344, 206, `${career.won} de ${career.played} vencidas`, { size: 14, color: UI.dim }).setOrigin(1, 0));
    pick(314, 'Dificuldade', DIFFICULTIES.map((id) => ({ id, text: LEVELS[id].name })), this.difficulty, (id) => {
      this.difficulty = id;
      saveDifficulty(id);
    }, LEVELS[this.difficulty].text);

    const train = this.venue === 'train';
    const start = () => this.begin(train ? { venue: 'train' } : seed ? { seed, ...nextDocument() } : freshCase());
    this.put(button(this, LEFT + (train ? 172 : 106), 464, train ? 344 : 212, 46, train ? 'Embarcar' : seed ? `Jogar caso nº ${seed}` : 'Novo caso', start, { size: 20, tone: 'gold' }).root);
    if (!train) this.put(button(this, LEFT + 282, 464, 124, 46, 'Caso do Dia', () => this.begin({ seed: dailySeed(), daily: true, ...nextDocument() }), { size: 16 }).root);
    this.back(() => this.showPlaces());
    if (!train) this.put(label(this, LEFT + 344, 494, 'O do dia é igual para todos, no Normal.', { size: 13, color: UI.dim }).setOrigin(1, 0));
    this.enter = start;
  }

  /** Os documentos achados nos casos avulsos, um por vez. */
  private showArchive(index: number): void {
    if (this.leaving) return;
    this.turn();
    const found = loadArchive();
    const page = ARCHIVE[index];
    this.put(label(this, LEFT, 206, `Arquivo Velhart, ${index + 1} de ${ARCHIVE.length}`, { size: 15, color: UI.dim }));
    this.put(heading(this, LEFT, 228, page.title, 30));
    this.put(label(this, LEFT, 268, page.source, { size: 15, color: '#c9b5ac' }));
    this.put(label(this, LEFT, 300, page.text, { size: 18, wrap: 350, lineSpacing: 4 }));
    if (index > 0) this.put(button(this, LEFT + 80, 462, 160, 34, 'Anterior', () => this.showArchive(index - 1), { size: 15 }).root);
    if (index < found - 1) this.put(button(this, LEFT + 256, 462, 160, 34, 'Próximo', () => this.showArchive(index + 1), { size: 15 }).root);
    this.back();
  }

  private showOptions(): void {
    if (this.leaving) return;
    this.turn();
    this.put(label(this, LEFT, 206, 'Controles', { size: 15, color: UI.dim }));
    if (tv.paired) {
      this.put(label(this, LEFT, 236, 'O celular é o controle. Arraste para andar; empurre até a borda para correr. O que se lê e se escolhe na tela aparece nele.', { size: 18, wrap: 344 }));
    } else if (window.matchMedia?.('(pointer: coarse)').matches) {
      this.put(label(this, LEFT, 236, 'Arraste na tela para andar. Toque em pessoas, objetos e botões para agir.', { size: 18, wrap: 344 }));
    } else {
      CONTROLS.forEach(([name, keys], i) => {
        const y = 244 + i * 29;
        this.put(label(this, LEFT, y, name, { size: 17, color: '#d8ccd2' }).setOrigin(0, 0.5));
        this.keycaps(LEFT + 112, y, keys.split(' '));
      });
      this.put(label(this, LEFT + 246, 244, 'ou setas', { size: 15, color: UI.dim }).setOrigin(0, 0.5));
    }
    const wide = canFullscreen();
    const row: Array<[string, () => void]> = [['Som', () => this.volume.toggle()]];
    if (tv.offered) row.push(['Usar celular', () => tv.invite()]);
    if (wide) row.push(['Tela cheia [F]', () => toggleFullscreen()]);
    const w = (344 - (row.length - 1) * 8) / row.length;
    row.forEach(([text, act], i) => this.put(button(this, LEFT + w / 2 + i * (w + 8), 466, w, 40, text, act, { size: 15, tone: i === 0 ? 'gold' : 'plain' }).root));
    this.back();
  }

  /** Teclas desenhadas como teclas. */
  private keycaps(x: number, y: number, keys: string[]): void {
    for (const key of keys) {
      const text = label(this, 0, y - 1, key, { size: 15, fontStyle: 'bold', color: '#efe0c0' }).setOrigin(0.5);
      const w = Math.max(24, text.width + 16);
      this.put(this.add.rectangle(x, y + 2, w, 23, 0x0a0610).setOrigin(0, 0.5));
      this.put(this.add.rectangle(x, y - 1, w, 22, 0x2c1e36).setOrigin(0, 0.5).setStrokeStyle(1, UI.brass, 0.7));
      this.put(text.setX(x + w / 2));
      x += w + 5;
    }
  }

  // --- Saídas ---

  private openCampaign(saga: SagaId = 'midnights'): void {
    if (this.leaving) return;
    this.leaving = true;
    fadeOutTo(this, 'CampaignScene', { saga });
  }

  private begin(options: RunOptions): void {
    if (this.leaving) return;
    this.leaving = true;
    startNewRun(this.role, { rules: { difficulty: options.daily ? 'normal' : this.difficulty }, ...options });
    playFilm(this, openingFilm(getRun()), () => fadeOutTo(this, 'GameScene'));
  }

  /** Volta para o lugar exato. */
  private resume(run: RunState): void {
    if (this.leaving) return;
    this.leaving = true;
    resumeRun(run);
    fadeOutTo(this, sceneOf(run));
  }
}
