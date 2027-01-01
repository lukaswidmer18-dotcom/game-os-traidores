import type { CrimeId } from '../data/crimes';
import { CRIMES } from '../data/crimes';
import { VIEW } from '../design/constants';
import { audio } from '../systems/AudioSystem';
import { label } from '../ui/kit';
import { BLEED, from, Ctx, disc, dither, gable, glow, hill, layer, PIXEL, rect } from './paint';
import { brakeCrime, mailCrime, stokerCrime } from './train';
import { after, halo, lightning, rain, safe, Shot } from './shots';

const W = VIEW.w;
type Build = Shot['build'];

function glove(ctx: Ctx): void {
  rect(ctx, 26, 14, 194, 22, '#120c1a');
  rect(ctx, 26, 14, 194, 2, '#5a3a40');
  rect(ctx, 22, 12, 7, 26, '#2a1c30');
  disc(ctx, 14, 24, 10, '#1a1222');
  for (const [x, y] of [[0, 14], [-1, 20], [0, 26], [3, 32]]) rect(ctx, x, y, 12, 5, '#1a1222');
  rect(ctx, 6, 14, 14, 2, '#4a3040');
}

/** A taça, o frasco e três gotas. */
const poison: Build = (scene) => {
  const room = scene.add.container(0, 0);
  room.add(layer(scene, 'cine-kitchen', (ctx, w, h) => {
    dither(ctx, 0, 0, w, h, ['#1a1018', '#3a2420', '#241418']);
    for (let i = 0; i < 6; i++) {
      disc(ctx, 24 + i * 44, 44, 11, '#5a3018');
      disc(ctx, 23 + i * 44, 43, 9, '#8a5026');
      rect(ctx, 22 + i * 44, 20, 3, 16, '#3a2018');
    }
    rect(ctx, 0, 18, w, 3, '#5a3a28');
    rect(ctx, 0, 134, w, 4, '#b07a48');
    dither(ctx, 0, 138, w, h - 138, ['#7a4a30', '#3a2018']);
    glow(ctx, 210, 96, 60, '#e09a40', 0.8);
    rect(ctx, 206, 104, 9, 30, '#f2e2c0');
    rect(ctx, 200, 132, 22, 4, '#b8883c');
  }));
  const candle = halo(scene, 632, 290, 210, '#ffb648', 0.4);
  const glass = layer(scene, 'cine-goblet', (ctx) => {
    for (let y = 0; y < 40; y++) {
      const half = y < 26 ? 22 - Math.max(0, y - 6) * 0.35 : 15 - (y - 26);
      rect(ctx, 24 - half, y, half * 2, 1, '#b8c4dc');
      if (y > 1 && y < 38) rect(ctx, 25 - half, y, half * 2 - 2, 1, y < 9 ? '#3a2c40' : y % 3 ? '#7a1c34' : '#8f2440');
    }
    rect(ctx, 6, 4, 2, 20, '#ffffff');
    rect(ctx, 22, 40, 4, 26, '#c8d2e6');
    rect(ctx, 22, 40, 1, 26, '#ffffff');
    rect(ctx, 8, 66, 32, 3, '#c8d2e6');
  }, 48, 70).setPosition(324, 204);
  const sick = scene.add.ellipse(396, 238, 104, 12, 0x7ab04a, 0);
  const hand = layer(scene, 'cine-glove', glove, 220, 48).setPosition(1120, 72);
  const vial = layer(scene, 'cine-vial', (ctx) => {
    rect(ctx, 0, 6, 9, 4, '#c8a070');
    rect(ctx, 9, 3, 26, 10, '#a8d0a0');
    rect(ctx, 14, 5, 20, 7, '#4a8a3a');
    rect(ctx, 11, 4, 20, 1, '#ffffff');
  }, 36, 16).setPosition(1050, 130).setAngle(-14);
  room.add([candle, glass, sick, vial, hand]);
  scene.tweens.add({ targets: candle, alpha: 0.26, duration: 160, yoyo: true, repeat: -1 });
  scene.tweens.add({ targets: room, scale: 1.12, x: -48, y: -30, duration: 5800, ease: 'Sine.easeInOut' });
  scene.tweens.add({ targets: hand, x: 480, duration: 1400, ease: 'Cubic.easeOut' });
  scene.tweens.add({ targets: vial, x: 404, duration: 1400, ease: 'Cubic.easeOut' });
  for (let i = 0; i < 3; i++) after(scene, 1900 + i * 650, () => {
    const drop = scene.add.rectangle(404, 150, 6, 9, 0x8ad05a);
    room.add(drop);
    scene.tweens.add({ targets: drop, y: 232, duration: 340, ease: 'Quad.easeIn', onComplete: () => {
      drop.destroy();
      audio.step('marble', 0.5, 0);
      scene.tweens.add({ targets: sick, fillAlpha: 0.25 + i * 0.25, scaleX: { from: 0.4, to: 1 }, duration: 420 });
    } });
  });
  after(scene, 4100, () => {
    audio.heartbeat();
    scene.tweens.add({ targets: [hand, vial], x: '+=800', duration: 900, ease: 'Cubic.easeIn' });
  });
};

