import { say } from '../remote/names';
import Phaser from 'phaser';
import { charKey } from '../assets/characterArt';
import { portraitKey } from '../assets/portraits';
import { nameOf } from '../data/npcs';
import { roomShort } from '../data/rooms';
import { ROOMS, WINGS } from '../data/world';
import { FONT, VIEW, WIDE } from '../design/constants';
import { audio } from '../systems/AudioSystem';
import { pendingConfidence } from '../systems/InterrogationSystem';
import { RunState } from '../systems/RunState';
import { drawCompass, drawPaper, drawPlan, onMap, PLAN_COLORS } from './floorPlan';
import { button, label } from './kit';

const S = 0.452;
const ORIGIN = { x: 24 - 64 * S, y: 70 - 96 * S };
const SHEET = 'planta';
/** Pixels da folha por unidade da tela: traço fino em tela cheia. */
const DETAIL = 2;

export interface MapCallbacks {
  /** Onde estão as pessoas agora. Vazio na casa às escuras. */
  people(): Array<{ id: string; roomId: string }>;
  /** Quem conversa em voz baixa agora. */
  whispering(): string[];
  /** Quem está à procura do jogador, ou quem o bilhete manda procurar. */
  waiting(): string | null;
  /** Frase que explica o destaque. */
  waitingText(name: string): string;
  here(): string;
  /** Posição do jogador na casa. */
  me(): { x: number; y: number };
  travel(roomId: string): void;
}

