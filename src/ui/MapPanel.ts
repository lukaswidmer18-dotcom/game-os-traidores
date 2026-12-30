import Phaser from 'phaser';
import { charKey } from '../assets/characterArt';
import { portraitKey } from '../assets/portraits';
import { nameOf } from '../data/npcs';
import { roomShort } from '../data/rooms';
import { OUTDOORS, Room, ROOMS, WINGS } from '../data/world';
import { UI, VIEW } from '../design/constants';
import { audio } from '../systems/AudioSystem';
import { pendingConfidence } from '../systems/InterrogationSystem';
import { RunState } from '../systems/RunState';
import { button, heading, label } from './kit';

const S = 0.45;
const ORIGIN = { x: 26 - 64 * S, y: 66 - 96 * S };
const SECRET = new Set(['basement', 'crypt']);

export interface MapCallbacks {
  /** Onde estão as pessoas agora. Vazio na casa às escuras. */
  people(): Array<{ id: string; roomId: string }>;
  /** Quem está à procura do jogador. */
  waiting(): string | null;
  here(): string;
  travel(roomId: string): void;
}

/** O porão e a cripta só existem no mapa depois que alguém abre um caminho. */
export function onMap(room: Room, opened: ReadonlySet<string>): boolean {
  return !SECRET.has(room.id) || opened.size > 0;
}

/** Planta da propriedade. Tocar num cômodo conhecido leva até ele. */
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

  private open(): void {
    const { scene, run } = this;
    audio.page();
    const parts: Phaser.GameObjects.GameObject[] = [];
    const put = <T extends Phaser.GameObjects.GameObject>(object: T): T => {
      parts.push(object);
      return object;
    };
    put(scene.add.rectangle(0, 0, VIEW.w, VIEW.h, 0x0b0712, 0.97).setOrigin(0).setInteractive());
    put(heading(scene, 26, 14, 'Mansão Velhart', 27));
    put(button(scene, VIEW.w - 70, 32, 92, 28, 'Q  Fechar', () => this.close(), { size: 14 }).root);

    const here = this.callbacks.here();
    const crime = run.lastNight.crimeRoom;
    const crowd = new Map<string, string[]>();
    for (const { id, roomId } of this.callbacks.people()) crowd.set(roomId, [...(crowd.get(roomId) ?? []), id]);

    for (const room of ROOMS) {
      if (!onMap(room, run.openedDoors)) continue;
      const known = run.visited.has(room.id);
      const [x, y, w, h] = [ORIGIN.x + room.x * S, ORIGIN.y + room.y * S, room.w * S - 3, room.h * S - 3];
      const base = !known ? 0x171020 : room.id === crime ? 0x5e1f28 : OUTDOORS.has(room.id) ? 0x22382e : 0x33253e;
      const box = put(scene.add.rectangle(x, y, w, h, base).setOrigin(0).setStrokeStyle(room.id === here ? 2 : 1, room.id === here ? 0xf0cd84 : UI.brass, room.id === here ? 1 : known ? 0.45 : 0.18));
      const name = put(label(scene, x + w / 2, y + 6, known ? roomShort(room.id) : '?', {
        size: 13, fontStyle: 'bold', color: room.id === here ? UI.gold : known ? UI.text : '#6a5c70', align: 'center', wrap: w - 4,
      }).setOrigin(0.5, 0));
      if (known) {
        box.setInteractive({ useHandCursor: room.id !== here });
        box.on('pointerover', () => {
          if (room.id !== here) box.setFillStyle(0x6a4a30);
          audio.hover();
        });
        box.on('pointerout', () => box.setFillStyle(base));
        box.on('pointerdown', () => {
          this.close();
          if (room.id !== here) this.callbacks.travel(room.id);
        });
      }
      // Quem está em cada cômodo: basta ver os rostos para saber aonde ir
      const guests = crowd.get(room.id) ?? [];
      const gap = Math.min(25, (w - 26) / Math.max(1, guests.length - 1));
      guests.forEach((id, i) => {
        const px = x + w / 2 + (i - (guests.length - 1) / 2) * gap;
        const py = y + Math.min(h - 18, name.height + 26);
        const waiting = pendingConfidence(run, id) !== null || this.callbacks.waiting() === id;
        const frame = put(scene.add.rectangle(px, py, 25, 30, 0x0c0712).setStrokeStyle(waiting ? 2 : 1, waiting ? 0xf0cd84 : UI.brass, waiting ? 1 : 0.8));
        if (waiting) scene.tweens.add({ targets: frame, scale: 1.22, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        const face = put(scene.add.image(px, py, portraitKey(id)).setScale(0.46));
        if (run.isTaken(id)) face.setTint(0x7c86a8);
      });
      if (room.id === here) {
        const me = put(scene.add.image(x + 13, y + h - 5, charKey('player', 'down', 0)).setOrigin(0.5, 1).setScale(0.95));
        scene.tweens.add({ targets: me, y: '-=4', duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    }

    const wing = run.document && !run.items.has('documento') ? WINGS.find((w) => w.rooms.includes(run.document!.room)) : undefined;
    put(label(scene, 26, 500, 'Toque num cômodo conhecido para ir até lá. Andar pela casa revela os outros.', { size: 15, color: '#c9b5ac' }));
    const guest = this.callbacks.waiting();
    const ex = guest ? nameOf(guest) : run.story && run.isAlive(run.story.exId) && pendingConfidence(run, run.story.exId) ? nameOf(run.story.exId) : null;
    put(label(scene, 26, 524, ex ? `${ex} quer falar com você.` : wing ? `Há um papel velho fora do lugar ${wing.where}.` : '', { size: 15, color: UI.gold }));
    this.root = scene.add.container(0, 0, parts).setDepth(26).setAlpha(0);
    scene.tweens.add({ targets: this.root, alpha: 1, duration: 160 });
    this.claimUI([this.root]);
  }
}