/** O Estábulo em chamas, visto da casa. */
const arson: Build = (scene) => {
  const room = scene.add.container(0, 0);
  room.add(layer(scene, 'cine-arson-sky', (ctx, w, h) => {
    dither(ctx, 0, 0, w, h, ['#0a0716', '#2a1226', '#7a2c1c', '#d8702c']);
    hill(ctx, w, h, '#150a14', (x) => 142 + Math.sin(x / 30) * 5);
  }));
  const blaze = halo(scene, W / 2, 340, 390, '#ff7a28', 0.3);
  room.add(blaze);
  const flames = scene.add.graphics();
  room.add(flames);
  room.add(layer(scene, 'cine-stable', (ctx) => {
    gable(ctx, 90, 50, 84, 44, '#120810');
    rect(ctx, 14, 50, 152, 56, '#120810');
    for (const x of [26, 76, 126]) {
      rect(ctx, x, 62, 28, 44, '#ff9a3a');
      dither(ctx, x + 2, 64, 24, 42, ['#ffe08a', '#ff8a2c', '#a83018']);
      rect(ctx, x + 13, 62, 2, 44, '#120810');
      rect(ctx, x, 82, 28, 2, '#120810');
    }
    disc(ctx, 90, 30, 8, '#ff9a3a');
    disc(ctx, 90, 30, 5, '#ffe08a');
  }, 180, 110).setPosition(130, 130));
  const tongues = Array.from({ length: 46 }, (_, i) => ({ x: 150 + ((i * 137) % 500), base: 0, size: 14 + (i % 5) * 9, phase: i * 1.7 }));
  const life = { t: 0, power: 0.35 };
  scene.tweens.add({ targets: life, power: 1, duration: 4200, ease: 'Sine.easeIn' });
  scene.tweens.add({
    targets: life, t: 60, duration: 6000, onUpdate: () => {
      flames.clear();
      for (const f of tongues) {
        const roof = 280 - Math.max(0, 250 - Math.abs(f.x - 400)) * 0.52;
        for (let k = 0; k < 7; k++) {
          const rise = k * f.size * 0.5 * life.power;
          const half = (7 - k) * 0.12 * f.size * (0.7 + life.power * 0.6);
          const sway = Math.sin(life.t + f.phase + k * 0.6) * k * 2.4;
          flames.fillStyle([0xfff0b0, 0xffd060, 0xffa838, 0xff8028, 0xe85820, 0xb83a1c, 0x7a2418][k], 0.85)
            .fillRect(Math.round((f.x + sway - half) / PIXEL) * PIXEL, Math.round((roof - rise) / PIXEL) * PIXEL, Math.max(PIXEL, half * 2), f.size * 0.5 + PIXEL);
        }
      }
    },
  });
  for (let i = 0; i < 40; i++) {
    const spark = scene.add.rectangle(180 + Math.random() * 440, 300, 3, 3, i % 3 ? 0xffb040 : 0xfff0b0);
    room.add(spark);
    scene.tweens.add({ targets: spark, y: -20, x: `+=${Math.random() * 160 - 40}`, alpha: { from: 1, to: 0 }, duration: 1500 + Math.random() * 1500, delay: Math.random() * 3000, repeat: 2 });
  }
  const figure = layer(scene, 'cine-runner', (ctx) => {
    disc(ctx, 12, 6, 5, '#0a0510');
    for (let y = 0; y < 30; y++) rect(ctx, 8 - y * 0.2, 11 + y, 9 + y * 0.45, 1, '#0a0510');
    rect(ctx, 5, 41, 3, 9, '#0a0510');
    rect(ctx, 15, 41, 3, 9, '#0a0510');
  }, 24, 50).setPosition(330, 330);
  room.add(figure);
  scene.tweens.add({ targets: figure, x: 1120, duration: 3600, delay: 500, ease: 'Sine.easeIn' });
  scene.tweens.add({ targets: figure, y: '-=7', duration: 150, yoyo: true, repeat: 14 });
  scene.tweens.add({ targets: blaze, alpha: 0.6, duration: 190, yoyo: true, repeat: -1 });
  scene.tweens.add({ targets: room, scale: 1.1, x: -40, y: -20, duration: 5800, ease: 'Sine.easeInOut' });
  rain(scene, 0xffc8a0, 0.2, 90);
  audio.whoosh();
  for (let i = 0; i < 6; i++) after(scene, 600 + i * 420, () => audio.step('grass', 0.45, i * 0.15));
  after(scene, 3000, () => audio.slam());
};

