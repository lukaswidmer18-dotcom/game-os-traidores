import type { WalkView } from '../remote/protocol';
import Phaser from 'phaser';
import { saveRun } from '../systems/SaveSystem';
import { houseEmitters } from '../world/emitters';
import { ensureCharacterArt } from '../assets/characterArt';
import { ensureFurniture } from '../assets/furnitureArt';
import { ensurePortraits } from '../assets/portraits';
import { ensureRuntimeTextures, surfaceOf } from '../assets/runtimeTextures';
import { LAYOUT } from '../data/layout';
import { nameOf } from '../data/npcs';
import { TRAIT_LABEL } from '../data/traits';
import { onTrain, venueNow } from '../data/venue';
import { TrainSide } from '../world/TrainSide';
import { ROOMS, SECRET_ROOMS, WORLD_HEIGHT, WORLD_WIDTH } from '../data/world';
import { UI, VIEW, WIDE } from '../design/constants';
import { fadeOutTo } from '../design/effects';
import { Lighting, roomAt } from '../design/Lighting';
import { onMargin, pin } from '../design/screen';
import { NPC } from '../entities/NPC';
import { Player } from '../entities/Player';
import { audio } from '../systems/AudioSystem';
import { catchRisk, finishNight, NightDeeds, NightPlan, planNight } from '../systems/NightSystem';
import { getRun, RunState } from '../systems/RunState';
import { button, heading, label, useLogicalView, vignette } from '../ui/kit';
import { TouchControls } from '../ui/TouchControls';
import { DoorLeaves } from '../world/DoorLeaves';
import { MansionMap } from '../world/MansionMap';
import { bellSaves, trapTonight } from '../systems/Traps';
import { inRoom } from '../data/rooms';
import { bedOf } from '../systems/Search';
import { candlesLeft, Gait, gaitOf, noteSight } from '../systems/Prowl';
import { cloakShape, Relief, Standing } from '../world/Relief';
import { NavGrid, Point } from '../world/nav';
import { Torch } from '../world/Torch';
import { Weather } from '../world/Weather';

export type NightErrand = { kind: 'watch' } | { kind: 'guard' | 'kill'; targetId: string };

const ZOOM = 2 * VIEW.scale;
/** Do escuro ao galo, em ms. */
const NIGHT_MS = 95_000;
/** Quando o vulto chega à vítima, se ninguém o atrasar. */
const STRIKE_MS = 62_000;
const STALK = 48;
/** Num lugar comprido, quem sai da outra ponta não chega antes do galo. */
const FARTHEST = 1900;
/** Quanto dura uma espera atrás do móvel, e quanto de escuro basta para ele sair. */
const LURK_MS = 8000;
const CALM_MS = 1800;
/** Pausa diante da cama de quem querem incriminar. */
const PAUSE_MS = 2800;
/** Quanto o sino segura o vulto. */
const BELL_MS = 7000;
/** Peças que escondem uma pessoa. */
const COVER = new Set(['shelf', 'shelf2', 'wardrobe', 'clock', 'piano', 'sofa', 'barrel', 'crate', 'statue', 'bed', 'bedRed', 'bedMaster', 'pew', 'altar', 'stall', 'hay',
  'boat', 'screen', 'tomb', 'hedge', 'bush', 'tree', 'treeRed', 'counter', 'stage', 'wineRack', 'medCabinet', 'armchair', 'sarcophagus', 'fountain', 'councilTable']);

const near = Phaser.Math.Distance.BetweenPoints;

/**
 * A noite, jogada. O jogador anda no escuro: ouve passos, segue ou evita o
 * vulto, se esconde e reconhece quem está fora da cama. Quem está onde é a
 * verdade daquela noite, e amanhã cada um contará a própria versão.
 */
export class NightWalkScene extends Phaser.Scene {
  private run!: RunState;
  private plan!: NightPlan;
  private errand!: NightErrand;
  private nav!: NavGrid;
  private map!: MansionMap;
  private relief!: Relief;
  private torch!: Torch;
  private cloak = '';
  private lighting!: Lighting;
  private player!: Player;
  private doors!: DoorLeaves;
  private weather!: Weather;
  private side: TrainSide | null = null;
  private touch!: TouchControls;
  private guests: NPC[] = [];
  private ui!: Phaser.Cameras.Scene2D.Camera;

  /** O vulto: igual para qualquer culpado. */
  private hood: Phaser.GameObjects.Container | null = null;
  private route: Point[] = [];
  private mode: 'wait' | 'stalk' | 'chase' | 'lurk' | 'flee' | 'done' = 'wait';
  private gait!: Gait;
  /** Cama por onde ele passa antes da vítima; some depois da visita. */
  private stop: Point | null = null;
  private pausing = 0;
  private lurked = 0;
  private lurkFor = 0;
  private calm = 0;
  private flushed = 0;
  private fled = false;
  /** Há quanto tempo o vulto está no cômodo em que está. */
  private inRoom = { id: '', ms: 0 };
  private snuffed = 0;
  private lostFor = 0;
  private repath = 0;
  private setOff = 0;

