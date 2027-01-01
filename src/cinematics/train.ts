import Phaser from 'phaser';
import { charKey } from '../assets/characterArt';
import { VIEW, WIDE } from '../design/constants';
import { audio } from '../systems/AudioSystem';
import { BLEED, Ctx, disc, dither, from, glow, hill, layer, PIXEL, pine, rect } from './paint';
import { after, halo, lightning, rain, Shot } from './shots';

const W = VIEW.w;

/** Um vagão visto de lado. As janelas ficam para quem anima. */
function carriage(ctx: Ctx, x: number, y: number, body: string, edge: string): void {
  rect(ctx, x, y, 70, 24, body);
  rect(ctx, x + 2, y - 3, 66, 3, '#0a070d');
  rect(ctx, x, y + 15, 70, 1, edge);
  rect(ctx, x + 3, y + 24, 64, 2, '#08060a');
  for (const d of [10, 20, 50, 60]) {
    disc(ctx, x + d, y + 28, 4, '#08060a');
    disc(ctx, x + d, y + 28, 2, '#4a4654');
  }
  rect(ctx, x + 70, y + 20, 5, 2, '#08060a');
}

function engine(ctx: Ctx, x: number, y: number, body: string, edge: string): void {
  rect(ctx, x, y - 10, 22, 34, body);
  rect(ctx, x - 2, y - 13, 27, 3, '#0a070d');
  rect(ctx, x + 5, y - 5, 11, 11, '#ffb560');
  rect(ctx, x + 22, y + 3, 44, 19, body);
  rect(ctx, x + 22, y + 3, 44, 2, edge);
  for (const d of [30, 42, 54]) rect(ctx, x + d, y + 3, 1, 19, edge);
  rect(ctx, x + 54, y - 9, 7, 12, body);
  rect(ctx, x + 52, y - 12, 11, 3, edge);
  disc(ctx, x + 38, y + 2, 4, body);
  disc(ctx, x + 66, y + 10, 3, '#ffe8a0');
  rect(ctx, x, y + 24, 72, 2, '#08060a');
  for (let i = 0; i < 9; i++) rect(ctx, x + 66 + i, y + 22 + i, 2, 10 - i, '#6a2a20');
  for (const [d, r] of [[8, 5], [30, 7], [46, 7], [60, 4]]) {
    disc(ctx, x + d, y + 32 - r, r, '#08060a');
    disc(ctx, x + d, y + 32 - r, r - 2, '#4a4654');
  }
}

const CARS = 6;
const WIDTH = CARS * 75 + 84;

function convoy(scene: Phaser.Scene, key: string, body: string, edge: string, glass: number): { root: Phaser.GameObjects.Container; panes: Phaser.GameObjects.Rectangle[] } {
  const art = layer(scene, key, (ctx) => {
    for (let i = 0; i < CARS; i++) carriage(ctx, i * 75, 16, body, edge);
    engine(ctx, CARS * 75, 16, body, edge);
  }, WIDTH, 52, false);
  const panes: Phaser.GameObjects.Rectangle[] = [];
  for (let i = 0; i < CARS; i++) for (let w = 0; w < 5; w++) panes.push(scene.add.rectangle((i * 75 + 6 + w * 12) * PIXEL, 20 * PIXEL, 8 * PIXEL, 9 * PIXEL, glass).setOrigin(0));
  return { root: scene.add.container(0, 0, [art, ...panes]), panes };
}

/** Uma faixa que corre para a esquerda e recomeça. */
function rolling(scene: Phaser.Scene, key: string, draw: (ctx: Ctx, w: number, h: number) => void, w: number, ms: number): void {
  const make = (x: number) => layer(scene, key, draw, w, 188, false).setX(x * PIXEL);
  const all = [make(-BLEED), make(w - BLEED), make(w * 2 - BLEED)];
  for (const image of all) scene.tweens.add({ targets: image, x: `-=${w * PIXEL}`, duration: ms, repeat: -1 });
}

function smoke(scene: Phaser.Scene, parent: Phaser.GameObjects.Container, tint = 0xb8b4c8): void {
  scene.time.addEvent({
    delay: 150, loop: true,
    callback: () => {
      const puff = layer(scene, `trem-fumaca-${tint}`, (ctx) => {
        for (const [x, y, r] of [[9, 9, 7], [5, 11, 4], [14, 11, 4], [10, 5, 4]]) disc(ctx, x, y, r, `#${tint.toString(16).padStart(6, '0')}`);
      }, 20, 18, false).setOrigin(0.5).setPosition((CARS * 75 + 57) * PIXEL, 2 * PIXEL).setScale(1.4).setAlpha(0.4);
      parent.add(puff);
      scene.tweens.add({ targets: puff, x: puff.x - 420, y: puff.y - 70, scale: 9, alpha: 0, duration: 2400, onComplete: () => puff.destroy() });
    },
  });
}

