import { FOOTPRINT, GRAVES, LAYOUT, RUGS } from '../data/layout';
import { DOOR_SIZE, GATED_DOORS, getGatedDoorCenter, OUTDOORS, Room, RoomSide, ROOMS } from '../data/world';

/**
 * A planta baixa da propriedade, a bico de pena sobre papel velho. Lê os mesmos
 * cômodos, vãos e móveis que montam a casa: o que está no papel está no lugar.
 */
type Ctx = CanvasRenderingContext2D;

const SECRET = new Set(['basement', 'crypt']);
const INK = '#33201a';
const PENCIL = '#8a7257';
const PAPER = '#dcc9a0';
const WALL = 11;

export const PLAN_COLORS = { ink: INK, pencil: '#745d45', red: '#8f1f22', paper: PAPER };

/** O porão e a cripta só existem no mapa depois que alguém abre um caminho. */
export function onMap(room: Room, opened: ReadonlySet<string>): boolean {
  return !SECRET.has(room.id) || opened.size > 0;
}

export interface PlanState {
  visited: ReadonlySet<string>;
  opened: ReadonlySet<string>;
  crimeRoom: string;
  /** Hóspedes que já se foram: uma lápide para cada. */
  graves: number;
}

export interface Passage {
  x: number;
  y: number;
  side: RoomSide;
}

/** Vãos que dá para ver a partir dos cômodos conhecidos, uma vez cada. Porta fechada a chave ou secreta não aparece. */
export function passages({ visited, opened }: Pick<PlanState, 'visited' | 'opened'>): Passage[] {
  const closed = new Set(GATED_DOORS.filter((d) => !opened.has(d.id)).map((d) => {
    const { x, y } = getGatedDoorCenter(d);
    return `${x},${y}`;
  }));
  const out = new Map<string, Passage>();
  for (const room of ROOMS) {
    if (!visited.has(room.id)) continue;
    for (const { side, offset } of room.doorways) {
      const x = room.x + (side === 'left' ? 0 : side === 'right' ? room.w : offset);
      const y = room.y + (side === 'top' ? 0 : side === 'bottom' ? room.h : offset);
      const key = `${x},${y}`;
      if (!closed.has(key) && !out.has(key)) out.set(key, { x, y, side });
    }
  }
  return [...out.values()];
}

/** Papel envelhecido: fibras, manchas, dobras e bordas gastas. Sempre a mesma folha. */
export function drawPaper(ctx: Ctx, w: number, h: number): void {
  let seed = 7;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [next() * w, next() * h, 60 + next() * 260];
    const stain = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tone = next() < 0.5 ? '122,84,42' : '255,244,212';
    stain.addColorStop(0, `rgba(${tone},0.13)`);
    stain.addColorStop(1, `rgba(${tone},0)`);
    ctx.fillStyle = stain;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 5200; i++) {
    ctx.fillStyle = next() < 0.5 ? 'rgba(90,60,30,0.10)' : 'rgba(255,248,225,0.16)';
    ctx.fillRect(next() * w, next() * h, 1 + next() * 5, 1);
  }
  for (const [x, y, dx, dy] of [[w / 3, 0, 0, h], [(w * 2) / 3, 0, 0, h], [0, h / 2, w, 0]]) {
    ctx.fillStyle = 'rgba(86,56,28,0.17)';
    ctx.fillRect(x, y, dx || 2, dy || 2);
    ctx.fillStyle = 'rgba(255,248,225,0.30)';
    ctx.fillRect(x + (dx ? 0 : 2), y + (dy ? 0 : 2), dx || 2, dy || 2);
  }
  const edge = ctx.createRadialGradient(w / 2, h / 2, h * 0.45, w / 2, h / 2, w * 0.62);
  edge.addColorStop(0, 'rgba(70,40,18,0)');
  edge.addColorStop(1, 'rgba(70,40,18,0.42)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, w, h);
}

