import Phaser from 'phaser';
import { furnitureKey, rugKey } from '../assets/furnitureArt';
import { floorKey } from '../assets/runtimeTextures';
import {
  DOOR_SIZE, GATED_DOORS, GatedDoor, getGatedDoorCenter, OUTDOORS, ROOMS, WALL_THICKNESS, WORLD_HEIGHT, WORLD_WIDTH,
} from '../data/world';
import { FLAMES, FOOTPRINT, GRAVES, LAYOUT, RUGS, WALL_PIECES } from '../data/layout';
import { onTrain } from '../data/venue';
import { FONT } from '../design/constants';
import { candleFlicker, roomGlow, spawnDust } from '../design/effects';
import { LightSource, MoonBeam } from '../design/Lighting';
import { RunState } from '../systems/RunState';
import type { Box } from './beam';
import { Bounds } from './shadows';

const WALLPAPER: Record<string, number> = {
  foyer: 0x4a2a3a, library: 0x2c4238, office: 0x2f3a52, hall: 0x5a2530, corridor: 0x3b2f52, kitchen: 0x5a4a38,
  cellar: 0x33291f, council: 0x4a1620, chapel: 0x3c3a5a, master: 0x513026, basement: 0x2a2c38, crypt: 0x262230,
  gallery: 0x5a3a2a, observatory: 0x1e2648, billiard: 0x24483a, theater: 0x4a1a26, stable: 0x4a3524, boathouse: 0x2c3a44,
  laundry: 0x4a5a64, infirmary: 0x46605a, servants: 0x4a3c30,
  sealed: 0x1e1a28, mirador: 0x24304a, saloon: 0x5a2c20, reading: 0x24443a, sleeperA: 0x4c2440, sleeperB: 0x2a3058, linen: 0x50606a, diner: 0x5c2430, galley: 0x5a4a38, clinic: 0x46605a, purser: 0x2c3c58,
  mail: 0x4a3c24, parcels: 0x3c2e22, freight: 0x34302a, third: 0x4c4030, engine: 0x2c1c1a,
};

/** Peças rasas demais para fazer sombra. */
const FLAT = new Set(['pond', 'flowerbed', 'line', 'stage']);
/** Peças de pé redondo. */
const ROUND = new Set(['fountain', 'councilTable', 'tree', 'treeRed', 'plant', 'bush', 'candelabra', 'barrel', 'globe', 'lamp', 'sack']);
/** Lustres: só nos salões, longe do meio da leitura. */
const CHANDELIERS: Record<string, [x: number, y: number]> = { foyer: [144, 128], hall: [150, 138], council: [144, 118], theater: [136, 150], billiard: [118, 116] };
/** Para onde vai a chama de uma vela apagada. */
const AWAY = 100_000;
/** Quanto a parede da frente sobe por cima do piso. */
const LIP = 7;

/** Um móvel que faz sombra: a base no chão, a altura e o cômodo. */
export interface Caster { base: Bounds; tall: number; round: boolean; room: (typeof ROOMS)[number] }
export interface Chandelier { x: number; y: number; root: Phaser.GameObjects.Container; flames: Phaser.GameObjects.Container }

/** Constrói a mansão: pisos, paredes com colisão, mobília e pontos de luz. */
export class MansionMap {
  private boxes: { of: number; list: Box[] } = { of: -1, list: [] };
  walls!: Phaser.Physics.Arcade.StaticGroup;
  readonly lights: LightSource[] = [];
  readonly beams: MoonBeam[] = [];
  readonly casters: Caster[] = [];
  readonly chandeliers: Chandelier[] = [];
  private readonly flames: Array<{ roomId: string; parts: Phaser.GameObjects.Shape[] }> = [];
  /** A cena registra aqui o que nasce depois da montagem (duas câmeras). */
  onSpawn: ((obj: Phaser.GameObjects.GameObject) => void) | null = null;

  constructor(private readonly scene: Phaser.Scene, private readonly run: RunState) {}

