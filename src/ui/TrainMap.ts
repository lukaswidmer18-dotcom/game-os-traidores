import { say } from '../remote/names';
import Phaser from 'phaser';
import { charKey } from '../assets/characterArt';
import { portraitKey } from '../assets/portraits';
import { joinNames, nameOf } from '../data/npcs';
import { roomShort } from '../data/rooms';
import { lineOf, TABLE_CAR } from '../data/train/line';
import { Room, ROOMS } from '../data/world';
import { FONT, VIEW, WIDE } from '../design/constants';
import { audio } from '../systems/AudioSystem';
import { Passage, tally, tallyText } from '../systems/Line';
import type { RunState } from '../systems/RunState';
import { drawPaper, drawPlan, onMap, PLAN_COLORS } from './floorPlan';
import { button, label } from './kit';
import type { MapCallbacks } from './MapPanel';

const DETAIL = 2;
const SHEET = 'planta-trem';
const S = 752 / 1920;
const LEFT = 24;
/** A linha não cabe inteira na folha: dobra logo depois do restaurante. */
const ROWS = [{ y: 62 }, { y: 270 }];

interface Spot { x: number; y: number; w: number; h: number; row: 0 | 1 }

/** O trem na folha: em cima, quem está onde agora; embaixo de cada vagão, a noite como foi contada. */
export class TrainMap {
  private root: Phaser.GameObjects.Container | null = null;
  private words: Phaser.GameObjects.Text | null = null;

  constructor(private readonly scene: Phaser.Scene, private readonly run: RunState, private readonly callbacks: MapCallbacks, private readonly claimUI: (objs: Phaser.GameObjects.GameObject[]) => void) {}

  isVisible(): boolean {
    return this.root !== null;
  }

  toggle(): void {
    if (this.root) this.close();
    else this.open();
  }

  close(): void {
    if (!this.root) return;
    this.root.each((child: Phaser.GameObjects.GameObject) => this.scene.tweens.killTweensOf(child));
    this.root.destroy(true);
    this.root = this.words = null;
  }

  private at(room: Room): Spot {
    const row = lineOf(room.id) > lineOf(TABLE_CAR) ? 1 : 0;
    const first = row === 0 ? ROOMS[0] : ROOMS[lineOf(TABLE_CAR) + 1];
    return { x: LEFT + (room.x - first.x) * S, y: ROWS[row].y, w: room.w * S, h: room.h * S, row };
  }

  private sheet(): void {
    const { scene, run } = this;
    const [w, h] = [VIEW.w * DETAIL, VIEW.h * DETAIL];
    const texture = scene.textures.exists(SHEET) ? scene.textures.get(SHEET) as Phaser.Textures.CanvasTexture : scene.textures.createCanvas(SHEET, w, h)!;
    const ctx = texture.getContext();
    ctx.save();
    drawPaper(ctx, w, h);
    ctx.strokeStyle = PLAN_COLORS.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.scale(DETAIL, DETAIL);
    const state = { visited: run.visited, opened: run.openedDoors, crimeRoom: run.lastNight.crimeRoom, graves: 0 };
    ROWS.forEach(({ y }, row) => {
      const cars = ROOMS.filter((r) => this.at(r).row === row);
      const last = this.at(cars[cars.length - 1]);
      // Trilhos por baixo
      ctx.strokeStyle = PLAN_COLORS.pencil;
      ctx.lineWidth = 1;
      for (const dy of [cars[0].h * S + 5, cars[0].h * S + 9]) {
        ctx.beginPath();
        ctx.moveTo(14, y + dy);
        ctx.lineTo(786, y + dy);
        ctx.stroke();
      }
      for (let x = 18; x < 784; x += 9) ctx.fillRect(x, y + cars[0].h * S + 4, 3, 7);
      ctx.save();
      ctx.beginPath();
      ctx.rect(LEFT - 4, y - 6, last.x + last.w - LEFT + 8, cars[0].h * S + 11);
      ctx.clip();
      ctx.translate(LEFT - cars[0].x * S, y - cars[0].y * S);
      ctx.scale(S, S);
      drawPlan(ctx, state);
      ctx.restore();
    });
    ctx.restore();
    texture.refresh();
  }

