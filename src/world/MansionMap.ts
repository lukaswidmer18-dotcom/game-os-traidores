import Phaser from 'phaser';
import { base, EXTERIOR_FRAME, indoor, SHEET_KEYS, WALL_FRAME } from '../assets/tileArt';
import { floorKey } from '../assets/runtimeTextures';
import {
  DOOR_SIZE, GATED_DOORS, GatedDoor, getGatedDoorCenter, ROOMS, WALL_THICKNESS, WORLD_HEIGHT, WORLD_WIDTH,
} from '../data/world';
import { FONT, PALETTE } from '../design/constants';
import { candleFlicker, roomGlow, spawnDust } from '../design/effects';
import { LightSource, MoonBeam } from '../design/Lighting';
import { RunState } from '../systems/RunState';

const WALLPAPER: Record<string, number> = {
  foyer: 0x4a2a3a, library: 0x2c4238, office: 0x2f3a52, hall: 0x5a2530, corridor: 0x3b2f52, kitchen: 0x5a4a38,
  cellar: 0x33291f, council: 0x4a1620, chapel: 0x3c3a5a, master: 0x513026, basement: 0x2a2c38, crypt: 0x262230,
};

/** Constrói a mansão: pisos, paredes com colisão, mobília e pontos de luz. */
export class MansionMap {
  walls!: Phaser.Physics.Arcade.StaticGroup;
  readonly lights: LightSource[] = [];
  readonly beams: MoonBeam[] = [];
  /** A cena registra aqui o que nasce depois da montagem (duas câmeras). */
  onSpawn: ((obj: Phaser.GameObjects.GameObject) => void) | null = null;

  constructor(private readonly scene: Phaser.Scene, private readonly run: RunState) {}

  private candle(x: number, y: number): void {
    candleFlicker(this.scene, x, y);
    const flame = this.scene.add.ellipse(x, y - 1, 3, 6, 0xffe9a0).setDepth(-4).setBlendMode(Phaser.BlendModes.ADD);
    this.scene.tweens.add({ targets: flame, scaleY: 0.6, scaleX: 1.3, duration: 90 + ((x * 7) % 60), yoyo: true, repeat: -1 });
    const room = ROOMS.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    this.lights.push({ x, y, radius: 92, color: 'fire', strength: 0.95, roomId: room?.id ?? '' });
  }

  /** Brasas que sobem da lareira. */
  private embers(x: number, y: number): void {
    this.scene.time.addEvent({
      delay: 260, loop: true, startAt: 200,
      callback: () => {
        const spark = this.scene.add.rectangle(x + Math.random() * 10 - 5, y, 1, 1, 0xffb347).setDepth(-4);
        this.onSpawn?.(spark);
        this.scene.tweens.add({ targets: spark, y: y - 14 - Math.random() * 16, x: spark.x + Math.random() * 12 - 6, alpha: 0, duration: 900 + Math.random() * 700, onComplete: () => spark.destroy() });
      },
    });
  }

  /** Janela com luar escorrendo pelo piso. */
  private window(x: number, y: number, frame: number): void {
    this.placeBase(x, y, frame);
    const room = ROOMS.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (room) this.beams.push({ x, y: y + 6, roomId: room.id });
  }

