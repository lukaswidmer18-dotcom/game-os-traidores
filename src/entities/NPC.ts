import Phaser from 'phaser';
import { NPCData } from '../data/npcs';
import { charKey, Facing, FRAME, STRIDE } from '../assets/characterArt';
import { FONT, SIZES } from '../design/constants';

const WANDER_SPEED = 34; // px/s — passo calmo de quem conversa pela casa
const WANDER_MARGIN = 22; // distância mínima das paredes

export interface WanderBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export class NPC {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly label: Phaser.GameObjects.Text;
  readonly data: NPCData;

  private glow: Phaser.GameObjects.Arc;
  private shadow: Phaser.GameObjects.Ellipse;
  private proximityRing: Phaser.GameObjects.Arc;
  private ringActive = false;
  private scene: Phaser.Scene;
  private baseX: number;
  private baseY: number;
  private idleEvent: Phaser.Time.TimerEvent;
  private wanderBounds: WanderBounds | null = null;
  private wanderTimer: Phaser.Time.TimerEvent | null = null;
  private wanderTween: Phaser.Tweens.Tween | null = null;
  private walkEvent: Phaser.Time.TimerEvent | null = null;
  private walkStep = 0;
  private facing: Facing = 'down';
  private breath = false;
  private beat = 0;
  /** Até quando fala, até quando se protege da luz, e até quando o próximo susto não pega. */
  private talkUntil = 0;
  private shieldUntil = 0;
  private dazedAt = -Infinity;

  /** Sala onde o NPC está (atualizada ao viajar entre cômodos). */
  roomId = '';
  /** Passo atual: quem procura o jogador anda mais depressa. */
  pace = WANDER_SPEED;

  /** Trechos restantes de uma viagem entre salas (retomada se interrompida). */
  private travelQueue: Array<{ x: number; y: number }> = [];
  private travelDone: (() => void) | null = null;
  /** Parado onde está, ocupado com alguma coisa. */
  held = false;