const clatter = (scene: Phaser.Scene, ms: number) => {
  for (let t = 300; t < ms; t += 820) {
    after(scene, t, () => audio.step('stone', 0.5, -0.2));
    after(scene, t + 150, () => audio.step('stone', 0.4, 0.2));
  }
};

export const trainArrival: Shot = {
  caption: 'Oito pessoas receberam a mesma passagem. Nenhuma dizia quem tinha pago.',
  duration: 7000,
  build(scene) {
    layer(scene, 'trem-ceu', (ctx, w, h) => {
      dither(ctx, 0, 0, w, h, ['#0a0820', '#18143a', '#33204e', '#5a2c50']);
      glow(ctx, 60, 38, 46, '#8f86c0', 0.9);
      disc(ctx, 60, 38, 14, '#e8e6f4');
      disc(ctx, 55, 35, 3, '#c4c2dc');
    });
    rolling(scene, 'trem-serra', (ctx, w, h) => hill(ctx, w, h, '#201638', (x) => 104 + Math.sin((x / w) * Math.PI * 6) * 14 + Math.sin((x / w) * Math.PI * 14) * 5), 360, 26_000);
    rolling(scene, 'trem-pinhos', (ctx, w, h) => {
      for (let i = 0; i < 12; i++) pine(ctx, 14 + i * 30, 146, 34 + ((i * 17) % 26), '#150e28');
      hill(ctx, w, h, '#150e28', () => 144);
    }, 360, 9000);
    const { root, panes } = convoy(scene, 'trem-noite', '#241a34', '#6a4a58', 0xffb95c);
    root.setPosition(-900, 104 * PIXEL);
    panes.forEach((pane, i) => scene.tweens.add({ targets: pane, alpha: 0.75, duration: 500 + ((i * 271) % 700), yoyo: true, repeat: -1 }));
    smoke(scene, root);
    scene.tweens.add({ targets: root, x: W - WIDTH * PIXEL - 20, duration: 6600, ease: 'Sine.easeOut' });
    scene.tweens.add({ targets: root, y: '+=3', duration: 410, yoyo: true, repeat: -1 });
    rolling(scene, 'trem-chao', (ctx, w, h) => {
      rect(ctx, 0, 152, w, h, '#0c0816');
      rect(ctx, 0, 151, w, 1, '#7a80a0');
      for (let x = 2; x < w; x += 10) rect(ctx, x, 153, 5, 2, '#3a2a2a');
      for (let i = 0; i < 24; i++) disc(ctx, (i * 53) % w, 184 + ((i * 7) % 8), 8 + (i % 5), '#06040c');
    }, 360, 2400);
    rain(scene);
    lightning(scene, 3600);
    clatter(scene, 6600);
  },
};

