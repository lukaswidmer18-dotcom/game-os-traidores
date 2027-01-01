import Phaser from 'phaser';
import { charKey } from '../assets/characterArt';
import type { Mood } from '../assets/portraits';
import { NPC_DATA, NPCData } from '../data/npcs';
import { audio } from '../systems/AudioSystem';
import { LivePortrait } from '../ui/LivePortrait';
import { ART, BACK_H, SCRIPT_ENDS } from './backdrops';
import { PIXEL, PW } from './paint';
import { calm, Stage } from './stagecraft';
import { cabin, seal, stop } from './trainStages';

/** Quem a cena precisa conhecer. */
export interface Cast {
  /** Os oito da história, na ordem da mesa. */
  eight?: NPCData[];
  ex: NPCData;
  taken: string[];
}

/** Uma cena montada: recebe o ato de cada página e o encena. */
export type Play = (act: string, who: string[], mood?: Mood) => void;
export type Setup = (st: Stage, cast: Cast) => Play;

const { X, Y } = Stage;
export const GRAY = 0x6a7088;
export const LAMP: [number, number, number, number] = [0xfff0dc, 0xb8a4d0, 0xffd8b0, 0x7a6090];
export const eightOf = (cast: Cast): NPCData[] => cast.eight ?? NPC_DATA;
const indexOf = (cast: Cast, id: string): number => eightOf(cast).findIndex((n) => n.id === id);

// --- Carta: a pena escreve sozinha ---