  private candle(x: number, y: number, depth = -4, base = y): void {
    const halo = candleFlicker(this.scene, x, y);
    const flame = this.scene.add.ellipse(x, y - 1, 3, 6, 0xffe9a0).setDepth(depth).setBlendMode(Phaser.BlendModes.ADD);
    this.scene.tweens.add({ targets: flame, scaleY: 0.6, scaleX: 1.3, duration: 90 + ((x * 7) % 60), yoyo: true, repeat: -1 });
    const room = ROOMS.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    this.flames.push({ roomId: room?.id ?? '', parts: [halo, flame] });
    this.lights.push({ x, y, radius: 92, color: 'fire', strength: 0.95, roomId: room?.id ?? '', ground: { x, y: Math.max(base, (room?.y ?? 0) + 30) } });
  }

  /** Vela apagada não tem chama. Vai para fora do mapa: brilho e tamanho são das animações, e o visível, do corte de cenário. */
  showFlames(burns: (roomId: string) => boolean): void {
    for (const { roomId, parts } of this.flames) {
      const on = burns(roomId);
      for (const part of parts) if ((part.x < 0) === on) part.x -= on ? -AWAY : AWAY;
    }
  }

  /** Brasas que sobem da lareira. */
  private embers(x: number, y: number): void {
    this.scene.time.addEvent({
      delay: 260, loop: true, startAt: 200,
      callback: () => {
        const spark = this.scene.add.rectangle(x + Math.random() * 10 - 5, y, 1, 1, 0xffb347).setDepth(6);
        this.onSpawn?.(spark);
        this.scene.tweens.add({ targets: spark, y: y - 14 - Math.random() * 16, x: spark.x + Math.random() * 12 - 6, alpha: 0, duration: 900 + Math.random() * 700, onComplete: () => spark.destroy() });
      },
    });
  }

  buildMap(): void {
    // Exterior: pedra escurecida — a mansão à noite em volta dos cômodos
    this.scene.add
      .tileSprite(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, WORLD_WIDTH, WORLD_HEIGHT, furnitureKey('exterior'))
      .setDepth(-11);

    // Degradê noturno sobre o exterior: frio no topo, brasa no rodapé
    const nightGrad = this.scene.add.graphics().setDepth(-10);
    nightGrad.fillGradientStyle(0x05030e, 0x05030e, 0x2a1626, 0x2a1626, 0.5, 0.5, 0.35, 0.35);
    nightGrad.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    spawnDust(this.scene, WORLD_WIDTH, WORLD_HEIGHT, 12);

    this.walls = this.scene.physics.add.staticGroup();

    for (const room of ROOMS) {
      const cx = room.x + room.w / 2;
      const cy = room.y + room.h / 2;

      this.scene.add.tileSprite(cx, cy, room.w, room.h, floorKey(room.id)).setDepth(-9);
      this.addWallFace(room);
      this.lights.push({ x: cx, y: cy, radius: Math.max(room.w, room.h) * 0.62, color: 'room', strength: 0.5, roomId: room.id });

      roomGlow(this.scene, cx, cy, room.glowColor, Math.min(room.w, room.h) * 0.42);

      this.addCorners(room);
      this.addRoomWalls(room);
      this.addDoorGlow(room);
      this.decorateRoom(room);
      const lamp = CHANDELIERS[room.id];
      if (lamp) this.hangChandelier(room.x + lamp[0], room.y + lamp[1], room.id);
    }
  }

  /** O piso escurece junto das paredes, e o cômodo ganha fundo. */
  private addCorners(room: (typeof ROOMS)[number]): void {
    const g = this.scene.add.graphics().setDepth(-7.4);
    const top = OUTDOORS.has(room.id) ? 0 : 29;
    const [x, y, w, h] = [room.x + 5, room.y + top, room.w - 10, room.h - top - 5];
    const k = OUTDOORS.has(room.id) ? 0.25 : 0.5;
    g.fillGradientStyle(0, 0, 0, 0, k, k, 0, 0).fillRect(x, y, w, 20);
    g.fillGradientStyle(0, 0, 0, 0, k, 0, k, 0).fillRect(x, y, 18, h);
    g.fillGradientStyle(0, 0, 0, 0, 0, k, 0, k).fillRect(x + w - 18, y, 18, h);
  }

