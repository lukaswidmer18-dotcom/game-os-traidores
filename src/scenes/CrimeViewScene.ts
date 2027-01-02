import { say } from '../remote/names';
import Phaser from 'phaser';
import { HALF, hintView, propView, roomView, Shade, shadeView, tableView } from '../assets/sceneArt';
import { ensurePortraits } from '../assets/portraits';
import { calm } from '../cinematics/stagecraft';
import { OBSERVATIONS } from '../data/evidence';
import { inRoom } from '../data/rooms';
import type { Act, Happened, Moment } from '../data/scenes';
import { REBUILT } from '../data/scenes';
import type { TraitKind } from '../data/traits';
import { UI, VIEW, WIDE } from '../design/constants';
import { pin, sideMargin } from '../design/screen';
import { audio } from '../systems/AudioSystem';
import type { RunState } from '../systems/RunState';
import { alreadyKnown, canExamine, examineScene, Find, happened, hasLooked, isRebuilt, lookAt, sceneFinds, sceneMoments, sceneSummary } from '../systems/Search';
import { findingCard } from '../ui/ExaminePanel';
import { button, heading, label, panel, Typewriter, useLogicalView, vignette } from '../ui/kit';

const PX = 3;
const CX = VIEW.w / 2;
const CY = VIEW.h / 2;
const PAN = 118;
const ACT_MS = 2600;

type At = [number, number];
/** Onde fica cada momento, na ordem, em pixels da pintura. */
const SPOTS: Record<Happened, [At, At, At]> = {
  murder: [[-98, 136], [0, 132], [100, 130]],
  failed: [[-98, 136], [0, 134], [100, 130]],
  theft: [[-112, 46], [-40, 62], [84, 136]],
  poison: [[-118, 50], [14, 106], [86, 106]],
  arson: [[-112, 60], [92, 130], [0, 136]],
  blackmail: [[-92, 134], [0, 52], [88, 130]],
  kidnap: [[-98, 126], [0, 136], [92, 46]],
  mail: [[-70, 106], [20, 62], [112, 46]],
  stoker: [[-100, 132], [34, 82], [104, 124]],
  brake: [[-100, 132], [4, 82], [88, 138]],
};
const TRACES: Record<TraitKind, At> = { hand: [-62, 72], hair: [60, 72], shoes: [-46, 121], scent: [46, 121] };
const MOVED: Partial<Record<Happened, Partial<Record<TraitKind, At>>>> = {
  theft: { hand: [84, 66], hair: [70, 88], shoes: [-76, 132], scent: [-22, 138] },
  poison: { shoes: [-70, 134], scent: [-34, 142] },
  kidnap: { hair: [52, 76] },
  stoker: { hair: [84, 62], shoes: [-46, 136], scent: [34, 136] },
  brake: { hand: [-46, 70], hair: [64, 72], shoes: [-42, 138], scent: [34, 140] },
  mail: { hand: [-22, 72], hair: [72, 76], shoes: [-30, 136], scent: [60, 130] },
};

interface Data {
  run: RunState;
  spend: () => boolean;
  done: (note: string | null) => void;
}

interface Spot {
  x: number;
  y: number;
  title: string;
  mark: Phaser.GameObjects.Arc;
  moment?: number;
  find?: Find;
  pick: () => void;
}

/**
 * A cena do crime pelos olhos de quem investiga. A lanterna segue o ponteiro;
 * clicar numa coisa traz de volta aquele momento da noite, em sombras. Olhar é
 * de graça. A lupa, que dá um traço do culpado, gasta uma ação e serve uma vez.
 */
export class CrimeViewScene extends Phaser.Scene {
  private data_!: Data;
  private world!: Phaser.GameObjects.Container;
  private beam!: Phaser.GameObjects.Image;
  private warm!: Phaser.GameObjects.Image;
  private spots: Spot[] = [];
  private moments: Moment[] = [];
  private aim = { x: CX, y: CY };
  /** Para onde a cabeça vai: ponto do cômodo e aproximação. */
  private eye = { x: 0, y: 0, zoom: 1 };
  private pan = 0;
  private busy: 'no' | 'look' | 'ask' | 'card' | 'film' = 'no';
  private overlay: Phaser.GameObjects.Container | null = null;
  private ghosts: Phaser.GameObjects.Image[] = [];
  private timers: Phaser.Time.TimerEvent[] = [];
  private next: (() => void) | null = null;
  /** A noite que desce sobre o cômodo enquanto as sombras agem. */
  private dusk!: Phaser.GameObjects.Rectangle;
  private tag!: Phaser.GameObjects.Text;
  private sub!: Phaser.GameObjects.Text;
  private replay: Phaser.GameObjects.Container | null = null;
  private type: Typewriter | null = null;
  private note: string | null = null;
  private gone = false;
  private held: Record<string, Phaser.Input.Keyboard.Key> = {};

