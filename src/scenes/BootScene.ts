import Phaser from 'phaser';
import { charKey, ensureCharacterArt } from '../assets/characterArt';
import { ensurePortraits } from '../assets/portraits';
import { ensureRuntimeTextures } from '../assets/runtimeTextures';
import { dailySeed } from '../core/rng';
import { NPC_DATA } from '../data/npcs';
import { UI, VIEW } from '../design/constants';
import { fadeOutTo } from '../design/effects';
import { audio } from '../systems/AudioSystem';
import { playFilm } from './CinematicScene';
import { openingFilm } from '../cinematics/films';
import { PlayerRole, resumeRun, RunOptions, startNewRun } from '../systems/RunState';
import { CAMPAIGN_TITLE, CHAPTERS } from '../data/campaign';
import { SoundPanel } from '../ui/SoundPanel';
import { DIFFICULTIES, Difficulty, LEVELS } from '../systems/rules';
import { loadCampaign, loadCareer, loadDifficulty, loadRun, saveDifficulty } from '../systems/SaveSystem';
import { LivePortrait } from '../ui/LivePortrait';
import { button, heading, label, panel, useLogicalView, vignette } from '../ui/kit';

const CX = VIEW.w / 2;
const ROLES: Array<{ role: PlayerRole; title: string; text: string }> = [
  { role: 'investigator', title: 'Investigador', text: 'Cruze álibis, ache a mentira e convença a mesa.' },
  { role: 'traitor', title: 'Traidor', text: 'Mate, invente um álibi e deixe outro levar a culpa.' },
];

export class BootScene extends Phaser.Scene {
  private role: PlayerRole = 'investigator';
  private leaving = false;
  private difficulty: Difficulty = 'normal';

  constructor() {
    super({ key: 'BootScene' });
  }

  create(): void {
    this.leaving = false;
    this.difficulty = loadDifficulty();
    ensureRuntimeTextures(this);
    ensurePortraits(this);
    ensureCharacterArt(this);
    useLogicalView(this.cameras.main);
    audio.startAmbient('title');

    this.drawStorm();
    this.drawTitle();
    this.drawSuspects();
    this.drawRoles();
    this.drawButtons();
  }

  private drawStorm(): void {
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x0a0714, 0x0a0714, 0x3a1a30, 0x3a1a30, 1).fillRect(0, 0, VIEW.w, VIEW.h);
    const flash = this.add.rectangle(0, 0, VIEW.w, VIEW.h, 0xbfc8ff, 0).setOrigin(0);

    const m = this.add.graphics();
    m.fillStyle(0x0b0612, 1);
    m.fillRect(0, 512, VIEW.w, 48).fillRect(60, 372, 680, 150).fillRect(96, 316, 130, 70).fillRect(574, 316, 130, 70).fillRect(330, 290, 140, 90);
    m.fillTriangle(84, 318, 238, 318, 161, 244).fillTriangle(562, 318, 716, 318, 639, 244).fillTriangle(314, 292, 486, 292, 400, 206);
    for (let i = 0; i < 9; i++) {
      const x = 100 + i * 75;
      const pane = this.add.rectangle(x, 486, 16, 26, 0xffb560, 0.9);
      this.tweens.add({ targets: pane, alpha: 0.45, duration: 800 + ((i * 377) % 900), yoyo: true, repeat: -1 });
    }

