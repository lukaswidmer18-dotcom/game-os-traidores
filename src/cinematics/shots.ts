import Phaser from 'phaser';
import { charKey } from '../assets/characterArt';
import { NPCData } from '../data/npcs';
import { VIEW, WIDE } from '../design/constants';
import { audio } from '../systems/AudioSystem';
import { heading, label } from '../ui/kit';
import { LivePortrait } from '../ui/LivePortrait';
import { BLEED, from, dither, disc, gable, glow, hill, layer, mansion, pine, PIXEL, rect, WINDOWS } from './paint';

/** Um plano: monta os objetos e os anima. O tocador cuida de legenda, barras e corte. */
export interface Shot {
  caption: string;
  duration: number;
  build(scene: Phaser.Scene): void;
  /** Planos falados: avança uma fala e devolve false quando acabam. Sem isto, o plano corre sozinho. */
  advance?(): boolean;
}

const { w: W, h: H } = VIEW;

function drift(scene: Phaser.Scene, targets: Phaser.GameObjects.GameObject | Phaser.GameObjects.GameObject[], props: object, duration: number, ease = 'Sine.easeInOut'): void {
  scene.tweens.add({ targets, duration, ease, ...props });
}

/**
 * Agenda pelo relógio dos tweens, não pelo da cena: em máquinas lentas os
 * dois divergem, e o som sairia do lugar.
 */
export function after(scene: Phaser.Scene, ms: number, run: () => void): void {
  scene.tweens.add({ targets: { t: 0 }, t: 1, duration: Math.max(1, ms), onComplete: run });
}

/** Halo pontilhado, no mesmo pixel do resto da pintura. */
export function halo(scene: Phaser.Scene, x: number, y: number, radius: number, color: string, alpha = 0.5): Phaser.GameObjects.Image {
  const r = Math.round(radius / PIXEL);
  return layer(scene, `cine-halo-${r}-${color}`, (ctx) => glow(ctx, r, r, r, color, 0.9), r * 2 + 1, r * 2 + 1)
    .setOrigin(0.5).setPosition(x, y).setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD);
}

export function rain(scene: Phaser.Scene, color = 0xb4c0ea, alpha = 0.32, count = 180): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  const drops = Array.from({ length: count }, () => ({ x: WIDE.x + Math.random() * (WIDE.w + 120), y: Math.random() * H, v: 11 + Math.random() * 9 }));
  scene.time.addEvent({
    delay: 33, loop: true,
    callback: () => {
      g.clear().fillStyle(color, alpha);
      for (const d of drops) {
        d.x -= d.v * 0.35;
        d.y += d.v * 1.7;
        if (d.y > H) Object.assign(d, { x: WIDE.x + Math.random() * (WIDE.w + 120), y: -20 });
        g.fillRect(Math.round(d.x / 3) * 3, Math.round(d.y / 3) * 3, 3, d.v);
      }
    },
  });
  return g;
}

export function lightning(scene: Phaser.Scene, at: number): void {
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const flash = scene.add.rectangle(WIDE.x, 0, WIDE.w, H, 0xcfd8ff, 0).setOrigin(0);
  after(scene, at, () => {
    scene.tweens.add({ targets: flash, fillAlpha: { from: calm ? 0.12 : 0.7, to: 0 }, duration: 620, ease: 'Expo.easeOut' });
    after(scene, 260, () => audio.thunder());
  });
}

function windowLights(scene: Phaser.Scene, x: number, y: number, color: number): Phaser.GameObjects.Rectangle[] {
  return WINDOWS.map(([wx, wy], i) => {
    const pane = scene.add.rectangle(x + wx * PIXEL, y + wy * PIXEL, 5 * PIXEL, 8 * PIXEL, color).setOrigin(0);
    scene.tweens.add({ targets: pane, alpha: 0.72, duration: 500 + ((i * 271) % 700), yoyo: true, repeat: -1 });
    return pane;
  });
}