  constructor() {
    super({ key: 'CrimeViewScene' });
  }

  create(data: Data): void {
    this.data_ = data;
    this.spots = [];
    this.ghosts = [];
    this.timers = [];
    this.overlay = this.replay = this.next = this.type = null;
    this.note = null;
    this.gone = false;
    this.busy = 'no';
    this.pan = 0;
    this.aim = { x: CX, y: CY };
    this.eye = { x: 0, y: 0, zoom: 1.12 };
    ensurePortraits(this);
    useLogicalView(this.cameras.main);
    this.cameras.main.setBackgroundColor('#05020a');
    const { run } = data;
    this.moments = sceneMoments(run);
    this.buildRoom();
    this.buildLight();
    this.buildFrame();
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.point(p));
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.point(p));
    const keys = this.input.keyboard!;
    this.held = keys.addKeys('LEFT,RIGHT,UP,DOWN,A,D,W,S') as Record<string, Phaser.Input.Keyboard.Key>;
    keys.on('keydown', (e: KeyboardEvent) => !e.repeat && this.key(e.key));
    this.cameras.main.fadeIn(420, 3, 1, 8);
    this.tweens.add({ targets: this.eye, zoom: 1, duration: 1100, ease: 'Sine.easeOut' });
    audio.startAmbient('scene');
    audio.creak();
  }

  private point(p: Phaser.Input.Pointer): void {
    const at = this.cameras.main.getWorldPoint(p.x, p.y);
    this.aim = { x: at.x, y: at.y };
  }

  private key(key: string): void {
    if (key === 'Escape') {
      if (this.busy === 'no') this.leave();
      else this.release();
      return;
    }
    if (['e', 'E', 'Enter', ' '].includes(key)) {
      if (this.next) this.next();
      else if (this.busy === 'no') this.nearest()?.pick();
      return;
    }
    if (this.busy === 'no') this.spots.filter((s) => s.mark.visible)[Number(key) - 1]?.pick();
  }

  // --- O cômodo ---

  private buildRoom(): void {
    const { run } = this.data_;
    const what = happened(run);
    this.world = this.add.container(CX, CY, [this.add.image(0, 0, roomView(this, run.lastNight.crimeRoom)).setScale(PX)]);
    if (what === 'murder') this.world.add(this.add.ellipse(6, (152 - 94) * PX, 330, 46, 0x3a0d12, 0.55));
    const table = { poison: 50, mail: -76 }[what as string];
    if (table) this.world.add(this.add.image(table * PX, (118 - 94) * PX, tableView(this)).setOrigin(0.5, 4 / 60).setScale(PX));
    // As coisas pequenas entram depois, por cima das grandes: o clique cai nelas
    this.moments.forEach((moment, i) => {
      const [u, v] = SPOTS[what][i];
      const wide = { body: [330, 90], bed: [250, 120], ash: [250, 70] }[moment.prop as string] ?? [120, 100];
      this.addSpot(u, v, propView(this, moment.prop), wide[0], wide[1], moment.title, { moment: i }, () => this.look(i));
    });
    for (const find of sceneFinds(run)) {
      const [u, v] = MOVED[what]?.[find.kind] ?? TRACES[find.kind];
      this.addSpot(u, v, hintView(this, find.kind), 46, 46, OBSERVATIONS[find.kind].title, { find }, () => this.offer(find, u, v));
    }
    this.dusk = this.add.rectangle(0, 0, HALF * 2 * PX, 188 * PX, 0x070b22, 1).setAlpha(0);
    this.world.add(this.dusk);
    this.refreshMarks();
  }

  private addSpot(u: number, v: number, texture: string, w: number, h: number, title: string, what: { moment?: number; find?: Find }, pick: () => void): void {
    const [x, y] = [u * PX, (v - 94) * PX];
    const image = this.add.image(x, y, texture).setScale(PX);
    if (what.moment !== undefined) image.setOrigin(0.5, 42 / 76);
    const mark = this.add.circle(x, y, 5, 0xffdf9a, 0.9).setStrokeStyle(2, 0x120a10, 0.7);
    this.tweens.add({ targets: mark, scale: 1.5, alpha: 0.45, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const zone = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
    say(zone, () => (this.busy === 'no' && mark.visible ? title : ''), () => (what.find ? 'precisa da lupa' : hasLooked(this.data_.run, what.moment!) ? 'já visto' : ''));
    zone.on('pointerdown', () => this.busy === 'no' && pick());
    this.world.add([image, mark, zone]);
    this.spots.push({ x, y, title, mark, pick, ...what });
    this.spots.sort((a, b) => a.x - b.x);
  }

  private refreshMarks(): void {
    const { run } = this.data_;
    const lens = canExamine(run);
    for (const spot of this.spots) {
      if (spot.find) spot.mark.setVisible(lens).setFillStyle(0xff9a5c);
      else if (hasLooked(run, spot.moment!)) spot.mark.setFillStyle(0x8a7c88);
    }
    this.replay?.destroy(true);
    this.replay = null;
    if (!isRebuilt(run)) return;
    this.replay = this.add.container(0, 0, [button(this, CX, 522, 230, 34, 'Ver a noite inteira', () => this.busy === 'no' && this.film(), { size: 16, tone: 'gold' }).root]).setDepth(30);
  }

  // --- A lanterna ---

  private buildLight(): void {
    const paint = (key: string, stops: Array<[number, string]>) => {
      if (this.textures.exists(key)) return;
      const canvas = this.textures.createCanvas(key, 256, 192)!;
      const g = canvas.context.createRadialGradient(128, 96, 2, 128, 96, 40);
      for (const [at, color] of stops) g.addColorStop(at, color);
      canvas.context.fillStyle = g;
      canvas.context.fillRect(0, 0, 256, 192);
      canvas.refresh();
      canvas.setFilter(Phaser.Textures.FilterMode.LINEAR);
    };
    paint('escuro-em-volta', [[0, 'rgba(5,2,14,0)'], [0.3, 'rgba(5,2,14,0.04)'], [0.62, 'rgba(5,2,14,0.4)'], [1, 'rgba(5,2,14,0.66)']]);
    paint('luz-na-mao', [[0, 'rgba(255,190,110,0.26)'], [0.5, 'rgba(255,150,70,0.1)'], [1, 'rgba(255,130,60,0)']]);
    this.warm = this.add.image(CX, CY, 'luz-na-mao').setScale(8).setBlendMode(Phaser.BlendModes.ADD).setDepth(9);
    this.beam = this.add.image(CX, CY, 'escuro-em-volta').setScale(11).setDepth(10);
    vignette(this, '3,1,8', 0.8).setDepth(11);
    for (let i = 0; i < 16; i++) {
      const mote = this.add.rectangle(WIDE.x + ((i * 211) % WIDE.w), 60 + ((i * 97) % 380), 2, 2, 0xffe2b0, 0.3).setDepth(9);
      this.tweens.add({ targets: mote, x: mote.x + 40 - (i % 3) * 40, y: mote.y - 40, alpha: 0, duration: 4200 + i * 260, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  private buildFrame(): void {
    const { run } = this.data_;
    const place = inRoom(run.lastNight.crimeRoom);
    const title = heading(this, 22, 14, `${place.charAt(0).toUpperCase()}${place.slice(1)}`, 28).setDepth(30).setShadow(0, 2, '#000', 6);
    this.sub = label(this, 24, 50, '', { size: 16, color: UI.text }).setDepth(30).setShadow(0, 1, '#000', 4);
    const out = button(this, VIEW.w - 66, 30, 104, 30, 'Sair [Esc]', () => (this.busy === 'no' ? this.leave() : this.release()), { size: 15 });
    out.root.setDepth(45);
    pin(this, -1, title, this.sub);
    pin(this, 1, out.root);
    this.tag = label(this, 0, 0, '', { size: 17, fontStyle: 'bold', align: 'center' }).setOrigin(0.5, 1).setDepth(30).setShadow(0, 1, '#000', 5);
    this.status();
  }

  private status(): void {
    const { run } = this.data_;
    const seen = [0, 1, 2].filter((i) => hasLooked(run, i)).length;
    this.sub.setText(`Momentos da noite: ${seen} de 3.  ${canExamine(run) ? 'A lupa serve para uma coisa hoje.' : 'A lupa já foi usada hoje.'}`);
  }

  update(_: number, delta: number): void {
    const step = Math.min(delta, 60) * 0.42;
    const { LEFT, RIGHT, UP, DOWN, A, D, W, S } = this.held;
    if (this.busy === 'no') {
      const edge = sideMargin();
      this.aim.x = Phaser.Math.Clamp(this.aim.x + (Number(RIGHT.isDown || D.isDown) - Number(LEFT.isDown || A.isDown)) * step, -edge, VIEW.w + edge);
      this.aim.y = Phaser.Math.Clamp(this.aim.y + (Number(DOWN.isDown || S.isDown) - Number(UP.isDown || W.isDown)) * step, 0, VIEW.h);
    }
    const ease = 1 - Math.exp(-delta / 170);
    const want = this.busy === 'no' ? Phaser.Math.Clamp((this.aim.x - CX) / CX, -1, 1) * PAN : 0;
    this.pan += (want - this.pan) * ease;
    const { zoom } = this.eye;
    const roomX = Math.max(0, HALF * PX - (CX + sideMargin()) / zoom);
    const roomY = Math.max(0, 94 * PX - CY / zoom);
    const sway = calm() ? 0 : Math.sin(this.time.now / 1100) * 1.4;
    const x = Phaser.Math.Clamp(this.eye.x + this.pan, -roomX, roomX);
    const y = Phaser.Math.Clamp(this.eye.y + sway, -roomY, roomY);
    this.world.setScale(zoom).setPosition(CX - x * zoom, CY - y * zoom);
    const goal = this.busy === 'no' ? this.aim : { x: CX, y: 250 };
    this.beam.x += (goal.x - this.beam.x) * ease * 1.6;
    this.beam.y += (goal.y - this.beam.y) * ease * 1.6;
    this.beam.setScale(11 + Math.sin(this.time.now / 90) * 0.06 + (this.busy === 'no' ? 0 : 2));
    this.warm.setPosition(this.beam.x, this.beam.y);
    const near = this.busy === 'no' ? this.nearest() : null;
    this.tag.setVisible(!!near);
    if (near) {
      // Trocar a cor redesenha o texto: só quando muda de coisa
      if (this.tag.text !== near.title) this.tag.setText(near.title).setColor(near.find ? '#ffb98a' : UI.text);
      this.tag.setPosition(Phaser.Math.Clamp(this.world.x + near.x, 70 - sideMargin(), VIEW.w - 70 + sideMargin()), this.world.y + near.y - 16);
    }
  }

  private nearest(): Spot | null {
    let best: Spot | null = null;
    let far = 74;
    for (const spot of this.spots) {
      if (!spot.mark.visible) continue;
      const d = Math.hypot(this.world.x + spot.x - this.aim.x, this.world.y + spot.y - this.aim.y);
      if (d < far) [best, far] = [spot, d];
    }
    return best;
  }

  // --- Olhar ---

  private focus(x: number, y: number, zoom: number): void {
    this.tweens.killTweensOf(this.eye);
    this.tweens.add({ targets: this.eye, x, y, zoom, duration: 650, ease: 'Sine.easeInOut' });
  }

  private caption(title: string, text: string, done: string | null): Phaser.GameObjects.Container {
    const words = label(this, 122, 474, '', { size: 18, wrap: 560, lineSpacing: 2 });
    const parts: Phaser.GameObjects.GameObject[] = [panel(this, 100, 434, 600, 112, 0.95), label(this, 122, 446, title, { size: 19, color: UI.gold, fontStyle: 'bold' }), words];
    if (done) parts.push(button(this, 630, 459, 112, 26, done, () => this.next?.(), { size: 14 }).root);
    this.type?.stop();
    this.type = new Typewriter(this, words);
    this.type.play(text);
    const box = this.add.container(0, 0, parts).setDepth(40);
    this.overlay?.destroy(true);
    this.overlay = box;
    return box;
  }

  private look(i: number): void {
    const moment = this.moments[i];
    const spot = this.spots.find((s) => s.moment === i)!;
    this.busy = 'look';
    const whole = lookAt(this.data_.run, i);
    audio.page();
    this.focus(spot.x, 40, 1.24);
    this.replay?.setVisible(false);
    this.caption(moment.title, moment.text, 'Seguir [E]');
    this.later(520, () => this.play(moment.act, spot.x));
    this.next = () => {
      if (this.type?.skip()) return;
      this.release();
      if (whole) this.later(450, () => this.busy === 'no' && this.film());
    };
  }

  /** Um rastro: antes de gastar a ação, diz o que ele ensina. */
  private offer(find: Find, u: number, v: number): void {
    const { run, spend } = this.data_;
    if (!canExamine(run)) return;
    this.busy = 'ask';
    audio.page();
    this.focus(u * PX, (v - 94) * PX, 1.7);
    this.replay?.setVisible(false);
    const box = this.caption(OBSERVATIONS[find.kind].title, `${OBSERVATIONS[find.kind].teaches}.${alreadyKnown(run, find.kind) ? ' Você já tem algo sobre isto.' : ''} A lupa só serve para uma coisa por dia.`, null);
    const use = () => {
      if (!spend()) {
        this.leave();
        return;
      }
      examineScene(run, find);
      this.note = 'O achado está no Livro.';
      audio.chime();
      this.busy = 'card';
      this.type?.stop();
      this.overlay?.destroy(true);
      this.overlay = findingCard(this, run, find, () => this.release()).setDepth(40);
      this.next = () => this.release();
    };
    this.next = use;
    box.add([button(this, 268, 522, 276, 30, 'Usar a lupa (1 ação) [E]', use, { size: 15, tone: 'gold' }).root, button(this, 560, 522, 200, 30, 'Voltar', () => this.release(), { size: 15 }).root]);
  }

  private release(): void {
    this.type?.stop();
    this.overlay?.destroy(true);
    this.overlay = this.next = this.type = null;
    for (const timer of this.timers) timer.remove();
    this.timers = [];
    for (const ghost of this.ghosts) ghost.destroy();
    this.ghosts = [];
    this.tweens.killTweensOf(this.dusk);
    this.tweens.add({ targets: this.dusk, alpha: 0, duration: 200 });
    this.busy = 'no';
    this.focus(0, 0, 1);
    this.status();
    this.refreshMarks();
  }

  private film(): void {
    this.busy = 'film';
    this.replay?.setVisible(false);
    audio.stinger('discovery');
    this.caption(REBUILT.title, sceneSummary(this.data_.run), 'Seguir [E]');
    this.focus(0, 24, 1.06);
    this.moments.forEach((moment, i) => this.later(500 + i * ACT_MS, () => {
      const spot = this.spots.find((s) => s.moment === i)!;
      this.focus(spot.x * 0.4, 24, 1.06);
      this.play(moment.act, spot.x);
    }));
    this.next = () => this.type?.skip() || this.release();
  }

  // --- As sombras da noite ---

  private later(ms: number, run: () => void): void {
    this.timers.push(this.time.delayedCall(ms, run));
  }

  private ghost(shade: Shade, x: number, left = false): Phaser.GameObjects.Image {
    const image = this.add.image(x, 176, shadeView(this, shade)).setOrigin(50 / 112, 102 / 104).setScale(PX * 0.92).setAlpha(0).setFlipX(left);
    this.world.add(image);
    this.ghosts.push(image);
    return image;
  }

  private to(target: Phaser.GameObjects.Image, props: { x?: number; alpha?: number }, duration: number, delay = 0): void {
    this.tweens.add({ targets: target, ...props, duration, delay, ease: 'Sine.easeInOut' });
  }

  private play(act: Act, x: number): void {
    this.tweens.killTweensOf(this.dusk);
    this.tweens.add({ targets: this.dusk, alpha: 0.62, duration: 260 });
    this.tweens.add({ targets: this.dusk, alpha: 0, duration: 400, delay: ACT_MS - 350 });
    const end = (...all: Phaser.GameObjects.Image[]) => all.forEach((g) => this.to(g, { alpha: 0 }, 400, ACT_MS - 450));
    const steps = (times: number, gap: number, gain = 0.3) => {
      for (let i = 0; i < times; i++) this.later(i * gap, () => audio.step('wood', gain, 0));
    };
    if (act === 'wait') {
      const guest = this.ghost('guest', x + 70);
      this.to(guest, { alpha: 0.95 }, 500);
      this.later(1300, () => guest.active && guest.setFlipX(true));
      end(guest);
    } else if (act === 'arrive' || act === 'work') {
      const hood = this.ghost('hood', x - 190);
      this.to(hood, { alpha: 0.97 }, 400);
      this.to(hood, { x: x - 84 }, 1100);
      steps(3, 360);
      if (act === 'work') {
        const hands = this.ghost('reach', x - 84);
        this.to(hood, { alpha: 0 }, 160, 1100);
        this.to(hands, { alpha: 0.97 }, 160, 1100);
        this.tweens.add({ targets: hands, x: x - 76, duration: 180, delay: 1260, yoyo: true, repeat: 1 });
        this.later(1350, () => audio.latch(0));
        end(hands);
      } else end(hood);
    } else if (act === 'strike') {
      const guest = this.ghost('guest', x + 24);
      const hood = this.ghost('hood', x - 230);
      const hands = this.ghost('reach', x - 76);
      const fallen = this.ghost('fallen', x);
      this.to(guest, { alpha: 0.95 }, 300);
      this.to(hood, { alpha: 0.97 }, 300);
      this.to(hood, { x: x - 76 }, 1000);
      steps(3, 330, 0.2);
      this.to(hood, { alpha: 0 }, 110, 1050);
      this.to(hands, { alpha: 0.9 }, 110, 1050);
      this.to(guest, { alpha: 0 }, 220, 1250);
      this.to(fallen, { alpha: 0.97 }, 260, 1300);
      this.later(1150, () => {
        audio.heartbeat();
        this.cameras.main.flash(160, 90, 110, 170);
        if (!calm()) this.cameras.main.shake(160, 0.004);
      });
      end(hands, fallen);
    } else if (act === 'escape') {
      const guest = this.ghost('guest', x + 30);
      const hands = this.ghost('reach', x - 60);
      this.to(guest, { alpha: 0.95 }, 250);
      this.to(hands, { alpha: 0.97 }, 250);
      this.tweens.add({ targets: [guest, hands], x: '+=14', duration: 110, delay: 350, yoyo: true, repeat: 3 });
      this.later(700, () => audio.heartbeat());
      this.to(guest, { x: x + 330 }, 700, 1300);
      this.to(hands, { x: x - 100 }, 500, 1300);
      end(guest, hands);
    } else {
      const hood = this.ghost('hood', x - 90);
      this.to(hood, { alpha: 0.97 }, 300);
      this.to(hood, { x: x + (act === 'carry' ? 20 : 260) }, 1700, 400);
      steps(5, 340);
      if (act === 'carry') {
        const fallen = this.ghost('fallen', x - 90).setY(20);
        this.to(fallen, { alpha: 0.95 }, 300);
        this.to(fallen, { x: x + 20 }, 1700, 400);
        end(fallen);
      }
      end(hood);
    }
  }

  private leave(): void {
    if (this.gone) return;
    this.gone = true;
    const { done } = this.data_;
    const { note } = this;
    audio.startAmbient('day');
    this.scene.stop();
    done(note);
  }
}

/** Abre a cena por cima da exploração, que fica parada até a volta. */
export function enterCrime(scene: Phaser.Scene, run: RunState, spend: () => boolean, done: (note: string | null) => void): void {
  // Parada e sem desenhar: a casa por baixo não aparece e custaria meia placa de vídeo
  scene.scene.pause();
  scene.scene.setVisible(false);
  scene.scene.launch('CrimeViewScene', {
    run, spend,
    done: (note) => {
      scene.input.keyboard!.resetKeys();
      scene.scene.setVisible(true);
      scene.scene.resume();
      done(note);
    },
  } satisfies Data);
  scene.scene.bringToTop('CrimeViewScene');
}