/** Desenha a propriedade em coordenadas do mundo: quem chama já posicionou e escalou o contexto. */
export function drawPlan(ctx: Ctx, state: PlanState): void {
  const shown = ROOMS.filter((r) => onMap(r, state.opened));
  const known = shown.filter((r) => state.visited.has(r.id));
  ctx.lineJoin = 'miter';
  ctx.lineCap = 'butt';

  // O que ninguém mediu ainda: só um esboço a lápis
  for (const room of shown.filter((r) => !state.visited.has(r.id))) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(room.x, room.y, room.w, room.h);
    ctx.clip();
    ctx.strokeStyle = PENCIL;
    ctx.globalAlpha = 0.2;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let d = -room.h; d < room.w; d += 17) ctx.moveTo(room.x + d, room.y + room.h), ctx.lineTo(room.x + d + room.h, room.y);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = PENCIL;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([13, 8]);
    ctx.strokeRect(room.x, room.y, room.w, room.h);
    ctx.restore();
  }

  for (const room of known) {
    wash(ctx, room, state.crimeRoom);
    ctx.save();
    ctx.translate(room.x, room.y);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.globalAlpha = 0.6;
    const rug = RUGS[room.id];
    if (rug) {
      ctx.save();
      ctx.globalAlpha = 0.3;
      ctx.strokeRect(rug.x - rug.w / 2, rug.y - rug.h / 2, rug.w, rug.h);
      ctx.strokeRect(rug.x - rug.w / 2 + 6, rug.y - rug.h / 2 + 6, rug.w - 12, rug.h - 12);
      ctx.restore();
    }
    for (const [piece, x, y] of LAYOUT[room.id] ?? []) symbol(ctx, piece, x, y);
    if (room.id === 'cemetery') for (const [x, y] of GRAVES.slice(0, state.graves)) symbol(ctx, 'tomb', x, y);
    ctx.restore();
  }

  // Muro baixo do lado de fora, parede cheia do lado de dentro
  ctx.strokeStyle = INK;
  for (const room of known.filter((r) => OUTDOORS.has(r.id))) {
    ctx.lineWidth = 7;
    ctx.strokeRect(room.x, room.y, room.w, room.h);
    ctx.save();
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 3;
    ctx.strokeRect(room.x, room.y, room.w, room.h);
    ctx.restore();
  }
  ctx.lineWidth = WALL;
  for (const room of known.filter((r) => !OUTDOORS.has(r.id))) ctx.strokeRect(room.x, room.y, room.w, room.h);

  for (const room of known) {
    for (const [piece, x] of LAYOUT[room.id] ?? []) {
      // Janela só em parede que dá para fora
      const inner = ROOMS.some((r) => r.y + r.h === room.y && room.x + x > r.x && room.x + x < r.x + r.w);
      if (piece === 'window' && !inner) windowOn(ctx, room.x + x, room.y);
      if (piece === 'doorMain') mainDoor(ctx, room.x + x, room.y);
    }
  }
  for (const door of passages(state)) drawDoor(ctx, door);
}

/** Aguada de cor em cada cômodo, mais forte junto às paredes. */
function wash(ctx: Ctx, room: Room, crimeRoom: string): void {
  const { x, y, w, h } = room;
  const color = room.id === crimeRoom ? '160,34,34' : room.id === 'lake' ? '70,118,140' : OUTDOORS.has(room.id) || room.id === 'greenhouse' ? '88,120,62'
    : room.id === 'council' ? '132,96,58'
    : `${(room.glowColor >> 16) & 255},${(room.glowColor >> 8) & 255},${room.glowColor & 255}`;
  const strong = room.id === crimeRoom ? 1.5 : 1;
  ctx.fillStyle = 'rgba(255,246,220,0.34)';
  ctx.fillRect(x, y, w, h);
  const tint = ctx.createRadialGradient(x + w / 2, y + h / 2, 10, x + w / 2, y + h / 2, Math.hypot(w, h) / 2);
  tint.addColorStop(0, `rgba(${color},${0.1 * strong})`);
  tint.addColorStop(1, `rgba(${color},${0.36 * strong})`);
  ctx.fillStyle = tint;
  ctx.fillRect(x, y, w, h);
}

function windowOn(ctx: Ctx, x: number, y: number): void {
  ctx.fillStyle = PAPER;
  ctx.fillRect(x - 17, y - WALL / 2, 34, WALL);
  ctx.lineWidth = 1.8;
  ctx.strokeRect(x - 17, y - WALL / 2, 34, WALL);
  line(ctx, x - 17, y, x + 17, y);
}