/** Cartão que abre cada capítulo: o número, o nome e doze traços de relógio. */
export function titleCard(number: string, title: string, epigraph: string): Shot {
  return {
    caption: '',
    duration: 4600,
    build(scene) {
      const [cx, cy] = [W / 2, H / 2];
      scene.add.rectangle(WIDE.x, 0, WIDE.w, H, 0x08040c).setOrigin(0);
      const glowing = halo(scene, cx, cy - 10, 330, '#6a2a3a', 0);
      drift(scene, glowing, { alpha: 0.4 }, 1800);
      const ring = scene.add.container(cx, cy - 10);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const mark = scene.add.rectangle(Math.sin(a) * 178, -Math.cos(a) * 178, 4, i % 3 ? 14 : 26, 0xd6a548).setAngle(i * 30).setAlpha(0);
        ring.add(mark);
        scene.tweens.add({ targets: mark, alpha: i % 3 ? 0.4 : 0.85, delay: 200 + i * 70, duration: 260 });
      }
      drift(scene, ring, { angle: 12 }, 4600, 'Linear');
      const numeral = heading(scene, cx, cy - 76, number, 58, '#d6a548').setOrigin(0.5).setAlpha(0);
      const name = heading(scene, cx, cy - 8, title, 42, '#f4e4c0').setOrigin(0.5).setAlpha(0);
      const rule = scene.add.rectangle(cx, cy + 32, 240, 1, 0xa8803c).setScale(0, 1);
      const gem = scene.add.rectangle(cx, cy + 32, 8, 8, 0xd6a548).setAngle(45).setScale(0);
      const line = label(scene, cx, cy + 58, epigraph, { size: 18, color: '#c9b5ac', align: 'center', wrap: 420 }).setOrigin(0.5, 0).setAlpha(0);
      drift(scene, numeral, { alpha: 1, y: { from: cy - 64, to: cy - 76 }, delay: 350 }, 700, 'Cubic.easeOut');
      drift(scene, name, { alpha: 1, scale: { from: 1.08, to: 1 }, delay: 750 }, 1100, 'Cubic.easeOut');
      drift(scene, rule, { scaleX: 1, delay: 1100 }, 800, 'Cubic.easeInOut');
      drift(scene, gem, { scale: 1, delay: 1100 }, 500, 'Back.easeOut');
      drift(scene, line, { alpha: 1, delay: 1600 }, 900);
      after(scene, 300, () => audio.toll());
    },
  };
}

const ink = '#0a0614';