  /** Pende do teto: a Relief move cada um conforme a câmera. */
  private hangChandelier(x: number, y: number, roomId: string): void {
    this.scene.add.ellipse(x, y, 66, 26, 0x05020a, 0.2).setDepth(-5.5);
    const iron = this.scene.add.graphics();
    const arms = [0, 1, 2, 3, 4, 5].map((i) => ({ x: Math.cos((i * Math.PI) / 3 + 0.3) * 26, y: Math.sin((i * Math.PI) / 3 + 0.3) * 9 }));
    // A corrente se perde no escuro antes de chegar ao cômodo de cima
    for (let i = 0; i < 9; i++) iron.fillStyle(0x3a2618, 1 - i * 0.11).fillRect(-1, -20 - i * 6, 2, 5);
    iron.lineStyle(4, 0x1a0f0c, 1).strokeEllipse(0, 1, 54, 20);
    iron.lineStyle(2, 0xa87a34, 1).strokeEllipse(0, 0, 54, 20);
    iron.lineStyle(1, 0x7a5424, 1);
    for (const a of arms) iron.lineBetween(0, -14, a.x, a.y);
    iron.fillStyle(0xc8963c, 1).fillCircle(0, -14, 3);
    for (const a of arms) iron.fillStyle(0xefe2c4, 1).fillRect(Math.round(a.x) - 1, Math.round(a.y) - 8, 3, 7);
    const flames = this.scene.add.container(0, 0, arms.map((a, i) => {
      const flame = this.scene.add.ellipse(Math.round(a.x) + 0.5, Math.round(a.y) - 11, 3, 6, 0xffe9a0).setBlendMode(Phaser.BlendModes.ADD);
      this.scene.tweens.add({ targets: flame, scaleY: 0.65, duration: 95 + i * 13, yoyo: true, repeat: -1 });
      return flame;
    }));
    const root = this.scene.add.container(x, y - 46, [iron, flames]).setDepth(6.6);
    this.chandeliers.push({ x, y, root, flames });
    // Luz de cima: clareia o meio da sala e não empurra sombra para lado nenhum
    this.lights.push({ x, y, radius: 96, color: 'fire', strength: 0.5, roomId });
  }

  private addRoomWalls(room: (typeof ROOMS)[number]): void {
    const leftDoors = room.doorways.filter((door) => door.side === 'left');
    const rightDoors = room.doorways.filter((door) => door.side === 'right');
    const topDoors = room.doorways.filter((door) => door.side === 'top');
    const bottomDoors = room.doorways.filter((door) => door.side === 'bottom');

    this.addVerticalWall(room.x, room.y, room.h, leftDoors);
    this.addVerticalWall(room.x + room.w, room.y, room.h, rightDoors);
    this.addHorizontalWall(room.x, room.y, room.w, topDoors);
    this.addHorizontalWall(room.x, room.y + room.h, room.w, bottomDoors, true);
  }

  private addVerticalWall(
    x: number,
    top: number,
    height: number,
    doorways: Array<{ offset: number; size?: number }>,
  ): void {
    const sorted = [...doorways].sort((a, b) => a.offset - b.offset);
    let start = top;

    for (const doorway of sorted) {
      const size = doorway.size ?? DOOR_SIZE;
      const doorTop = Phaser.Math.Clamp(top + doorway.offset - size / 2, top, top + height);
      const doorBottom = Phaser.Math.Clamp(top + doorway.offset + size / 2, top, top + height);
      if (doorTop > start) {
        this.addWall(x, (start + doorTop) / 2, WALL_THICKNESS, doorTop - start);
      }
      start = doorBottom;
    }

    if (start < top + height) {
      this.addWall(x, (start + top + height) / 2, WALL_THICKNESS, top + height - start);
    }
  }