/** Uma ameaça montada letra por letra. */
const blackmail: Build = (scene) => {
  const room = scene.add.container(0, 0);
  room.add(layer(scene, 'cine-blackmail', (ctx, w, h) => {
    dither(ctx, 0, 0, w, h, ['#1a0e16', '#4a2a22', '#6a3e2a']);
    for (let y = 20; y < h; y += 16) rect(ctx, 0, y, w, 1, '#2c1816');
    for (let y = 0; y < 116; y++) rect(ctx, 46 + y * 0.05, 34 + y, 176, 1, y < 2 ? '#fff6dc' : '#e8d6b0');
    for (let i = 0; i < 12; i++) rect(ctx, (i * 61) % 250, 24 + (i * 47) % 150, 10 + (i % 3) * 5, 7, i % 2 ? '#d8d0c0' : '#c0a888');
    // Tesoura
    disc(ctx, 236, 150, 8, '#8a94a8');
    disc(ctx, 236, 150, 5, '#4a2a22');
    disc(ctx, 252, 142, 8, '#8a94a8');
    disc(ctx, 252, 142, 5, '#4a2a22');
    for (let i = 0; i < 40; i++) {
      rect(ctx, 238 - i * 0.2, 142 - i, 3, 1, '#c8d2e0');
      rect(ctx, 246 - i * 0.5, 138 - i, 3, 1, '#a0aabc');
    }
  }));
  const lamp = halo(scene, 420, 250, 390, '#ffb648', 0.22);
  room.add(lamp);
  scene.tweens.add({ targets: lamp, alpha: 0.13, duration: 190, yoyo: true, repeat: -1 });
  const lines = ['SEI O QUE', 'VOCÊ FEZ'];
  let n = 0;
  lines.forEach((line, row) => [...line].forEach((ch, i) => {
    if (ch === ' ') return;
    const k = n++;
    const x = 182 + i * 54;
    const y = 200 + row * 96;
    const tone = [['#f4ead2', '#1a1018'], ['#8a2434', '#fff4dc'], ['#2a2438', '#f4ead2'], ['#d6a548', '#2a1618'], ['#c8d2e0', '#2a2438']][(k * 7) % 5];
    const text = label(scene, 0, 0, ch, { size: 40 + (k * 13) % 14, color: tone[1], fontStyle: 'bold', fontFamily: k % 2 ? '"IM Fell English SC"' : '"Alegreya Sans"' }).setOrigin(0.5);
    const scrap = scene.add.container(x, y - 420, [
      scene.add.rectangle(3, 4, 46, 58, 0x1a0e12, 0.4),
      scene.add.rectangle(0, 0, 46, 58, Number(`0x${tone[0].slice(1)}`)),
      text,
    ]).setAngle(40 - (k * 31) % 80);
    room.add(scrap);
    scene.tweens.add({ targets: scrap, y, angle: ((k * 17) % 15) - 7, delay: 300 + k * 210, duration: 230, ease: 'Quad.easeIn' });
    after(scene, 520 + k * 210, () => audio.step('carpet', 0.7, (x - 400) / 500));
  }));
  after(scene, 4300, () => {
    // A faca prega a carta
    const knife = layer(scene, 'cine-knife', (ctx) => {
      for (let y = 0; y < 44; y++) rect(ctx, 5 - Math.min(4, (44 - y) * 0.4), 30 + y, Math.min(9, (44 - y) * 0.8), 1, y % 7 ? '#c8d2e0' : '#eef4ff');
      rect(ctx, 0, 27, 11, 3, '#b8883c');
      rect(ctx, 3, 0, 5, 27, '#3a1c18');
      rect(ctx, 3, 0, 1, 27, '#7a4030');
    }, 12, 76).setPosition(584, 40);
    room.add(knife);
    audio.slam();
    scene.cameras.main.shake(200, 0.006);
  });
  scene.tweens.add({ targets: room, scale: 1.08, x: -32, y: -18, duration: 5800, ease: 'Sine.easeInOut' });
};