export const arrival: Shot = {
  caption: 'Na noite da tempestade, a estrada para a Mansão Velhart desapareceu.',
  duration: 6200,
  build(scene) {
    layer(scene, 'cine-storm-sky', (ctx, w, h) => {
      dither(ctx, 0, 0, w, h, ['#0b0820', '#1a1238', '#38204e', '#6a2f50', '#a04c48']);
      for (const [cy, off, c] of [[34, 0, '#1c143a'], [52, 40, '#271a44'], [70, 90, '#38204a']] as const) {
        for (let i = 0; i < 9; i++) disc(ctx, ((i * 34 + off) % (w + 30)) - 10, cy + ((i * 7) % 9), 9 + ((i * 5) % 7), c);
        rect(ctx, 0, cy + 9, w, 4, c);
        if (cy === 34) {
          glow(ctx, 232, 36, 46, '#8f86c0', 0.9);
          disc(ctx, 232, 36, 15, '#e8e6f4');
          disc(ctx, 227, 33, 3, '#c4c2dc');
          disc(ctx, 236, 41, 2, '#c4c2dc');
        }
      }
    });
    const far = layer(scene, 'cine-hills', (ctx, w, h) => hill(ctx, w, h, '#24163a', (x) => 118 + Math.sin(x / 21) * 7 + Math.sin(x / 9) * 2));
    const housePos = { x: 210, y: 118 };
    const house = scene.add.container(housePos.x, housePos.y, [
      layer(scene, 'cine-mansion', (ctx) => mansion(ctx, '#140c22', '#4a2c50'), 126, 86),
      ...windowLights(scene, 0, 0, 0xffb95c),
    ]);
    const mid = layer(scene, 'cine-mid', (ctx, w, h) => {
      hill(ctx, w, h, '#1d1230', (x) => 126 - Math.exp(-Math.pow((x - 134) / 62, 2)) * 8 + Math.sin(x / 14) * 1.5);
      for (let y = 124; y < h; y++) rect(ctx, 134 + Math.sin(y / 13) * 14 - (y - 120) * 0.3, y, 5 + (y - 124) * 0.42, 1, '#4a3248');
    }, 300);
    const near = layer(scene, 'cine-near', (ctx, w, h) => {
      for (const [x, t] of [[8, 96], [34, 72], [258, 78], [284, 108], [310, 84]]) pine(ctx, x, h - 6, t, ink);
      hill(ctx, w, h, ink, (x) => 172 + Math.sin(x / 11) * 3);
    }, 330);
    // Carruagem com lanternas, subindo a estrada
    const coach = scene.add.container(-280, 426, [
      halo(scene, 84, 24, 78, '#ffb95c', 0.55),
      layer(scene, 'cine-coach', (ctx) => {
        rect(ctx, 6, 4, 20, 12, ink);
        rect(ctx, 4, 2, 24, 3, ink);
        rect(ctx, 4, 1, 24, 1, '#7a5668');
        rect(ctx, 30, 8, 12, 1, '#7a5668');
        rect(ctx, 12, 7, 7, 5, '#ffb95c');
        disc(ctx, 9, 17, 4, ink);
        disc(ctx, 24, 17, 4, ink);
        rect(ctx, 30, 9, 13, 6, ink);
        rect(ctx, 41, 4, 5, 7, ink);
        for (const x of [31, 34, 39, 42]) rect(ctx, x, 14, 1, 7, ink);
        rect(ctx, 27, 6, 2, 3, '#ffe2a0');
      }, 50, 24),
    ]);
    drift(scene, coach, { x: 560 }, 6400, 'Linear');
    scene.tweens.add({ targets: coach, y: 423, duration: 130, yoyo: true, repeat: -1 });
    rain(scene);
    lightning(scene, 2300);
    drift(scene, far, { x: -14 }, 6400);
    drift(scene, house, { x: housePos.x - 14, y: housePos.y - 6, scale: 1.05 }, 6400);
    drift(scene, mid, { x: -48 }, 6400);
    drift(scene, near, { x: -150 }, 6400);
  },
};

