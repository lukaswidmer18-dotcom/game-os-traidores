import { guest, nameOf } from '../data/npcs';
import { UI, VIEW, WIDE } from '../design/constants';
import { audio } from '../systems/AudioSystem';
import { Beat } from '../systems/confession';
import { heading, label, Typewriter } from '../ui/kit';
import { LivePortrait } from '../ui/LivePortrait';
import { MEMORIES, MEMORY_H, MEMORY_W } from './memories';
import { BLEED, from, dither, layer, PIXEL, rect } from './paint';
import { halo, lightning, rain, Shot } from './shots';

const DOCK_Y = 418;

/** Confissão: o rosto contra a janela da tempestade e a lembrança que explica tudo. Avança no ritmo de quem lê. */
export function confession(npcId: string, art: string, beats: Beat[]): Shot {
  return {
    caption: '',
    duration: 0,
    build(scene) {
      layer(scene, 'cine-confession', (ctx, w, h) => {
        dither(ctx, 0, 0, w, h, ['#12081a', '#2a1024', '#160a18']);
        for (let x = from(14); x < w + BLEED; x += 14) rect(ctx, x, 0, 6, h, 'rgba(0,0,0,0.16)');
        rect(ctx, 22, 14, 92, 126, '#1c0f16');
        dither(ctx, 26, 18, 84, 122, ['#161a44', '#2c3a78', '#46548e']);
        for (const x of [53, 81]) rect(ctx, x, 18, 2, 122, '#1c0f16');
        for (const y of [52, 92]) rect(ctx, 26, y, 84, 2, '#1c0f16');
        for (const x of [8, 112]) {
          rect(ctx, x, 6, 16, 134, '#5e1826');
          for (let k = 0; k < 3; k++) rect(ctx, x + 2 + k * 5, 6, 2, 134, '#7e2634');
        }
      });
      // Chuva só do lado de fora da vidraça
      const pane = scene.make.graphics({}, false).fillRect(78, 54, 252, DOCK_Y - 54);
      rain(scene, 0xb4c0ea, 0.34, 130).setMask(pane.createGeometryMask());
      lightning(scene, 500);

      const face = new LivePortrait(scene, -420, DOCK_Y - 142, npcId, 9.5).setTint(0xfff0dc, 0xb8a4d0, 0xffd8b0, 0x7a6090);
      scene.tweens.add({ targets: face, x: 204, duration: 700, ease: 'Cubic.easeOut' });
      scene.tweens.add({ targets: face, y: DOCK_Y - 138, duration: 2100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

      // Moldura da lembrança: a pintura respira devagar dentro dela
      const mw = MEMORY_W * PIXEL;
      const mh = MEMORY_H * PIXEL;
      const mx = 426;
      const my = 84;
      const paint = MEMORIES[art];
      const picture = layer(scene, `cine-memory-${art}`, (ctx) => paint(ctx), MEMORY_W, MEMORY_H).setOrigin(0.5).setPosition(mx + mw / 2, my + mh / 2);
      const maskShape = scene.make.graphics({}, false).fillRect(mx, my, mw, mh);
      picture.setMask(maskShape.createGeometryMask());
      const frame = scene.add.graphics();
      frame.lineStyle(12, 0x3a2016).strokeRect(mx - 6, my - 6, mw + 12, mh + 12);
      frame.lineStyle(4, UI.brass).strokeRect(mx - 11, my - 11, mw + 22, mh + 22);
      frame.lineStyle(2, 0xf0cd84).strokeRect(mx - 1, my - 1, mw + 2, mh + 2);
      const memory = [halo(scene, mx + mw / 2, my + mh / 2, 260, '#c07a3c', 0), picture, frame];
      frame.setDepth(2);
      picture.setDepth(1);
      memory.forEach((part) => part.setAlpha(0));

      const dock = scene.add.graphics().setDepth(5);
      dock.fillStyle(0x000000, 1).fillRect(WIDE.x, DOCK_Y, WIDE.w, VIEW.h - DOCK_Y);
      dock.fillStyle(UI.brass, 0.8).fillRect(WIDE.x, DOCK_Y, WIDE.w, 1);
      heading(scene, 40, DOCK_Y + 14, nameOf(npcId), 26).setDepth(6);
      const body = label(scene, 40, DOCK_Y + 52, '', { size: 20, wrap: 690 }).setDepth(6);
      const hint = label(scene, VIEW.w - 24, VIEW.h - 12, 'E ou toque: continuar', { size: 13, color: UI.dim }).setOrigin(1, 1).setDepth(6);
      scene.tweens.add({ targets: hint, alpha: 0.4, duration: 800, yoyo: true, repeat: -1 });

      const voice = guest(npcId)!.voice;
      const typewriter = new Typewriter(scene, body);
      let index = -1;
      let remembering = false;
      this.advance = () => {
        if (typewriter.skip()) return true;
        const beat = beats[++index];
        if (!beat) return false;
        face.setMood(beat.mood).setTalking(true);
        typewriter.play(`"${beat.text}"`, voice, () => face.active && face.setTalking(false));
        if (beat.memory !== remembering && (beat.memory || remembering)) {
          remembering = !!beat.memory;
          if (remembering) {
            audio.chime();
            picture.setScale(PIXEL * 1.02);
            scene.tweens.add({ targets: picture, scale: PIXEL * 1.16, duration: 16000, ease: 'Linear' });
          }
          scene.tweens.add({ targets: [picture, frame], alpha: remembering ? 1 : 0.28, duration: 700 });
          scene.tweens.add({ targets: memory[0], alpha: remembering ? 0.4 : 0, duration: 900 });
        }
        return true;
      };
      this.advance();
    },
  };
}