  /** Passadeira de 3 colunas: borda, miolo, borda. */
  private rug(cx: number, cy: number, rows: number): void {
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < 3; col++) {
        this.placeIndoor(cx + (col - 1) * 16, cy + (row - (rows - 1) / 2) * 16, indoor(23 + col, 1), -7);
      }
    }
  }

  buildMap(): void {
    // Exterior: pedra escurecida — a mansão à noite em volta dos cômodos
    this.scene.add
      .tileSprite(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, WORLD_WIDTH, WORLD_HEIGHT, SHEET_KEYS.base, EXTERIOR_FRAME)
      .setTint(0x2a2438)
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

      if (room.id === 'library' || room.id === 'council') {
        for (const x of [cx - room.w * 0.38, cx + room.w * 0.38]) {
          this.placeIndoor(x, cy + 4, indoor(17, 7));
          this.candle(x, cy);
        }
      }

      this.addRoomWalls(room);
      this.addDoorGlow(room);
      this.decorateRoom(room);

      this.scene.add
        .text(cx, room.y + room.h - 8, room.label, {
          fontFamily: FONT.title,
          fontSize: '12px',
          color: PALETTE.text.secondary,
          stroke: '#000000',
          strokeThickness: 3,
        })
        .setResolution(FONT.resolution)
        .setOrigin(0.5, 1)
        .setAlpha(0.8)
        .setDepth(-5);
    }
  }

  private addRoomWalls(room: (typeof ROOMS)[number]): void {
    const leftDoors = room.doorways.filter((door) => door.side === 'left');
    const rightDoors = room.doorways.filter((door) => door.side === 'right');
    const topDoors = room.doorways.filter((door) => door.side === 'top');
    const bottomDoors = room.doorways.filter((door) => door.side === 'bottom');

    this.addVerticalWall(room.x, room.y, room.h, leftDoors);
    this.addVerticalWall(room.x + room.w, room.y, room.h, rightDoors);
    this.addHorizontalWall(room.x, room.y, room.w, topDoors);
    this.addHorizontalWall(room.x, room.y + room.h, room.w, bottomDoors);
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
  ): void {
    const sorted = [...doorways].sort((a, b) => a.offset - b.offset);
    let start = left;

    for (const doorway of sorted) {
      const size = doorway.size ?? DOOR_SIZE;
      const doorLeft = Phaser.Math.Clamp(left + doorway.offset - size / 2, left, left + width);
      const doorRight = Phaser.Math.Clamp(left + doorway.offset + size / 2, left, left + width);
      if (doorLeft > start) {
        this.addWall((start + doorLeft) / 2, y, doorLeft - start, WALL_THICKNESS);
      }
      start = doorRight;
    }

    if (start < left + width) {
      this.addWall((start + left + width) / 2, y, left + width - start, WALL_THICKNESS);
    }
  }

  /** Papel de parede e rodapé na parede do fundo: dá profundidade ao cômodo. */
  private addWallFace(room: (typeof ROOMS)[number]): void {
    if (room.id === 'garden' || room.id === 'greenhouse') return;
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

  /** Um tile do sheet de interiores como decoração (sem colisão). */
  placeIndoor(x: number, y: number, frame: number, depth = -6): Phaser.GameObjects.Image {
    return this.scene.add.image(x, y, SHEET_KEYS.indoor, frame).setDepth(depth);
  }

  /** Um tile do sheet base como decoração (sem colisão). */
  placeBase(x: number, y: number, frame: number, depth = -6): Phaser.GameObjects.Image {
    return this.scene.add.image(x, y, SHEET_KEYS.base, frame).setDepth(depth);
  }

  /** Mobília dos tilesets Kenney por cômodo — decoração, sem colisão. */
  private decorateRoom(room: (typeof ROOMS)[number]): void {
    const { x, y, w, h } = room;
    const cx = x + w / 2;
    const cy = y + h / 2;

    switch (room.id) {
      case 'foyer': {
        // Entrada da mansão: porta dupla ao norte com estandartes
        this.placeBase(cx - 9, y + 14, base(30, 6));
        this.placeBase(cx + 9, y + 14, base(31, 6));
        this.placeBase(cx - 40, y + 14, base(49, 1));
        this.placeBase(cx + 40, y + 14, base(51, 1));
        this.placeBase(x + 30, y + 16, base(29, 3)); // espelho oval
        this.placeBase(x + w - 30, y + 14, base(26, 8)); // relógio
        // Tapete de entrada (runner vertical) e candelabros de pé
        this.rug(cx, y + 118, 5);
        for (const side of [-1, 1]) {
          this.placeIndoor(cx + side * 56, y + 60, indoor(17, 7));
          this.candle(cx + side * 56, y + 56);
        }
        this.placeIndoor(x + 22, y + h - 26, indoor(16, 0)); // plantas
        this.placeIndoor(x + w - 22, y + h - 26, indoor(17, 0));
        break;
      }

      case 'office': {
        // Escritório: estantes, escrivaninha com vela e livro, quadro
        for (const [col, sx] of [[44, 26], [46, 42], [45, 58]] as const) {
          this.placeBase(x + sx, y + 18, base(col, 12));
          this.placeBase(x + sx, y + 34, base(col, 13));
        }
        this.window(x + w - 60, y + 12, base(45, 3)); // janela iluminada
        this.placeIndoor(x + w - 28, y + 14, indoor(19, 12)); // quadro
        this.placeIndoor(cx - 8, cy + 6, indoor(1, 0)); // escrivaninha
        this.placeIndoor(cx + 8, cy + 6, indoor(2, 0));
        this.placeIndoor(cx - 26, cy + 6, indoor(0, 2)); // cadeira
        this.placeBase(cx - 8, cy + 4, base(50, 15), -5); // livro aberto
        this.placeIndoor(cx + 8, cy + 2, indoor(16, 6), -5); // vela
        this.placeBase(x + 24, y + h - 28, base(26, 0)); // barril de arquivo
        this.placeIndoor(x + w - 22, y + h - 26, indoor(16, 0)); // planta
        break;
      }

      case 'cellar': {
        // Adega: barris, sacos e prateleira baixa à luz de vela
        this.placeBase(x + 24, y + 20, base(26, 0));
        this.placeBase(x + 44, y + 20, base(27, 0));
        this.placeBase(x + 24, y + 40, base(26, 0));
        this.placeBase(x + w - 28, y + 20, base(44, 13)); // prateleira
        this.placeBase(x + w - 44, y + 20, base(45, 13));
        this.placeBase(x + 30, y + h - 30, base(51, 15)); // sacos
        this.placeBase(x + 48, y + h - 28, base(52, 15));
        this.placeBase(x + w - 30, y + h - 32, base(26, 0)); // mais barris
        this.placeBase(x + w - 48, y + h - 28, base(27, 0));
        this.placeIndoor(cx, cy, indoor(16, 6), -5); // vela solitária
        this.candle(cx, cy - 4);
        break;
      }

      case 'greenhouse': {
        // Estufa: canteiros em grade, plantas em vaso e cercas-vivas
        for (let i = 0; i < 3; i++) {
          this.placeBase(x + 50 + i * 60, y + 40, base(i % 3, 6));
          this.placeBase(x + 50 + i * 60, y + 90, base((i + 1) % 3, 6));
        }
        this.placeBase(x + 24, y + 20, base(15, 9)); // árvores
        this.placeBase(x + w - 26, y + 20, base(16, 9));
        this.placeBase(x + 60, y + h - 18, base(19, 10)); // cercas-vivas
        this.placeBase(x + 76, y + h - 18, base(20, 10));
        this.placeBase(x + w - 60, y + h - 18, base(21, 10));
        this.placeIndoor(x + 24, y + h - 30, indoor(16, 0)); // vasos
        this.placeIndoor(x + w - 24, y + h - 30, indoor(17, 0));
        this.placeIndoor(cx, y + h - 26, indoor(16, 0));
        break;
      }

      case 'library': {
        // Estantes cheias (2 tiles de altura) ao longo da parede superior
        const shelfCols = [44, 45, 46, 47, 45, 46, 47, 44];
        shelfCols.forEach((col, i) => {
          this.placeBase(x + 26 + i * 16, y + 18, base(col, 12));
          this.placeBase(x + 26 + i * 16, y + 34, base(col, 13));
        });
        this.window(x + w - 52, y + 12, base(46, 3)); // janela com cortina
        this.placeIndoor(x + w - 24, y + 14, indoor(20, 12)); // quadro
        // Mesa de leitura com cadeiras, candelabro e livro aberto
        this.placeIndoor(cx - 8, y + h - 38, indoor(1, 0));
        this.placeIndoor(cx + 8, y + h - 38, indoor(2, 0));
        this.placeIndoor(cx - 26, y + h - 38, indoor(0, 2));
        this.placeIndoor(cx + 26, y + h - 38, indoor(3, 2));
        this.placeBase(cx - 8, y + h - 40, base(50, 15), -5); // livro aberto
        this.placeIndoor(cx + 8, y + h - 42, indoor(16, 6), -5); // vela
        this.placeIndoor(x + 18, y + h - 24, indoor(16, 0)); // planta
        break;
      }

      case 'kitchen': {
        // Bancada com pia, potes e panelas + fogão e armário
        const counterFrames = [indoor(0, 12), indoor(5, 12), indoor(4, 12), indoor(6, 12), indoor(1, 12)];
        counterFrames.forEach((frame, i) => this.placeIndoor(x + 24 + i * 16, y + 18, frame));
        this.placeIndoor(x + 24 + 5 * 16, y + 18, indoor(14, 14)); // fogão
        this.window(x + 130, y + 12, base(45, 3)); // janela iluminada
        this.placeIndoor(x + w - 22, y + 20, indoor(13, 14)); // armário alto
        // Mesa central posta: peru assado e bule
        this.placeIndoor(cx - 8, cy + 8, indoor(1, 0));
        this.placeIndoor(cx + 8, cy + 8, indoor(2, 0));
        this.placeIndoor(cx - 26, cy + 8, indoor(0, 2));
        this.placeIndoor(cx + 26, cy + 8, indoor(3, 2));
        this.placeBase(cx - 8, cy + 6, base(54, 15), -5); // peru
        this.placeBase(cx + 8, cy + 6, base(55, 15), -5); // bule
        // Despensa: barril e sacos de farinha
        this.placeBase(x + 20, y + h - 28, base(26, 0));
        this.placeBase(x + 38, y + h - 26, base(51, 15));
        this.placeBase(x + 52, y + h - 26, base(52, 15));
        break;
      }

      case 'hall': {
        this.rug(cx, cy + 6, 5);
        // Lareira acesa na parede superior + espelho, janela, relógio e piano
        this.placeBase(cx + 62, y + 18, base(54, 8));
        this.candle(cx + 62, y + 24);
        this.embers(cx + 62, y + 22);
        this.placeBase(x + 28, y + 16, base(29, 3)); // espelho oval
        this.window(cx - 44, y + 12, base(45, 2)); // janela em arco iluminada
        this.placeBase(x + w - 26, y + 14, base(26, 8)); // relógio de parede
        this.placeIndoor(x + w - 26, y + 34, indoor(24, 8)); // piano (teclas)
        this.placeIndoor(x + w - 26, y + 50, indoor(24, 9)); // piano (corpo)
        // Sofá de 3 lugares ao lado do tapete
        this.placeIndoor(cx - 62, cy, indoor(4, 7));
        this.placeIndoor(cx - 46, cy, indoor(5, 7));
        this.placeIndoor(cx - 30, cy, indoor(7, 7));
        this.placeIndoor(x + 20, y + h - 24, indoor(16, 0)); // plantas
        this.placeIndoor(x + w - 20, y + h - 24, indoor(17, 0));
        break;
      }

      case 'garden': {
        // Canteiros floridos, árvores e cercas-vivas
        this.placeBase(x + 30, y + 34, base(0, 6));
        this.placeBase(x + w - 34, y + 40, base(1, 6));
        this.placeBase(x + 20, y + 18, base(15, 9)); // árvore redonda
        this.placeBase(x + w - 22, y + 18, base(14, 9)); // árvore outonal
        this.placeBase(x + w - 26, y + h - 22, base(16, 9)); // pinheiro
        this.placeBase(x + 66, y + h - 16, base(19, 10)); // cerca-viva
        this.placeBase(x + 82, y + h - 16, base(20, 10));
        // Fonte central (desenho próprio — não há fonte no tileset)
        const g = this.scene.add.graphics().setDepth(-6);
        g.fillStyle(0x3a4a5c, 1);
        g.fillCircle(cx, cy, 14);
        g.fillStyle(0x6c9ac2, 0.95);
        g.fillCircle(cx, cy, 9);
        g.fillStyle(0x9cc6e8, 0.8);
        g.fillCircle(cx - 3, cy - 3, 3);
        this.drawGraveyard(room);
        break;
      }

      case 'corridor': {
        // Portas dos quartos intercaladas com quadros e tochas na parede superior
        for (let d = 0; d < 4; d++) {
          this.placeBase(x + 40 + d * 68, y + 14, base(30, 6));
        }
        this.placeIndoor(x + 74, y + 12, indoor(19, 12), -7);
        this.placeIndoor(x + 210, y + 12, indoor(21, 12), -7);
        this.placeIndoor(x + 108, y + 12, indoor(20, 6), -7); // tochas
        this.placeIndoor(x + 244, y + 12, indoor(21, 6), -7);
        // Camas dos hóspedes encostadas na parede de baixo
        this.placeIndoor(x + 44, y + h - 22, indoor(12, 3));
        this.placeIndoor(x + 112, y + h - 22, indoor(14, 3));
        this.placeIndoor(x + 180, y + h - 22, indoor(13, 3));
        this.placeIndoor(x + 248, y + h - 22, indoor(15, 3));
        this.placeIndoor(x + w - 16, y + h - 60, indoor(16, 0)); // planta no fim
        break;
      }

      case 'council': {
        // Mesa longa de 5 segmentos com cadeiras dos dois lados
        const tableFrames = [indoor(0, 9), indoor(1, 9), indoor(1, 9), indoor(1, 9), indoor(2, 9)];
        tableFrames.forEach((frame, i) => this.placeIndoor(cx - 40 + i * 16, cy + 2, frame));
        for (let c = 0; c < 4; c++) {
          this.placeIndoor(cx - 34 + c * 22, cy - 18, indoor(1, 2), -7);
          this.placeIndoor(cx - 34 + c * 22, cy + 22, indoor(1, 2), -7);
        }
        // Candelabros dourados sobre a mesa
        this.placeIndoor(cx - 28, cy, indoor(16, 7), -5);
        this.placeIndoor(cx + 28, cy, indoor(18, 7), -5);
        this.placeBase(cx, y + 12, base(50, 0)); // estandarte da mansão
        this.placeIndoor(cx - 52, y + 12, indoor(20, 6), -7); // tochas na parede
        this.placeIndoor(cx + 52, y + 12, indoor(21, 6), -7);
        this.window(x + 20, y + 12, base(46, 3)); // janelas com cortina
        this.window(x + w - 20, y + 12, base(46, 3));
        break;
      }

      case 'chapel': {
        // Altar ao norte com estandartes e velas sempre acesas
        this.placeBase(cx, y + 14, base(50, 0)); // estandarte
        this.placeBase(cx - 28, y + 14, base(49, 1));
        this.placeBase(cx + 28, y + 14, base(51, 1));
        this.placeIndoor(cx - 16, y + 40, indoor(16, 7), -5); // candelabros do altar
        this.placeIndoor(cx + 16, y + 40, indoor(18, 7), -5);
        this.candle(cx - 16, y + 36);
        this.candle(cx + 16, y + 36);
        // Bancos de oração em duas fileiras
        for (let row = 0; row < 3; row++) {
          this.placeIndoor(cx - 24, y + 90 + row * 34, indoor(4, 7));
          this.placeIndoor(cx + 24, y + 90 + row * 34, indoor(7, 7));
        }
        this.placeBase(cx, y + 64, base(50, 15), -5); // missal aberto
        this.placeIndoor(x + 18, y + h - 24, indoor(16, 0)); // planta
        break;
      }

      case 'master': {
        // Cama de casal do anfitrião + escrivaninha com o livro-razão
        this.placeIndoor(cx - 8, y + 28, indoor(12, 3));
        this.placeIndoor(cx + 8, y + 28, indoor(13, 3));
        this.placeBase(x + 24, y + 14, base(29, 3)); // espelho oval
        this.placeBase(x + w - 26, y + 14, base(26, 8)); // relógio
        this.placeIndoor(cx - 8, cy + 24, indoor(1, 0)); // escrivaninha
        this.placeIndoor(cx + 8, cy + 24, indoor(2, 0));
        this.placeIndoor(cx - 26, cy + 24, indoor(0, 2)); // cadeira
        this.placeBase(cx - 8, cy + 22, base(50, 15), -5); // livro-razão aberto
        this.placeIndoor(cx + 8, cy + 20, indoor(16, 6), -5); // vela
        this.candle(cx + 8, cy + 16);
        this.placeIndoor(x + 20, y + h - 26, indoor(17, 0)); // planta
        break;
      }

      case 'basement': {
        // Caixotes, barris e teias — depósito esquecido da mansão
        this.placeBase(x + 26, y + 20, base(26, 0));
        this.placeBase(x + 44, y + 20, base(27, 0));
        this.placeBase(x + 26, y + 40, base(27, 0));
        this.placeBase(x + w - 30, y + 22, base(44, 13)); // prateleira empoeirada
        this.placeBase(x + w - 46, y + 22, base(45, 13));
        this.placeBase(x + 30, y + h - 28, base(51, 15)); // sacos
        this.placeBase(x + 48, y + h - 26, base(52, 15));
        this.placeBase(x + w - 32, y + h - 30, base(26, 0));
        this.placeIndoor(cx, cy - 10, indoor(16, 6), -5); // vela solitária
        this.candle(cx, cy - 14);
        break;
      }

      case 'crypt': {
        // Túmulos da família Velhart em duas fileiras solenes
        const tombFrames = [base(52, 11), base(51, 10), base(53, 9), base(51, 11)];
        tombFrames.forEach((frame, i) => {
          this.placeBase(x + 52 + i * 48, y + 46, frame);
          this.placeBase(x + 52 + i * 48, y + h - 44, tombFrames[(i + 2) % tombFrames.length]);
        });
        // Túmulo central de pedra com o pacto sobre ele
        this.placeBase(cx, cy, base(52, 10));
        this.placeIndoor(cx - 20, cy - 4, indoor(16, 7), -5); // candelabros votivos
        this.placeIndoor(cx + 20, cy - 4, indoor(18, 7), -5);
        this.candle(cx - 20, cy - 8);
        this.candle(cx + 20, cy - 8);
        this.placeIndoor(x + 24, y + 14, indoor(20, 6), -7); // tochas apagadas
        this.placeIndoor(x + w - 24, y + 14, indoor(21, 6), -7);
        break;
      }
    }
  }

  /** Cemitério no jardim: um túmulo por hóspede morto, com nome. */
  private drawGraveyard(room: (typeof ROOMS)[number]): void {
    const dead = this.run.roster.filter((npc) => !this.run.isAlive(npc.id));
    if (dead.length === 0) return;

    const graveFrames = [base(52, 11), base(51, 10), base(53, 9), base(51, 11), base(52, 10), base(53, 11)];

    dead.forEach((npc, i) => {
      const gx = room.x + 20 + i * 22;
      const gy = room.y + room.h - 40;
      this.placeBase(gx, gy, graveFrames[i % graveFrames.length]);

      // Nomes alternam acima/abaixo para não se sobrepor
      const labelY = i % 2 === 0 ? gy - 14 : gy + 13;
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
        .setDepth(-5);
    });
  }

  private addWall(x: number, y: number, w: number, h: number): void {
    const thickness = 10;
    const wall = this.scene.add
      .tileSprite(x, y, Math.max(w, thickness), Math.max(h, thickness), SHEET_KEYS.base, WALL_FRAME)
      .setDepth(-7);
    this.scene.physics.add.existing(wall, true);
    this.walls.add(wall);
  }
}