/** Os oito desta noite, cada um com um cartão de lugar. */
export const dinner = (guests: NPCData[], caption: string): Shot => ({
  caption,
  duration: 7600,
  build(scene) {
    const wall = layer(scene, 'cine-dining', (ctx, w, h) => {
      dither(ctx, 0, 0, w, h, ['#1a0914', '#3c1322', '#5a1e2a']);
      for (let x = from(12); x < w + BLEED; x += 12) rect(ctx, x, 0, 5, h, 'rgba(0,0,0,0.14)');
      for (let i = -1; i < 5; i++) {
        const x = 34 + i * 106;
        rect(ctx, x - 3, 18, 34, 72, '#2a1512');
        rect(ctx, x, 21, 28, 66, '#1c1a44');
        dither(ctx, x, 21, 28, 66, ['#121030', '#2a2a62']);
        rect(ctx, x + 13, 21, 2, 66, '#2a1512');
        rect(ctx, x, 50, 28, 2, '#2a1512');
        for (const s of [-8, 28]) {
          rect(ctx, x + s, 14, 8, 82, '#7a2030');
          rect(ctx, x + s + 2, 14, 2, 82, '#9a3040');
        }
      }
      rect(ctx, 0, 100, w, 3, '#2a1512');
    }, 430);
    const line = scene.add.container(0, 0);
    guests.forEach((npc, i) => {
      const x = 130 + i * 142;
      const face = new LivePortrait(scene, x, 306, npc.id, 6).setTint(0xffd9b0, 0x9a7a94, 0xc89a80, 0x5a4060);
      line.add(face);
      scene.tweens.add({ targets: face, y: 303, duration: 1500 + i * 120, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    });
    const table = layer(scene, 'cine-table', (ctx, w, h) => {
      rect(ctx, 0, 0, w, h, '#e6dac8');
      rect(ctx, 0, 0, w, 2, '#fff6e2');
      dither(ctx, 0, 8, w, h - 8, ['#c9b5ac', '#8a6878', '#4a2f4a']);
      for (let x = 6; x < w; x += 24) rect(ctx, x, 10, 1, h, 'rgba(60,30,60,0.3)');
    }, 470, 60).setPosition(-60, 396);
    const tableTop = scene.add.container(0, 0, [table]);
    for (let i = 0; i < 9; i++) {
      const x = 60 + i * 142;
      tableTop.add([
        halo(scene, x, 352, 96, '#ff9a40', 0.32),
        scene.add.rectangle(x, 384, 9, 48, 0xf2e6ce),
        scene.add.rectangle(x, 408, 27, 9, 0xb08838),
      ]);
      const flame = scene.add.ellipse(x, 350, 9, 21, 0xffd66e);
      tableTop.add(flame);
      scene.tweens.add({ targets: flame, scaleY: 0.72, scaleX: 1.2, x: x + 1.5, duration: 110 + i * 17, yoyo: true, repeat: -1 });
    }
    guests.forEach((npc, i) => {
      const x = 150 + i * 142;
      tableTop.add([
        scene.add.rectangle(x, 442, 96, 30, 0xfff8ea).setStrokeStyle(3, 0x8a6878),
        heading(scene, x, 442, npc.name, 21, '#4a2434').setOrigin(0.5).setShadow(0, 0, '#000000', 0),
      ]);
    });
    drift(scene, wall, { x: { from: -60, to: -330 } }, 7800);
    drift(scene, line, { x: { from: 40, to: -470 } }, 7800);
    drift(scene, tableTop, { x: { from: 60, to: -540 } }, 7800);
    lightning(scene, 4300);
    // No clarão, todos olham para o mesmo lado
    after(scene, 4300, () => line.each((face: LivePortrait) => face.setMood('nervous')));
  },
});

export const safe: Shot = {
  caption: 'À meia-noite, alguém abriu o cofre do anfitrião.',
  duration: 5600,
  build(scene) {
    const room = scene.add.container(0, 0);
    room.add(layer(scene, 'cine-office', (ctx, w, h) => {
      dither(ctx, 0, 0, w, h, ['#0e0c1e', '#1c1a38', '#141024']);
      for (let x = from(22); x < w + BLEED; x += 22) rect(ctx, x, 0, 1, h, '#26233f');
      rect(ctx, 14, 26, 50, 60, '#4a3420');
      dither(ctx, 18, 30, 42, 52, ['#20283a', '#3a2c40']);
      disc(ctx, 39, 50, 9, '#6a5060');
      rect(ctx, 27, 60, 24, 22, '#15121f');
      rect(ctx, 0, 150, w, 3, '#5a3a28');
      dither(ctx, 0, 153, w, h - 153, ['#3a2420', '#1c1018']);
      rect(ctx, 92, 34, 92, 92, '#0a0812');
      rect(ctx, 95, 37, 86, 86, '#f2c14e');
      dither(ctx, 97, 39, 82, 82, ['#ffe9a4', '#e0962e', '#7a3c1c']);
      for (let i = 0; i < 5; i++) rect(ctx, 104 + i * 13, 108 - (i % 3) * 6, 11, 13 + (i % 3) * 6, i % 2 ? '#c98624' : '#ffe08a');
      rect(ctx, 97, 78, 82, 3, '#6a3a1c');
      rect(ctx, 110, 62, 34, 16, '#f4ead2');
      rect(ctx, 114, 66, 24, 1, '#8a6a58');
      rect(ctx, 114, 70, 18, 1, '#8a6a58');
    }));
    const light = halo(scene, 414, 236, 330, '#ffc65a', 0);
    const door = layer(scene, 'cine-safe-door', (ctx) => {
      dither(ctx, 0, 0, 88, 88, ['#6a7088', '#454a62', '#2c2e44']);
      rect(ctx, 0, 0, 88, 2, '#9aa0b8');
      rect(ctx, 0, 0, 2, 88, '#8a90a8');
      rect(ctx, 6, 6, 76, 1, '#343850');
      rect(ctx, 6, 81, 76, 1, '#343850');
      rect(ctx, 6, 6, 1, 76, '#343850');
      rect(ctx, 81, 6, 1, 76, '#343850');
      disc(ctx, 44, 40, 17, '#2a2c40');
      disc(ctx, 44, 40, 14, '#a88a48');
      disc(ctx, 44, 40, 9, '#2a2c40');
      for (let a = 0; a < 12; a++) rect(ctx, 44 + Math.cos(a * 0.524) * 12, 40 + Math.sin(a * 0.524) * 12, 1, 1, '#1a1420');
    }, 88, 88).setPosition(282, 108);
    const dial = scene.add.rectangle(414, 228, 6, 42, 0xf0d48a);
    // Mão enluvada
    const hand = layer(scene, 'cine-glove', (ctx) => {
      rect(ctx, 26, 14, 194, 22, '#120c1a');
      rect(ctx, 26, 14, 194, 2, '#5a3a40');
      rect(ctx, 22, 12, 7, 26, '#2a1c30');
      disc(ctx, 14, 24, 10, '#1a1222');
      for (const [x, y] of [[0, 14], [-1, 20], [0, 26], [3, 32]]) rect(ctx, x, y, 12, 5, '#1a1222');
      rect(ctx, 6, 14, 14, 2, '#4a3040');
    }, 220, 48).setPosition(1100, 190);
    room.add([light, door, dial, hand]);
    drift(scene, room, { scale: 1.09, x: -36, y: -22 }, 5800);
    drift(scene, hand, { x: 402 }, 1300, 'Cubic.easeOut');
    scene.tweens.add({ targets: dial, angle: 210, delay: 1500, duration: 600, ease: 'Back.easeOut' });
    scene.tweens.add({ targets: dial, angle: 40, delay: 2250, duration: 480, ease: 'Back.easeOut' });
    for (const t of [1500, 1700, 1900, 2250, 2450]) after(scene, t, () => audio.click());
    after(scene, 2950, () => {
      audio.creak(true);
      dial.setVisible(false);
      scene.tweens.add({ targets: door, scaleX: 0.35, duration: 1300, ease: 'Cubic.easeInOut' });
      scene.tweens.add({ targets: light, alpha: 0.5, duration: 1500 });
      scene.tweens.add({ targets: hand, x: 620, alpha: 0.9, duration: 1100 });
    });
  },
};

/** O vulto é o mesmo para qualquer culpado: a cena assusta, mas não informa. */
export function murder(saved: boolean): Shot {
  return {
    caption: saved ? 'A maçaneta girou. Do outro lado, alguém esperava acordado.' : 'De madrugada, uma porta se abriu. Nenhuma outra ouviu.',
    duration: 5200,
    build(scene) {
      const hall = scene.add.container(0, 0);
      hall.add(layer(scene, 'cine-hall', (ctx, w, h) => {
        dither(ctx, 0, 0, w, h, ['#140c24', '#2c1c40', '#1a1028']);
        for (let x = from(14); x < w + BLEED; x += 14) rect(ctx, x, 0, 6, 128, 'rgba(0,0,0,0.16)');
        rect(ctx, 0, 122, w, 8, '#3c2230');
        rect(ctx, 0, 122, w, 1, '#6a4048');
        dither(ctx, 0, 130, w, h - 130, ['#3a1c2c', '#140a18']);
        rect(ctx, 168, 30, 62, 102, '#3a2218');
        rect(ctx, 172, 34, 54, 98, '#ffcf78');
      }));
      const glowDoor = halo(scene, 594, 250, 390, '#ffcf78', 0);
      const door = layer(scene, 'cine-door', (ctx) => {
        dither(ctx, 0, 0, 54, 98, ['#7a4a2c', '#54301e']);
        for (const [x, y, dw, dh] of [[6, 6, 18, 36], [30, 6, 18, 36], [6, 50, 18, 40], [30, 50, 18, 40]]) {
          rect(ctx, x, y, dw, dh, '#3a2016');
          rect(ctx, x + 1, y + 1, dw - 2, dh - 2, '#6a3e26');
        }
        disc(ctx, 5, 52, 2, '#f0cd84');
      }, 54, 98).setPosition(678, 102).setOrigin(1, 0);
      const shadow = layer(scene, 'cine-shadow', (ctx) => {
        const c = '#06030c';
        // Capuz, ombros caídos e capa com barra irregular
        disc(ctx, 40, 21, 11, c);
        gable(ctx, 37, 20, 9, 14, c);
        rect(ctx, 32, 28, 16, 10, c);
        for (let y = 34; y < 150; y++) {
          const t = y - 34;
          const half = t < 12 ? 9 + Math.sqrt(t / 12) * 14 : 23 + (t - 12) * 0.09 + Math.sin(y / 9) * 0.8;
          rect(ctx, 40 - half, y, half * 2, 1, c);
        }
        for (let k = 0; k < 30; k++) rect(ctx, 56 + k, 44 + Math.sin(k / 30 * Math.PI) * 9 - k * 0.12, 3, 11 - k * 0.17, c);
        disc(ctx, 86, 43, 4, c);
        rect(ctx, 85, 40, 3, 4, c);
        for (let k = 0; k < 19; k++) rect(ctx, 86 - Math.min(2, k * 0.15), 38 - k, Math.max(1, 4 - k * 0.17), 1, c);
      }, 100, 150).setPosition(-600, 90).setAlpha(0.55);
      const candle = scene.add.container(120, 214, [
        halo(scene, 0, 0, 170, '#ff9a40', 0.4), halo(scene, 0, 0, 72, '#ffc878', 0.5),
        scene.add.rectangle(0, 26, 9, 36, 0xf2e6ce), scene.add.rectangle(0, 45, 30, 6, 0xa8803c),
      ]);
      const flame = scene.add.ellipse(0, -2, 10, 22, 0xffdf8a);
      candle.add(flame);
      hall.add([glowDoor, door, shadow, candle]);
      scene.tweens.add({ targets: flame, scaleY: 0.7, duration: 120, yoyo: true, repeat: -1 });
      drift(scene, hall, { scale: 1.12, x: -70, y: -20 }, 5400);
      drift(scene, shadow, { x: 250, scale: 3.5, alpha: 0.9 }, 2900, 'Sine.easeIn');
      for (let i = 0; i < 6; i++) after(scene, 300 + i * 430, () => audio.footstep());
      after(scene, 2900, () => {
        audio.creak();
        scene.tweens.add({ targets: door, scaleX: saved ? 0.5 : 2.3, duration: 800, ease: 'Sine.easeInOut' });
        if (saved) {
          scene.tweens.add({ targets: glowDoor, alpha: 0.75, duration: 700 });
          after(scene, 700, () => audio.stinger('discovery'));
          scene.tweens.add({ targets: shadow, x: -700, delay: 800, duration: 620, ease: 'Cubic.easeIn' });
        } else {
          const dark = scene.add.rectangle(WIDE.x, 0, WIDE.w, H, 0x020106, 0).setOrigin(0);
          scene.tweens.add({ targets: candle, alpha: 0, delay: 950, duration: 90, onStart: () => audio.snuff() });
          scene.tweens.add({ targets: dark, fillAlpha: 1, delay: 980, duration: 260, onStart: () => audio.stinger('death') });
        }
      });
    },
  };
}

export function exile(npcId: string, caption: string): Shot {
  return {
    caption,
    duration: 5000,
    build(scene) {
      layer(scene, 'cine-porch', (ctx, w, h) => {
        dither(ctx, 0, 0, w, h, ['#160a18', '#341624', '#1c0c18']);
        for (let x = from(14); x < w + BLEED; x += 14) rect(ctx, x, 0, 6, 130, 'rgba(0,0,0,0.15)');
        for (let y = 128; y < h; y++) {
          for (let x = -BLEED; x < w + BLEED; x++) {
            const depth = 60 / (y - 116);
            const tile = (Math.floor((x - w / 2) * depth / 9 + 50) + Math.floor(depth * 9)) % 2;
            rect(ctx, x, y, 1, 1, tile ? '#4c3a50' : '#271a30');
          }
        }
        rect(ctx, 88, 22, 92, 108, '#5a3622');
        dither(ctx, 94, 28, 80, 102, ['#27306a', '#5a6ab0', '#a8b4e0']);
        for (const [x, t] of [[104, 40], [120, 28], [152, 34], [158, 44]]) pine(ctx, x, 128, t, '#1c2048');
        rect(ctx, 94, 126, 80, 4, '#1c2048');
      });
      const beam = scene.add.graphics();
      beam.fillStyle(0xa8b4e0, 0.2).fillPoints([{ x: 282, y: 388 }, { x: 522, y: 388 }, { x: 700, y: 564 }, { x: 104, y: 564 }].map((p) => new Phaser.Math.Vector2(p.x, p.y)), true);
      const leaf = (key: string, x: number, origin: number) => layer(scene, key, (ctx) => {
        dither(ctx, 0, 0, 40, 102, ['#7a4a2c', '#4a2a1c']);
        rect(ctx, 5, 6, 30, 38, '#3a2016');
        rect(ctx, 5, 52, 30, 42, '#3a2016');
        rect(ctx, 7, 8, 26, 34, '#643a24');
        rect(ctx, 7, 54, 26, 38, '#643a24');
      }, 40, 102).setPosition(x, 84).setOrigin(origin, 0).setScale(0.6, PIXEL);
      const walker = scene.add.image(402, 480, charKey(npcId, 'up', 1)).setScale(6).setOrigin(0.5, 1);
      const cast = scene.add.ellipse(402, 484, 90, 20, 0x05020a, 0.55).setDepth(0);
      scene.children.moveBelow(cast, walker);
      const doors = [leaf('cine-leaf', 282, 0), leaf('cine-leaf', 522, 1)];
      let step = 0;
      const steps = scene.time.addEvent({
        delay: 230, loop: true,
        callback: () => {
          walker.setTexture(charKey(npcId, 'up', [1, 0, 2, 0][step++ % 4]));
          if (step % 2) audio.footstep('marble');
        },
      });
      drift(scene, walker, { y: 392, scale: 3.1 }, 2900, 'Linear');
      drift(scene, cast, { y: 392, scale: 0.5 }, 2900, 'Linear');
      scene.tweens.add({ targets: walker, tint: 0x20244a, duration: 100, delay: 2500 });
      lightning(scene, 1500);
      after(scene, 3000, () => {
        steps.remove();
        scene.tweens.add({ targets: [walker, cast], alpha: 0, duration: 260 });
        scene.tweens.add({ targets: beam, alpha: 0, duration: 800, delay: 200 });
        scene.tweens.add({
          targets: doors, scaleX: PIXEL, duration: 760, delay: 180, ease: 'Cubic.easeIn',
          onComplete: () => {
            audio.slam();
            scene.cameras.main.shake(180, 0.006);
          },
        });
      });
    },
  };
}

export function dawn(survivors: string[], caption: string): Shot {
  return {
    caption,
    duration: 6800,
    build(scene) {
      layer(scene, 'cine-dawn', (ctx, w, h) => {
        dither(ctx, 0, 0, w, h, ['#2c3a78', '#7a5a98', '#e08a78', '#ffc478', '#ffe6a8']);
        for (const [x, y, n] of [[40, 34, 7], [128, 22, 5], [214, 40, 8], [84, 62, 4]]) {
          for (let i = 0; i < n; i++) {
            const r = Math.round(3 + Math.sin(((i + 0.5) / n) * Math.PI) * 5);
            disc(ctx, x + i * 7, y - r + 4, r, '#f6b898');
          }
          rect(ctx, x - 6, y + 3, n * 7 + 6, 3, '#d88890');
        }
      });
      const sun = layer(scene, 'cine-sun', (ctx) => {
        glow(ctx, 60, 60, 58, '#fff0b8', 1.1);
        disc(ctx, 60, 60, 20, '#fffbe0');
      }, 120, 120).setPosition(420, 330);
      const house = layer(scene, 'cine-mansion-dawn', (ctx) => mansion(ctx, '#4a3058', '#d88a70'), 126, 86).setPosition(90, 128);
      const ground = layer(scene, 'cine-dawn-ground', (ctx, w, h) => {
        hill(ctx, w, h, '#4c4468', (x) => 124 + Math.sin(x / 24) * 4);
        hill(ctx, w, h, '#3a5450', (x) => 138 + Math.sin(x / 17) * 3);
        for (let y = 150; y < 170; y++) rect(ctx, 0, y, w, 1, y < 152 ? '#e8b888' : '#a8786c');
        hill(ctx, w, h, '#24383c', (x) => 170 + Math.sin(x / 7) * 2);
      }, 300);
      const people = scene.add.container(-60, 0);
      survivors.forEach((id, i) => {
        const x = i * 66;
        const s = scene.add.image(x, 492, charKey(id, 'right', 1)).setScale(3).setOrigin(0.5, 1);
        people.add([scene.add.ellipse(x - 22, 492, 78, 12, 0x3a2040, 0.35), s]);
        let step = i;
        scene.time.addEvent({ delay: 170, loop: true, callback: () => s.setTexture(charKey(id, 'right', [1, 0, 2, 0][step++ % 4])) });
      });
      drift(scene, sun, { y: 90 }, 7000, 'Sine.easeOut');
      drift(scene, house, { x: 40 }, 7000);
      drift(scene, ground, { x: -80 }, 7000);
      drift(scene, people, { x: 400 }, 7000, 'Linear');
    },
  };
}

export function fall(caption: string): Shot {
  return {
    caption,
    duration: 6400,
    build(scene) {
      layer(scene, 'cine-fall-sky', (ctx, w, h) => {
        dither(ctx, 0, 0, w, h, ['#08040e', '#24081c', '#5a1022', '#8a1e24']);
        glow(ctx, 60, 42, 40, '#c04038', 0.9);
        disc(ctx, 60, 42, 14, '#f0806a');
        for (let i = 0; i < 8; i++) disc(ctx, (i * 37) % (w + 20), 66 + ((i * 7) % 9), 8 + ((i * 3) % 6), '#1a0614');
      });
      const windows = windowLights(scene, 210, 118, 0xffb95c);
      const house = scene.add.container(210, 118, [layer(scene, 'cine-mansion-fall', (ctx) => mansion(ctx, '#0a050e', '#4a1420'), 126, 86)]);
      for (const pane of windows) house.add(pane.setPosition(pane.x - 210, pane.y - 118));
      const ground = layer(scene, 'cine-fall-ground', (ctx, w, h) => {
        hill(ctx, w, h, '#060309', (x) => 126 + Math.sin(x / 15) * 2);
        for (const [x, t] of [[10, 90], [30, 64], [240, 70], [262, 98]]) pine(ctx, x, h, t, '#040206');
      });
      house.setScale(1);
      drift(scene, [house], { scale: 1.3, x: 135, y: 60 }, 6600);
      drift(scene, ground, { y: 26 }, 6600);
      const order = [0, 10, 3, 8, 5, 7, 1, 9, 6];
      order.forEach((w, i) => after(scene, 700 + i * 330, () => {
        scene.tweens.killTweensOf(windows[w]);
        windows[w].setFillStyle(0x0c0818).setAlpha(1);
        audio.snuff();
      }));
      after(scene, 4100, () => {
        audio.stinger('death');
        for (const w of [2, 4]) {
          scene.tweens.killTweensOf(windows[w]);
          windows[w].setAlpha(1).setFillStyle(0xff3a30);
          house.add(scene.add.ellipse(windows[w].x + 7, windows[w].y + 16, 8, 16, 0x0a0208));
        }
      });
    },
  };
}
