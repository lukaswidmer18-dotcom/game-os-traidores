import Phaser from 'phaser';
import { LAYOUT } from '../data/layout';
import { nameOf } from '../data/npcs';
import { inRoom } from '../data/rooms';
import { Haunt } from '../data/routines';
import { ROOMS } from '../data/world';
import { VIEW } from '../design/constants';
import { sideMargin } from '../design/screen';
import { roomAt } from '../design/Lighting';
import { NPC } from '../entities/NPC';
import { audio } from '../systems/AudioSystem';
import { caughtListening, Chat, chatDue, drawChat, hauntOf, overhear, phaseOf } from '../systems/Household';
import { RunState } from '../systems/RunState';
import { label } from '../ui/kit';
import { NavGrid } from './nav';

interface Point { x: number; y: number }

/** Até onde a voz baixa chega, e de quão perto notam quem escuta. */
export const EARSHOT = 128;
const NOTICE = 46;
const NOTICE_RUNNING = 88;
const LINE_MS = 2900;
/** Se ninguém aparecer para ouvir, a conversa acaba sozinha. */
const PATIENCE = 70_000;

interface Host {
  nav: NavGrid;
  player(): Point & { running: boolean };
  busy(): boolean;
  actions(): { used: number; max: number };
  /** Hóspedes que têm outro compromisso com o jogador agora. */
  engaged(npc: NPC): boolean;
  /** O dia ainda está calmo demais para conversas (primeiros bilhetes). */
  quiet(): boolean;
  claimWorld<T extends Phaser.GameObjects.GameObject>(object: T): T;
  claimUI(object: Phaser.GameObjects.GameObject): void;
  toast(text: string): void;
  changed(): void;
}

/** Rotinas, resmungos e conversas às escondidas. */
export class HouseLife {
  private readonly haunts = new Map<string, Haunt>();
  private readonly muttered = new Set<string>();
  private phase = -1;
  private chatsMade = 0;
  private talk: { chat: Chat; pair: [NPC, NPC]; since: number; ready: boolean; line: number; next: number; announced: boolean } | null = null;
  private bubble: { text: Phaser.GameObjects.Text; npc: NPC } | null = null;
  private readonly ear: Phaser.GameObjects.Graphics;

  constructor(private readonly scene: Phaser.Scene, private readonly run: RunState, private readonly npcs: NPC[], private readonly host: Host) {
    this.ear = host.claimWorld(scene.add.graphics().setDepth(8.4));
    scene.time.addEvent({ delay: 900, loop: true, callback: () => this.direct() });
  }

  /** O que a pessoa está fazendo, se já chegou ao lugar dela. */
  doing(npc: NPC): string | null {
    return !npc.traveling && npc.held && !this.chatting(npc) ? (this.haunts.get(npc.data.id)?.doing ?? null) : null;
  }

  chatting(npc: NPC): boolean {
    return this.talk?.pair.includes(npc) ?? false;
  }

  /** Quem está em conversa reservada, para o mapa. */
  whispering(): string[] {
    return this.talk?.ready ? [...this.talk.chat.ids] : [];
  }

  /** Ponto do cômodo de onde não se interrompe a conversa que há nele. */
  quietSpot(roomId: string): Point | null {
    if (this.talk?.chat.room !== roomId) return null;
    const room = ROOMS.find((r) => r.id === roomId)!;
    const [a, b] = this.talk.pair;
    const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    // Em volta da conversa, à distância de quem ouve sem ser visto
    const ring = Array.from({ length: 12 }, (_, i) => this.host.nav.nearestFree({ x: middle.x + Math.cos((i * Math.PI) / 6) * 92, y: middle.y + Math.sin((i * Math.PI) / 6) * 92 }))
      .filter((p) => roomAt(p.x, p.y)?.id === room.id);
    const off = (p: Point) => Math.abs(Phaser.Math.Distance.BetweenPoints(p, middle) - 92);
    return ring.sort((p, q) => off(p) - off(q))[0] ?? null;
  }

  private direct(): void {
    const { used, max } = this.host.actions();
    const phase = phaseOf(used, max);
    if (phase !== this.phase) {
      this.phase = phase;
      for (const npc of this.npcs) this.haunts.set(npc.data.id, hauntOf(this.run, npc.data.id, phase));
    }
    for (const npc of this.npcs) if (!this.chatting(npc) && !this.host.engaged(npc) && !npc.traveling && !npc.held) this.send(npc);
    // Quem está parado há tempo demais dá uma volta e retorna
    if (Math.random() < 0.09) {
      const idle = Phaser.Utils.Array.GetRandom(this.npcs.filter((n) => n.held && !this.chatting(n) && !this.host.engaged(n) && !this.run.isTaken(n.data.id)));
      idle?.stroll();
    }
    for (const npc of this.npcs) {
      const haunt = this.haunts.get(npc.data.id)!;
      if (npc.held && !npc.traveling && !this.chatting(npc) && !this.host.engaged(npc) && !this.atHaunt(npc, haunt)) this.send(npc);
    }
    this.gather(phase);
  }