function mainDoor(ctx: Ctx, x: number, y: number): void {
  ctx.fillStyle = PAPER;
  ctx.fillRect(x - 32, y - WALL / 2 - 1, 64, WALL + 2);
  ctx.lineWidth = 2;
  for (const s of [-1, 1]) {
    line(ctx, x + s * 32, y, x + s * 32, y - 32);
    ctx.beginPath();
    ctx.arc(x + s * 32, y, 32, s < 0 ? -Math.PI / 2 : Math.PI, s < 0 ? 0 : Math.PI * 1.5);
    ctx.stroke();
  }
}

/** Vão na parede, folha aberta e o arco que ela varre. */
function drawDoor(ctx: Ctx, { x, y, side }: Passage): void {
  const half = DOOR_SIZE / 2;
  ctx.save();
  ctx.translate(x, y);
  // A folha abre para dentro do cômodo que a declara
  ctx.rotate({ top: 0, right: Math.PI / 2, bottom: Math.PI, left: -Math.PI / 2 }[side]);
  ctx.fillStyle = PAPER;
  ctx.fillRect(-half, -WALL / 2 - 1, DOOR_SIZE, WALL + 2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  line(ctx, -half, 0, -half, 40);
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(-half, 0, DOOR_SIZE, 40, 0, 0, Math.PI / 2);
  ctx.stroke();
  ctx.restore();
}

function line(ctx: Ctx, x1: number, y1: number, x2: number, y2: number): void {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function oval(ctx: Ctx, x: number, y: number, rx: number, ry = rx): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
}

/** Copa vista de cima: contorno em gomos. */
function crown(ctx: Ctx, x: number, y: number, r: number, lobes: number): void {
  ctx.beginPath();
  for (let i = 0; i < lobes; i++) {
    const a = (i / lobes) * Math.PI * 2;
    ctx.moveTo(x + Math.cos(a) * r + r * 0.42, y + Math.sin(a) * r);
    ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.42, 0, Math.PI * 2);
  }
  ctx.globalAlpha *= 0.75;
  ctx.stroke();
  ctx.globalAlpha /= 0.75;
}