/** O quarto do caseiro depois da luta. */
const kidnap: Build = (scene) => {
  const room = scene.add.container(0, 0);
  room.add(layer(scene, 'cine-servant', (ctx, w, h) => {
    dither(ctx, 0, 0, w, h, ['#120c18', '#2c2028', '#1a1218']);
    for (let x = from(18); x < w + BLEED; x += 18) rect(ctx, x, 0, 1, 140, '#0e0812');
    rect(ctx, 150, 24, 74, 86, '#2a1814');
    dither(ctx, 154, 28, 66, 78, ['#121640', '#2a3878', '#46589a']);
    rect(ctx, 0, 140, w, 3, '#4a2c20');
    dither(ctx, 0, 143, w, h - 143, ['#3a2620', '#1a1014']);
    // Cama desfeita
    rect(ctx, 20, 96, 5, 62, '#4a2c1e');
    rect(ctx, 104, 112, 5, 46, '#4a2c1e');
    rect(ctx, 24, 118, 82, 18, '#c8b8a0');
    rect(ctx, 24, 134, 82, 12, '#6a4030');
    disc(ctx, 38, 114, 9, '#efe4d0');
    for (let i = 0; i < 46; i++) rect(ctx, 62 + i, 122 + Math.abs(Math.sin(i / 6)) * 6, 2, 30 - i * 0.2, i % 9 < 4 ? '#5a6a9a' : '#46548a');
  }));
  // Só chove do lado de fora da janela
  const pane = scene.make.graphics({}, false).fillRect(456, 74, 200, 246);
  rain(scene, 0xb4c0ea, 0.34, 130).setMask(pane.createGeometryMask());
  const curtain = scene.add.graphics();
  room.add(curtain);
  const wind = { t: 0 };
  scene.tweens.add({
    targets: wind, t: 26, duration: 6000, onUpdate: () => {
      curtain.clear();
      for (let i = 0; i < 26; i++) {
        const blow = Math.sin(wind.t + i * 0.25) * 9 + 18;
        curtain.fillStyle(i % 6 < 3 ? 0xd8ccb8 : 0xb8a898, 0.92).fillRect(450 + i * 5 - blow * (i / 10), 66, 6, 250 - i * 2 + Math.sin(wind.t + i * 0.4) * 9);
      }
    },
  });
  // Dois vultos do lado de fora: um carrega, o outro é carregado
  const shadow = layer(scene, 'cine-carrier', (ctx) => {
    disc(ctx, 20, 8, 6, '#07040c');
    for (let y = 0; y < 50; y++) rect(ctx, 13 - y * 0.12, 14 + y, 15 + y * 0.2, 1, '#07040c');
    for (let i = 0; i < 34; i++) rect(ctx, 2 + i, 17 + Math.abs(i - 14) * 0.5, 2, 8, '#07040c');
    disc(ctx, 38, 30, 5, '#07040c');
  }, 46, 66).setPosition(470, 150).setAlpha(0).setCrop(0, 0, 46, 55);
  room.add(shadow);
  room.sendToBack(shadow);
  room.moveUp(shadow);
  const lamp = layer(scene, 'cine-fallen', (ctx) => {
    rect(ctx, 4, 6, 26, 16, '#1a0f14');
    rect(ctx, 7, 8, 20, 12, '#ffca6a');
    rect(ctx, 11, 11, 12, 5, '#fff4c8');
    rect(ctx, 2, 4, 3, 20, '#8a6428');
    rect(ctx, 29, 4, 3, 20, '#8a6428');
  }, 34, 26).setOrigin(0.5).setPosition(420, 380).setAngle(-90);
  const light = halo(scene, 420, 450, 240, '#e08a34', 0.55);
  room.add([light, lamp]);
  scene.tweens.add({ targets: lamp, angle: 0, y: 470, x: 440, duration: 700, delay: 500, ease: 'Bounce.easeOut' });
  after(scene, 900, () => audio.slam());
  scene.tweens.add({ targets: light, alpha: 0.35, duration: 140, yoyo: true, repeat: -1 });
  lightning(scene, 2300);
  after(scene, 2300, () => {
    scene.tweens.add({ targets: shadow, alpha: 1, duration: 90 });
    scene.tweens.add({ targets: shadow, x: 534, duration: 2400, ease: 'Sine.easeInOut' });
    for (let i = 0; i < 4; i++) after(scene, i * 560 + 1, () => audio.step('grass', 0.4, 0.3 + i * 0.1));
  });
  after(scene, 4500, () => {
    audio.snuff();
    lamp.setTint(0x4a4058);
    scene.tweens.killTweensOf(light);
    scene.tweens.add({ targets: light, alpha: 0, duration: 400 });
  });
  scene.tweens.add({ targets: room, scale: 1.09, x: -56, y: -28, duration: 5800, ease: 'Sine.easeInOut' });
};

/** O filme que abre o caso, conforme o crime. */
export function crimeFilm(crime: CrimeId): Shot {
  if (crime === 'theft') return safe;
  return { caption: CRIMES[crime].film, duration: 5800, build: { poison, arson, blackmail, kidnap, mail: mailCrime, stoker: stokerCrime, brake: brakeCrime }[crime] };
}