const letter: Setup = (st) => {
  st.plate('letter', ART.letter);
  const sheet = st.add(st.scene.add.container(0, 0));
  const put = <T extends Phaser.GameObjects.GameObject>(o: T): T => st.add(o, sheet);
  put(st.prop('paper', 118, 98, ART.paper, 62, 23, 0, 0));
  const rows = SCRIPT_ENDS.map((end, r) => put(st.prop(`script-${r}`, 96, 4, ART.script(r), 74 + r * 0.7, 33 + r * 9, 0, 0)).setCrop(0, 0, end + 12, 4));
  const blots = Array.from({ length: 9 }, (_, i) => put(st.prop('blot', 41, 41, ART.blot, 92 + ((i * 37) % 62), 38 + ((i * 23) % 66))).setAngle(i * 90).setVisible(false));
  const flame = st.prop('flame', 9, 12, ART.flame, 214.5, 46, 0.5, 1);
  st.play(flame, { scaleY: PIXEL * 0.8, scaleX: PIXEL * 1.12, duration: 130, yoyo: true, repeat: -1 });
  const light = st.halo(214, 40, 210, '#ffb648', 0.32);
  st.flicker(light, 0.18, 0.32, 210);
  const quill = st.prop('quill', 48, 54, ART.quill, 206, 84, 0.02, 0.98).setAngle(10);
  const night = st.wash(0x05020a, 0);
  st.motes(10, 0xffc878, 0.4);

  const show = (lines: number) => rows.forEach((row, r) => row.setCrop(0, 0, r < lines ? SCRIPT_ENDS[r] + 12 : 0, 4));
  const rest = () => st.move(quill, { x: X(206), y: Y(84), angle: 10, duration: 900, ease: 'Sine.easeInOut' });

  /** Escreve as linhas de `from` a `to`, com a pena seguindo a tinta. */
  const write = (from: number, to: number, then: () => void) => {
    if (from >= to) {
      then();
      return;
    }
    const pen = { t: 0 };
    const [x0, y0] = [74 + from * 0.7, 35 + from * 9];
    st.move(quill, { x: X(x0), y: Y(y0), angle: 0, duration: from === 0 ? 600 : 170, ease: 'Sine.easeInOut' });
    st.after(from === 0 ? 620 : 180, () => {
      if (from % 2 === 0) audio.step('carpet', 0.3, 0.2);
      st.play(pen, {
        t: SCRIPT_ENDS[from], duration: 430, onUpdate: () => {
          rows[from].setCrop(0, 0, pen.t, 4);
          quill.setPosition(X(x0 + pen.t), Y(y0 + Math.sin(pen.t * 1.4) * 1.2));
        },
      } as object);
      st.after(440, () => write(from + 1, to, then));
    });
  };

  return (act) => {
    if (act === 'write') {
      show(0);
      st.zoom(1.16, 5600, 116, 60);
      write(0, 8, rest);
    } else if (act === 'unsigned') {
      show(8);
      st.zoom(1.34, 3000, 130, 104);
      st.move(quill, { x: X(122), y: Y(108), angle: -4, duration: 900, ease: 'Sine.easeOut' });
      st.after(1100, () => st.move(quill, { x: `+=${PIXEL}`, y: `-=${PIXEL}`, duration: 120, yoyo: true, repeat: 5 }));
      st.after(2700, () => {
        rest();
        st.after(700, () => {
          audio.snuff();
          st.move(flame, { scaleY: 0, duration: 160 });
          st.move(light, { alpha: 0, duration: 260 });
          st.move(night, { alpha: 0.62, duration: 700 });
        });
      });
    } else if (act === 'sign') {
      show(8);
      st.zoom(1.36, 7000, 130, 100);
      const pen = { t: 0 };
      const curve = (t: number) => ({ x: 104 + t * 44 + Math.sin(t * 19) * 3, y: 107 + Math.sin(t * 26) * 4 * (1 - t * 0.5) });
      const ink = put(st.scene.add.graphics());
      st.move(quill, { x: X(104), y: Y(107), angle: -4, duration: 1100, ease: 'Sine.easeInOut' });
      let drawn = 0;
      st.after(1500, () => {
        audio.step('carpet', 0.3, 0.2);
        st.play(pen, { t: 1, duration: 2600, ease: 'Sine.easeInOut', onUpdate: () => {
          ink.fillStyle(0x2a1420, 1);
          for (; drawn <= pen.t; drawn += 0.004) {
            const p = curve(drawn);
            ink.fillRect(X(Math.round(p.x)), Y(Math.round(p.y)), PIXEL, PIXEL);
          }
          const p = curve(pen.t);
          quill.setPosition(X(p.x), Y(p.y));
        }, onComplete: () => {
          // Um traço por baixo, e pronto
          ink.fillRect(X(106), Y(112), 46 * PIXEL, PIXEL);
          audio.chime(true);
          st.move(light, { alpha: 0.5, duration: 1600 });
          st.move(quill, { x: X(206), y: Y(84), angle: 10, duration: 1200, delay: 300, ease: 'Sine.easeInOut' });
        } } as object);
      });
    } else if (act === 'ink') {
      show(8);
      st.zoom(1.2, 6000, 116, 66);
      blots.forEach((blot, i) => st.after(400 + i * 330, () => {
        blot.setVisible(true).setScale(0.1);
        st.play(blot, { scale: PIXEL * (0.45 + (i % 4) * 0.28), duration: 2600, ease: 'Cubic.easeOut' });
      }));
      st.move(night, { alpha: 0.5, delay: 2600, duration: 2400 });
    } else {
      // read: a folha treme na mão de quem lê
      show(8);
      st.zoom(1.3, 9000, 112, 62);
      st.move(sheet, { angle: { from: -0.5, to: 0.5 }, y: { from: 0, to: 4 }, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  };
};

// --- Relógio: a volta no tempo ---

const clock: Setup = (st, cast) => {
  st.plate('clock', ART.clock);
  const [cx, cy] = [X(134), Y(70)];
  const ghost = st.face(cast.ex.id, 134, 76, 7.4).setAlpha(0).setTint(0x9ab0e8, 0x5a6aa0, 0x7a90d0, 0x3a4a80);
  const streaks = st.add(st.scene.add.graphics());
  const crack = st.add(st.scene.add.graphics()).setAlpha(0);
  crack.lineStyle(PIXEL, 0x3a2430, 1);
  for (const path of [[[0, 0], [14, -10], [20, -26], [34, -34], [38, -46]], [[14, -10], [30, -8], [44, -16]], [[0, 0], [-10, 14], [-8, 30], [-20, 44]]]) {
    crack.beginPath().moveTo(cx + path[0][0] * PIXEL, cy + path[0][1] * PIXEL);
    for (const [x, y] of path.slice(1)) crack.lineTo(cx + x * PIXEL, cy + y * PIXEL);
    crack.strokePath();
  }
  const hour = st.add(st.scene.add.rectangle(cx, cy, 9, 84, 0x1c1018).setOrigin(0.5, 0.92).setAngle(-6));
  const minute = st.add(st.scene.add.rectangle(cx, cy, 6, 132, 0x1c1018).setOrigin(0.5, 0.94).setAngle(-72));
  st.add(st.scene.add.circle(cx, cy, 9, 0xa87c34).setStrokeStyle(3, 0x1c1018));
  const tint = st.wash(0x3a2a8a, 0);
  const sky = st.rain({ x: 0, y: 0, w: PW, h: BACK_H }, 70, 0.14);
  const warm = st.halo(134, 70, 330, '#ffc060', 0);
  st.motes(12, 0xffe0a0, 0.35);
  // Cacos de vidro espalhados, à espera da volta
  const shards = Array.from({ length: 40 }, (_, i) => {
    const a = i * 2.4;
    const d = 18 + ((i * 29) % 34);
    const size = 8 + (i % 5) * 4;
    const shard = st.add(st.scene.add.triangle(0, 0, 0, -size, size, size, -size * 0.7, size * 0.6, i % 3 ? 0xf4e8cc : 0xb8c4ec).setAlpha(0));
    return { shard, home: { x: cx + Math.cos(a) * d * PIXEL, y: cy + Math.sin(a) * d * PIXEL }, away: { x: cx + Math.cos(a) * (150 + d) * PIXEL, y: cy + Math.sin(a) * (100 + d) * PIXEL } };
  });

  let ticking = true;
  st.every(1000, () => {
    if (!ticking) return;
    audio.click();
    st.play(minute, { angle: '+=6', duration: 130, ease: 'Back.easeOut' });
  });

  const rewind = () => {
    st.after(0, () => st.zoom(1.24, 3400, 134, 70, 'Quad.easeIn'));
    sky.alpha = 0.34;
    st.play(sky, { speed: { from: 1, to: -3.4 }, duration: 1500, ease: 'Quad.easeInOut' });
    st.move(tint, { alpha: 0.34, duration: 900 });
    st.move(minute, { angle: -2160, duration: 4200, ease: 'Cubic.easeInOut' });
    st.move(hour, { angle: -180, duration: 4200, ease: 'Cubic.easeInOut' });
    for (let i = 0; i < 13; i++) st.after(300 + 3500 * (1 - Math.cos((i / 12) * Math.PI)) * 0.5, () => audio.click());
    shards.forEach(({ shard, home, away }, i) => {
      shard.setPosition(away.x, away.y).setAngle(i * 47);
      st.move(shard, { x: home.x, y: home.y, angle: 0, alpha: { from: 0.95, to: 0.95 }, delay: 300 + i * 34, duration: 1800, ease: 'Cubic.easeIn' });
      st.play(shard, { alpha: 0, delay: 2150 + i * 34, duration: 240 });
    });
    if (!calm()) {
      const rays = Array.from({ length: 56 }, (_, i) => ({ a: i * 0.7, d: 60 + ((i * 53) % 190), v: 2.5 + (i % 5) }));
      const blur = { p: 0 };
      st.play(blur, {
        p: 1, duration: 3800, onUpdate: () => {
          const power = Math.sin(blur.p * Math.PI);
          streaks.clear().lineStyle(PIXEL, 0xcfc4ff, 0.75 * power);
          for (const ray of rays) {
            // Convergem para o centro: o tempo está sendo recolhido
            ray.d = ray.d < 64 ? 250 : ray.d - ray.v * 2.2 * power;
            const [c, s] = [Math.cos(ray.a), Math.sin(ray.a)];
            streaks.lineBetween(cx + c * ray.d * PIXEL, cy + s * ray.d * PIXEL, cx + c * (ray.d + 26 * power) * PIXEL, cy + s * (ray.d + 26 * power) * PIXEL);
          }
        },
        onComplete: () => streaks.clear(),
      } as object);
    }
    audio.whoosh();
    st.after(2000, () => audio.whoosh());
    st.after(4200, () => {
      audio.slam();
      st.flash(0xfff0d0, 0.42);
      st.shake(0.005, 220);
      st.move(tint, { alpha: 0, duration: 900 });
      sky.alpha = 0.14;
      st.play(sky, { speed: 1, duration: 500 });
      st.zoom(1.06, 1600);
      minute.setAngle(0);
      ticking = true;
    });
  };

  return (act, who) => {
    st.move([crack, warm, tint], { alpha: 0, duration: 400 });
    st.move(ghost, { alphaTopLeft: 0, alphaTopRight: 0, duration: 400 });
    if (act === 'rewind') {
      ticking = false;
      hour.setAngle(-14);
      minute.setAngle(-60);
      st.zoom(1.14, 1500);
      st.move([hour, minute], { angle: 0, duration: 1300, ease: 'Quad.easeIn' });
      st.after(1300, () => {
        audio.toll(3);
        for (let i = 0; i < 3; i++) st.after(i * 520 + 1, () => {
          st.shake(0.004, 200);
          st.play(warm, { alpha: { from: 0.4, to: 0 }, duration: 480 });
        });
        st.after(1650, rewind);
      });
    } else if (act === 'reflect') {
      const id = who[0] ?? cast.ex.id;
      if (id !== cast.ex.id) ghost.destroy();
      st.zoom(1.2, 7000, 134, 66);
      st.move(ghost, { alphaTopLeft: 0.75, alphaTopRight: 0.75, y: { from: Y(82), to: Y(76) }, delay: 300, duration: 2200, ease: 'Sine.easeOut' });
      st.after(3200, () => ghost.setMood('sad'));
    } else if (act === 'stopped') {
      st.zoom(1.22, 6000);
      ticking = false;
      st.move([hour, minute], { angle: 0, duration: 900, ease: 'Quad.easeIn' });
      st.after(900, () => {
        audio.slam();
        st.shake(0.008, 320);
        st.move(crack, { alpha: 0.9, duration: 60 });
        st.move(tint, { alpha: 0.42, duration: 1800 });
        sky.speed = 0.06;
      });
    } else if (act === 'weary') {
      ticking = false;
      hour.setAngle(-3);
      minute.setAngle(-30);
      st.zoom(1.16, 8000);
      st.move(tint, { alpha: 0.2, duration: 1500 });
      // O ponteiro tenta, avança e cai de volta
      st.play(minute, { angle: -23, duration: 900, hold: 160, yoyo: true, repeat: -1, repeatDelay: 700, ease: 'Bounce.easeOut', onYoyo: () => audio.creak(), onRepeat: () => audio.click() });
    } else if (act === 'restart') {
      ticking = false;
      st.move([hour, minute], { angle: 0, duration: 400 });
      sky.speed = 0.05;
      st.zoom(1.2, 1600);
      st.after(1800, () => {
        audio.latch();
        st.move(minute, { angle: 6, duration: 240, ease: 'Back.easeOut' });
        st.shake(0.002, 140);
        st.move(warm, { alpha: 0.5, duration: 2600, ease: 'Sine.easeOut' });
        st.play(sky, { alpha: 0, speed: 0.5, duration: 1800 });
        st.zoom(1.04, 3800);
        st.after(900, () => {
          ticking = true;
        });
      });
    } else {
      st.zoom(1.14, 12000);
    }
  };
};

// --- Espelho: a luva ---

const mirror: Setup = (st) => {
  st.plate('mirror-glass', ART.mirrorGlass);
  const figure = st.prop('figure', 90, 124, ART.figure, 134, 18, 0.5, 0);
  const eyes = [127, 140].map((x) => st.box(x, 51, 4, 1, 0x9fb0d8));
  const body = [figure, ...eyes];
  const skin = st.prop('hand-bare', 24, 36, ART.hand('#c89a7c', '#f0c8a8', '#141a30'), 154, 76).setVisible(false);
  const glove = st.prop('hand-glove', 24, 36, ART.hand('#241a2c', '#6a5a78', '#5a3a2c'), 154, 76);
  const breath = st.halo(136, 66, 70, '#a8b8e8', 0);
  st.plate('mirror-wall', ART.mirrorWall);
  const shade = st.wash(0x05020a, 0.5);
  st.motes(9, 0xa8b8e8, 0.3);
  st.play(body, { y: `+=${PIXEL}`, duration: 1900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  st.play(breath, { alpha: 0.3, scale: PIXEL * 1.4, duration: 1700, hold: 200, yoyo: true, repeat: -1, repeatDelay: 900, ease: 'Sine.easeOut' });
  const blink = () => st.play(eyes, { scaleY: 0, duration: 70, yoyo: true });
  st.every(3300, blink);

  return (act) => {
    if (act === 'watch') {
      st.zoom(1.14, 7000, 134, 62);
      figure.setAlpha(0);
      eyes.forEach((e) => e.setAlpha(0));
      glove.setY(Y(150));
      st.after(700, () => {
        st.thunder();
        figure.setAlpha(1);
        st.move(shade, { alpha: 0, duration: 900 });
      });
      st.after(1500, () => st.play(eyes, { alpha: 1, duration: 600 }));
      st.after(2000, () => {
        st.move(glove, { y: Y(76), duration: 900, ease: 'Cubic.easeOut' });
        st.after(850, () => audio.step('marble', 0.4, 0.1));
      });
    } else if (act === 'bare') {
      shade.setAlpha(0.15);
      st.zoom(1.34, 3400, 152, 72);
      skin.setVisible(true);
      // Dedo a dedo, depois de uma vez
      st.after(1500, () => st.move(glove, { x: `+=${PIXEL}`, duration: 160, yoyo: true, repeat: 3 }));
      st.after(2700, () => {
        audio.whoosh();
        st.move(glove, { y: Y(150), x: X(166), angle: 38, duration: 1100, ease: 'Cubic.easeIn' });
      });
      st.after(4200, () => {
        blink();
        st.shake(0.002, 160);
      });
    } else {
      st.move(shade, { alpha: 0.3, duration: 1200 });
      st.zoom(1.5, 9000, 136, 52);
      st.after(2600, blink);
      st.after(3000, blink);
    }
  };
};

// --- A sós com alguém, entre a chuva e a lareira ---

const parlor: Setup = (st, cast) => {
  st.plate('parlor', ART.parlor);
  st.rain({ x: 26, y: 12, w: 68, h: 96 }, 40, 0.34);
  const fire = st.prop('fire', 30, 24, ART.fire, 228, 112, 0.5, 1);
  st.play(fire, { scaleY: PIXEL * 0.78, duration: 120, yoyo: true, repeat: -1 });
  st.play(fire, { scaleX: -PIXEL, duration: 1, hold: 230, yoyo: true, repeat: -1, repeatDelay: 210 });
  const heat = st.halo(228, 98, 330, '#ff9a40', 0.34);
  st.flicker(heat, 0.24, 0.36, 190);
  const seat = st.prop('chair', 60, 98, ART.chair, 134, 136, 0.5, 1).setVisible(false);
  const face = st.face(cast.ex.id, 134, 92, 9.4).setTint(...LAMP);
  st.play(face, { scaleY: '*=1.012', duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  const mine = st.prop('reach-me', 102, 42, ART.reach('#1c2a4a', '#d8a888', true), -112, 122, 0, 0.5, true);
  const theirs = st.prop('reach-ex', 102, 42, ART.reach('#4a2438', '#c89070', false), 380, 126, 1, 0.5, true).setFlipX(true);
  const cool = st.wash(0x101a4a, 0);
  st.motes(12, 0xffb060, 0.5, 40);

  return (act, _who, mood) => {
    face.setMood(mood ?? 'neutral');
    if (act === 'gone') {
      face.setVisible(false);
      seat.setVisible(true);
      st.zoom(1.22, 8000, 134, 92);
      st.move(cool, { alpha: 0.26, duration: 2200 });
    } else if (act === 'hands') {
      face.setPosition(X(134), Y(84));
      st.zoom(1.12, 5200, 134, 96);
      st.move(mine, { x: X(38), duration: 1700, delay: 700, ease: 'Cubic.easeOut' });
      st.move(theirs, { x: X(236), duration: 1900, delay: 1500, ease: 'Sine.easeInOut' });
      st.after(3400, () => {
        audio.chime();
        face.setMood('smile');
        st.play(st.halo(136, 122, 150, '#ffd890', 0), { alpha: { from: 0, to: 0.55 }, duration: 900, yoyo: true, hold: 500 });
      });
    } else if (act === 'release') {
      face.setPosition(X(134), Y(84));
      mine.setX(X(38));
      theirs.setX(X(236));
      st.move(theirs, { x: X(380), duration: 1500, delay: 900, ease: 'Sine.easeIn' });
      st.after(1500, () => face.setMood('neutral'));
      st.move(cool, { alpha: 0.34, delay: 1200, duration: 1800 });
      st.move(mine, { x: X(18), delay: 2900, duration: 1600, ease: 'Sine.easeInOut' });
      st.zoom(1.03, 5200);
    } else {
      // Entra pela direita, vindo da luz, e para ao seu lado
      st.move(face, { x: { from: X(210), to: X(134) }, alpha: { from: 0, to: 1 }, duration: 1300, ease: 'Cubic.easeOut' });
      st.zoom(1.16, 9000, 134, 80);
      if (act === 'cold') st.move(cool, { alpha: 0.24, duration: 1600 });
    }
  };
};

// --- No escuro, com a lanterna ---

const dark: Setup = (st) => {
  st.plate('dark', ART.dark);
  const tunnel = st.add(st.scene.add.container(X(134), Y(62)));
  const arches = Array.from({ length: 7 }, () => {
    const arch = st.prop('arch', 256, 172, ART.arch, 134, 70, 0.5, 0.41);
    tunnel.add(arch.setPosition(0, 0));
    return arch;
  });
  const walk = { at: 0 };
  const pose = () => arches.forEach((arch, i) => {
    const p = (((i + walk.at) % 7) + 7) % 7 / 7;
    const k = 0.13 * Math.pow(9.5, p);
    arch.setScale(k * PIXEL).setAlpha(Math.min(1, p * 2.2) * (p > 0.86 ? (1 - p) / 0.14 : 1));
    arch.setDepth(k);
  });
  pose();
  const eyes = st.add(st.scene.add.container(X(134), Y(63), [st.scene.add.rectangle(-9, 0, 6, 3, 0xe8d8a0), st.scene.add.rectangle(9, 0, 6, 3, 0xe8d8a0)]).setAlpha(0));
  const wide = st.halo(134, 100, 260, '#e08a34', 0.42);
  let face: LivePortrait | null = null;
  const holder = st.add(st.scene.add.container(0, 0));
  const lamp = st.prop('lantern', 64, 72, ART.lantern, 134, 76, 0.2, 0.06);
  const near = st.halo(134, 99, 120, '#ffca6a', 0.5);
  st.flicker(wide, 0.26, 0.42, 170);
  st.play([lamp], { angle: { from: -2.5, to: 2.5 }, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  const black = st.wash(0x020104, 0);
  st.motes(8, 0xe0a060, 0.4);

  const lit = (on: boolean) => {
    lamp.setVisible(on);
    near.setVisible(on);
    wide.setVisible(on);
  };

  return (act, who, mood) => {
    lit(true);
    holder.removeAll(true);
    face = null;
    st.move(black, { alpha: 0, duration: 500 });
    if (act === 'walk') {
      st.play(walk, { at: '+=6', duration: 9000, ease: 'Sine.easeInOut', onUpdate: pose } as object);
      st.play([lamp, near], { y: `+=${PIXEL * 2}`, duration: 300, yoyo: true, repeat: 13, ease: 'Sine.easeInOut' });
      for (let i = 0; i < 14; i++) st.after(400 + i * 600, () => audio.step('wood', 0.5, i % 2 ? 0.25 : -0.25));
      st.after(5200, () => st.play(eyes, { alpha: { from: 0, to: 1 }, duration: 300, hold: 1500, yoyo: true }));
    } else if (act === 'match') {
      lit(false);
      st.zoom(1.12, 6000);
      black.setAlpha(0.5);
      [600, 2000, 3400].forEach((at, i) => st.after(at, () => {
        const glow = st.halo(112 + i * 22, 76 - i * 5, 150, '#ffb648', 0);
        const spark = st.prop('flame', 9, 12, ART.flame, 112 + i * 22, 82 - i * 5, 0.5, 1).setScale(PIXEL, 0);
        audio.step('grass', 0.5, 0);
        st.play(spark, { scaleY: PIXEL, duration: 120 });
        st.play(glow, { alpha: 0.6, duration: 160 });
        st.after(780, () => {
          audio.snuff();
          st.play(spark, { scaleY: 0, duration: 110 });
          st.play(glow, { alpha: 0, duration: 260 });
        });
      }));
    } else if (act === 'out') {
      st.zoom(1.14, 5000);
      st.after(1500, () => {
        audio.snuff();
        st.move([near, wide], { alpha: 0, duration: 420 });
        st.move(black, { alpha: 0.86, duration: 600 });
        st.after(1100, () => {
          st.root.bringToTop(eyes);
          st.play(eyes, { alpha: 1, duration: 500 });
          st.play(eyes, { scaleY: 0, delay: 1600, duration: 70, yoyo: true });
        });
      });
    } else if (act === 'face') {
      const people = who.slice(0, 2);
      st.zoom(1.12, 7000, 134, 60);
      people.forEach((id, i) => {
        const x = 134 + (people.length === 1 ? -58 : i ? 68 : -68);
        face = new LivePortrait(st.scene, X(x), Y(100), id, 6.8).setMood(mood ?? 'neutral').setTint(0xffd8a0, 0x7a5a70, 0xffb870, 0x4a3450).setAlpha(0);
        holder.add(face);
        st.play(face, { alpha: 1, y: { from: Y(108), to: Y(99) }, delay: 500 + i * 800, duration: 1500, ease: 'Sine.easeOut' });
      });
    } else {
      st.play(walk, { at: '+=0.6', duration: 9000, onUpdate: pose } as object);
      st.zoom(1.12, 9000);
      st.after(1800, () => st.play(eyes, { alpha: { from: 0, to: 1 }, duration: 400, hold: 1800, yoyo: true }));
    }
  };
};

// --- O cofre ---

const safe: Setup = (st) => {
  st.plate('safe', ART.safeDoor);
  const dial = st.prop('dial', 91, 91, ART.dial, 134, 70);
  const glint = st.halo(110, 44, 120, '#c8d4ff', 0.16);
  st.play(glint, { alpha: 0.06, duration: 2200, yoyo: true, repeat: -1 });
  const beam = st.halo(134, 70, 330, '#ffe0a0', 0);
  st.motes(8, 0xffe0a0, 0.35);
  return () => {
    st.zoom(1.2, 5600);
    let at = 700;
    let angle = 0;
    // Quatro à direita, dois à esquerda, cinco à direita
    for (const [steps, side] of [[4, 1], [2, -1], [5, 1]]) {
      for (let i = 0; i < steps; i++) {
        angle += side * 30;
        const to = angle;
        st.after(at, () => {
          audio.click();
          st.play(dial, { angle: to, duration: 170, ease: 'Back.easeOut' });
        });
        at += 250;
      }
      at += 420;
    }
    st.after(at, () => {
      audio.latch();
      st.shake(0.004, 160);
      st.play(beam, { alpha: 0.5, duration: 900, ease: 'Cubic.easeOut' });
      st.zoom(1.42, 2200);
    });
  };
};

// --- A mesa do jantar ---

const table: Setup = (st, cast) => {
  const back = st.plate('dining', ART.dining);
  st.play(back, { x: { from: -14, to: 14 }, duration: 12000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  const faces = eightOf(cast).map((npc, i) => st.face(npc.id, 20 + i * 32.6, 78, 3.6));
  st.prop('cloth', 300, 46, ART.cloth, 134, 118);
  const candles = [36, 101, 167, 232].map((x) => {
    st.box(x - 1.5, 78, 3, 24, 0xf2e6ce);
    st.box(x - 5, 101, 10, 3, 0xb08838);
    const flame = st.prop('flame', 9, 12, ART.flame, x, 79, 0.5, 1).setScale(PIXEL, 0);
    return { flame, glow: st.halo(x, 72, 130, '#ff9a40', 0) };
  });
  const night = st.wash(0x07040f, 0.8);
  st.motes(10, 0xffc878, 0.4);
  const isTaken = (id: string) => cast.taken.includes(id);

  return (act, who) => {
    if (act === 'return') {
      faces.forEach((face) => face.setTint(0x4a4868));
      st.zoom(1.1, 6500);
      candles.forEach(({ flame, glow }, i) => st.after(700 + i * 480, () => {
        audio.step('grass', 0.35, -0.6 + i * 0.4);
        st.play(flame, { scaleY: PIXEL, duration: 160, ease: 'Back.easeOut' });
        st.play(glow, { alpha: 0.4, duration: 400 });
        st.move(night, { alpha: 0.8 - (i + 1) * 0.2, duration: 500 });
        [faces[i * 2], faces[i * 2 + 1]].forEach((face, k) => {
          const { id } = eightOf(cast)[i * 2 + k];
          if (isTaken(id)) face.setTint(GRAY);
          else face.setTint(0xfff0dc, 0xd8b0a8, 0xffd8b0, 0xa88098).setMood((i + k) % 3 ? 'neutral' : 'smile');
        });
      }));
      return;
    }
    // Todos conversam; uma pessoa já não está ali
    const id = who[0];
    const at = Math.max(0, indexOf(cast, id));
    night.setAlpha(0.12);
    candles.forEach(({ flame, glow }) => {
      flame.setScale(PIXEL);
      glow.setAlpha(0.34);
    });
    faces.forEach((face, i) => {
      if (isTaken(eightOf(cast)[i].id) || i === at) return;
      face.setTint(0xfff0dc, 0xd8b0a8, 0xffd8b0, 0xa88098).setMood(i % 2 ? 'smile' : 'neutral');
      st.after(200 + i * 260, () => face.setTalking(i % 2 === 0));
    });
    faces.forEach((face, i) => isTaken(eightOf(cast)[i].id) && i !== at && face.setTint(GRAY));
    st.zoom(1.75, 3600, 20 + at * 32.6, 84);
    st.after(2400, () => {
      faces.forEach((face) => face.setTalking(false));
      faces[at].setMood('smile').setTint(GRAY);
      audio.heartbeat();
      st.move(night, { alpha: 0.4, duration: 1600 });
    });
  };
};

// --- A parede dos retratos ---

const stairs: Setup = (st, cast) => {
  st.plate('stairs', ART.stairs);
  const spots = eightOf(cast).map((_, i) => [18 + i * 33, i % 2 ? 40 : 34]);
  const hang = (id: string | null, n: number) => {
    const [x, y] = spots[n % spots.length];
    const box = st.add(st.scene.add.container(X(x), Y(y) - 57));
    box.add(st.prop('frame', 30, 38, ART.frame, 134, 70, 0.5, 0).setPosition(0, 0));
    if (id) box.add(new LivePortrait(st.scene, 0, 60, id, 2.5).setTint(0x8a90b0));
    return box;
  };
  const lamp = st.halo(134, 50, 260, '#e09a50', 0.3);
  st.flicker(lamp, 0.22, 0.3, 230);
  st.motes(8, 0xe0a060, 0.35);
  const sway = (box: object, from: number) => {
    [from, -from * 0.6, from * 0.35, -from * 0.15, 0].forEach((angle, i) => st.after(i * 330, () => st.move(box, { angle, duration: 330, ease: 'Sine.easeInOut' })));
  };

  return (act, who) => {
    if (act === 'nail') {
      const eight = eightOf(cast).map((n, i) => hang(n.id, i));
      const nail = [58, 80] as const;
      st.zoom(1.24, 5200, nail[0], nail[1]);
      st.after(1700, () => {
        audio.knock(0);
        st.shake(0.003, 120);
        const empty = st.add(st.scene.add.container(X(nail[0]), Y(nail[1]) - 57));
        empty.add(st.prop('frame', 30, 38, ART.frame, 134, 70, 0.5, 0).setPosition(0, 0));
        sway(empty, 11);
        const me = st.prop('figure', 90, 124, ART.figure, 134, 70, 0.5, 0).setPosition(0, 18).setScale(0.72).setAlpha(0);
        empty.add(me);
        st.after(1900, () => {
          audio.heartbeat();
          st.play(me, { alpha: 1, duration: 1800 });
          eight.forEach((box, i) => (box.list[1] as LivePortrait).setMood(i % 2 ? 'sad' : 'nervous'));
        });
      });
      return;
    }
    const id = who[0];
    cast.taken.filter((t) => t !== id).forEach((t, i) => hang(t, i));
    const n = cast.taken.filter((t) => t !== id).length;
    const [x, y] = spots[n % spots.length];
    st.zoom(1.5, 3200, x, y);
    st.after(1200, () => {
      audio.knock(0);
      st.shake(0.003, 130);
      const box = hang(id, n);
      sway(box, 13);
      const face = box.list[1] as LivePortrait;
      face.setMood('smile').clearTint();
      st.after(1500, () => {
        face.setTint(GRAY);
        audio.creak();
      });
    });
  };
};

// --- Do lado de dentro da moldura ---

const inFrame: Setup = (st, cast) => {
  const room = st.plate('foyer', ART.foyer);
  st.play(room, { x: { from: -6, to: 6 }, duration: 9000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  const light = st.halo(134, 60, 260, '#e09a50', 0.26);
  st.flicker(light, 0.16, 0.26, 240);
  const guest = st.add(st.scene.add.image(X(134), Y(96), charKey('player', 'down', 0)).setOrigin(0.5, 1).setScale(1.6).setTint(0x2a2038).setAlpha(0));
  const mail = st.box(131, 88, 5, 3, 0xf4e8cc).setAlpha(0);
  const ex = st.face(cast.ex.id, 330, 88, 9.2).setTint(...LAMP);
  st.motes(10, 0xc8b8e8, 0.3);
  st.plate('inside', ART.inside);
  const shade = st.wash(0x05020a, 0.55);

  return (act) => {
    st.move(shade, { alpha: 0, duration: 1400 });
    if (act === 'visit') {
      st.move(ex, { x: X(134), duration: 1700, delay: 500, ease: 'Cubic.easeOut' });
      st.after(2400, () => ex.setMood('nervous'));
      st.after(3900, () => {
        audio.creak();
        st.root.setAngle(1.6);
        st.move(st.root, { angle: 0, duration: 900, ease: 'Back.easeOut' });
      });
      st.after(5400, () => {
        ex.setMood('sad');
        st.move(ex, { x: X(-70), duration: 2000, ease: 'Sine.easeIn' });
      });
    } else if (act === 'guest') {
      st.move(ex, { x: X(330), duration: 1 });
      st.zoom(1.12, 7000, 134, 76);
      st.after(900, () => audio.creak(true));
      st.play([guest], { alpha: 1, y: Y(118), scale: 2.7, delay: 1200, duration: 3400, ease: 'Sine.easeInOut' });
      st.play([mail], { alpha: 1, y: Y(105), delay: 1500, duration: 3100, ease: 'Sine.easeInOut' });
      for (let i = 0; i < 5; i++) st.after(1500 + i * 620, () => audio.step('marble', 0.4, 0));
      // Você tenta avisar: a moldura inteira treme, e ninguém ouve
      st.after(4900, () => st.play(st.root, { angle: { from: -0.5, to: 0.5 }, duration: 60, yoyo: true, repeat: 7, onComplete: () => st.root.setAngle(0) }));
      st.after(6200, () => st.move(shade, { alpha: 0.7, duration: 2200 }));
    } else {
      st.zoom(1.05, 8000);
    }
  };
};

// --- Os oito envelopes ---

const envelopes: Setup = (st, cast) => {
  st.plate('tablecloth', ART.tablecloth);
  const mine = indexOf(cast, cast.ex.id);
  const all = eightOf(cast).map((_, i) => {
    const row = i < 4 ? 0 : 1;
    const home = { x: 47 + (i % 4) * 58 + row * 6 - 3, y: 37 + row * 56 + ((i * 5) % 7) };
    const shadow = st.box(home.x - 22, home.y - 15, 50, 38, 0x120810, 0.75);
    const paper = st.prop(`envelope-${i}`, 60, 38, ART.envelope(i), home.x, home.y);
    return { paper, shadow, home, angle: ((i * 7) % 9) - 4 };
  });
  const lamp = st.halo(134, 60, 330, '#ff9a40', 0.2);
  st.flicker(lamp, 0.12, 0.2, 260);
  const flare = st.halo(134, 70, 160, '#ffb648', 0);
  const match = st.prop('match', 66, 48, ART.match, 330, 70, 0, 0.25);
  const flame = st.prop('flame', 9, 12, ART.flame, 134, 70, 0.5, 1).setVisible(false);
  st.motes(10, 0xffc878, 0.4);
  const lay = () => all.forEach(({ paper, shadow, home, angle }) => {
    paper.setPosition(X(home.x), Y(home.y)).setAngle(angle).setAlpha(1).clearTint().setScale(PIXEL);
    shadow.setAlpha(0.75);
  });
  /** Um envelope sai do monte e enche o quadro. */
  const pick = (delay: number) => {
    all.forEach(({ paper }, i) => i !== mine && st.after(delay, () => paper.setTint(0x6a5868)));
    const { paper, shadow } = all[mine];
    st.after(delay, () => {
      audio.page();
      st.root.bringToTop(paper);
      shadow.setAlpha(0);
      st.move(paper, { x: X(134), y: Y(68), angle: -2, scale: PIXEL * 1.9, duration: 1100, ease: 'Cubic.easeInOut' });
      st.play(st.halo(134, 68, 260, '#ffd890', 0), { alpha: 0.35, delay: 700, duration: 1200 });
    });
  };

  return (act) => {
    lay();
    if (act === 'drop' || act === 'single') {
      all.forEach(({ paper, shadow, home, angle }, i) => {
        paper.setPosition(X(home.x) + 60, Y(home.y) - 620).setAngle(angle + 60);
        shadow.setAlpha(0);
        st.after(300 + i * 230, () => {
          st.move(paper, { x: X(home.x), y: Y(home.y), angle, duration: 420, ease: 'Cubic.easeIn' });
          st.move(shadow, { alpha: 0.75, delay: 300, duration: 140 });
          st.after(420, () => audio.page());
        });
      });
      st.zoom(1.12, 5200);
      if (act === 'single') pick(3000);
    } else if (act === 'hollow') {
      // Leves demais: sobem um pouco, como papel vazio
      st.zoom(1.16, 7000);
      all.forEach(({ paper, home }, i) => {
        paper.setTint(0xb8a8c0);
        st.play(paper, { y: Y(home.y) - 14, angle: `+=${i % 2 ? 5 : -5}`, duration: 1500 + i * 90, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      });
      st.after(2600, () => st.move(all[mine].paper, { scale: PIXEL * 1.25, duration: 900, ease: 'Sine.easeOut' }));
    } else if (act === 'spare') {
      st.zoom(1.14, 5200);
      match.setPosition(X(330), Y(66));
      flame.setVisible(true);
      const follow = () => {
        flame.setPosition(match.x + 6, match.y - 4);
        flare.setPosition(match.x, match.y - 20);
      };
      st.move(flare, { alpha: 0.55, duration: 500 });
      st.move(match, { x: X(166), y: Y(74), delay: 500, duration: 1700, ease: 'Sine.easeInOut', onUpdate: follow } as object);
      st.after(2300, () => {
        st.play(match, { x: `+=${PIXEL}`, duration: 90, yoyo: true, repeat: 9, onUpdate: follow } as object);
      });
      st.after(4300, () => {
        audio.snuff();
        flame.setVisible(false);
        st.move(flare, { alpha: 0, duration: 260 });
        st.move(match, { x: X(340), duration: 900, ease: 'Cubic.easeIn' });
      });
    } else if (act === 'give') {
      st.zoom(1.08, 5200);
      all.forEach(({ paper, shadow, home }, i) => {
        if (i === mine) return;
        st.after(600 + (i > mine ? i - 1 : i) * 420, () => {
          audio.page();
          const a = Math.atan2(home.y - 70, home.x - 134);
          st.move(shadow, { alpha: 0, duration: 160 });
          st.move(paper, { x: X(134 + Math.cos(a) * 220), y: Y(70 + Math.sin(a) * 150), angle: '+=24', duration: 800, ease: 'Cubic.easeIn' });
        });
      });
      pick(3900);
    } else {
      st.zoom(1.14, 9000);
    }
  };
};

// --- O escritório de Velhart ---

const study: Setup = (st) => {
  st.plate('study', ART.study);
  const swing = st.prop('pendulum', 17, 48, ART.pendulum, 206, 57, 0.5, 0);
  st.halo(206, 34, 200, '#c08040', 0.2);
  const velhart = st.prop('velhart', 80, 96, ART.velhart, 96, 24, 0.5, 0);
  const stranger = st.prop('stranger', 80, 96, ART.stranger, 96, -140, 0.5, 0);
  st.plate('armchair', ART.armchair);
  const hand = st.prop('resting-hand', 17, 8, ART.restingHand, 124, 87, 0, 0);
  const key = st.prop('key', 26, 13, ART.key, 150, 160);
  const cool = st.wash(0x0a0a2a, 0);
  const warm = st.halo(206, 60, 300, '#ffb050', 0);
  st.motes(10, 0xe0a060, 0.35);
  let beat: Phaser.Tweens.Tween | null = null;
  const run = (width: number, ms: number) => {
    beat?.remove();
    swing.setAngle(-width);
    beat = st.play(swing, { angle: width, duration: ms, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onYoyo: () => audio.click(), onRepeat: () => audio.click() });
  };
  const halt = () => {
    beat?.remove();
    beat = null;
    st.move(swing, { angle: 0, duration: 500, ease: 'Sine.easeOut' });
  };
  run(9, 900);
  const host = (there: boolean) => {
    velhart.setVisible(there).setPosition(X(96), Y(24)).setAngle(0).setAlpha(1);
    hand.setVisible(there);
  };

  return (act) => {
    host(act === 'order' || act === 'death');
    st.move(cool, { alpha: 0, duration: 500 });
    if (act === 'order') {
      st.zoom(1.2, 9000, 110, 66);
      st.play(velhart, { y: `+=${PIXEL}`, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      // O anel bate na madeira enquanto ele fala
      [1200, 1450, 1700, 4200, 4450].forEach((at) => st.after(at, () => {
        audio.step('marble', 0.5, 0.1);
        st.play(hand, { y: `-=${PIXEL * 2}`, duration: 80, yoyo: true });
      }));
    } else if (act === 'death') {
      st.zoom(1.1, 2600, 120, 60);
      st.after(700, () => {
        audio.creak();
        hand.setVisible(false);
        st.move(velhart, { y: Y(-2), duration: 1100, ease: 'Cubic.easeOut' });
      });
      st.after(2100, () => {
        st.thunder();
        audio.heartbeat();
        st.play(velhart, { x: `+=${PIXEL}`, duration: 70, yoyo: true, repeat: 7 });
      });
      st.after(3400, () => {
        st.move(velhart, { x: X(168), y: Y(30), angle: 38, duration: 700, ease: 'Quad.easeIn' });
        st.after(680, () => {
          audio.slam();
          st.shake(0.01, 420);
          halt();
          st.move(cool, { alpha: 0.55, duration: 900 });
          st.move(velhart, { y: Y(130), angle: 74, duration: 900, ease: 'Bounce.easeOut' });
          st.zoom(1.3, 3200, 206, 44);
        });
      });
    } else if (act === 'sit') {
      run(3, 1300);
      st.zoom(1.14, 3200, 110, 60);
      st.move(stranger, { y: { from: Y(-140), to: Y(14) }, delay: 700, duration: 1700, ease: 'Bounce.easeOut' });
      st.after(1700, () => audio.creak());
      st.after(3000, () => {
        st.move(key, { x: X(206), y: Y(66), duration: 900, ease: 'Cubic.easeOut' });
        [1000, 1700, 2400].forEach((at, i) => st.after(at, () => {
          audio.creak(i === 2);
          st.play(key, { angle: '+=120', duration: 420, ease: 'Back.easeOut' });
        }));
        st.after(3000, () => {
          run(12, 620);
          audio.toll();
          st.play(warm, { alpha: 0.6, duration: 1600 });
        });
      });
    } else {
      // Vazia. `minute` deixa a casa esperando; `empty` só convida
      run(act === 'minute' ? 2 : 5, act === 'minute' ? 1700 : 1200);
      st.move(cool, { alpha: 0.22, duration: 1600 });
      if (act === 'minute') st.zoom(1.36, 6000, 206, 34);
      else st.zoom(1.26, 9000, 96, 80);
    }
  };
};

// --- Amanhecer ---

const dawn: Setup = (st, cast) => {
  st.plate('dawn-sky', ART.dawnSky);
  const sun = st.prop('sun', 149, 149, ART.sun, 176, 116);
  const clouds = [[18, 24, 6], [96, 14, 5], [206, 32, 7]].map(([x, y, n]) => st.prop(`cloud-${n}`, n * 7 + 12, 15, ART.cloud(n), x, y, 0, 0.5));
  clouds.forEach((cloud, i) => st.play(cloud, { x: `+=${50 + i * 24}`, duration: 16000 + i * 3000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }));
  st.plate('far-hills', ART.farHills);
  st.prop('house', 126, 90, ART.house, 28, 28, 0, 0);
  const door = st.box(88, 94, 9, 18, 0xffd890).setAlpha(0);
  st.plate('road', ART.road);
  const people = st.add(st.scene.add.container(0, 0));
  const pines = st.plate('pines', ART.pines);
  st.play(pines, { x: { from: 10, to: -10 }, duration: 12000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  const shine = st.halo(176, 84, 300, '#ffe6a0', 0.1);
  const birds = Array.from({ length: 5 }, (_, i) => st.box(-20 - i * 9, 26 + (i % 3) * 6, 3, 1, 0x2c1c3c));
  st.play(birds, { x: `+=${330 * PIXEL}`, duration: 15000, repeat: -1 });
  st.play(birds, { scaleY: 2.4, duration: 190, yoyo: true, repeat: -1 });
  st.motes(12, 0xfff0c0, 0.5);

  /** Anda pela estrada: longe e pequeno na porta, perto e grande embaixo. */
  const road = (p: number, lane = 0) => ({ x: X(92 + p * 60 + lane * (6 + p * 16)), y: Y(112 + p * 34), scale: 1.05 + p * 1.7 });
  const walker = (id: string, from: number, to: number, delay: number, ms: number, lane = 0): Phaser.GameObjects.Image => {
    const at = { p: from };
    const start = road(from, lane);
    const person = st.scene.add.image(start.x, start.y, charKey(id, 'down', 0)).setOrigin(0.5, 1).setScale(start.scale).setTint(0xd8a0a0, 0xb88090, 0x7a5a80, 0x5a4470).setAlpha(from === 0 ? 0 : 1);
    people.add(person);
    if (to !== from) {
      if (from === 0) st.play(person, { alpha: 1, delay, duration: 400 });
      st.play(at, {
        p: to, delay, duration: ms, onUpdate: () => {
          if (!person.active) return;
          const { x, y, scale } = road(at.p, lane);
          person.setPosition(x, y).setScale(scale).setTexture(charKey(id, 'down', Math.floor(at.p * 26) % 2 ? 1 : 2));
          person.setPosition(x, y - (Math.floor(at.p * 26) % 2 ? 2 : 0));
        },
        onComplete: () => person.active && person.setTexture(charKey(id, 'down', 0)),
      } as object);
    }
    return person;
  };
  const rise = (to: number, ms: number) => st.move(sun, { y: Y(to), duration: ms, ease: 'Sine.easeOut' });

  return (act, who) => {
    people.removeAll(true);
    st.move(shine, { alpha: 0.45, duration: 4200, ease: 'Sine.easeOut' });
    if (act === 'culprit' || act === 'leave') {
      rise(84, 5200);
      st.zoom(1.12, 7000, 120, 96);
      st.after(700, () => {
        audio.creak(true);
        st.move(door, { alpha: 1, duration: 500 });
      });
      const crowd = act === 'leave';
      who.forEach((id, i) => walker(id, 0, crowd ? 0.42 + ((i * 3) % 8) * 0.07 : 0.8, 1300 + i * (crowd ? 420 : 900), crowd ? 3400 : 4600, crowd ? ((i % 3) - 1) * 1.1 : 0));
      for (let i = 0; i < 6; i++) st.after(1500 + i * 520, () => audio.step('stone', 0.35, 0));
    } else if (act === 'gate') {
      rise(80, 3000);
      door.setAlpha(1);
      const others = eightOf(cast).filter((n) => n.id !== cast.ex.id);
      others.forEach((n, i) => walker(n.id, 0.4 + (i % 4) * 0.1, 1.25, i * 160, 5200, ((i % 3) - 1) * 1.1));
      const ex = walker(cast.ex.id, 0.3, 0.55, 0, 1500);
      st.zoom(1.5, 4200, 122, 118);
      st.after(2600, () => st.play(ex, { x: `+=${PIXEL}`, duration: 260, yoyo: true, repeat: 1 }));
      st.after(5200, () => {
        ex.destroy();
        walker(cast.ex.id, 0.55, 1.3, 0, 3600);
      });
    } else {
      // wait: o ex espera na estrada, você desce até lá
      rise(76, 3400);
      st.move(shine, { alpha: 0.62, duration: 4200 });
      door.setAlpha(1);
      walker(cast.ex.id, 0.62, 0.62, 0, 1, 0.9);
      walker('player', 0, 0.62, 900, 4400, -0.9);
      st.zoom(1.42, 6000, 128, 116);
      for (let i = 0; i < 7; i++) st.after(1100 + i * 560, () => audio.step('stone', 0.4, 0));
      st.after(5400, () => audio.chime(true));
    }
  };
};

// --- O teatro: a peça em cinco atos ---

const theater: Setup = (st, cast) => {
  st.plate('theater', ART.theater);
  const lamp = st.halo(134, 96, 120, '#ffe2a0', 0);
  const beam = st.prop('beam', 90, 120, ART.beam, 134, 0, 0.5, 0).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
  const actors = eightOf(cast).map((npc, i) => {
    const actor = st.add(st.scene.add.image(X(48 + i * 24.6), Y(118 - (i % 2) * 5), charKey(npc.id, 'down', 0)).setScale(2.7).setOrigin(0.5, 1).setAlpha(0));
    if (cast.taken.includes(npc.id)) actor.setTint(GRAY);
    return actor;
  });
  const solo = st.add(st.scene.add.image(X(134), Y(121), charKey('player', 'down', 0)).setScale(5).setOrigin(0.5, 1).setAlpha(0));
  // A luz que fica acesa num palco vazio
  const ghost = [st.box(133, 84, 2, 34, 0x5a4a3a), st.box(131, 78, 6, 7, 0xffe9b0), st.box(127, 117, 14, 2, 0x3a2c24)];
  ghost.forEach((part) => part.setAlpha(0));
  const drapes = [st.prop('drape-left', 150, 140, ART.drape, 134, 0, 1, 0), st.prop('drape-right', 150, 140, ART.drape, 134, 0, 0, 0).setFlipX(true)];
  const night = st.wash(0x05030a, 0.2);
  st.motes(14, 0xffe0a0, 0.45);
  const open = (ms: number) => {
    st.move(drapes[0], { x: X(38), duration: ms, ease: 'Sine.easeInOut' });
    st.move(drapes[1], { x: X(230), duration: ms, ease: 'Sine.easeInOut' });
  };

  return (act, who) => {
    if (act === 'curtain') {
      actors.forEach((actor) => actor.setAlpha(1));
      st.zoom(1.12, 6500);
      st.after(500, () => {
        audio.creak(true);
        open(2600);
      });
      st.after(1500, () => st.move(beam, { alpha: 0.3, scaleX: PIXEL * 2.4, duration: 1400 }));
    } else if (act === 'bow') {
      open(1);
      beam.setAlpha(0.3).setScale(PIXEL * 2.4, PIXEL);
      actors.forEach((actor, i) => {
        actor.setAlpha(1);
        st.after(900 + i * 60, () => st.play(actor, { scaleY: 2.1, duration: 480, yoyo: true, hold: 500, ease: 'Sine.easeInOut' }));
      });
      for (let i = 0; i < 7; i++) st.after(1300 + i * 170, () => audio.click());
      st.zoom(1.08, 5000);
    } else if (act === 'spot') {
      open(1);
      night.setAlpha(0.5);
      solo.setTexture(charKey(who[0] ?? 'player', 'down', 0));
      st.zoom(1.3, 6000, 134, 92);
      st.after(400, () => {
        audio.latch();
        beam.setAlpha(0.55);
        solo.setAlpha(1);
      });
    } else {
      open(1);
      night.setAlpha(0.35);
      ghost.forEach((part) => part.setAlpha(1));
      st.flicker(lamp, 0.5, 0.62, 420);
      st.zoom(1.24, 9000, 134, 96);
      st.after(1600, () => audio.creak());
    }
  };
};

export const STAGES = { cabin, seal, stop, theater, letter, clock, mirror, parlor, dark, safe, table, stairs, frame: inFrame, envelopes, study, dawn } satisfies Record<string, Setup>;