  private addHorizontalWall(
    left: number,
    y: number,
    width: number,
    doorways: Array<{ offset: number; size?: number }>,
    front = false,
  ): void {
    const sorted = [...doorways].sort((a, b) => a.offset - b.offset);
    let start = left;

    for (const doorway of sorted) {
      const size = doorway.size ?? DOOR_SIZE;
      const doorLeft = Phaser.Math.Clamp(left + doorway.offset - size / 2, left, left + width);
      const doorRight = Phaser.Math.Clamp(left + doorway.offset + size / 2, left, left + width);
      if (doorLeft > start) {
        this.addWall((start + doorLeft) / 2, y, doorLeft - start, WALL_THICKNESS, front);
      }
      start = doorRight;
    }

    if (start < left + width) {
      this.addWall((start + left + width) / 2, y, left + width - start, WALL_THICKNESS, front);
    }
  }

  /** Papel de parede e rodapé na parede do fundo: dá profundidade ao cômodo. */
  private addWallFace(room: (typeof ROOMS)[number]): void {
    if (OUTDOORS.has(room.id) || room.id === 'greenhouse') return;
    const g = this.scene.add.graphics().setDepth(-8);
    const gaps = room.doorways.filter((d) => d.side === 'top').map((d) => d.offset).sort((a, b) => a - b);
    const color = WALLPAPER[room.id] ?? 0x4a3340;
    let start = 5;
    for (const end of [...gaps.map((o) => o - DOOR_SIZE / 2), room.w - 5]) {
      const x = room.x + start;
      const w = end - start;
      g.fillStyle(color, 1).fillRect(x, room.y + 5, w, 24);
      g.fillStyle(0xffffff, 0.05);
      for (let sx = 4; sx < w - 2; sx += 8) g.fillRect(x + sx, room.y + 5, 2, 18);
      g.fillStyle(0x000000, 0.35).fillRect(x, room.y + 5, w, 3);
      g.fillStyle(0x2c1a16, 1).fillRect(x, room.y + 23, w, 6);
      g.fillStyle(0x6b432e, 1).fillRect(x, room.y + 23, w, 1);
      g.fillStyle(0x000000, 0.28).fillRect(x, room.y + 29, w, 5);
      start = end + DOOR_SIZE;
    }
  }

  private addDoorGlow(room: (typeof ROOMS)[number]): void {
    for (const doorway of room.doorways) {
      const size = doorway.size ?? DOOR_SIZE;
      let x: number;
      let y: number;
      if (doorway.side === 'left' || doorway.side === 'right') {
        x = doorway.side === 'left' ? room.x : room.x + room.w;
        y = room.y + doorway.offset;
      } else {
        x = room.x + doorway.offset;
        y = doorway.side === 'top' ? room.y : room.y + room.h;
      }

      // Porta fechada (trancada/secreta) não ganha brilho — não denuncia o vão
      if (this.findClosedGatedDoorAt(x, y)) continue;

      if (doorway.side === 'left' || doorway.side === 'right') {
        this.scene.add.rectangle(x, y, 8, size - 6, room.glowColor, 0.18).setDepth(-7);
      } else {
        this.scene.add.rectangle(x, y, size - 6, 8, room.glowColor, 0.18).setDepth(-7);
      }
    }
  }

  /** Porta condicionada ainda fechada cujo vão fica neste ponto global. */
  private findClosedGatedDoorAt(x: number, y: number): GatedDoor | null {
    for (const door of GATED_DOORS) {
      if (this.run.openedDoors.has(door.id)) continue;
      const center = getGatedDoorCenter(door);
      if (Math.abs(center.x - x) < 2 && Math.abs(center.y - y) < 2) return door;
    }
    return null;
  }

  /** Mobília da planta (data/layout.ts): imagem ordenada por profundidade e base que bloqueia. */
  private decorateRoom(room: (typeof ROOMS)[number]): void {
    const rug = RUGS[room.id];
    if (rug) this.scene.add.image(room.x + rug.x, room.y + rug.y, rugKey(this.scene, rug.w, rug.h, rug.color)).setDepth(-7.5);
    for (const [piece, x, y] of LAYOUT[room.id] ?? []) this.place(piece, room.x + x, room.y + y);
    if (room.id === 'cemetery') this.drawGraveyard(room);
  }