  private spotFor(npc: NPC, haunt: Haunt): Point {
    const room = ROOMS.find((r) => r.id === haunt.room)!;
    const places = (LAYOUT[room.id] ?? []).filter(([piece]) => piece === haunt.piece);
    const seat = this.npcs.indexOf(npc);
    const [, x, y] = places[seat % Math.max(1, places.length)] ?? ['', room.w / 2 + (seat % 2 ? 22 : -22), room.h * 0.66];
    // Dois na mesma peça ficam lado a lado
    const side = this.npcs.some((o) => o !== npc && this.npcs.indexOf(o) < seat && this.haunts.get(o.data.id)?.room === haunt.room && this.haunts.get(o.data.id)?.piece === haunt.piece) ? 26 : 0;
    return this.host.nav.nearestFree({ x: room.x + x + side, y: room.y + y + 16 });
  }

  private atHaunt(npc: NPC, haunt: Haunt): boolean {
    return Phaser.Math.Distance.BetweenPoints(npc, this.spotFor(npc, haunt)) < 14;
  }

  private send(npc: NPC): void {
    const haunt = this.haunts.get(npc.data.id)!;
    this.walk(npc, this.spotFor(npc, haunt), haunt.room, () => npc.hold(0, -1));
  }

  private walk(npc: NPC, goal: Point, roomId: string, then: () => void): void {
    const room = ROOMS.find((r) => r.id === roomId)!;
    const path = this.host.nav.path(npc, goal);
    if (path.length === 0) {
      npc.hold(0, 1);
      return;
    }
    npc.release();
    npc.roomId = room.id;
    npc.travelAlong(path, room, then);
  }

  // --- Conversas às escondidas ---

  private gather(phase: number): void {
    if (this.talk || this.host.quiet() || !chatDue(this.chatsMade, phase)) return;
    const here = roomAt(this.host.player().x, this.host.player().y)?.id;
    const busy = this.npcs.filter((n) => this.host.engaged(n)).map((n) => n.data.id);
    const chat = drawChat(this.run, this.chatsMade++, busy, [...this.run.visited].filter((id) => id !== here && id !== 'basement' && id !== 'crypt'));
    if (!chat) return;
    const pair = chat.ids.map((id) => this.npcs.find((n) => n.data.id === id)!) as [NPC, NPC];
    const room = ROOMS.find((r) => r.id === chat.room)!;
    this.talk = { chat, pair, since: this.scene.time.now, ready: false, line: -1, next: 0, announced: false };
    let arrived = 0;
    pair.forEach((npc, i) => {
      const goal = this.host.nav.nearestFree({ x: room.x + room.w / 2 + (i ? 17 : -17), y: room.y + room.h * 0.6 });
      npc.pace = 70;
      this.walk(npc, goal, room.id, () => {
        npc.hold(i ? -1 : 1, 0);
        if (++arrived === 2 && this.talk?.chat === chat) Object.assign(this.talk, { ready: true, since: this.scene.time.now });
      });
    });
  }

  /** Chamado a cada quadro: quem ouve, de onde, e se foi notado. */
  update(time: number): void {
    this.ear.clear();
    this.followSpeaker();
    const { talk } = this;
    if (!talk) {
      this.mutter();
      return;
    }
    const [a, b] = talk.pair;
    const player = this.host.player();
    const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const distance = Phaser.Math.Distance.BetweenPoints(player, middle);
    if (!talk.ready || this.host.busy()) {
      if (time - talk.since > PATIENCE) this.end();
      return;
    }
    if (!talk.announced) {
      talk.announced = true;
      audio.blip();
      this.host.toast(`Vozes baixas ${inRoom(talk.chat.room)}. Dá para ouvir, se não notarem você.`);
      this.host.changed();
    }
    if (distance < (player.running ? NOTICE_RUNNING : NOTICE)) {
      this.interrupt();
      return;
    }
    const same = roomAt(player.x, player.y)?.id === talk.chat.room;
    const hears = distance < EARSHOT * (same ? 1 : 0.8);
    if (!hears) {
      // Longe, só um murmúrio; a conversa espera pelo ouvinte
      if (talk.line < 0 && time > talk.next) {
        talk.next = time + 2400;
        this.say(Math.random() < 0.5 ? a : b, '...', 1700);
      }
      if (time - talk.since > PATIENCE) this.end();
      return;
    }
    this.drawEar(player, middle, talk);
    if (talk.line >= 0 && time < talk.next) return;
    talk.line++;
    const line = talk.chat.lines[talk.line];
    if (!line) {
      this.host.toast(overhear(this.run, talk.chat));
      audio.stinger('discovery');
      this.end();
      return;
    }
    talk.next = time + LINE_MS;
    const speaker = line.who === a.data.id ? a : b;
    this.say(speaker, line.text, LINE_MS - 150);
    audio.voice(speaker.data.voice);
  }

