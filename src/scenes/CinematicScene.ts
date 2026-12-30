import { pin } from '../design/screen';
import Phaser from 'phaser';
import { Shot } from '../cinematics/shots';
import { ensureCharacterArt } from '../assets/characterArt';
import { ensurePortraits } from '../assets/portraits';
import { VIEW, WIDE } from '../design/constants';
import { heading, label, useLogicalView } from '../ui/kit';

const BAR = 50;

/**
 * Toca planos ilustrados por cima da cena atual. A cena de baixo congela e
 * só volta a receber entrada quando o filme termina ou é pulado.
 */
export class CinematicScene extends Phaser.Scene {
  private shots: Shot[] = [];
  private done: () => void = () => {};
  private index = 0;
  private loops: Phaser.Time.TimerEvent[] = [];
  private ended = false;

  constructor() {
    super({ key: 'CinematicScene' });
  }

  init(data: { shots: Shot[]; done: () => void }): void {
    this.shots = data.shots;
    this.done = data.done;
    this.index = 0;
    this.loops = [];
    this.ended = false;
  }

  create(): void {
    ensurePortraits(this);
    ensureCharacterArt(this);
    useLogicalView(this.cameras.main);
    this.cameras.main.setBackgroundColor('#05020a');
    // Um instante de carência: a tecla que abriu o filme não pode pulá-lo
    this.time.delayedCall(350, () => {
      this.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
        if (e.key === 'Escape') this.finish();
        else if ([' ', 'Enter', 'e', 'E'].includes(e.key)) this.press();
      });
      this.input.on('pointerdown', () => this.press());
    });
    this.playShot();
  }

  /** Num plano falado, avança a fala; nos outros, passa ao próximo. Esc pula tudo. */
  private press(): void {
    // Entre o fim do filme e a cena fechar ainda pode chegar um toque
    if (this.ended) return;
    const shot = this.shots[this.index];
    if (!shot.advance) this.next();
    else if (!shot.advance()) this.next();
  }

  private playShot(): void {
    this.tweens.killAll();
    this.loops.forEach((event) => event.remove());
    this.loops = [];
    this.children.removeAll(true);
    const shot = this.shots[this.index];
    const { addEvent } = this.time;
    // Guarda os laços do plano (chuva, passos) para encerrá-los no corte
    this.time.addEvent = (config) => {
      const event = addEvent.call(this.time, config);
      this.loops.push(event);
      return event;
    };
    shot.build(this);
    this.time.addEvent = addEvent;
    this.add.rectangle(WIDE.x - 30, -30, WIDE.w + 60, BAR + 30, 0x000000).setOrigin(0).setDepth(100);
    if (!shot.advance) this.add.rectangle(WIDE.x - 30, VIEW.h - BAR, WIDE.w + 60, BAR + 30, 0x000000).setOrigin(0).setDepth(100);
    const caption = heading(this, VIEW.w / 2, VIEW.h - BAR / 2, shot.caption, 20, '#efe0c0').setOrigin(0.5).setDepth(101).setAlpha(0);
    const hint = label(this, VIEW.w - 14, BAR / 2, shot.advance ? 'Esc: pular' : 'Espaço ou toque: avançar     Esc: pular', { size: 13, color: '#8d8090' }).setOrigin(1, 0.5).setDepth(101);
    pin(this, 1, hint);
    this.tweens.add({ targets: caption, alpha: 1, duration: 700, delay: 250 });
    const veil = this.add.rectangle(WIDE.x, 0, WIDE.w, VIEW.h, 0x05020a, 1).setOrigin(0).setDepth(99);
    this.tweens.add({ targets: veil, fillAlpha: 0, duration: 420 });
    if (!shot.advance) this.tweens.add({ targets: veil, fillAlpha: 1, delay: shot.duration - 380, duration: 360, onComplete: () => this.next() });
  }

  private next(): void {
    if (this.ended) return;
    this.index++;
    if (this.index >= this.shots.length) {
      this.finish();
      return;
    }
    this.playShot();
  }

  finish(): void {
    if (this.ended) return;
    this.ended = true;
    const { done } = this;
    this.scene.stop();
    done();
  }
}

export function playFilm(scene: Phaser.Scene, shots: Shot[], done: () => void): void {
  const keyboard = scene.input.keyboard!;
  scene.input.enabled = false;
  keyboard.enabled = false;
  scene.scene.launch('CinematicScene', {
    shots,
    done: () => {
      scene.input.enabled = true;
      keyboard.enabled = true;
      done();
    },
  });
}