  private clock = 0;
  private lit = false;
  private hidden = false;
  private ending = false;
  private watched = 0;
  private stepAt = 0;
  private beatAt = 0;
  private deeds!: NightDeeds;
  private hintText!: Phaser.GameObjects.Text;
  private roomText!: Phaser.GameObjects.Text;
  private candle!: Phaser.GameObjects.Graphics;
  private notice: Phaser.GameObjects.Text | null = null;
  private lampButton!: ReturnType<typeof button>;
  private arrow!: Phaser.GameObjects.Triangle;
  private eye!: Phaser.GameObjects.Graphics;
  /** Até quando o sino chama; zero, ainda não tocou. */
  private rang = 0;

  constructor() {
    super({ key: 'NightWalkScene' });
  }

  init(data: NightErrand): void {
    this.errand = data;
  }

  create(): void {
    this.run = getRun();
    this.guests = [];
    this.hood = null;
    this.route = [];
    this.mode = 'wait';
    this.clock = this.lostFor = this.repath = this.watched = this.rang = this.stepAt = this.beatAt = 0;
    this.lit = this.hidden = this.ending = this.fled = false;
    this.stop = null;
    this.pausing = this.lurked = this.lurkFor = this.calm = this.flushed = this.snuffed = 0;
    this.inRoom = { id: '', ms: 0 };
    this.notice = null;
    this.deeds = { foiled: false, caught: 'no', marks: 0, seen: [], noticedBy: [] };
    this.plan = planNight(this.run, this.errand.kind === 'kill' ? this.errand.targetId : undefined);

    ensureRuntimeTextures(this);
    ensureFurniture(this);
    ensurePortraits(this);
    ensureCharacterArt(this);
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.nav = new NavGrid(this.run.openedDoors, this.run.roster.length - this.run.aliveNPCs.length);
    this.map = new MansionMap(this, this.run);
    this.map.buildMap();
    this.doors = new DoorLeaves(this, this.run);
    this.weather = new Weather(this);
    this.side = onTrain() ? new TrainSide(this) : null;
    this.placeGuests();
    const start = this.startPoint();
    this.player = new Player(this, start.x, start.y);
    this.physics.add.collider(this.player.sprite, this.map.walls);
    if (!this.run.isPlayerTraitor()) this.raiseHood();
    this.arrow = this.add.triangle(0, 0, 0, 12, 7, 0, 14, 12, 0xd8483c).setStrokeStyle(1.5, 0x1a0a10).setDepth(8.5).setVisible(false);
    this.eye = this.add.graphics().setDepth(8.6);
    this.relief = new Relief(this, this.map, this.guests.length + 2);
    this.cloak = cloakShape(this);
    this.torch = new Torch(this, this.map, this.doors, this.player);
    const world = [...this.children.list];

    this.lighting = new Lighting(this, this.map.lights, this.map.beams, true);
    this.lighting.lantern = 0;
    this.lighting.moonlight = 46;
    // Com o jogador Traidor, foi ele quem apagou tudo antes de sair
    if (!this.run.isPlayerTraitor()) this.lighting.leaveCandles(candlesLeft(this.run, this.map.lights.filter((l) => l.color === 'fire').map((l) => l.roomId)));
    vignette(this, '2,1,8', 0.6).setDepth(-40);
    this.buildHud();
    this.touch = new TouchControls(this, () => this.act());

    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT).setZoom(ZOOM).startFollow(this.player.sprite, true, 0.12, 0.12);
    const worldSet = new Set(world);
    cam.ignore(this.children.list.filter((o) => !worldSet.has(o)));
    this.ui = this.cameras.add(0, 0, this.scale.width, this.scale.height, false, 'ui');
    useLogicalView(this.ui);
    this.ui.ignore(world);
    this.map.onSpawn = (o) => this.ui.ignore(o);

