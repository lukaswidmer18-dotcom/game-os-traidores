import Phaser from 'phaser';
import { Mood, portraitKey, Pose } from '../assets/portraits';

/** Retrato que pisca sozinho, mexe a boca ao falar e muda de humor. `size` é o fator sobre 24x30. */
export class LivePortrait extends Phaser.GameObjects.Image {
  private mood: Mood = 'neutral';
  private pose: Pose = 'open';
  private talkTimer: Phaser.Time.TimerEvent | null = null;
  private blinkTimer: Phaser.Time.TimerEvent;

  constructor(scene: Phaser.Scene, x: number, y: number, private readonly npcId: string, size: number) {
    super(scene, x, y, portraitKey(npcId));
    scene.add.existing(this);
    this.setScale(size / 2);
    this.blinkTimer = this.nextBlink();
  }

  private nextBlink(): Phaser.Time.TimerEvent {
    return this.scene.time.delayedCall(1400 + Math.random() * 3800, () => {
      if (!this.talkTimer) {
        this.show('blink');
        this.scene.time.delayedCall(120, () => this.active && !this.talkTimer && this.show('open'));
      }
      this.blinkTimer = this.nextBlink();
    });
  }

  private show(pose: Pose): void {
    this.pose = pose;
    this.setTexture(portraitKey(this.npcId, this.mood, pose));
  }

  setMood(mood: Mood): this {
    this.mood = mood;
    this.show(this.pose);
    return this;
  }

  setTalking(talking: boolean): this {
    if (talking === (this.talkTimer !== null)) return this;
    this.talkTimer?.remove();
    this.talkTimer = null;
    if (talking) {
      this.talkTimer = this.scene.time.addEvent({
        delay: 95, loop: true, callback: () => this.show(this.pose === 'talk' ? 'open' : Math.random() < 0.8 ? 'talk' : 'open'),
      });
    } else if (this.active) {
      this.show('open');
    }
    return this;
  }

  override destroy(fromScene?: boolean): void {
    this.talkTimer?.remove();
    this.blinkTimer.remove();
    super.destroy(fromScene);
  }
}
