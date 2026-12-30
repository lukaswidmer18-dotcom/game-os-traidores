import Phaser from 'phaser';
import type { Backdrop, Page } from '../data/campaign';
import { UI, VIEW } from '../design/constants';
import { audio } from '../systems/AudioSystem';
import { label, Typewriter } from '../ui/kit';
import { BACKDROPS, BACK_H } from './backdrops';
import { layer, PIXEL, PW } from './paint';
import { after, halo, lightning, rain, Shot } from './shots';

const DOCK_Y = BACK_H * PIXEL - 2;
/** Centro da área visível, entre a barra de cima e o texto. */
const MIDDLE = (50 + DOCK_Y) / 2;

/** Páginas ilustradas da campanha, no ritmo de quem lê. */
export function narration(pages: Page[]): Shot {
  return {
    caption: '',
    duration: 0,
    build(scene) {
      const stage = scene.add.container(0, 0);
      const veil = scene.add.rectangle(0, 0, VIEW.w, DOCK_Y, 0x05020a, 1).setOrigin(0).setDepth(3);
      const dock = scene.add.graphics().setDepth(5);
      dock.fillStyle(0x000000, 1).fillRect(0, DOCK_Y, VIEW.w, VIEW.h - DOCK_Y);
      dock.fillStyle(UI.brass, 0.8).fillRect(0, DOCK_Y, VIEW.w, 1);
      const body = label(scene, 60, DOCK_Y + 24, '', { size: 21, wrap: 680, color: '#efe0c0', lineSpacing: 5 }).setDepth(6);
      const hint = label(scene, VIEW.w - 24, VIEW.h - 10, 'E ou toque: continuar', { size: 13, color: UI.dim }).setOrigin(1, 1).setDepth(6);
      scene.tweens.add({ targets: hint, alpha: 0.4, duration: 800, yoyo: true, repeat: -1 });

      const typewriter = new Typewriter(scene, body);
      let index = -1;
      let art: Backdrop | null = null;
      this.advance = () => {
        if (typewriter.skip()) return true;
        const page = pages[++index];
        if (!page) return false;
        audio.page();
        typewriter.play(page.text);
        if (page.art !== art) {
          art = page.art;
          scene.tweens.killTweensOf(veil);
          veil.setFillStyle(0x05020a, 1);
          stage.each((child: Phaser.GameObjects.GameObject) => scene.tweens.killTweensOf(child));
          stage.removeAll(true);
          setStage(scene, stage, art);
          scene.tweens.add({ targets: veil, fillAlpha: 0, duration: 620 });
        }
        return true;
      };
      this.advance();
    },
  };
}

function setStage(scene: Phaser.Scene, stage: Phaser.GameObjects.Container, art: Backdrop): void {
  const picture = layer(scene, `cine-back-${art}`, (ctx) => BACKDROPS[art](ctx), PW, BACK_H);
  // Pinturas maiores que a janela: deslizam e respiram
  picture.setOrigin(0.5).setPosition(VIEW.w / 2, MIDDLE).setScale(PIXEL * 1.03);
  scene.tweens.add({ targets: picture, scale: PIXEL * 1.13, duration: 15000, ease: 'Sine.easeOut' });
  stage.add(picture);

  if (art === 'clock') {
    // Os ponteiros chegam à meia-noite, batem e correm para trás
    const [cx, cy] = [VIEW.w / 2, MIDDLE];
    const hour = scene.add.rectangle(cx, cy, 9, 84, 0x1c1018).setOrigin(0.5, 0.92).setAngle(-14);
    const minute = scene.add.rectangle(cx, cy, 6, 132, 0x1c1018).setOrigin(0.5, 0.94).setAngle(-60);
    stage.add([hour, minute, scene.add.circle(cx, cy, 8, 0xa87c34)]);
    scene.tweens.add({ targets: [hour, minute], angle: 0, duration: 1500, ease: 'Linear' });
    after(scene, 1500, () => {
      if (!hour.active) return;
      audio.toll(3);
      scene.cameras.main.shake(260, 0.004);
      scene.tweens.add({ targets: minute, angle: -1440, delay: 1600, duration: 4200, ease: 'Cubic.easeInOut' });
      scene.tweens.add({ targets: hour, angle: -120, delay: 1600, duration: 4200, ease: 'Cubic.easeInOut' });
    });
  } else if (art === 'dark') {
    const light = halo(scene, VIEW.w / 2, 306, 240, '#e08a34', 0.3);
    stage.add(light);
    scene.tweens.add({ targets: light, alpha: 0.16, duration: 170, yoyo: true, repeat: -1 });
  } else if (art === 'letter') {
    const light = halo(scene, 640, 118, 210, '#ffb648', 0.32);
    stage.add(light);
    scene.tweens.add({ targets: light, alpha: 0.18, duration: 210, yoyo: true, repeat: -1 });
  } else if (art === 'mirror') {
    lightning(scene, 700);
  } else if (art === 'host') {
    stage.add(rain(scene, 0xb4c0ea, 0.1, 50));
  } else if (art === 'sunrise') {
    const sun = halo(scene, 530, 262, 270, '#ffe6a0', 0.1);
    stage.add(sun);
    scene.tweens.add({ targets: sun, alpha: 0.45, duration: 5000, ease: 'Sine.easeOut' });
  }
}