  private open(): void {
    const { scene, run } = this;
    audio.page();
    this.sheet();
    const { ink, pencil, red, paper } = PLAN_COLORS;
    const parts: Phaser.GameObjects.GameObject[] = [];
    const put = <T extends Phaser.GameObjects.GameObject>(object: T): T => {
      parts.push(object);
      return object;
    };
    const written = (x: number, y: number, text: string, size: number, color: string) =>
      put(label(scene, x, y, text, { size, color, fontFamily: FONT.title, stroke: paper, strokeThickness: 6, align: 'center' }));
    put(scene.add.rectangle(WIDE.x, 0, WIDE.w, VIEW.h, 0x0b0712, 0.94).setOrigin(0).setInteractive().on('pointerdown', () => this.close()));
    put(scene.add.image(0, 0, SHEET).setOrigin(0).setScale(1 / DETAIL).setInteractive());
    const title = written(24, 12, 'Noturno de Velhart', 30, ink);
    written(title.x + title.width + 12, 25, 'Da cauda à locomotiva', 16, pencil);
    put(button(scene, VIEW.w - 70, 34, 92, 28, 'Q  Fechar', () => this.close(), { size: 14 }).root);

    const here = this.callbacks.here();
    const { night, crimeRoom, victimId } = run.lastNight;
    const whispers = this.callbacks.whispering();
    const crowd = new Map<string, string[]>();
    for (const { id, roomId } of this.callbacks.people()) crowd.set(roomId, [...(crowd.get(roomId) ?? []), id]);
    const told = new Map<string, string[]>();
    for (const claim of run.notebook.claims.filter((c) => c.night === night)) told.set(claim.room, [...(told.get(claim.room) ?? []), claim.npcId]);
    if (victimId) told.set(crimeRoom, [...(told.get(crimeRoom) ?? []), victimId]);
    const counts = run.notebook.passages.filter((p) => p.night === night);

    const faces = (ids: string[], x: number, y: number, w: number, size: number, tint?: (id: string) => number | null) => {
      const gap = Math.min(25 * size, (w - 26 * size) / Math.max(1, ids.length - 1));
      ids.forEach((id, i) => {
        const px = x + (i - (ids.length - 1) / 2) * gap;
        const waiting = this.callbacks.waiting() === id && !tint;
        put(scene.add.rectangle(px, y, 24 * size, 29 * size, 0x2a1a22).setStrokeStyle(waiting ? 3 : 1.5, waiting ? 0xc43a2a : 0x33201a, 1));
        const face = put(scene.add.image(px, y, portraitKey(id)).setScale(0.45 * size));
        const shade = tint?.(id);
        if (shade) face.setTint(shade);
        if (!tint && whispers.includes(id)) put(label(scene, px, y - 17, '...', { size: 13, color: '#1a1020', backgroundColor: '#efe0c0', fontStyle: 'bold', padding: { x: 4, y: 0 } }).setOrigin(0.5, 1));
      });
    };

    // Embaixo do restaurante e da locomotiva ninguém passa a noite: ali cabe o rótulo
    for (const id of [TABLE_CAR, 'engine']) {
      const spot = this.at(ROOMS.find((r) => r.id === id)!);
      written(spot.x + spot.w / 2, spot.y + spot.h + 16, `${night === 0 ? 'Na véspera,' : `Na noite ${night},`}\npelo que\ndisseram`, 15, pencil).setOrigin(0.5, 0);
    }
    for (const room of ROOMS) {
      if (!onMap(room, run.openedDoors)) continue;
      const { x, y, w, h } = this.at(room);
      const known = run.visited.has(room.id);
      const me = room.id === here;
      if (me) {
        const glow = put(scene.add.rectangle(x + 4, y + 4, w - 8, h - 8).setOrigin(0).setStrokeStyle(2.5, 0xb8791c, 1));
        scene.tweens.add({ targets: glow, alpha: 0.35, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
      if (known) {
        const touch = put(scene.add.rectangle(x + 2, y + 2, w - 4, h - 4, 0xd08a24, 0).setOrigin(0).setInteractive({ useHandCursor: !me }));
        say(touch, () => roomShort(room.id), () => [me ? 'você está aqui' : '', (crowd.get(room.id) ?? []).map(nameOf).join(', ')].filter(Boolean).join('. '));
        touch.on('pointerover', () => {
          if (!me) touch.setFillStyle(0xd08a24, 0.3);
          audio.hover();
        });
        touch.on('pointerout', () => touch.setFillStyle(0xd08a24, 0));
        touch.on('pointerdown', () => {
          this.close();
          if (!me) this.callbacks.travel(room.id);
        });
      }
      const name = written(x + w / 2, y + 4, known ? roomShort(room.id) : '?', 15, room.id === crimeRoom ? red : known ? ink : pencil).setOrigin(0.5, 0);
      if (name.width > w - 6) name.setScale((w - 6) / name.width);
      faces(crowd.get(room.id) ?? [], x + w / 2, y + 46, w, 0.95);
      if (me) {
        const pawn = put(scene.add.image(x + (crowd.has(room.id) ? 9 : w / 2), y + h - 4, charKey('player', 'down', 0)).setOrigin(0.5, 1).setScale(0.8));
        scene.tweens.add({ targets: pawn, y: '-=3', duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }

      // Embaixo: a noite. Quem diz ter ficado aqui, e quantos viu passar
      const said = told.get(room.id) ?? [];
      const low = y + h + 52;
      if (said.length > 0) {
        put(scene.add.rectangle(x + w / 2, y + h + 13, 1.5, 20, 0x745d45, 0.7).setOrigin(0.5, 0));
        faces(said, x + w / 2, low, w, 0.95, (id) => (id === victimId ? 0x7c86a8 : 0));
      }
      const watchers = counts.filter((p) => p.room === room.id);
      [...new Set(watchers.map((p) => p.count))].forEach((count, i) => this.token(put, watchers.filter((p) => p.count === count), x + w / 2, low + 28 + i * 22));
    }

    const guest = this.callbacks.waiting();
    this.words = put(label(scene, 26, 482, '', { size: 16, color: ink, fontStyle: 'bold', wrap: 740 }));
    const off = counts.find((p) => ['over', 'short'].includes(tally(run, p).state));
    this.tell(guest ? this.callbacks.waitingText(nameOf(guest)) : off ? `${nameOf(off.by)}: ${tallyText(run, off)}`
      : counts.length > 0 ? 'Cada seta é alguém que contou quem passou depois do jantar. Toque nela para fazer a conta.' : 'Pergunte onde cada um estava. Quem ficou no meio do caminho também conta quem viu passar.', guest || off ? red : ink);
    put(label(scene, 26, 526, 'Toque num vagão conhecido para ir até lá.', { size: 15, color: ink }));
    put(scene.add.rectangle(VIEW.w - 128, 535, 14, 11, 0xa02222, 0.45).setStrokeStyle(1.5, 0x33201a));
    put(label(scene, VIEW.w - 115, 526, 'Cena do crime', { size: 14, color: ink }));

    this.root = scene.add.container(0, 0, parts).setDepth(26).setAlpha(0);
    scene.tweens.add({ targets: this.root, alpha: 1, duration: 160 });
    this.claimUI([this.root]);
  }

  /** Quem contou o mesmo, no mesmo vagão, divide a seta. O número: verde se fecha, vermelha se não, cinza se falta ouvir alguém. */
  private token(put: <T extends Phaser.GameObjects.GameObject>(o: T) => T, all: Passage[], x: number, y: number): void {
    const { scene, run } = this;
    const [p] = all;
    const { state } = tally(run, p);
    const color = { fits: 0x3f6b3a, over: 0xa02222, short: 0xa02222, open: 0x745d45 }[state];
    const box = put(scene.add.rectangle(x, y, 46, 19, 0xf0e2bd).setStrokeStyle(2, color).setInteractive({ useHandCursor: true }));
    put(label(scene, x, y, p.way > 0 ? `${p.count} →` : `← ${p.count}`, { size: 16, color: `#${color.toString(16).padStart(6, '0')}`, fontStyle: 'bold' }).setOrigin(0.5));
    const show = () => this.tell(`${joinNames(all.map((q) => q.by))}: ${tallyText(run, p)}`, state === 'over' || state === 'short' ? PLAN_COLORS.red : PLAN_COLORS.ink);
    box.on('pointerover', show);
    box.on('pointerdown', () => {
      audio.click();
      show();
    });
  }

  private tell(text: string, color: string): void {
    this.words?.setText(text).setColor(color);
  }
}