/** Cada móvel visto de cima. `x` é o centro e `y` a frente, como em LAYOUT. */
function symbol(ctx: Ctx, piece: string, x: number, y: number): void {
  const [w, d] = FOOTPRINT[piece] ?? [0, 0];
  if (w === 0) return;
  const [l, t, r] = [x - w / 2, y - d, x + w / 2];
  const cy = y - d / 2;
  const box = () => ctx.strokeRect(l, t, w, d);
  switch (piece) {
    case 'bed': case 'bedRed': case 'bedMaster':
      box();
      ctx.strokeRect(l + 4, t + 4, w - 8, 9);
      line(ctx, l, t + 19, r, t + 19);
      break;
    case 'tree': case 'treeRed':
      crown(ctx, x, y - 6, 17, 8);
      oval(ctx, x, y - 6, 3);
      break;
    case 'plant': case 'bush':
      crown(ctx, x, y - 6, 7, 6);
      break;
    case 'flowerbed':
      box();
      for (let i = 0; i < 5; i++) oval(ctx, l + 6 + i * 8, cy + (i % 2 ? 2 : -2), 2.4);
      break;
    case 'hedge':
      for (let i = 0; i < 4; i++) oval(ctx, l + 6 + i * 12, cy, 7);
      break;
    case 'fountain':
      oval(ctx, x, cy, 32, 20);
      oval(ctx, x, cy, 25, 14);
      oval(ctx, x, cy, 6);
      break;
    case 'pond':
      oval(ctx, x, cy, w / 2, d / 2);
      oval(ctx, x, cy, w / 2 - 6, d / 2 - 5);
      for (const [dx, dy, len] of [[-36, -8, 26], [2, -2, 34], [-20, 9, 30]]) line(ctx, x + dx, cy + dy, x + dx + len, cy + dy);
      break;
    case 'boat':
      ctx.beginPath();
      ctx.moveTo(l, cy);
      ctx.quadraticCurveTo(x, cy - 22, r, cy);
      ctx.quadraticCurveTo(x, cy + 22, l, cy);
      ctx.stroke();
      for (const dx of [-14, 12]) line(ctx, x + dx, cy - 9, x + dx, cy + 9);
      break;
    case 'councilTable':
      oval(ctx, x, cy, w / 2, d / 2);
      oval(ctx, x, cy, w / 2 - 6, d / 2 - 5);
      break;
    case 'barrel': case 'candelabra': case 'globe': case 'lamp': case 'washtub':
      oval(ctx, x, cy, Math.max(4, w / 2), piece === 'washtub' ? 9 : undefined);
      oval(ctx, x, cy, Math.max(1.5, w / 2 - 4), piece === 'washtub' ? 5 : undefined);
      break;
    case 'chairFront': case 'chairBack': case 'chairLeft': case 'chairRight':
      ctx.strokeRect(x - 6, y - 11, 12, 11);
      line(ctx, x - 6, piece === 'chairBack' ? y - 2 : y - 9, x + 6, piece === 'chairBack' ? y - 2 : y - 9);
      break;
    case 'armchair': case 'sofa':
      ctx.strokeRect(l, y - 20, w, 20);
      ctx.strokeRect(l + 5, y - 14, w - 10, 14);
      if (piece === 'sofa') line(ctx, x, y - 14, x, y);
      break;
    case 'billiard':
      box();
      ctx.strokeRect(l + 5, t + 5, w - 10, d - 10);
      for (const px of [l + 5, x, r - 5]) for (const py of [t + 5, y - 5]) oval(ctx, px, py, 2.2);
      break;
    case 'piano':
      ctx.beginPath();
      ctx.moveTo(l, y);
      ctx.lineTo(l, t - 8);
      ctx.quadraticCurveTo(x, t - 14, x + 4, t);
      ctx.quadraticCurveTo(x + 10, t + 8, r, t + 7);
      ctx.lineTo(r, y);
      ctx.closePath();
      ctx.stroke();
      line(ctx, l, y - 5, r, y - 5);
      break;
    case 'stage':
      ctx.strokeRect(l, y - 62, w, 62);
      for (let py = y - 50; py < y - 8; py += 12) line(ctx, l, py, r, py);
      break;
    case 'stove':
      box();
      for (const px of [x - 8, x + 8]) for (const py of [cy - 4, cy + 4]) oval(ctx, px, py, 3);
      break;
    case 'tomb': case 'altar': case 'sarcophagus':
      ctx.strokeRect(l, y - Math.max(d, 18), w, Math.max(d, 18));
      line(ctx, x, y - Math.max(d, 18) + 3, x, y - 3);
      line(ctx, x - 5, y - Math.max(d, 18) + 7, x + 5, y - Math.max(d, 18) + 7);
      break;
    case 'shelf': case 'shelf2': case 'wineRack': case 'shelfLow': case 'medCabinet': case 'wardrobe':
      box();
      for (let px = l + 9; px < r - 4; px += 9) line(ctx, px, t, px, y);
      break;
    case 'crate': case 'safe': case 'hay':
      box();
      line(ctx, l, t, r, y);
      line(ctx, l, y, r, t);
      break;
    case 'pew': case 'bench':
      box();
      line(ctx, l, y - 4, r, y - 4);
      break;
    case 'statue':
      ctx.strokeRect(x - 9, y - 18, 18, 18);
      oval(ctx, x, y - 9, 5);
      break;
    case 'telescope':
      oval(ctx, x, cy, 15);
      line(ctx, x - 12, cy + 10, x + 14, cy - 13);
      break;
    case 'lever':
      box();
      break;
    default:
      box();
      if (w > 40) ctx.strokeRect(l + 4, t + 4, w - 8, d - 8);
  }
}

/** Rosa dos ventos. */
export function drawCompass(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineWidth = 1.5;
  oval(ctx, 0, 0, r * 0.62);
  oval(ctx, 0, 0, r * 0.54);
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    const long = i % 2 ? r * 0.5 : r;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, -long);
      ctx.lineTo(s * r * 0.15, -r * 0.16);
      ctx.lineTo(0, 0);
      ctx.closePath();
      if (s > 0) ctx.fill();
      else {
        ctx.fillStyle = PAPER;
        ctx.fill();
        ctx.fillStyle = INK;
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}