/** Planta baixa da propriedade. Tocar num cômodo conhecido leva até ele. */
export class MapPanel {
  private root: Phaser.GameObjects.Container | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly run: RunState,
    private readonly callbacks: MapCallbacks,
    private readonly claimUI: (objs: Phaser.GameObjects.GameObject[]) => void,
  ) {}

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
    this.root = null;
  }

  /** Redesenha a folha com o que se conhece da casa hoje. */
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
    ctx.lineWidth = 1;
    ctx.strokeRect(21, 21, w - 42, h - 42);
    drawCompass(ctx, 616 * DETAIL, 37 * DETAIL, 44);
    ctx.scale(DETAIL, DETAIL);
    ctx.translate(ORIGIN.x, ORIGIN.y);
    ctx.scale(S, S);
    drawPlan(ctx, { visited: run.visited, opened: run.openedDoors, crimeRoom: run.lastNight.crimeRoom, graves: run.roster.length - run.aliveNPCs.length });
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
      put(label(scene, x, y, text, { size, color, fontFamily: FONT.title, stroke: paper, strokeThickness: 4, align: 'center' }));
    put(scene.add.rectangle(WIDE.x, 0, WIDE.w, VIEW.h, 0x0b0712, 0.94).setOrigin(0).setInteractive().on('pointerdown', () => this.close()));
    put(scene.add.image(0, 0, SHEET).setOrigin(0).setScale(1 / DETAIL).setInteractive());
    const title = written(24, 14, 'Mansão Velhart', 30, ink);
    written(title.x + title.width + 12, 27, 'Planta da propriedade', 16, pencil);
    put(button(scene, VIEW.w - 70, 36, 92, 28, 'Q  Fechar', () => this.close(), { size: 14 }).root);

    const here = this.callbacks.here();
    const crime = run.lastNight.crimeRoom;
    const whispers = this.callbacks.whispering();
    const crowd = new Map<string, string[]>();
    for (const { id, roomId } of this.callbacks.people()) crowd.set(roomId, [...(crowd.get(roomId) ?? []), id]);

    for (const room of ROOMS) {
      if (!onMap(room, run.openedDoors)) continue;
      const known = run.visited.has(room.id);
      const [x, y, w, h] = [ORIGIN.x + room.x * S, ORIGIN.y + room.y * S, room.w * S, room.h * S];
      const at = room.id === here;
      if (at) {
        const glow = put(scene.add.rectangle(x + 5, y + 5, w - 10, h - 10).setOrigin(0).setStrokeStyle(2.5, 0xb8791c, 1));
        scene.tweens.add({ targets: glow, alpha: 0.35, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
      if (known) {
        const touch = put(scene.add.rectangle(x + 3, y + 3, w - 6, h - 6, 0xd08a24, 0).setOrigin(0).setInteractive({ useHandCursor: !at }));
        say(touch, () => roomShort(room.id), () => [at ? 'você está aqui' : '', (crowd.get(room.id) ?? []).map(nameOf).join(', ')].filter(Boolean).join('. '));
        touch.on('pointerover', () => {
          if (!at) touch.setFillStyle(0xd08a24, 0.3);
          audio.hover();
        });
        touch.on('pointerout', () => touch.setFillStyle(0xd08a24, 0));
        touch.on('pointerdown', () => {
          this.close();
          if (!at) this.callbacks.travel(room.id);
        });
        const name = written(x + w / 2, y + 9, roomShort(room.id), w < 80 ? 13 : 16, room.id === crime ? red : ink).setOrigin(0.5, 0);
        if (name.width > w - 8) name.setText(roomShort(room.id).replace('Qto. ', '')).setScale(Math.min(1, (w - 8) / name.width));
      } else written(x + w / 2, y + 8, '?', 20, pencil).setOrigin(0.5, 0);

      // Quem está em cada cômodo: basta ver os rostos para saber aonde ir
      const guests = crowd.get(room.id) ?? [];
      const gap = Math.min(27, (w - 32) / Math.max(1, guests.length - 1));
      guests.forEach((id, i) => {
        const px = x + w / 2 + (i - (guests.length - 1) / 2) * gap;
        const py = y + h * (at ? 0.76 : 0.5);
        const waiting = pendingConfidence(run, id) !== null || this.callbacks.waiting() === id;
        put(scene.add.rectangle(px + 1.5, py + 2, 25, 30, 0x33201a, 0.35));
        const frame = put(scene.add.rectangle(px, py, 25, 30, 0x2a1a22).setStrokeStyle(waiting ? 3 : 1.5, waiting ? 0xc43a2a : 0x33201a, 1));
        if (waiting) scene.tweens.add({ targets: frame, scale: 1.2, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        const face = put(scene.add.image(px, py, portraitKey(id)).setScale(0.46));
        if (run.isTaken(id)) face.setTint(0x7c86a8);
        if (whispers.includes(id)) {
          const dots = put(label(scene, px, py - 18, '...', { size: 13, color: '#1a1020', backgroundColor: '#efe0c0', fontStyle: 'bold', padding: { x: 4, y: 0 } }).setOrigin(0.5, 1));
          scene.tweens.add({ targets: dots, alpha: 0.35, duration: 600, yoyo: true, repeat: -1 });
        }
      });
    }

    const me = this.callbacks.me();
    // O boneco nunca cobre o nome do cômodo nem os rostos de quem está nele
    const room = ROOMS.find((r) => r.id === here) ?? ROOMS[0];
    const floor = crowd.has(here) ? room.h * S * 0.76 - 25 : Infinity;
    const [mx, my] = [ORIGIN.x + me.x * S, ORIGIN.y + room.y * S + Math.min(floor, Math.max((me.y - room.y) * S, 50))];
    put(scene.add.ellipse(mx, my + 7, 17, 7, 0x33201a, 0.4));
    const pawn = put(scene.add.image(mx, my + 8, charKey('player', 'down', 0)).setOrigin(0.5, 1).setScale(0.95));
    scene.tweens.add({ targets: pawn, y: '-=4', duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    const wing = run.document && !run.items.has('documento') ? WINGS.find((w) => w.rooms.includes(run.document!.room)) : undefined;
    const guest = this.callbacks.waiting();
    const ex = guest ? nameOf(guest) : run.story && run.isAlive(run.story.exId) && pendingConfidence(run, run.story.exId) ? nameOf(run.story.exId) : null;
    put(label(scene, 26, 501, 'Toque num cômodo conhecido para ir até lá. Andar pela casa revela os outros.', { size: 15, color: ink }));
    put(label(scene, 26, 522, ex ? (guest ? this.callbacks.waitingText(ex) : `${ex} quer falar com você.`) : wing ? `Há um papel velho fora do lugar ${wing.where}.` : '', { size: 16, color: red, fontStyle: 'bold' }));
    const key = put(scene.add.rectangle(VIEW.w - 128, 511, 14, 11, 0xa02222, 0.45).setStrokeStyle(1.5, 0x33201a));
    put(label(scene, key.x + 13, 502, 'Cena do crime', { size: 14, color: ink }));

    this.root = scene.add.container(0, 0, parts).setDepth(26).setAlpha(0);
    scene.tweens.add({ targets: this.root, alpha: 1, duration: 160 });
    this.claimUI([this.root]);
  }
}
