import Phaser from 'phaser';
import { ROOMS } from '../data/world';
import { onMap } from './MapPanel';
import { UI, VIEW } from '../design/constants';
import { button, heading, label } from './kit';

const BAR_H = 34;
const MAP = { x: VIEW.w - 160, y: VIEW.h - 98, scale: 0.088, w: 154, h: 92 };

interface MapDot {
  x: number;
  y: number;
  color: number;
}

/** Barra de status, objetivo atual e minimapa. */
export class HUD {
  private readonly dayText: Phaser.GameObjects.Text;
  private readonly clueText: Phaser.GameObjects.Text;
  private readonly threatText: Phaser.GameObjects.Text;
  private readonly hint: Phaser.GameObjects.Text;
  private readonly goal: Phaser.GameObjects.Text;
  private readonly room: Phaser.GameObjects.Text;
  private readonly pips: Phaser.GameObjects.Graphics;
  private readonly rooms: Phaser.GameObjects.Graphics;
  private readonly dots: Phaser.GameObjects.Graphics;

  constructor(private readonly scene: Phaser.Scene, openBook: () => void, openMap: () => void, openSound: () => void) {
    const bar = scene.add.graphics().setDepth(9);
    bar.fillStyle(UI.panel, 0.94).fillRect(0, 0, VIEW.w, BAR_H);
    bar.fillStyle(UI.brass, 0.8).fillRect(0, BAR_H - 1, VIEW.w, 1);

    this.dayText = heading(scene, 14, 4, '', 21).setDepth(10);
    this.clueText = label(scene, 92, 8, '', { size: 15 }).setDepth(10);
    this.threatText = label(scene, 176, 8, '', { size: 15 }).setDepth(10);
    button(scene, 398, 17, 86, 24, 'Livro [J]', openBook, { size: 14 }).root.setDepth(10);
    button(scene, 490, 17, 86, 24, 'Mapa [Q]', openMap, { size: 14 }).root.setDepth(10);
    button(scene, 566, 17, 54, 24, 'Som', openSound, { size: 14 }).root.setDepth(10);
    label(scene, VIEW.w - 128, 8, 'Ações', { size: 15, color: UI.dim }).setOrigin(1, 0).setDepth(10);
    this.pips = scene.add.graphics().setDepth(10);

    this.hint = label(scene, VIEW.w / 2, BAR_H + 10, '', {
      size: 17, color: UI.gold, fontStyle: 'bold', stroke: '#000000', strokeThickness: 4,
    }).setOrigin(0.5, 0).setDepth(10);
    this.goal = label(scene, 14, VIEW.h - 14, '', {
      size: 15, wrap: 270, stroke: '#0a0610', strokeThickness: 4,
    }).setOrigin(0, 1).setDepth(8);

    this.room = heading(scene, VIEW.w - 12, MAP.y - 6, '', 19).setOrigin(1, 1).setDepth(8).setStroke('#0a0610', 5);
    this.rooms = scene.add.graphics({ x: MAP.x, y: MAP.y }).setDepth(8);
    this.dots = scene.add.graphics({ x: MAP.x, y: MAP.y }).setDepth(8);
    scene.add.rectangle(MAP.x, MAP.y, MAP.w, MAP.h, 0xffffff, 0).setOrigin(0).setDepth(8).setInteractive({ useHandCursor: true }).on('pointerdown', openMap);
  }

  setDay(day: number): void {
    this.dayText.setText(`Dia ${day}`);
  }

  setClueCount(count: number): void {
    this.clueText.setText(count === 1 ? '1 pista' : `${count} pistas`);
  }

  setHint(text: string): void {
    this.hint.setText(text);
  }

  /** Nome do cômodo sobre o mapa; desliza ao trocar. */
  setRoom(name: string): void {
    if (this.room.text === name) return;
    this.room.setText(name);
    this.scene.tweens.killTweensOf(this.room);
    this.scene.tweens.add({ targets: this.room, x: { from: VIEW.w + 40, to: VIEW.w - 12 }, alpha: { from: 0, to: 1 }, duration: 380, ease: 'Cubic.easeOut' });
  }

  setGoal(text: string): void {
    this.goal.setText(text);
  }

  setThreat(threat: number, traitor: boolean): void {
    const level = threat >= 45 ? 2 : threat >= 20 ? 1 : 0;
    const name = ['baixo', 'médio', 'alto'][level];
    this.threatText.setText(traitor ? `Suspeita sobre você: ${name.replace('o', 'a')}` : `Risco à noite: ${name}`);
    this.threatText.setColor([UI.good, UI.gold, UI.danger][level]);
  }

  setActions(left: number, max: number): void {
    this.pips.clear();
    for (let i = 0; i < max; i++) {
      const x = VIEW.w - 112 + i * 14;
      this.pips.fillStyle(i < left ? (left <= 2 ? UI.blood : 0xf0cd84) : 0x3d2c42, 1).fillRect(x, 12, 9, 9);
    }
  }

  /** Porão e Cripta só entram no mapa depois de abertos. */
  drawRooms(openedDoors: ReadonlySet<string>, crimeRoom: string, visited: ReadonlySet<string>): void {
    const g = this.rooms.clear();
    g.fillStyle(UI.panel, 0.78).fillRect(0, 0, MAP.w, MAP.h);
    for (const room of ROOMS) {
      if (!onMap(room, openedDoors)) continue;
      const s = MAP.scale;
      g.fillStyle(room.id === crimeRoom ? 0x7a2c30 : visited.has(room.id) ? 0x4e3b58 : 0x261c30, 1);
      g.fillRect(room.x * s - 1, room.y * s - 3, room.w * s - 1, room.h * s - 1);
    }
  }

  drawDots(player: { x: number; y: number }, others: MapDot[]): void {
    const s = MAP.scale;
    this.dots.clear();
    for (const dot of others) this.dots.fillStyle(dot.color, 1).fillRect(dot.x * s - 2.5, dot.y * s - 4.5, 3, 3);
    this.dots.fillStyle(0xffffff, 1).fillRect(player.x * s - 3, player.y * s - 5, 4, 4);
  }
}
