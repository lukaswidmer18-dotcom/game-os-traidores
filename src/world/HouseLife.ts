import Phaser from 'phaser';
import { LAYOUT } from '../data/layout';
import { nameOf } from '../data/npcs';
import { inRoom } from '../data/rooms';
import { Haunt } from '../data/routines';
import { ROOMS, SECRET_ROOMS } from '../data/world';
import { VIEW } from '../design/constants';
import { sideMargin } from '../design/screen';
import { roomAt } from '../design/Lighting';
import { NPC } from '../entities/NPC';
import { audio } from '../systems/AudioSystem';
import { caughtListening, Chat, chatDue, drawChat, hauntOf, muffle, overhear, phaseOf } from '../systems/Household';
import { RunState } from '../systems/RunState';
import { fresh } from '../systems/Lines';
import { VOICES } from '../data/voices';
import { label } from '../ui/kit';
import { NavGrid } from './nav';

interface Point { x: number; y: number }

/** Até onde se entende a voz baixa, com ou sem parede no meio. */
export const EARSHOT = 150;
/** Até onde chegam palavras soltas, e até onde se ouve que há alguém falando. */
const SCRAPS = 235;
const MURMUR = 380;
/** De quão perto notam quem escuta. */
const NOTICE = 46;
const WARNING = 74;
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
  /** Conversas que já houve hoje, numa partida retomada. */
  chatsMade?: number;
  claimWorld<T extends Phaser.GameObjects.GameObject>(object: T): T;
  claimUI(object: Phaser.GameObjects.GameObject): void;
  toast(text: string): void;
  /** Ouviu tudo: mostra o que ficou, com calma. */
  heard(chat: Chat, note: string): void;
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
  /** Onde o jogador está em relação à conversa: muda o objetivo na tela. */
  private reach: 'far' | 'scraps' | 'hearing' | 'warning' = 'far';
  private scrap = 0;

  constructor(private readonly scene: Phaser.Scene, private readonly run: RunState, private readonly npcs: NPC[], private readonly host: Host) {
    this.chatsMade = host.chatsMade ?? 0;
    // Da interface: precisa aparecer mesmo num cômodo escuro
    this.ear = scene.add.graphics().setDepth(6.5);
    host.claimUI(this.ear);
    scene.time.addEvent({ delay: 900, loop: true, callback: () => this.direct() });
  }

  /** Quantas conversas contam como feitas. A que está no meio volta a acontecer. */
  chatsDone(): number {
    return this.talk ? this.chatsMade - 1 : this.chatsMade;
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
    const chat = drawChat(this.run, this.chatsMade++, busy, [...this.run.visited].filter((id) => id !== here && !SECRET_ROOMS.has(id)));
    if (!chat) return;
    const pair = chat.ids.map((id) => this.npcs.find((n) => n.data.id === id)!) as [NPC, NPC];
    const room = ROOMS.find((r) => r.id === chat.room)!;
    this.talk = { chat, pair, since: this.scene.time.now, ready: false, line: -1, next: 0, announced: false };
    this.reach = 'far';
    this.scrap = 0;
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

  /** Com uma caixa aberta por cima, os círculos somem. */
  rest(): void {
    this.ear.clear();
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
      if (!talk.ready && time - talk.since > PATIENCE) this.end();
      return;
    }
    if (!talk.announced) {
      talk.announced = true;
      audio.blip();
      this.host.toast(`Vozes baixas ${inRoom(talk.chat.room)}. Chegue perto para entender, mas não tão perto que notem você.`);
      this.host.changed();
    }
    if (distance < (player.running ? NOTICE_RUNNING : NOTICE)) {
      this.interrupt();
      return;
    }
    const reach = distance < WARNING ? 'warning' : distance < EARSHOT ? 'hearing' : distance < SCRAPS ? 'scraps' : 'far';
    if (reach !== this.reach) {
      this.reach = reach;
      this.host.changed();
    }
    // Com o jogador por perto, a conversa espera; longe, ela acaba e o jogo diz que acabou
    if (reach !== 'far') talk.since = time;
    else if (time - talk.since > PATIENCE) {
      this.host.toast(`As vozes ${inRoom(talk.chat.room)} se calaram. O que era, você não ouviu.`);
      this.end();
      return;
    }
    if (distance < MURMUR) this.drawEar(player, middle, talk, time);
    const pan = Phaser.Math.Clamp((middle.x - player.x) / 200, -0.8, 0.8);
    if (reach === 'far' || reach === 'scraps') {
      if (time < talk.next) return;
      const line = talk.chat.lines[(Math.max(0, talk.line) + this.scrap++) % talk.chat.lines.length];
      const speaker = line.who === a.data.id ? a : b;
      const near = Phaser.Math.Clamp(1 - (distance - EARSHOT) / (MURMUR - EARSHOT), 0, 1);
      if (near > 0) this.speak(speaker, 9, 0.25 + near * 0.4, pan, 500 + near * 700);
      speaker.speak(1700);
      this.say(speaker, reach === 'scraps' ? muffle(line.text, this.run.seed + line.text.length) : '...', 2100);
      talk.next = time + 2600;
      return;
    }
    // Vinha de longe: a primeira frase inteira começa já
    if (this.scrap > 0) {
      this.scrap = 0;
      talk.next = Math.min(talk.next, time + 250);
      if (talk.line >= 0) talk.line--;
    }
    if (time < talk.next) return;
    talk.line++;
    const line = talk.chat.lines[talk.line];
    if (!line) {
      const { chat } = talk;
      const note = overhear(this.run, chat);
      audio.stinger('discovery');
      this.end();
      this.host.heard(chat, note);
      return;
    }
    talk.next = time + LINE_MS;
    const speaker = line.who === a.data.id ? a : b;
    speaker.speak(LINE_MS - 400);
    this.say(speaker, line.text, LINE_MS - 150);
    this.speak(speaker, Math.min(20, Math.ceil(line.text.length / 3)), 0.85, pan);
  }

  /** Uma frase são várias sílabas, vindas do lado de quem fala. */
  private speak(npc: NPC, syllables: number, gain: number, pan: number, cutoff?: number): void {
    for (let i = 0; i < syllables; i++) {
      if (i % 5 === 4) continue; // respiro entre palavras
      this.scene.time.delayedCall(i * 95, () => this.talk && audio.murmur(npc.data.voice, gain, pan, cutoff));
    }
  }

  private toScreen(p: Point): Point & { unit: number } {
    const cam = this.scene.cameras.main;
    const unit = cam.zoom / VIEW.scale;
    return { x: (p.x - cam.worldView.x) * unit - sideMargin(), y: (p.y - cam.worldView.y) * unit, unit };
  }

  /**
   * Dois círculos no chão, em volta da conversa: dentro do dourado se entende,
   * dentro do vermelho notam você. Sobre o jogador, um ponto por frase ouvida.
   */
  private drawEar(player: Point, middle: Point, talk: NonNullable<HouseLife['talk']>, time: number): void {
    const { ear } = this;
    const at = this.toScreen(middle);
    const inside = this.reach === 'hearing' || this.reach === 'warning';
    const ring = (radius: number, color: number, alpha: number, dashes: number, spin: number) => {
      const r = radius * at.unit;
      ear.fillStyle(color, alpha * 0.1).fillCircle(at.x, at.y, r);
      // Contorno escuro por baixo: aparece no mármore claro e na madeira escura
      for (const [width, tone, strength] of [[5, 0x120810, alpha * 0.6], [2.5, color, alpha]] as const) {
        ear.lineStyle(width, tone, strength);
        for (let i = 0; i < dashes; i++) {
          const from = (i / dashes) * Math.PI * 2 + spin;
          ear.beginPath().arc(at.x, at.y, r, from, from + (Math.PI / dashes) * 1.1).strokePath();
        }
      }
    };
    ring(EARSHOT, 0xffd98a, (inside ? 0.45 : 0.8) + 0.12 * Math.sin(time / 260), 40, time / 9000);
    ring(NOTICE, 0xf0604c, this.reach === 'warning' ? 0.85 + 0.15 * Math.sin(time / 90) : inside ? 0.8 : 0.4, 16, 0);
    if (!inside && talk.line < 0) return;
    const head = this.toScreen({ x: player.x, y: player.y - 30 });
    const total = talk.chat.lines.length;
    for (let i = 0; i < total; i++) {
      const x = head.x - (total - 1) * 6 + i * 12;
      ear.fillStyle(0x1a1020, 0.95).fillCircle(x, head.y, 5);
      ear.fillStyle(i <= talk.line ? 0xffe7ac : 0x6a5c70, 1).fillCircle(x, head.y, 3.4);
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
    this.ear.clear();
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
    const { mutter } = this.haunts.get(npc.data.id)!;
    this.say(npc, this.run.isTaken(npc.data.id) ? mutter : fresh(`${npc.data.id}:resmungo:${mutter}`, [mutter, ...VOICES[npc.data.id].mutter]), 2400);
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
    const at = this.toScreen({ x: npc.x, y: npc.y - 32 });
    // Quem fala pode estar fora da tela: o balão fica na borda, do lado de onde vem a voz
    text.setPosition(
      Phaser.Math.Clamp(at.x, text.width / 2 + 10 - sideMargin(), VIEW.w + sideMargin() - text.width / 2 - 10),
      Phaser.Math.Clamp(at.y, text.height + 40, VIEW.h - 60),
    );
  }

  /** O que fazer agora em relação às vozes. */
  hint(): string | null {
    if (!this.talk?.ready) return null;
    return {
      far: `Vozes baixas ${inRoom(this.talk.chat.room)}. Aproxime-se para escutar.`,
      scraps: 'Só chegam palavras soltas. Entre no círculo dourado.',
      hearing: 'Você está ouvindo. Espere a conversa terminar.',
      warning: 'Perto demais: se entrar no círculo vermelho, vão notar você.',
    }[this.reach];
  }

  /** Para o objetivo na tela e o bilhete. */
  chatPlace(): { room: string; names: string } | null {
    return this.talk?.ready ? { room: this.talk.chat.room, names: this.talk.chat.ids.map(nameOf).join(' e ') } : null;
  }
}
