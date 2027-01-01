import { local } from '../data/local';
import Phaser from 'phaser';
import { FONT, UI, VIEW } from '../design/constants';
import { onMargin } from '../design/screen';
import { audio } from '../systems/AudioSystem';

/** Peças de interface compartilhadas: um só jeito de fazer texto, painel e botão. */
type Style = Partial<Phaser.Types.GameObjects.Text.TextStyle> & { size?: number; wrap?: number };

export function label(scene: Phaser.Scene, x: number, y: number, content: string, style: Style = {}): Phaser.GameObjects.Text {
  const { size = 15, wrap, ...rest } = style;
  return scene.add
    .text(x, y, content, {
      fontFamily: FONT.family,
      fontSize: `${size}px`,
      color: UI.text,
      lineSpacing: 3,
      ...(wrap ? { wordWrap: { width: wrap } } : {}),
      ...rest,
    })
    .setResolution(FONT.resolution);
}

export function heading(scene: Phaser.Scene, x: number, y: number, content: string, size = 26, color: string = UI.gold): Phaser.GameObjects.Text {
  return label(scene, x, y, content, { size, color, fontFamily: FONT.title, shadow: { offsetX: 0, offsetY: 2, color: '#000000', blur: 4, fill: true } });
}

export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, alpha = 0.95): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics({ x, y });
  g.fillStyle(UI.panel, alpha).fillRect(0, 0, w, h);
  g.lineStyle(1, UI.brass, 0.9).strokeRect(0.5, 0.5, w - 1, h - 1);
  g.lineStyle(1, UI.brass, 0.28).strokeRect(4.5, 4.5, w - 9, h - 9);
  return g;
}

export interface Button {
  root: Phaser.GameObjects.Container;
  setEnabled(enabled: boolean): void;
  setText(content: string): void;
}

export function button(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  content: string,
  onClick: () => void,
  options: { size?: number; tone?: 'gold' | 'red' | 'plain'; align?: 'left' | 'center' } = {},
): Button {
  const { size = 16, tone = 'plain', align = 'center' } = options;
  const accent = tone === 'red' ? UI.blood : UI.brass;
  let enabled = true;
  const bg = scene.add.rectangle(0, 0, w, h, UI.button).setStrokeStyle(1, accent, 0.85);
  const text = label(scene, align === 'left' ? -w / 2 + 14 : 0, 0, content, {
    size, color: tone === 'gold' ? UI.gold : tone === 'red' ? '#ffb3a8' : UI.text, fontStyle: 'bold',
  }).setOrigin(align === 'left' ? 0 : 0.5, 0.5);
  const root = scene.add.container(x, y, [bg, text]);
  bg.setInteractive({ useHandCursor: true });
  const pulse = (scale: number) => scene.tweens.add({ targets: root, scale, duration: 90, ease: 'Quad.easeOut' });
  bg.on('pointerover', () => {
    if (!enabled) return;
    bg.setFillStyle(UI.buttonHover);
    audio.hover();
    pulse(1.035);
  });
  bg.on('pointerout', () => {
    bg.setFillStyle(UI.button);
    pulse(1);
  });
  bg.on('pointerdown', () => {
    if (!enabled) return;
    audio.click();
    onClick();
  });
  return {
    root,
    setEnabled(value: boolean) {
      enabled = value;
      root.setAlpha(value ? 1 : 0.38);
    },
    setText(content: string) {
      text.setText(content).setColor(UI.text);
    },
  };
}

/**
 * O canvas tem o dobro da resolução lógica (texto nítido em tela cheia).
 * Cada cena desenha em 800x560, ao centro, e a câmera amplia e mostra as margens.
 */
export function useLogicalView(cam: Phaser.Cameras.Scene2D.Camera): void {
  cam.setOrigin(0, 0).setZoom(VIEW.scale);
  onMargin(cam.scene, (margin) => cam.setScroll(-margin, 0));
}

/** Vinheta suave de tela cheia. */
export function vignette(scene: Phaser.Scene, color = '4,2,10', strength = 0.75, height: number = VIEW.h): Phaser.GameObjects.Image {
  const key = `vignette-${color}-${strength}`;
  if (!scene.textures.exists(key)) {
    const canvas = scene.textures.createCanvas(key, 200, 140)!;
    const gradient = canvas.context.createRadialGradient(100, 70, 45, 100, 70, 128);
    gradient.addColorStop(0, `rgba(${color},0)`);
    gradient.addColorStop(1, `rgba(${color},${strength})`);
    canvas.context.fillStyle = gradient;
    canvas.context.fillRect(0, 0, 200, 140);
    canvas.refresh();
    canvas.setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
  const image = scene.add.image(0, 0, key).setOrigin(0);
  onMargin(scene, (margin) => image.active && image.setPosition(-margin, 0).setDisplaySize(VIEW.w + margin * 2, height));
  return image;
}

/** Escreve letra a letra, com a "voz" de quem fala. Chamar skip() mostra tudo. */
export class Typewriter {
  private timer: Phaser.Time.TimerEvent | null = null;
  private full = '';

  constructor(private readonly scene: Phaser.Scene, private readonly target: Phaser.GameObjects.Text) {}

  play(content: string, voice?: number, onDone?: () => void): void {
    this.timer?.remove();
    this.full = this.target.getWrappedText(local(content)).join('\n');
    let shown = 0;
    this.target.setText('');
    this.timer = this.scene.time.addEvent({
      delay: 16,
      repeat: Math.ceil(this.full.length / 2) - 1,
      callback: () => {
        shown += 2;
        this.target.setText(this.full.slice(0, shown));
        if (voice && shown % 4 === 0) audio.voice(voice);
        if (shown >= this.full.length) {
          this.timer = null;
          onDone?.();
        }
      },
    });
    this.onDone = onDone;
  }

  private onDone?: () => void;

  /** Devolve true se havia texto sendo escrito. */
  skip(): boolean {
    if (!this.timer) return false;
    this.timer.remove();
    this.timer = null;
    this.target.setText(this.full);
    this.onDone?.();
    return true;
  }

  stop(): void {
    this.timer?.remove();
    this.timer = null;
  }
}