  constructor(
    scene: Phaser.Scene, x: number, y: number, data: NPCData,
    private readonly findPath: (from: { x: number; y: number }, to: { x: number; y: number }) => Array<{ x: number; y: number }>,
  ) {
    this.data = data;
    this.scene = scene;
    this.baseX = x;
    this.baseY = y;

    // Ambient glow aura underneath
    this.glow = scene.add
      .circle(x, y, SIZES.npc + 8, data.color, 0.12)
      .setDepth(3);
    scene.tweens.add({
      targets: this.glow,
      alpha: 0.26,
      duration: 1400 + Math.random() * 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
      delay: Math.random() * 700,
    });

    // Sombra no chão — mesma linguagem visual do jogador
    this.shadow = scene.add.ellipse(x, y + 14, 20, 7, 0x000000, 0.3).setDepth(4);

    this.sprite = scene.add
      .sprite(x, y, charKey(data.id, 'down', 0))
      .setDepth(5 + y / 10000);

    // Respiração de meio pixel enquanto parado
    this.idleEvent = scene.time.addEvent({
      delay: 420 + Math.random() * 260,
      loop: true,
      callback: () => {
        if (this.walkEvent) return;
        this.breath = !this.breath;
        this.sprite.setOrigin(0.5, this.breath ? 0.5 : 0.483);
        this.fidget();
      },
    });

    // Name label above
    this.label = scene.add
      .text(x, y - SIZES.npc - 4, data.name, {
        fontFamily: FONT.family,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setResolution(2)
      .setOrigin(0.5, 1)
      .setDepth(5);

    // Proximity indicator ring
    this.proximityRing = scene.add
      .circle(x, y, SIZES.npcRing, 0x000000, 0)
      .setStrokeStyle(1.5, 0xffdd88)
      .setAlpha(0)
      .setDepth(3);
  }

  get x(): number { return this.baseX; }
  get y(): number { return this.baseY; }

  /** NPC passeia por pontos aleatórios dentro do cômodo. */
  startWander(bounds: WanderBounds): void {
    this.wanderBounds = bounds;
    this.scheduleNextWander();
  }

  /** NPC está no meio de uma viagem entre salas? */
  get traveling(): boolean {
    return this.travelQueue.length > 0;
  }

  /**
   * Caminha por uma sequência de pontos (vãos de porta) até outra sala.
   * Ao chegar, passa a passear dentro de newBounds. Se o jogador
   * interromper no meio, a viagem continua de onde parou.
   */
  travelAlong(path: Array<{ x: number; y: number }>, newBounds: WanderBounds, onArrive?: () => void): void {
    this.wanderTimer?.destroy();
    this.wanderTimer = null;
    this.wanderTween?.stop();
    this.wanderTween = null;

    this.held = false;
    this.wanderBounds = newBounds;
    this.travelQueue = [...path];
    this.travelDone = onArrive ?? null;
    this.advanceTravel();
  }

  private advanceTravel(): void {
    const next = this.travelQueue[0];
    if (!next) {
      this.stopWalkAnim();
      this.syncParts();
      const done = this.travelDone;
      this.travelDone = null;
      done?.();
      this.scheduleNextWander();
      return;
    }

    const dist = Phaser.Math.Distance.Between(this.sprite.x, this.sprite.y, next.x, next.y);
    this.face(next.x - this.sprite.x, next.y - this.sprite.y);
    this.startWalkAnim();

    this.wanderTween = this.scene.tweens.add({
      targets: this.sprite,
      x: next.x,
      y: next.y,
      duration: Math.max(80, (dist / this.pace) * 1000),
      ease: 'Linear',
      onUpdate: () => this.syncParts(),
      onComplete: () => {
        this.travelQueue = this.travelQueue.slice(1);
        this.advanceTravel();
      },
    });
  }

  /** Fica no lugar, virado para (dx, dy), até ser liberado. */
  hold(dx: number, dy: number): void {
    this.wanderTimer?.destroy();
    this.wanderTimer = null;
    this.held = true;
    this.stopWalkAnim();
    this.face(dx, dy);
  }

  release(): void {
    this.held = false;
  }

  /** Dá alguns passos pelo cômodo; quem cuida da rotina o traz de volta. */
  stroll(): void {
    this.held = false;
    this.moveToRandomPoint();
  }

  private scheduleNextWander(): void {
    if (this.held) return;
    this.wanderTimer = this.scene.time.delayedCall(
      1200 + Math.random() * 3000,
      () => this.moveToRandomPoint(),
    );
  }

  private moveToRandomPoint(): void {
    if (!this.wanderBounds) return;

    const b = this.wanderBounds;
    const tx = b.x + WANDER_MARGIN + Math.random() * (b.w - WANDER_MARGIN * 2);
    const ty = b.y + WANDER_MARGIN + Math.random() * (b.h - WANDER_MARGIN * 2);
    this.travelAlong(this.findPath(this, { x: tx, y: ty }), b);
  }

  /** Encurta uma viagem longa que ninguém está vendo. */
  placeAt(x: number, y: number): void {
    this.wanderTween?.stop();
    this.sprite.setPosition(x, y);
    this.syncParts();
  }

  /** Vira o corpo na direção do deslocamento. */
  face(dx: number, dy: number): void {
    this.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    if (!this.walkEvent) this.sprite.setTexture(charKey(this.data.id, this.facing, 0));
  }

  private pose(frame: number, facing = this.facing): void {
    this.sprite.setTexture(charKey(this.data.id, facing, frame));
  }

  /** Um gesto pequeno por batida: quem está parado nunca fica congelado. */
  private fidget(): void {
    const { now } = this.scene.time;
    if (now < this.shieldUntil) return;
    this.beat++;
    if (now < this.talkUntil) {
      this.pose([FRAME.talkA, FRAME.stand, FRAME.talkB][this.beat % 3]);
      return;
    }
    // De frente para um móvel, as mãos trabalham
    if (this.held && this.facing === 'up') {
      this.pose(this.beat % 4 < 2 ? FRAME.work : FRAME.stand);
      return;
    }
    const roll = Math.random();
    if (roll < 0.14) {
      this.pose(FRAME.blink);
      this.scene.time.delayedCall(130, () => this.rest());
    } else if (roll < 0.19 && !this.ringActive) {
      // Uma olhada para o lado, sem virar o corpo de vez
      const aside: Facing[] = this.facing === 'left' || this.facing === 'right' ? ['down'] : ['left', 'right'];
      this.pose(FRAME.stand, Phaser.Utils.Array.GetRandom(aside));
    } else this.rest();
  }

  private rest(): void {
    if (this.sprite.active && !this.walkEvent && this.scene.time.now >= this.shieldUntil) this.pose(FRAME.stand);
  }

  /** Gesticula enquanto fala. */
  speak(ms: number): void {
    this.talkUntil = this.scene.time.now + ms;
  }

  /** Luz na cara: vira-se para ela e cobre os olhos. Logo se acostuma. */
  dazzle(from: { x: number; y: number }): void {
    const { now } = this.scene.time;
    if (now - this.dazedAt < 9000 || this.walkEvent) return;
    this.dazedAt = now;
    this.shieldUntil = now + 1300;
    this.face(from.x - this.sprite.x, from.y - this.sprite.y);
    this.pose(FRAME.shield);
  }

  /** Nome visível só para quem está na luz. */
  setLit(lit: boolean): void {
    this.label.setAlpha(lit ? 1 : 0);
  }

  private startWalkAnim(): void {
    this.stopWalkAnim();
    this.walkEvent = this.scene.time.addEvent({
      delay: 130,
      loop: true,
      callback: () => {
        this.walkStep = (this.walkStep + 1) % 4;
        this.sprite.setTexture(charKey(this.data.id, this.facing, STRIDE[this.walkStep]));
      },
    });
    this.sprite.setTexture(charKey(this.data.id, this.facing, 1));
  }

  private stopWalkAnim(): void {
    if (!this.walkEvent) return;
    this.walkEvent.destroy();
    this.walkEvent = null;
    this.sprite.setTexture(charKey(this.data.id, this.facing, 0));
  }

  /** Glow, nome e anel acompanham o corpo; posição de interação idem. */
  private syncParts(): void {
    this.baseX = this.sprite.x;
    this.baseY = this.sprite.y;
    this.sprite.setDepth(5 + this.sprite.y / 10000);
    this.glow.setPosition(this.sprite.x, this.sprite.y);
    this.shadow.setPosition(this.sprite.x, this.sprite.y + 14);
    this.label.setPosition(this.sprite.x, this.sprite.y - SIZES.npc - 4);
    this.proximityRing.setPosition(this.sprite.x, this.sprite.y);
  }

  setProximityVisible(visible: boolean): void {
    if (visible && !this.ringActive) {
      this.ringActive = true;
      this.pauseWander();
      this.proximityRing.setAlpha(0.55);
      this.scene.tweens.add({
        targets: this.proximityRing,
        alpha: 0.2,
        scale: 1.12,
        duration: 600,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    } else if (!visible && this.ringActive) {
      this.ringActive = false;
      this.resumeWander();
      this.scene.tweens.killTweensOf(this.proximityRing);
      this.proximityRing.setAlpha(0).setScale(1);
    }
  }

  /** Jogador por perto: o NPC para e dá atenção — sem fugir no meio da conversa. */
  private pauseWander(): void {
    this.wanderTimer?.destroy();
    this.wanderTimer = null;
    if (this.wanderTween) {
      this.wanderTween.stop();
      this.wanderTween = null;
      this.stopWalkAnim();
      this.syncParts();
    }
  }

  private resumeWander(): void {
    if (this.wanderTimer || this.wanderTween?.isPlaying()) return;
    if (this.traveling) {
      this.advanceTravel(); // retoma a viagem interrompida pela conversa
      return;
    }
    if (!this.wanderBounds || this.held) return;
    this.scheduleNextWander();
  }

  /** Caiu: nem respira. */
  fall(): void {
    this.idleEvent.destroy();
    this.pose(FRAME.blink);
  }

  destroy(): void {
    this.idleEvent.destroy();
    this.walkEvent?.destroy();
    this.wanderTimer?.destroy();
    this.wanderTween?.destroy();
    this.scene.tweens.killTweensOf(this.proximityRing);
    this.scene.tweens.killTweensOf(this.sprite);
    this.scene.tweens.killTweensOf(this.glow);
    this.scene.tweens.killTweensOf(this.label);
    this.sprite.destroy();
    this.glow.destroy();
    this.shadow.destroy();
    this.label.destroy();
    this.proximityRing.destroy();
  }
}