/** O cofre do correio, três lacres e uma lâmina quente. */
export const mailCrime: Shot['build'] = (scene) => {
  const room = scene.add.container(0, 0);
  room.add(layer(scene, 'trem-correio', (ctx, w, h) => {
    dither(ctx, 0, 0, w, h, ['#1a1210', '#3a2818', '#22160f']);
    for (let c = from(26) / 26; c < (w + BLEED) / 26; c++) for (let r = 0; r < 4; r++) {
      rect(ctx, c * 26, 14 + r * 24, 24, 21, '#120b0a');
      rect(ctx, c * 26, 35 + r * 24, 25, 2, '#5a3a24');
      for (let i = 0; i < 3; i++) if ((c * 7 + r * 5 + i) % 4) rect(ctx, c * 26 + 3 + i * 6, 22 + r * 24 + (i % 2) * 2, 5, 13 - (i % 2) * 2, ['#e6dcc8', '#c8b898', '#a89a88'][i]);
    }
    rect(ctx, 0, 124, w, 4, '#8a5a34');
    dither(ctx, 0, 128, w, h - 128, ['#5a3822', '#2a1810']);
  }));
  const envelope = layer(scene, 'trem-envelope', (ctx) => {
    rect(ctx, 0, 0, 104, 64, '#b8a888');
    rect(ctx, 0, 0, 104, 62, '#eee2ca');
    for (let i = 0; i < 52; i++) {
      rect(ctx, i, Math.round(i * 0.62), 1, 1, '#a89878');
      rect(ctx, 103 - i, Math.round(i * 0.62), 1, 1, '#a89878');
    }
    rect(ctx, 20, 46, 42, 1, '#8a7c78');
    rect(ctx, 20, 51, 30, 1, '#8a7c78');
  }, 104, 64, false).setPosition(W / 2 - 156, 232);
  const seals = [-54, 0, 54].map((dx) => layer(scene, 'trem-lacre', (ctx) => {
    disc(ctx, 9, 9, 8, '#6a1420');
    disc(ctx, 9, 9, 6, '#a8283a');
    rect(ctx, 6, 5, 1, 4, '#e0788a');
    for (let i = 0; i < 4; i++) {
      rect(ctx, 6 + i, 7 + i, 1, 1, '#5a101a');
      rect(ctx, 12 - i, 7 + i, 1, 1, '#5a101a');
    }
  }, 18, 18, false).setPosition(W / 2 + dx - 27, 316));
  const light = halo(scene, 620, 250, 230, '#ffb648', 0.42);
  const blade = layer(scene, 'trem-lamina', (ctx) => {
    rect(ctx, 46, 6, 90, 12, '#120c1a');
    rect(ctx, 46, 6, 90, 2, '#5a3a40');
    rect(ctx, 30, 9, 18, 6, '#4a2a1c');
    for (let i = 0; i < 30; i++) rect(ctx, i, 10 + Math.floor((30 - i) / 12), 1, 4 - Math.floor((30 - i) / 12), i < 12 ? '#ffb060' : '#dfe6ee');
  }, 140, 24, false).setPosition(W + 40, 300);
  room.add([light, envelope, ...seals, blade]);
  scene.tweens.add({ targets: light, alpha: 0.28, duration: 170, yoyo: true, repeat: -1 });
  [0, 1, 2].forEach((i) => {
    const seal = seals[2 - i];
    const at = 1100 + i * 1150;
    after(scene, at - 600, () => scene.tweens.add({ targets: blade, x: seal.x + 34, duration: 560, ease: 'Sine.easeInOut' }));
    after(scene, at, () => {
      audio.snuff();
      room.add(halo(scene, seal.x + 27, seal.y + 27, 48, '#ff9040', 0.5));
      scene.tweens.add({ targets: seal, y: 470, angle: 40 + i * 30, duration: 620, ease: 'Quad.easeIn', onComplete: () => audio.click() });
    });
  });
  after(scene, 4500, () => {
    audio.page();
    scene.tweens.add({ targets: [envelope, blade], y: 620, duration: 700, ease: 'Cubic.easeIn' });
  });
  scene.tweens.add({ targets: room, scale: 1.1, x: -40, y: -32, duration: 5800, ease: 'Sine.easeInOut' });
  scene.tweens.add({ targets: room, angle: 0.5, duration: 410, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  clatter(scene, 5600);
};

/** Quem caiu na mesa desce na parada seguinte, debaixo de chuva. */
export function trainExile(npcId: string, caption: string): Shot {
  return {
    caption, duration: 5000,
    build(scene) {
      layer(scene, 'trem-plataforma', (ctx, w, h) => {
        dither(ctx, 0, 0, w, h, ['#0c0a20', '#1c183c', '#2e2448']);
        for (let x = from(64); x < w + BLEED; x += 64) pine(ctx, x + 20, 122, 46 + ((x * 7) % 22), '#100c22');
        rect(ctx, 0, 120, w, 4, '#5a5468');
        dither(ctx, 0, 124, w, h - 124, ['#3a3448', '#1c1828']);
        rect(ctx, 196, 30, 4, 92, '#1a1420');
        rect(ctx, 186, 26, 24, 4, '#1a1420');
        glow(ctx, 198, 36, 26, '#ffce80', 0.9);
        rect(ctx, 194, 30, 8, 8, '#ffe8b0');
        rect(ctx, 214, 104, 40, 4, '#4a3424');
        rect(ctx, 218, 108, 3, 14, '#2e2018');
        rect(ctx, 248, 108, 3, 14, '#2e2018');
      });
      const walker = scene.add.image(560, 430, charKey(npcId, 'down', 0)).setScale(5).setOrigin(0.5, 1);
      const { root } = convoy(scene, 'trem-noite', '#241a34', '#6a4a58', 0xffb95c);
      root.setPosition(W - WIDTH * PIXEL - 60, 122 * PIXEL).setScale(1.5);
      rain(scene);
      after(scene, 300, () => audio.slam());
      after(scene, 1100, () => walker.setTexture(charKey(npcId, 'right', 0)));
      scene.tweens.add({ targets: root, x: '+=1900', duration: 3700, delay: 1000, ease: 'Cubic.easeIn' });
      clatter(scene, 4600);
      lightning(scene, 2500);
    },
  };
}

export function trainDawn(caption: string): Shot {
  return {
    caption, duration: 7000,
    build(scene) {
      layer(scene, 'trem-manha', (ctx, w, h) => dither(ctx, 0, 0, w, h, ['#4a4a7c', '#a8688c', '#f0a080', '#ffdc9c']));
      const sun = layer(scene, 'cine-sun', (ctx) => {
        glow(ctx, 60, 60, 58, '#fff0b8', 1.1);
        disc(ctx, 60, 60, 20, '#fffbe0');
      }, 120, 120).setPosition(470, 300);
      scene.tweens.add({ targets: sun, y: 90, duration: 7000, ease: 'Sine.easeOut' });
      rolling(scene, 'trem-serra-dia', (ctx, w, h) => hill(ctx, w, h, '#6a5680', (x) => 112 + Math.sin((x / w) * Math.PI * 6) * 12), 360, 30_000);
      rolling(scene, 'trem-campo', (ctx, w, h) => {
        hill(ctx, w, h, '#3c5a50', (x) => 138 + Math.sin((x / w) * Math.PI * 8) * 3);
        for (let i = 0; i < 8; i++) pine(ctx, 20 + i * 44, 146, 30 + ((i * 13) % 18), '#2a4440');
      }, 360, 13_000);
      const { root } = convoy(scene, 'trem-dia', '#7a3a3c', '#e8b070', 0xfff0c8);
      root.setPosition(W - WIDTH * PIXEL - 30, 104 * PIXEL);
      smoke(scene, root, 0xfff0e0);
      scene.tweens.add({ targets: root, x: '+=90', duration: 7000, ease: 'Sine.easeInOut' });
      rolling(scene, 'trem-trilho-dia', (ctx, w, h) => {
        rect(ctx, 0, 152, w, h, '#2c4440');
        rect(ctx, 0, 151, w, 1, '#ffe0b0');
        for (let x = 2; x < w; x += 10) rect(ctx, x, 153, 5, 2, '#6a4a3a');
      }, 360, 3200);
      clatter(scene, 6600);
    },
  };
}

export function trainFall(caption: string): Shot {
  return {
    caption, duration: 6400,
    build(scene) {
      layer(scene, 'trem-queda', (ctx, w, h) => {
        dither(ctx, 0, 0, w, h, ['#08040e', '#24081c', '#5a1022', '#8a1e24']);
        glow(ctx, 60, 42, 40, '#c04038', 0.9);
        disc(ctx, 60, 42, 14, '#f0806a');
      });
      rolling(scene, 'trem-serra-queda', (ctx, w, h) => hill(ctx, w, h, '#1a0614', (x) => 112 + Math.sin((x / w) * Math.PI * 6) * 14), 360, 24_000);
      const { root, panes } = convoy(scene, 'trem-escuro', '#0c0610', '#4a1420', 0xffb95c);
      root.setPosition(W - WIDTH * PIXEL - 30, 104 * PIXEL);
      smoke(scene, root, 0x5a2a34);
      rolling(scene, 'trem-trilho-queda', (ctx, w, h) => {
        rect(ctx, 0, 152, w, h, '#060309');
        rect(ctx, 0, 151, w, 1, '#8a3a3a');
      }, 360, 2400);
      for (let car = 0; car < CARS; car++) after(scene, 700 + car * 520, () => {
        audio.snuff();
        for (const pane of panes.slice(car * 5, car * 5 + 5)) pane.setFillStyle(0x0c0818);
      });
      after(scene, 4200, () => {
        audio.stinger('death');
        for (const i of [22, 24]) panes[i].setFillStyle(0xff3a30);
      });
      scene.add.rectangle(WIDE.x, 0, WIDE.w, VIEW.h, 0x000000, 0).setOrigin(0);
      clatter(scene, 6000);
    },
  };
}