    const rain = this.add.graphics();
    const drops = Array.from({ length: 90 }, () => ({ x: Math.random() * 860, y: Math.random() * VIEW.h, v: 7 + Math.random() * 6 }));
    this.time.addEvent({
      delay: 33, loop: true,
      callback: () => {
        rain.clear().lineStyle(1, 0xa9b4dc, 0.2);
        for (const d of drops) {
          d.y += d.v * 1.6;
          d.x -= d.v * 0.3;
          if (d.y > VIEW.h) Object.assign(d, { y: -12, x: Math.random() * 860 });
          rain.lineBetween(d.x, d.y, d.x - d.v * 0.3, d.y + d.v * 1.5);
        }
      },
    });
    this.time.addEvent({
      delay: 9000, loop: true, startAt: 6500,
      callback: () => {
        this.tweens.add({ targets: flash, fillAlpha: { from: 0.45, to: 0 }, duration: 520, ease: 'Expo.easeOut' });
        this.time.delayedCall(700, () => audio.thunder());
      },
    });
    vignette(this);
  }

  private drawTitle(): void {
    heading(this, CX, 20, 'Entre Fiéis e', 28, UI.text).setOrigin(0.5, 0);
    const title = heading(this, CX, 40, 'Traidores', 84).setOrigin(0.5, 0);
    title.setTint(0xffe7ac, 0xffe7ac, 0xb9702f, 0xb9702f).setAlpha(0);
    this.tweens.add({ targets: title, alpha: 1, duration: 900, ease: 'Sine.easeOut' });
    label(this, CX, 148, 'Oito hóspedes. Dois mentem para matar. Um mente por vergonha.', { size: 19, color: '#e0d2cc' }).setOrigin(0.5, 0);
  }

  private drawSuspects(): void {
    NPC_DATA.forEach((npc, i) => {
      const x = CX + (i - 3.5) * 84;
      const frame = this.add.rectangle(x, 224, 62, 76, 0x0f0914).setStrokeStyle(2, UI.brass, 0.85);
      const face = new LivePortrait(this, x, 224, npc.id, 2.5);
      frame.setInteractive();
      frame.on('pointerover', () => face.setMood('nervous'));
      frame.on('pointerout', () => face.setMood('neutral'));
      this.tweens.add({ targets: [frame, face], y: { from: 260, to: 224 }, alpha: { from: 0, to: 1 }, delay: 350 + i * 70, duration: 420, ease: 'Back.easeOut' });
      label(this, x, 264, npc.name, { size: 15, stroke: '#0a0510', strokeThickness: 3 }).setOrigin(0.5, 0);
    });
  }

  private drawRoles(): void {
    const frames: Phaser.GameObjects.Rectangle[] = [];
    const refresh = () => frames.forEach((frame, i) => {
      const on = ROLES[i].role === this.role;
      frame.setStrokeStyle(on ? 3 : 1, on ? 0xf0cd84 : UI.brass, on ? 1 : 0.5).setFillStyle(on ? 0x3c1c30 : UI.panel, 0.96);
    });
    ROLES.forEach((option, i) => {
      const x = CX + (i === 0 ? -164 : 164);
      const career = loadCareer(option.role);
      const frame = this.add.rectangle(x, 346, 312, 92, UI.panel).setInteractive({ useHandCursor: true });
      frame.on('pointerdown', () => {
        this.role = option.role;
        audio.click();
        refresh();
      });
      frames.push(frame);
      this.add.image(x - 126, 346, charKey(i === 0 ? 'player' : 'cassia', 'down', 0)).setScale(2.4);
      heading(this, x - 92, 304, option.title, 25);
      label(this, x - 92, 336, option.text, { size: 15, wrap: 236, lineSpacing: 0 });
      if (career.played > 0) label(this, x + 146, 311, `${career.won}/${career.played}`, { size: 14, color: UI.dim }).setOrigin(1, 0);
    });
    refresh();
  }

  private drawButtons(): void {
    const go = (start: () => void, film = false) => {
      if (this.leaving) return;
      this.leaving = true;
      start();
      film ? playFilm(this, openingFilm(), () => fadeOutTo(this, 'GameScene')) : fadeOutTo(this, 'GameScene');
    };
    const begin = (options?: RunOptions) => go(() => startNewRun(this.role, { rules: { difficulty: options?.daily ? 'normal' : this.difficulty }, ...options }), true);
    const requested = Number(new URLSearchParams(window.location.search).get('caso')) || undefined;

    const last = loadRun();
    const saved = last?.chapter === null ? last : null;
    const main = requested ? `Jogar caso nº ${requested}` : 'Novo caso';
    button(this, saved ? 250 : 300, 426, saved ? 180 : 230, 46, main, () => begin({ seed: requested }), { size: 20, tone: 'gold' });
    button(this, saved ? 440 : 530, 426, 176, 46, 'Caso do Dia', () => begin({ seed: dailySeed(), daily: true }), { size: 18 });
    if (saved) button(this, 630, 426, 180, 46, `Continuar, dia ${saved.day}`, () => go(() => resumeRun(saved)), { size: 18 });

    const story = loadCampaign();
    const status = !story || !story.exId ? 'nova história em seis noites' : story.ending ? 'concluída' : `capítulo ${story.chapter + 1} de ${CHAPTERS.length}`;
    button(this, CX, 486, 460, 44, `Campanha: ${CAMPAIGN_TITLE}, ${status}`, () => {
      if (this.leaving) return;
      this.leaving = true;
      fadeOutTo(this, 'CampaignScene');
    }, { size: 16, tone: 'gold' });
    const note = label(this, 18, 48, LEVELS[this.difficulty].text, { size: 13, color: UI.dim, wrap: 190, lineSpacing: -1 });
    const level = button(this, 100, 30, 164, 28, '', () => {
      this.difficulty = DIFFICULTIES[(DIFFICULTIES.indexOf(this.difficulty) + 1) % DIFFICULTIES.length];
      saveDifficulty(this.difficulty);
      show();
    }, { size: 15 });
    const show = () => {
      (level.root.list[1] as Phaser.GameObjects.Text).setText(`Dificuldade: ${LEVELS[this.difficulty].name}`);
      note.setText(LEVELS[this.difficulty].text);
    };
    show();
    const sound = new SoundPanel(this);
    button(this, VIEW.w - 50, 30, 64, 28, 'Som', () => sound.toggle(), { size: 15 });

    panel(this, 60, 522, 680, 30, 0.85);
    label(this, CX, 537, 'Andar: setas ou WASD    Correr: Shift    Agir: E    Livro: J    Som: M    No celular: arraste e toque', { size: 14, color: UI.dim }).setOrigin(0.5);
    this.input.keyboard!.once('keydown-ENTER', () => begin({ seed: requested }));
  }
}