  /** Arco pontilhado entre o ouvinte e a conversa, um ponto por fala. */
  private drawEar(player: Point, middle: Point, talk: NonNullable<HouseLife['talk']>): void {
    const total = talk.chat.lines.length;
    this.ear.lineStyle(1, 0xffe7ac, 0.25).strokeCircle(middle.x, middle.y, NOTICE);
    for (let i = 0; i < total; i++) {
      this.ear.fillStyle(0x1a1020, 0.9).fillCircle(player.x - (total - 1) * 4 + i * 8, player.y - 30, 3.4);
      this.ear.fillStyle(i <= talk.line ? 0xffe7ac : 0x6a5c70, 1).fillCircle(player.x - (total - 1) * 4 + i * 8, player.y - 30, 2.3);
    }
  }

  /** O jogador falou com um dos dois, ou chegou perto demais. */
  interrupt(): void {
    if (!this.talk?.ready) return;
    this.host.toast(caughtListening(this.run, this.talk.chat));
    audio.heartbeat();
    this.say(this.talk.pair[0], 'Depois.', 1300);
    this.end();
  }

  /** Alguém tirou um dos dois da conversa por outro motivo. */
  cancel(npc: NPC): void {
    if (this.chatting(npc)) this.end();
  }

  private end(): void {
    if (!this.talk) return;
    const { pair } = this.talk;
    this.talk = null;
    for (const npc of pair) {
      npc.pace = 34;
      npc.release();
    }
    this.host.changed();
  }

  /** Falas soltas de quem está ocupado: uma por lugar, na primeira vez que se entra. */
  private mutter(): void {
    if (this.host.busy()) return;
    const player = this.host.player();
    const here = roomAt(player.x, player.y)?.id;
    const npc = this.npcs.find((n) => n.held && !n.traveling && roomAt(n.x, n.y)?.id === here && Phaser.Math.Distance.BetweenPoints(n, player) < 110
      && !this.muttered.has(`${n.data.id}:${this.phase}`) && this.haunts.has(n.data.id) && this.atHaunt(n, this.haunts.get(n.data.id)!));
    if (!npc || this.bubble?.text.active) return;
    this.muttered.add(`${npc.data.id}:${this.phase}`);
    this.say(npc, this.haunts.get(npc.data.id)!.mutter, 2400);
  }

  /** A fala é da interface, não do mundo: continua legível num cômodo escuro. */
  private say(npc: NPC, text: string, ms: number): void {
    this.bubble?.text.destroy();
    const bubble = label(this.scene, 0, 0, text, {
      size: 15, color: '#1a1020', backgroundColor: '#efe0c0', padding: { x: 8, y: 4 }, wrap: 230, align: 'center', lineSpacing: 0,
    }).setOrigin(0.5, 1).setDepth(7).setAlpha(0);
    this.host.claimUI(bubble);
    this.bubble = { text: bubble, npc };
    this.followSpeaker();
    this.scene.tweens.add({ targets: bubble, alpha: 1, duration: 160 });
    this.scene.tweens.add({ targets: bubble, alpha: 0, delay: ms, duration: 240, onComplete: () => bubble.destroy() });
  }

  private followSpeaker(): void {
    if (!this.bubble?.text.active) return;
    const { text, npc } = this.bubble;
    const cam = this.scene.cameras.main;
    const scale = cam.zoom / VIEW.scale;
    text.setPosition((npc.x - cam.worldView.x) * scale - sideMargin(), (npc.y - 32 - cam.worldView.y) * scale);
  }

  /** Para o objetivo na tela e o bilhete. */
  chatPlace(): { room: string; names: string } | null {
    return this.talk?.ready ? { room: this.talk.chat.room, names: this.talk.chat.ids.map(nameOf).join(' e ') } : null;
  }
}
