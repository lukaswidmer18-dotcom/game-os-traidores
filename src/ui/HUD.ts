import { pin, sideMargin } from '../design/screen';
import Phaser from 'phaser';
import { onTrain } from '../data/venue';
import { DOOR_SIZE, OUTDOORS, ROOMS, WORLD_WIDTH } from '../data/world';
import { onMap, passages } from './floorPlan';
import { UI, VIEW, WIDE } from '../design/constants';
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

  constructor(private readonly scene: Phaser.Scene, openBook: () => void, openMap: () => void, openMenu: () => void) {
    const bar = scene.add.graphics().setDepth(9);
    bar.fillStyle(UI.panel, 0.94).fillRect(WIDE.x, 0, WIDE.w, BAR_H);
    bar.fillStyle(UI.brass, 0.8).fillRect(WIDE.x, BAR_H - 1, WIDE.w, 1);

    this.dayText = heading(scene, 14, 4, '', 21).setDepth(10);
    this.clueText = label(scene, 92, 8, '', { size: 15 }).setDepth(10);
    this.threatText = label(scene, 176, 8, '', { size: 15 }).setDepth(10);
    button(scene, 398, 17, 86, 24, 'Livro [J]', openBook, { size: 14 }).root.setDepth(10);
    button(scene, 490, 17, 86, 24, 'Mapa [Q]', openMap, { size: 14 }).root.setDepth(10);
    button(scene, 576, 17, 74, 24, 'Menu', openMenu, { size: 14 }).root.setDepth(10);
    const actions = label(scene, VIEW.w - 128, 8, 'Ações', { size: 15, color: UI.dim }).setOrigin(1, 0).setDepth(10);
    this.pips = scene.add.graphics().setDepth(10);

    this.hint = label(scene, VIEW.w / 2, BAR_H + 10, '', {
      size: 17, color: UI.gold, fontStyle: 'bold', stroke: '#000000', strokeThickness: 4,
    }).setOrigin(0.5, 0).setDepth(10);
    this.goal = label(scene, 14, VIEW.h - 14, '', {
      size: 15, wrap: 270, stroke: '#0a0610', strokeThickness: 4,
    }).setOrigin(0, 1).setDepth(8);

    this.room = heading(scene, VIEW.w - 12, MAP.y - 6 + (onTrain() ? MAP.h - 28 : 0), '', 19).setOrigin(1, 1).setDepth(8).setStroke('#0a0610', 5);
    this.rooms = scene.add.graphics({ x: MAP.x, y: MAP.y }).setDepth(8);
    this.dots = scene.add.graphics({ x: MAP.x, y: MAP.y }).setDepth(8);
    const touch = scene.add.rectangle(MAP.x, MAP.y, MAP.w, MAP.h, 0xffffff, 0).setOrigin(0).setDepth(8).setInteractive({ useHandCursor: true }).on('pointerdown', openMap);
    pin(scene, -1, this.dayText, this.clueText, this.threatText, this.goal);
    pin(scene, 1, actions, this.pips, this.room, this.rooms, this.dots, touch);
  }

  setDay(day: number): void {
    this.dayText.setText(`Dia ${day}`);
  }

  setClueCount(count: number): void {
    this.clueText.setText(count === 1 ? '1 pista' : `${count} pistas`);
  }

  /** As mesmas palavras da tela, para o celular. */
  words(): { act: string; room: string; goal: string } {
    return { act: this.hint.text, room: this.room.text, goal: this.goal.text };
  }

  setHint(text: string): void {
    this.hint.setText(text);
  }

  /** Nome do cômodo sobre o mapa; desliza ao trocar. */
  setRoom(name: string): void {
    if (this.room.text === name) return;
    this.room.setText(name);
    this.scene.tweens.killTweensOf(this.room);
    this.scene.tweens.add({ targets: this.room, x: { from: VIEW.w + sideMargin() + 40, to: VIEW.w + sideMargin() - 12 }, alpha: { from: 0, to: 1 }, duration: 380, ease: 'Cubic.easeOut' });
  }

  /** Some enquanto há uma caixa aberta por cima. */
  showGoal(on: boolean): void {
    this.goal.setVisible(on);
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

  /** Do mundo para a miniatura. O trem é fino demais: a altura dos vagões vai exagerada. */
  private at(x: number, y: number): { x: number; y: number } {
    if (!onTrain()) return { x: x * MAP.scale - 2, y: y * MAP.scale - 4 };
    const [first] = ROOMS;
    return { x: 3 + ((x - first.x) * (MAP.w - 6)) / (WORLD_WIDTH - first.x * 2), y: MAP.h - 24 + ((y - first.y) * 20) / first.h };
  }

  /** Porão e Cripta só entram no mapa depois de abertos. */
  drawRooms(openedDoors: ReadonlySet<string>, crimeRoom: string, visited: ReadonlySet<string>): void {
    const g = this.rooms.clear();
    const s = onTrain() ? (MAP.w - 6) / (WORLD_WIDTH - ROOMS[0].x * 2) : MAP.scale;
    const sy = onTrain() ? 20 / ROOMS[0].h : s;
    const top = onTrain() ? MAP.h - 28 : 0;
    // Miniatura da mesma planta: papel, paredes e vãos
    g.fillStyle(0x2a1a14, 0.9).fillRect(-1, top - 1, MAP.w + 2, MAP.h - top + 2);
    g.fillStyle(0xcdb98f, 0.95).fillRect(0, top, MAP.w, MAP.h - top);
    const shown = ROOMS.filter((room) => onMap(room, openedDoors));
    for (const room of shown) {
      const known = visited.has(room.id);
      const color = !known ? 0xb39d76 : room.id === crimeRoom ? 0xb5574a : room.id === 'lake' ? 0x8fa8a4 : OUTDOORS.has(room.id) ? 0xa8b07c : 0xeadbb4;
      g.fillStyle(color, 1).fillRect(this.at(room.x, 0).x, this.at(0, room.y).y, room.w * s, room.h * sy);
    }
    for (const room of shown) {
      const known = visited.has(room.id);
      g.lineStyle(known ? 1.4 : 0.7, known ? 0x33201a : 0x8a7257, known ? 1 : 0.7).strokeRect(this.at(room.x, 0).x, this.at(0, room.y).y, room.w * s, room.h * sy);
    }
    const gap = DOOR_SIZE * sy * 1.2;
    g.fillStyle(0xeadbb4, 1);
    for (const { x, y, side } of passages({ visited, opened: openedDoors })) {
      const upright = side === 'left' || side === 'right';
      const p = this.at(x, y);
      g.fillRect(p.x - (upright ? 1 : gap / 2), p.y - (upright ? gap / 2 : 1), upright ? 2 : gap, upright ? gap : 2);
    }
  }

  drawDots(player: { x: number; y: number }, others: MapDot[]): void {
    this.dots.clear();
    for (const dot of others) {
      const p = this.at(dot.x, dot.y);
      this.dots.fillStyle(0x33201a, 1).fillCircle(p.x, p.y, 2.6).fillStyle(dot.color, 1).fillCircle(p.x, p.y, 1.8);
    }
    const me = this.at(player.x, player.y);
    this.dots.fillStyle(0x33201a, 1).fillCircle(me.x, me.y, 3.6).fillStyle(0xd8302a, 1).fillCircle(me.x, me.y, 2.6);
  }
}