    const keys = this.input.keyboard!;
    keys.on('keydown-E', () => this.act());
    keys.on('keydown-SPACE', () => this.act());
    keys.on('keydown-L', () => this.toggleLamp());
    audio.startAmbient('night');
    audio.setEmitters(houseEmitters());
    audio.setTension(0.2);
    cam.fadeIn(900, 3, 1, 8);
    this.say(this.opening(), 6200);
  }

  private opening(): string {
    const { errand } = this;
    if (errand.kind === 'kill') return `Chegue até ${nameOf(errand.targetId)} antes que o galo cante, sem que ninguém reconheça você. A seta mostra o caminho.`;
    if (errand.kind === 'guard') return `Você está perto de ${nameOf(errand.targetId)}. Se alguém vier, aponte a lanterna para o vulto. Se não vier, a casa é grande.`;
    return 'Alguém vai sair do quarto esta noite. Ouça os passos e repare nas velas: ele as apaga. A lanterna aponta para onde você anda ou para o mouse: mostra mais, e mostra você também.';
  }

  // --- Quem está onde ---

  private spotIn(roomId: string, i: number): Point {
    const room = ROOMS.find((r) => r.id === roomId)!;
    return this.nav.nearestFree({ x: room.x + room.w / 2 + (i - 0.5) * 34, y: room.y + room.h * 0.58 });
  }

  private placeGuests(): void {
    const { truth } = this.plan.record;
    const used: Record<string, number> = {};
    for (const data of this.run.aliveNPCs) {
      // O culpado não está em lugar nenhum: é o vulto
      if (data.id === this.plan.culpritId) continue;
      const room = truth[data.id];
      if (!room) continue;
      const at = this.spotIn(room, (used[room] = (used[room] ?? -1) + 1));
      const npc = new NPC(this, at.x, at.y, data, (a, b) => this.nav.path(a, b));
      npc.roomId = room;
      npc.hold(0, 1);
      npc.setLit(false);
      npc.sprite.setTint(0x54547c);
      this.guests.push(npc);
    }
  }

  private startPoint(): Point {
    if (this.errand.kind === 'guard') {
      const ward = this.guests.find((n) => n.data.id === (this.errand as { targetId: string }).targetId);
      if (ward) return this.nav.nearestFree({ x: ward.x + 44, y: ward.y + 26 });
    }
    return this.nav.nearestFree(venueNow().watch);
  }

  private raiseHood(): void {
    const target = this.guests.find((n) => n.data.id === this.plan.victimId)!;
    // Sai de longe, para dar tempo de ser ouvido
    const from = [...ROOMS].filter((r) => !SECRET_ROOMS.has(r.id)).map((r) => ({ x: r.x + r.w / 2, y: r.y + r.h * 0.6 }))
      .map((p) => this.nav.nearestFree(p)).filter((p) => near(p, this.player) > 420 && near(p, target) < FARTHEST).sort((a, b) => near(b, target) - near(a, target))[Math.floor(Math.random() * 3)]!;
    const cloak = this.add.graphics();
    cloak.fillStyle(0x000000, 0.4).fillEllipse(0, 15, 22, 7);
    cloak.fillStyle(0x07040d, 1).fillTriangle(-11, 15, 11, 15, 0, -13).fillEllipse(0, -8, 14, 15);
    cloak.fillStyle(0x1a1228, 1).fillEllipse(0, -7, 8, 9);
    cloak.fillStyle(0xe8d8ff, 0.8).fillRect(-3, -8, 2, 1).fillRect(1, -8, 2, 1);
    this.hood = this.add.container(from.x, from.y, [cloak]).setDepth(5);
    this.tweens.add({ targets: cloak, scaleX: 1.08, y: -1.5, duration: 340, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const span = (a: Point, b: Point) => this.nav.path(a, b).reduce((sum, p, i, all) => sum + near(p, all[i - 1] ?? a), 0);
    this.gait = gaitOf(this.run, this.plan.victimId);
    if (this.gait.detour) {
      const at = this.nav.bedside(bedOf(this.run, this.gait.detour));
      // Longe demais, ele não teria tempo antes do galo
      if (span(from, at) + span(at, target) < STALK * 64) this.stop = at;
    }
    const length = this.stop ? span(from, this.stop) + span(this.stop, target) : span(from, target);
    this.setOff = Math.max(7000, STRIKE_MS - (length / STALK) * 1000);
    this.resume();
  }

  private get victim(): NPC {
    return this.guests.find((n) => n.data.id === this.plan.victimId)!;
  }

  /** Volta ao que tinha saído para fazer. */
  private resume(): void {
    this.route = this.nav.path(this.hood!, this.stop ?? this.victim);
  }

  // --- Interface ---

  private buildHud(): void {
    const bar = this.add.graphics().setDepth(9);
    bar.fillStyle(UI.panel, 0.9).fillRect(WIDE.x, 0, WIDE.w, 34).fillStyle(UI.brass, 0.6).fillRect(WIDE.x, 33, WIDE.w, 1);
    const title = heading(this, 14, 4, `Noite ${this.run.day}`, 21).setDepth(10);
    this.candle = this.add.graphics().setDepth(10);
    this.lampButton = button(this, 560, 17, 158, 24, 'Acender lanterna [L]', () => this.toggleLamp(), { size: 14 });
    const back = button(this, VIEW.w - 80, 17, 144, 24, 'Voltar ao quarto', () => this.finish(), { size: 14 });
    this.lampButton.root.setDepth(10);
    back.root.setDepth(10);
    this.hintText = label(this, VIEW.w / 2, 44, '', { size: 17, color: UI.gold, fontStyle: 'bold', stroke: '#000000', strokeThickness: 4 }).setOrigin(0.5, 0).setDepth(10);
    this.roomText = heading(this, VIEW.w - 12, VIEW.h - 12, '', 19).setOrigin(1, 1).setDepth(10).setStroke('#0a0610', 5);
    pin(this, -1, title);
    pin(this, 1, back.root, this.roomText);
    onMargin(this, () => {});
  }

  private say(text: string, ms = 3600): void {
    this.notice?.destroy();
    const t = label(this, VIEW.w / 2, VIEW.h - 40, text, { size: 17, color: '#efe0c0', backgroundColor: '#0c0714', padding: { x: 16, y: 9 }, wrap: 560, align: 'center' }).setOrigin(0.5, 1).setDepth(12).setAlpha(0);
    this.cameras.main.ignore(t);
    this.notice = t;
    this.tweens.add({ targets: t, alpha: 0.97, duration: 260, hold: ms, yoyo: true, onComplete: () => t.destroy() });
  }

  private drawCandle(): void {
    const left = Phaser.Math.Clamp(1 - this.clock / NIGHT_MS, 0, 1);
    this.candle.clear();
    this.candle.fillStyle(0x2c2032, 1).fillRect(150, 13, 260, 9).fillStyle(left < 0.25 ? 0xd8683c : 0xefe0c0, 1).fillRect(150, 13, 260 * left, 9);
    this.candle.fillStyle(0xffc860, 1).fillEllipse(150 + 260 * left + 2, 11 + Math.sin(this.clock / 90), 6, 12);
  }

  remoteWalk(): WalkView | null {
    return this.ending ? null : { act: this.hintText.text, room: this.roomText.text, goal: this.notice?.active ? this.notice.text : '', lamp: this.lit, council: false, day: false };
  }

  private toggleLamp(): void {
    if (this.ending) return;
    this.lit = !this.lit;
    if (this.lit) audio.latch();
    else audio.snuff();
    this.lampButton.setText(this.lit ? 'Apagar lanterna [L]' : 'Acender lanterna [L]');
  }

  // --- Ações ---

  private cover(): Point | null {
    const room = roomAt(this.player.x, this.player.y);
    if (!room) return null;
    for (const [piece, x, y] of LAYOUT[room.id] ?? []) {
      if (COVER.has(piece) && Math.abs(room.x + x - this.player.x) < 34 && Math.abs(room.y + y - this.player.y) < 30) return { x: room.x + x, y: room.y + y };
    }
    return null;
  }

  private prey(): NPC | null {
    if (this.errand.kind !== 'kill') return null;
    const target = this.guests.find((n) => n.data.id === this.plan.victimId)!;
    return near(target, this.player) < 34 ? target : null;
  }

  private act(): void {
    if (this.ending) return;
    const prey = this.prey();
    if (prey) {
      this.strike();
      return;
    }
    if (this.hidden) {
      this.hidden = false;
      this.player.sprite.setAlpha(1);
      return;
    }
    if (!this.cover() || this.mode === 'chase') {
      if (this.mode === 'chase') this.say('Ele está olhando para você. Corra.', 1400);
      return;
    }
    this.hidden = true;
    if (this.lit) this.toggleLamp();
    this.player.freeze();
    this.player.sprite.setAlpha(0.28);
    audio.creak();
  }

  // --- Quadro a quadro ---

  update(time: number, delta: number): void {
    const step = Math.min(delta, 60);
    if (!this.ending) this.clock += step;
    this.torch.update(step, this.lit, this.ending || this.hidden);
    this.lighting.torch = this.torch;
    this.lighting.lantern = 0.45 * this.torch.power;
    this.lighting.update(this.cameras.main, this.player, 1, time);
    const standing: Standing[] = [...this.guests];
    if (this.hood) standing.push({ x: this.hood.x, y: this.hood.y, sprite: { visible: this.hood.visible, alpha: this.hood.alpha, texture: { key: this.cloak } } });
    this.relief.update(this.lighting, this.player, standing);
    this.weather.update(this.cameras.main.worldView);
    this.side?.update(delta);
    this.doors.update(this.player, this.hood ? [...this.guests, this.hood] : this.guests);
    this.drawCandle();
    this.arrow.setVisible(false);
    this.eye.clear();
    if (this.ending) {
      this.player.freeze();
      return;
    }
    if (this.hidden) this.player.freeze();
    else {
      this.player.update(step, this.touch.stick);
      if (this.player.body.velocity.lengthSq() > 0) audio.footstep(surfaceOf(roomAt(this.player.x, this.player.y)?.id ?? 'hall'), this.player.running);
    }
    const here = roomAt(this.player.x, this.player.y);
    if (here) this.roomText.setText(here.label);
    audio.listen(this.player.x, this.player.y, here?.id ?? '');

    this.lookAround(here?.id);
    if (this.hood) this.moveHood(step, time, here?.id);
    if (this.errand.kind === 'kill') this.pointToPrey(time);
    if (this.rang > this.clock) this.pointToBell(time);
    if (this.clock > NIGHT_MS) this.dawn();
  }

  /** Quem está no mesmo cômodo aparece como silhueta; de perto, com luz, ganha nome. */
  private lookAround(here?: string): void {
    const traitor = this.run.isPlayerTraitor();
    for (const npc of this.guests) {
      const id = npc.data.id;
      const distance = near(npc, this.player);
      const same = npc.roomId === here;
      const known = this.deeds.seen.includes(id);
      npc.sprite.setAlpha(same || distance < 70 || this.torch.on(npc) > 0.1 ? 1 : 0.25);
      if (known) npc.setLit(same);
      const isPrey = this.errand.kind === 'kill' && id === this.plan.victimId;
      const beam = this.torch.on(npc);
      if (beam > 0.35 && !this.run.isTaken(id)) npc.dazzle(this.player);
      if (!known && !this.hidden && (beam > 0.3 || (same && distance < (this.lit ? 40 : here && this.lighting.hasCandles(here) ? 58 : 26)))) {
        this.deeds.seen.push(id);
        npc.sprite.clearTint();
        npc.setLit(true);
        if (!traitor) this.say(`${npc.data.name}, ${this.lit || (here && this.lighting.hasCandles(here)) ? 'fora da cama' : 'no escuro'}. Você vai se lembrar.`, 2600);
      }
      if (this.hidden || !same || this.deeds.noticedBy.includes(id) || this.run.isTaken(id) || isPrey) continue;
      // Luz na cara, corrida ou um esbarrão: também viram você
      if ((beam > 0.55 || distance < (this.lit ? 44 : this.player.running ? 70 : traitor ? 40 : here && this.lighting.hasCandles(here) ? 34 : 22))) {
        this.deeds.noticedBy.push(id);
        npc.face(this.player.x - npc.x, this.player.y - npc.y);
        audio.heartbeat();
        if (traitor) this.say(`${npc.data.name} virou o rosto na sua direção.`, 2200);
      }
    }
    const cover = this.hidden ? null : this.cover();
    const prey = this.prey();
    this.hintText.setText(prey ? `[E] calar ${prey.data.name}` : this.hidden ? 'Ninguém vê você aqui. [E] sair' : cover && this.mode !== 'chase' ? '[E] esconder-se' : '');
  }

  private moveHood(step: number, time: number, here?: string): void {
    const hood = this.hood!;
    const distance = near(hood, this.player);
    const room = roomAt(hood.x, hood.y)?.id;
    const same = room === here;
    const beam = this.torch.on(hood);
    const covered = this.mode === 'lurk' && this.route.length === 0;
    hood.setAlpha(covered ? (beam > 0.1 ? 0.5 : same ? 0.1 : 0) : same || beam > 0.1 ? 1 : distance < 90 ? 0.6 : 0);
    if (this.mode === 'done') return;

    if (this.mode === 'wait') {
      if (this.clock > this.setOff) this.mode = 'stalk';
      return;
    }
    // Feixe no vulto, ao lado da vítima: ninguém ataca com testemunha
    const ward = this.guests.find((n) => n.data.id === this.plan.victimId)!;
    if (beam > 0.25 && near(hood, ward) < 84 && near(ward, this.player) < 160) {
      this.foil();
      return;
    }
    this.darken(hood, room, step);
    if (this.mode === 'lurk') this.lurk(hood, step, beam, distance, same);
    const seen = this.lit ? 88 : this.player.running ? 92 : room && this.lighting.hasCandles(room) ? 62 : 40;
    const notices = !this.hidden && (beam > 0.2 || (same && distance < seen * this.gait.senses));
    if (this.mode === 'stalk' && !notices && this.takeCover(hood, beam, distance, same, room)) return;
    if (this.mode === 'stalk' && notices) this.confront(hood);
    if (this.mode === 'flee' && this.route.length === 0) {
      this.lostFor += step;
      if (this.lostFor > 2600) {
        this.mode = 'stalk';
        this.resume();
      }
    }
    if (this.mode === 'chase') {
      this.repath -= step;
      if (this.repath <= 0) {
        this.repath = 320;
        this.route = this.nav.path(hood, this.player);
      }
      this.lostFor = this.hidden || (!same && distance > 150) ? this.lostFor + step : 0;
      if (this.lostFor > this.gait.patience) {
        this.mode = 'stalk';
        this.say('Os passos se afastam.', 2000);
        this.resume();
      } else if (distance < 15 && !this.hidden) {
        this.caught();
        return;
      }
    }
    if (this.visitBed(hood, step, same || beam > 0.2)) return;
    const before = { x: hood.x, y: hood.y };
    this.advance(hood, step, this.mode === 'chase' ? this.gait.chase : this.mode === 'stalk' ? STALK : 96);
    const moving = near(before, hood) > 0.01;

    this.approach(hood);
    // Passos no escuro: a direção vem pelo som
    const cadence = this.mode === 'chase' || this.mode === 'flee' ? 230 : 470;
    if (moving && time - this.stepAt > cadence && distance < 330) {
      this.stepAt = time;
      audio.step(surfaceOf(room ?? 'hall'), Phaser.Math.Clamp(1 - distance / 330, 0.05, 1) * (same ? 0.6 : 0.34), Phaser.Math.Clamp((hood.x - this.player.x) / 180, -1, 1));
    }
    if (distance < 170 && time - this.beatAt > 520 + distance * 4) {
      this.beatAt = time;
      audio.heartbeat();
    }
    audio.setTension(Phaser.Math.Clamp(1.1 - distance / 320, 0.2, 1));
    if ((same || beam > 0.2) && distance < 160 && (distance < 125 || beam > 0.2) && this.mode !== 'lurk' && this.deeds.marks < 2) this.study(step);
    const victim = this.guests.find((n) => n.data.id === this.plan.victimId)!;
    if (this.mode === 'stalk' && !this.stop && near(hood, victim) < 24) this.strike();
  }

  /** Por onde ele passa, as velas se apagam: o escuro conta o caminho. */
  private darken(hood: Phaser.GameObjects.Container, room: string | undefined, step: number): void {
    if (!room) return;
    this.inRoom = this.inRoom.id === room ? { id: room, ms: this.inRoom.ms + step } : { id: room, ms: 0 };
    if (this.inRoom.ms < 1100 || !this.lighting.snuff(room)) return;
    const distance = near(hood, this.player);
    if (distance > 420) return;
    audio.snuff();
    if (this.snuffed++ < 2) this.say(`As velas se apagaram ${inRoom(room)}. Ninguém mais tem por que apagar uma vela a esta hora.`, 3000);
  }

  /** Viu você. Quase sempre ataca; quem precisa da sua confiança, da primeira vez, vai embora. */
  private confront(hood: Phaser.GameObjects.Container): void {
    this.lostFor = 0;
    audio.stinger('discovery');
    this.cameras.main.shake(160, 0.004);
    if (this.gait.shy && !this.fled) {
      this.fled = true;
      this.mode = 'flee';
      const away = ROOMS.filter((r) => !SECRET_ROOMS.has(r.id)).map((r) => this.nav.nearestFree({ x: r.x + r.w / 2, y: r.y + r.h * 0.6 }))
        .filter((p) => near(p, this.player) > 260).sort((a, b) => near(a, hood) - near(b, hood)).slice(0, 4)
        // Não foge passando por cima do jogador
        .sort((a, b) => near(b, this.player) - near(a, this.player))[0];
      this.route = away ? this.nav.path(hood, away) : [];
      noteSight(this.run, 'fled');
      this.say('Ele olhou bem para você, hesitou e foi embora.', 3000);
      return;
    }
    this.mode = 'chase';
    this.say('Ele viu você. Corra, ou ache onde se esconder longe dos olhos dele.', 2600);
  }

  /** A sua luz se aproxima: ele se mete atrás de um móvel e espera. */
  private takeCover(hood: Phaser.GameObjects.Container, beam: number, distance: number, same: boolean, room?: string): boolean {
    if (!this.lit || !same || !room || beam > 0.15 || distance > 210 || this.lurked >= this.gait.lurks || this.pausing > 0 || near(hood, this.victim) < 90) return false;
    const home = ROOMS.find((r) => r.id === room)!;
    const spots = (LAYOUT[room] ?? []).filter(([piece]) => COVER.has(piece)).map(([, x, y]) => ({ x: home.x + x, y: home.y + y })).filter((p) => near(p, hood) < 96 && near(p, this.player) > 80)
      .map((p) => {
        // Do outro lado do móvel, para quem olha de onde você está
        const a = Phaser.Math.Angle.BetweenPoints(this.player, p);
        return this.nav.nearestFree({ x: p.x + Math.cos(a) * 24, y: p.y + Math.sin(a) * 20 });
      }).filter((p) => roomAt(p.x, p.y)?.id === room).sort((a, b) => near(a, hood) - near(b, hood));
    if (!spots[0]) return false;
    this.lurked++;
    this.mode = 'lurk';
    this.lurkFor = this.calm = this.flushed = 0;
    this.route = this.nav.path(hood, spots[0]);
    this.say('Os passos pararam. Ele está aqui, em algum canto.', 2800);
    return true;
  }

  private lurk(hood: Phaser.GameObjects.Container, step: number, beam: number, distance: number, same: boolean): void {
    if (this.route.length > 0) return;
    this.lurkFor += step;
    this.calm = this.lit && same ? 0 : this.calm + step;
    // Só a luz em cima, de perto e com calma, o tira dali
    this.flushed = beam > 0.35 && distance < 110 ? this.flushed + step : 0;
    if (this.flushed > 500 || (same && !this.hidden && distance < 26)) {
      this.mode = 'stalk';
      this.confront(hood);
      return;
    }
    if (this.calm > CALM_MS || this.lurkFor > LURK_MS) {
      this.mode = 'stalk';
      this.resume();
    }
  }

  /** Diante da cama de quem querem incriminar, ele para e mexe em alguma coisa. */
  private visitBed(hood: Phaser.GameObjects.Container, step: number, watched: boolean): boolean {
    if (this.mode !== 'stalk' || !this.stop || near(hood, this.stop) > 12) return false;
    this.pausing += step;
    if (watched && this.pausing > 900 && this.pausing - step <= 900) {
      noteSight(this.run, 'detour', this.gait.detour);
      this.say(`Ele parou diante da cama de ${nameOf(this.gait.detour!)} e mexeu em alguma coisa.`, 3200);
    }
    if (this.pausing < PAUSE_MS) return true;
    this.stop = null;
    this.pausing = 0;
    this.resume();
    return false;
  }

  /** Observar custa tempo: escondido, os olhos se acostumam mais depressa. */
  private study(step: number): void {
    this.watched += step * (this.hidden || this.torch.on(this.hood!) > 0.2 ? 1 : 0.55);
    const goal = 1500 * (this.deeds.marks + 1);
    const part = Phaser.Math.Clamp((this.watched - 1500 * this.deeds.marks) / 1500, 0, 1);
    this.eye.lineStyle(3, 0x1a1020, 0.9).strokeCircle(this.player.x, this.player.y - 32, 7);
    this.eye.lineStyle(2, 0xffe7ac, 1).beginPath().arc(this.player.x, this.player.y - 32, 7, -Math.PI / 2, -Math.PI / 2 + part * Math.PI * 2).strokePath();
    if (this.watched < goal) return;
    const kind = this.plan.marks[this.deeds.marks++];
    audio.chime(true);
    this.say(`Você guardou um detalhe. ${TRAIT_LABEL[kind][this.run.traits[this.plan.culpritId][kind]]}.`, 2800);
  }

  private advance(body: Phaser.GameObjects.Container, step: number, speed: number): void {
    let budget = (speed * step) / 1000;
    while (budget > 0 && this.route.length > 0) {
      const [next] = this.route;
      const d = near(body, next);
      if (d <= budget) {
        body.setPosition(next.x, next.y);
        this.route.shift();
        budget -= d;
      } else {
        body.setPosition(body.x + ((next.x - body.x) / d) * budget, body.y + ((next.y - body.y) / d) * budget);
        budget = 0;
      }
    }
    body.setDepth(5 + body.y / 10000);
  }

  /** Perto da vítima, o sino que o jogador amarrou toca e segura o vulto por um instante. */
  private approach(hood: Phaser.GameObjects.Container): void {
    const victim = this.guests.find((n) => n.data.id === this.plan.victimId)!;
    if (near(hood, victim) > 86) return;
    this.deeds.reached = true;
    const trap = trapTonight(this.run);
    if (this.rang > 0 || this.mode !== 'stalk' || trap?.kind !== 'bell' || trap.targetId !== this.plan.victimId) return;
    this.rang = this.clock + BELL_MS;
    this.mode = 'wait';
    this.setOff = this.rang;
    audio.ring(Phaser.Math.Clamp((victim.x - this.player.x) / 200, -1, 1));
    this.say(`O sino! Alguém está perto de ${victim.data.name}, ${inRoom(victim.roomId)}.`, 3200);
  }

  private pointToBell(time: number): void {
    const victim = this.guests.find((n) => n.data.id === this.plan.victimId)!;
    if (near(victim, this.player) < 60 || this.hidden) return;
    const to = this.nav.path(this.player, victim).find((p) => near(p, this.player) > 30) ?? victim;
    const angle = Phaser.Math.Angle.BetweenPoints(this.player, to);
    const reach = 34 + Math.sin(time / 160) * 3;
    this.arrow.setVisible(true).setPosition(this.player.x + Math.cos(angle) * reach, this.player.y + Math.sin(angle) * reach).setRotation(angle + Math.PI / 2);
  }

  private pointToPrey(time: number): void {
    const target = this.guests.find((n) => n.data.id === this.plan.victimId)!;
    this.repath -= this.game.loop.delta;
    if (this.repath <= 0) {
      this.repath = 420;
      this.route = this.nav.path(this.player, target);
    }
    const to = this.route.find((p) => near(p, this.player) > 30);
    if (!to || this.hidden) return;
    const angle = Phaser.Math.Angle.BetweenPoints(this.player, to);
    const reach = 34 + Math.sin(time / 160) * 3;
    this.arrow.setVisible(true).setPosition(this.player.x + Math.cos(angle) * reach, this.player.y + Math.sin(angle) * reach).setRotation(angle + Math.PI / 2);
  }

  // --- Como a noite termina ---

  private foil(): void {
    const hood = this.hood!;
    this.mode = 'done';
    this.ending = true;
    this.deeds.foiled = this.deeds.reached = true;
    this.deeds.marks = Math.max(this.deeds.marks, 2);
    const ward = this.guests.find((n) => n.data.id === this.plan.victimId)!;
    if (!this.deeds.seen.includes(ward.data.id)) this.deeds.seen.push(ward.data.id);
    ward.sprite.clearTint();
    ward.setLit(true);
    audio.stinger('victory');
    this.cameras.main.flash(300, 160, 130, 70);
    this.say(`A luz bate no vulto. Ele recua, e ${ward.data.name} grita o seu nome.`, 3400);
    this.tweens.add({ targets: hood, x: hood.x + (hood.x < this.player.x ? -260 : 260), alpha: 0, duration: 900, ease: 'Cubic.easeIn' });
    this.time.delayedCall(4000, () => this.leave());
  }

  private strike(): void {
    this.mode = 'done';
    this.ending = true;
    this.deeds.reached = true;
    if (!this.run.isPlayerTraitor() && bellSaves(this.run, this.run.day, this.plan.victimId)) {
      audio.ring();
      this.say('O sino não para de tocar. Portas se abrem, e o vulto some no escuro.', 3200);
      this.tweens.add({ targets: this.hood, alpha: 0, duration: 500 });
      this.time.delayedCall(3600, () => this.leave());
      return;
    }
    const victim = this.guests.find((n) => n.data.id === this.plan.victimId)!;
    const seen = near(victim, this.player) < 150 && roomAt(this.player.x, this.player.y)?.id === victim.roomId;
    audio.stinger('death');
    this.cameras.main.shake(260, 0.006);
    this.cameras.main.flash(240, 120, 10, 24);
    victim.fall();
    this.tweens.add({ targets: victim.sprite, angle: 90, alpha: 0.6, duration: 420, ease: 'Quad.easeIn' });
    if (this.hood) this.tweens.add({ targets: this.hood, alpha: 0, delay: 500, duration: 700 });
    this.say(this.run.isPlayerTraitor() ? 'Está feito. A casa não disse nada.' : seen ? `${victim.data.name} caiu sem fazer barulho. Você viu tudo, e não a tempo.` : 'Um grito. Longe, depois mais nada.', 3000);
    this.time.delayedCall(3600, () => this.leave());
  }

  private caught(): void {
    this.mode = 'done';
    this.ending = true;
    this.deeds.caught = this.run.rng.chance(catchRisk(this.run)) ? 'dead' : 'hurt';
    audio.stinger('death');
    this.cameras.main.shake(320, 0.01);
    this.cameras.main.fadeOut(700, 0, 0, 0);
    this.time.delayedCall(1500, () => this.leave());
  }

  /** O galo canta. Se o vulto ainda não agiu, ninguém morre. */
  private dawn(): void {
    this.ending = true;
    this.mode = 'done';
    this.deeds.foiled = true;
    audio.toll();
    this.say(this.run.isPlayerTraitor() ? 'O galo cantou. Você não chegou a tempo.' : 'O galo cantou, e o vulto não teve tempo. Você o atrasou o bastante.', 3000);
    this.cameras.main.flash(900, 90, 70, 60);
    this.time.delayedCall(3500, () => this.leave());
  }

  /** Voltar para o quarto deixa a noite seguir sem testemunhas. */
  private finish(): void {
    if (this.ending) return;
    this.ending = true;
    if (this.run.isPlayerTraitor()) this.deeds.foiled = true;
    this.leave();
  }

  private leave(): void {
    if (!this.scene.isActive()) return;
    const result = finishNight(this.run, this.plan, this.deeds);
    saveRun(this.run, { scene: 'night', result });
    fadeOutTo(this, 'NightScene', { result });
  }
}
