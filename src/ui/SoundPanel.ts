import { asSlider } from '../remote/names';
import { sideMargin } from '../design/screen';
import Phaser from 'phaser';
import { UI, VIEW, WIDE } from '../design/constants';
import { audio, Channel } from '../systems/AudioSystem';
import { button, heading, label, panel } from './kit';

const ROWS: Array<[Channel, string]> = [['music', 'Música'], ['voice', 'Vozes'], ['sfx', 'Efeitos'], ['ambience', 'Chuva e casa']];
const TRACK = 210;

/** Quatro volumes e um botão de silêncio. */
export class SoundPanel {
  private root: Phaser.GameObjects.Container | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly claimUI: (objs: Phaser.GameObjects.GameObject[]) => void = () => {},
    private readonly onClose: () => void = () => {},
  ) {}

  isVisible(): boolean {
    return this.root !== null;
  }

  toggle(): void {
    if (this.root) this.close();
    else this.open();
  }

  close(): void {
    this.root?.destroy(true);
    this.root = null;
    this.onClose();
  }

  private open(): void {
    const { scene } = this;
    const [x, y, w, h] = [VIEW.w / 2 - 210, 98, 420, 364];
    const shade = scene.add.rectangle(WIDE.x, 0, WIDE.w, VIEW.h, 0x05020a, 0.6).setOrigin(0).setInteractive();
    shade.on('pointerdown', () => this.close());
    const frame = scene.add.rectangle(x, y, w, h, 0, 0).setOrigin(0).setInteractive();
    const parts: Phaser.GameObjects.GameObject[] = [shade, frame, panel(scene, x, y, w, h, 1), heading(scene, x + 24, y + 14, 'Som', 28)];

    ROWS.forEach(([channel, name], i) => {
      const rowY = y + 80 + i * 41;
      const left = x + 168;
      const fill = scene.add.rectangle(left, rowY, 0, 6, UI.brass).setOrigin(0, 0.5);
      const knob = scene.add.circle(left, rowY, 9, 0xf0cd84).setStrokeStyle(2, 0x2a1a30);
      const show = () => {
        fill.width = TRACK * audio.level(channel);
        knob.x = left + TRACK * audio.level(channel);
      };
      const set = (p: Phaser.Input.Pointer) => {
        audio.setLevel(channel, (p.x / VIEW.scale - sideMargin() - left) / TRACK);
        show();
      };
      const zone = scene.add.rectangle(left - 12, rowY, TRACK + 24, 36, 0, 0).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });
      asSlider(zone, name, () => audio.level(channel), (v) => {
        audio.setLevel(channel, v);
        show();
      });
      zone.on('pointerdown', set);
      zone.on('pointermove', (p: Phaser.Input.Pointer) => p.isDown && set(p));
      zone.on('pointerup', () => (channel === 'sfx' ? audio.chime() : channel === 'voice' && [0, 90, 200].forEach((ms) => scene.time.delayedCall(ms, () => audio.voice(250)))));
      parts.push(
        label(scene, x + 24, rowY, name, { size: 17 }).setOrigin(0, 0.5),
        scene.add.rectangle(left, rowY, TRACK, 6, 0x3d2c42).setOrigin(0, 0.5), fill, knob, zone,
      );
      show();
    });

    // O nome da trilha, e uma saída para quem cansou dela
    parts.push(scene.add.rectangle(x + 24, y + 232, w - 48, 1, UI.brass, 0.3).setOrigin(0));
    const song = label(scene, x + 24, y + 274, '', { size: 16, color: '#e0d2cc' }).setOrigin(0, 0.5);
    const naming = () => song.active && song.setText(audio.nowPlaying() ?? 'Silêncio');
    naming();
    parts.push(label(scene, x + 24, y + 252, 'Trilha', { size: 13, color: UI.dim }).setOrigin(0, 0.5), song);
    if (audio.canSkip()) parts.push(button(scene, x + w - 76, y + 264, 104, 30, 'Trocar', () => {
      audio.skip();
      naming();
    }, { size: 15 }).root);

    const mute = button(scene, x + 110, y + h - 34, 170, 34, audio.isMuted() ? 'Ligar som [M]' : 'Silenciar [M]', () => {
      audio.toggleMuted();
      (mute.root.list[1] as Phaser.GameObjects.Text).setText(audio.isMuted() ? 'Ligar som [M]' : 'Silenciar [M]');
    }, { size: 15 });
    parts.push(mute.root, button(scene, x + w - 98, y + h - 34, 148, 34, 'Pronto', () => this.close(), { size: 16, tone: 'gold' }).root);
    this.root = scene.add.container(0, 0, parts).setDepth(70);
    this.claimUI([this.root]);
  }
}