  private place(piece: string, x: number, y: number): void {
    const wall = WALL_PIECES.has(piece);
    this.scene.add
      .image(x, y, furnitureKey(piece))
      .setOrigin(0.5, 1)
      .setDepth(wall ? -6 : 5 + (y - 14) / 10000);
    const size = FOOTPRINT[piece];
    if (size && !wall) {
      const inside = ROOMS.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
      if (inside && !FLAT.has(piece)) {
        const base = { x: x - size[0] / 2, y: y - size[1], w: size[0], h: size[1] };
        this.casters.push({ base, tall: Math.min(44, Math.max(10, this.scene.textures.get(furnitureKey(piece)).getSourceImage().height - size[1] * 0.6)), round: ROUND.has(piece), room: inside });
      }
      this.scene.add.ellipse(x + 3, y - 1, size[0] + 8, 9, 0x05020a, 0.32).setDepth(-5.5);
      const zone = this.scene.add.zone(x, y - size[1] / 2, size[0], size[1]);
      this.scene.physics.add.existing(zone, true);
      this.walls.add(zone);
    }
    for (const [dx, dy] of FLAMES[piece] ?? []) this.candle(x + dx, y + dy, wall ? -4 : 5 + (y - 13.9) / 10000, y);
    if (piece === 'fireplace') this.embers(x, y - 24);
    if (piece === 'window') {
      const room = ROOMS.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
      if (room) this.beams.push({ x, y: y - 6, roomId: room.id });
    }
  }

  /** Cemitério: um túmulo por hóspede morto, com nome. */
  private drawGraveyard(room: (typeof ROOMS)[number]): void {
    const dead = this.run.roster.filter((npc) => !this.run.isAlive(npc.id));
    if (dead.length === 0) return;

    dead.forEach((npc, i) => {
      const [dx, dy] = GRAVES[i % GRAVES.length];
      const gx = room.x + dx;
      const gy = room.y + dy;
      this.place('tomb', gx, gy);
      const labelY = gy + 4;
      this.scene.add
        .text(gx, labelY, npc.name, {
          fontFamily: FONT.family,
          fontSize: '11px',
          color: '#b8b8cc',
          stroke: '#000000',
          strokeThickness: 2,
        })
        .setResolution(FONT.resolution)
        .setOrigin(0.5)
        .setDepth(6);
    });
  }

  /** As paredes, sem os móveis: é nelas que a luz para. */
  wallBoxes(): Box[] {
    const { length } = this.walls.getChildren();
    if (this.boxes.of !== length) {
      const solid = (this.walls.getChildren() as Phaser.GameObjects.GameObject[]).filter((o) => !(o instanceof Phaser.GameObjects.Zone));
      this.boxes = { of: length, list: solid.map((o) => o.body as Phaser.Physics.Arcade.StaticBody).map((b) => ({ x: b.x, y: b.y, w: b.width, h: b.height })) };
    }
    return this.boxes.list;
  }

  private addWall(x: number, y: number, w: number, h: number, front = false): void {
    const thickness = 10;
    const wall = this.scene.add
      .tileSprite(x, y, Math.max(w, thickness), Math.max(h, thickness), furnitureKey(onTrain() ? 'panel' : 'wall'))
      .setDepth(-7);
    this.scene.physics.add.existing(wall, true);
    this.walls.add(wall);
    if (!front) return;
    // A parede da frente tem altura: quem encosta nela passa por trás
    const depth = 5 + (y - 9) / 10000;
    this.scene.add.tileSprite(x, y - LIP / 2, w, thickness + LIP, furnitureKey(onTrain() ? 'panel' : 'wall')).setDepth(depth);
    this.scene.add.rectangle(x, y - LIP - 4.5, w, 1, 0xd8a888, 0.5).setDepth(depth);
  }
}
