import type { Page } from '../data/campaign';
import { UI, VIEW, WIDE } from '../design/constants';
import { audio } from '../systems/AudioSystem';
import { label, Typewriter, vignette } from '../ui/kit';
import { DOCK_Y, Stage } from './stagecraft';
import { Cast, STAGES } from './stages';
import { Shot } from './shots';

const FADE = 620;

/**
 * Páginas encenadas da campanha, no ritmo de quem lê. Cada página diz a cena
 * e o ato ("clock.rewind"): cena nova entra em fusão, ato novo continua a mesma.
 */
export function narration(pages: Page[], cast: Cast): Shot {
  return {
    caption: '',
    duration: 0,
    build(scene) {
      const floor = scene.add.container(0, 0);
      vignette(scene, '4,2,10', 0.62, DOCK_Y).setDepth(2);
      const veil = scene.add.rectangle(WIDE.x, 0, WIDE.w, DOCK_Y, 0x05020a, 1).setOrigin(0).setDepth(3);
      const dock = scene.add.graphics().setDepth(5);
      dock.fillStyle(0x08040c, 1).fillRect(WIDE.x - 30, DOCK_Y, WIDE.w + 60, VIEW.h - DOCK_Y + 30);
      dock.fillStyle(UI.brass, 0.85).fillRect(WIDE.x - 30, DOCK_Y, WIDE.w + 60, 1).fillStyle(UI.brass, 0.25).fillRect(WIDE.x - 30, DOCK_Y + 4, WIDE.w + 60, 1);
      dock.fillStyle(0x08040c, 1).fillRect(VIEW.w / 2 - 22, DOCK_Y - 2, 44, 8);
      scene.add.rectangle(VIEW.w / 2, DOCK_Y + 2, 9, 9, UI.brass).setAngle(45).setDepth(6);
      for (const side of [-1, 1]) scene.add.rectangle(VIEW.w / 2 + side * 15, DOCK_Y + 2, 4, 4, UI.brass, 0.7).setAngle(45).setDepth(6);
      const body = label(scene, 60, DOCK_Y + 24, '', { size: 21, wrap: 680, color: '#efe0c0', lineSpacing: 5 }).setDepth(6);
      const hint = label(scene, VIEW.w - 40, VIEW.h - 10, 'E ou toque', { size: 13, color: UI.dim }).setOrigin(1, 1).setDepth(6).setAlpha(0);
      const arrow = scene.add.triangle(VIEW.w - 28, VIEW.h - 19, 0, 0, 8, 0, 4, 6, UI.brass).setDepth(6).setAlpha(0);
      scene.tweens.add({ targets: arrow, y: '+=4', duration: 480, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

      const typewriter = new Typewriter(scene, body);
      let index = -1;
      let set = '';
      let stage: Stage | null = null;
      let play: ReturnType<(typeof STAGES)[keyof typeof STAGES]> = () => {};

      const enter = (name: keyof typeof STAGES) => {
        const old = stage;
        stage = new Stage(scene);
        play = STAGES[name](stage, cast);
        floor.add(stage.root);
        if (!old) {
          scene.tweens.add({ targets: veil, fillAlpha: 0, duration: FADE });
          return;
        }
        // Fusão: a cena antiga some por cima da nova
        old.cut();
        floor.bringToTop(old.root);
        scene.tweens.add({ targets: old.root, alpha: 0, duration: FADE, ease: 'Sine.easeInOut', onComplete: () => old.destroy() });
      };

      this.advance = () => {
        if (typewriter.skip()) return true;
        const page = pages[++index];
        if (!page) return false;
        const [name, act] = page.scene.split('.') as [keyof typeof STAGES, string];
        audio.page();
        scene.tweens.killTweensOf(hint);
        hint.setAlpha(0);
        arrow.setAlpha(0);
        typewriter.play(page.text, undefined, () => {
          if (!hint.active) return;
          scene.tweens.add({ targets: hint, alpha: 0.9, duration: 400 });
          arrow.setAlpha(1);
        });
        if (name !== set) enter(name);
        else stage?.cut();
        set = name;
        play(act, page.who ?? [], page.mood);
        return true;
      };
      this.advance();
    },
  };
}
