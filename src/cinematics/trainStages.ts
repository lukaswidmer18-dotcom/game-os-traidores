import type Phaser from 'phaser';
import { charKey } from '../assets/characterArt';
import type { NPCData } from '../data/npcs';
import { audio } from '../systems/AudioSystem';
import { FONT } from '../design/constants';
import { ART, BACK_H } from './backdrops';
import { Ctx, disc, dither, from, glow, hill, pine, PIXEL, PW, rect, BLEED } from './paint';
import { Stage } from './stagecraft';
import type { Cast, Setup } from './stages';
import { CARS, convoy } from './train';

/** As cenas narradas do Noturno: a cabine, o envelope e a estação de Velhart. */
const { X, Y } = Stage;
const GRAY = 0x6a7088;
const LAMP: [number, number, number, number] = [0xfff0dc, 0xb8a4d0, 0xffd8b0, 0x7a6090];
const eightOf = (cast: Cast): NPCData[] => cast.eight ?? [];

/** Um desenho que corre para a esquerda sem emenda. `period` é o que se repete. */
function roll(st: Stage, key: string, draw: (ctx: Ctx, w: number) => void, period: number, ms: number): void {
  const w = PW + BLEED * 2 + period;
  const strip = st.prop(key, w, BACK_H, (ctx) => draw(ctx, w), -BLEED, 0, 0, 0);
  st.play(strip, { x: `-=${period * PIXEL}`, duration: ms, repeat: -1 });
}

const nightSky = (ctx: Ctx): void => dither(ctx, 0, 0, PW, BACK_H, ['#0a0820', '#1a163c', '#2c2048', '#3e2848']);
const ridge = (ctx: Ctx, w: number): void => hill(ctx, w, BACK_H, '#1a1434', (x) => 62 + Math.sin((x / 120) * Math.PI * 2) * 9 + Math.sin((x / 40) * Math.PI * 2) * 3);
const woods = (ctx: Ctx, w: number): void => {
  for (let x = 0; x < w; x += 24) pine(ctx, x + 8, 100, 30 + (((x / 24) % 5) * 7) % 22, '#0e0a1e');
  rect(ctx, 0, 92, w, 48, '#0e0a1e');
};

// --- A cabine ---

const WINDOW = { x: 52, y: 14, w: 164, h: 72 };

/** As paredes em volta da janela. O buraco fica transparente: atrás dele a noite corre. */
const cabinWalls = (ctx: Ctx): void => {
  const { x, y, w, h } = WINDOW;
  const wall = (ax: number, ay: number, aw: number, ah: number) => {
    for (let j = ay; j < ay + ah; j++) for (let i = ax; i < ax + aw; i++) {
      const c = ((i % 22) + 22) % 22;
      rect(ctx, i, j, 1, 1, j === 96 || c === 0 ? '#1c0f0c' : j === 97 || c === 1 ? '#6a4028' : j < 96 ? '#47261a' : '#3a1f18');
    }
  };
  wall(-BLEED, 0, BLEED + x, BACK_H);
  wall(x + w, 0, PW - x - w + BLEED, BACK_H);
  wall(x, 0, w, y);
  wall(x, y + h, w, BACK_H - y - h);
  const frame = (ax: number, ay: number, aw: number, ah: number, color: string) => {
    rect(ctx, ax, ay, aw, 2, color);
    rect(ctx, ax, ay + ah - 2, aw, 2, color);
    rect(ctx, ax, ay, 2, ah, color);
    rect(ctx, ax + aw - 2, ay, 2, ah, color);
  };
  frame(x - 5, y - 5, w + 10, h + 10, '#1c0f0c');
  frame(x - 3, y - 3, w + 6, h + 6, '#8a5a34');
  frame(x - 1, y - 1, w + 2, h + 2, '#2a1610');
  rect(ctx, x - 8, y + h + 4, w + 16, 4, '#8a5a34');
  rect(ctx, x - 8, y + h + 7, w + 16, 1, '#1c0f0c');
  // Cortinas presas, e o bagageiro de latão
  for (const way of [-1, 1]) for (let i = 0; i < 17; i++) {
    const cx = way < 0 ? x - 6 + i : x + w + 5 - i;
    const tall = 88 - Math.max(0, i - 7) * 3;
    rect(ctx, cx, y - 6, 1, tall, i % 5 < 2 ? '#7a2434' : i % 5 < 4 ? '#5e1826' : '#3c0e18');
  }
  rect(ctx, x - 12, y - 8, w + 24, 2, '#c89840');
  rect(ctx, 0, 4, PW, 2, '#a87a30');
  for (let i = from(8); i < PW + BLEED; i += 8) rect(ctx, i, 5, 1, 4, '#a87a30');
};

const bench = (ctx: Ctx): void => {
  const top = (x: number) => 4 + Math.round(Math.pow(Math.abs(x - 50) / 50, 4) * 7);
  for (let x = 0; x < 100; x++) {
    rect(ctx, x, top(x), 1, 90, '#1c0c12');
    rect(ctx, x, top(x) + 1, 1, 1, '#c89840');
    rect(ctx, x, top(x) + 2, 1, 88, x % 20 === 0 ? '#3c1420' : x % 20 < 3 ? '#8a3040' : '#6e2230');
  }
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) disc(ctx, 20 + c * 20, 20 + r * 20, 1, '#c89840');
};

export const cabin: Setup = (st, cast) => {
  st.plate('cabin-sky', nightSky);
  roll(st, 'cabin-ridge', ridge, 120, 15_000);
  roll(st, 'cabin-woods', woods, 120, 2600);
  st.rain({ x: WINDOW.x, y: WINDOW.y, w: WINDOW.w, h: WINDOW.h }, 60, 0.34);
  const stone = st.box(WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h, 0x060409).setAlpha(0);
  st.plate('cabin', cabinWalls);
  const seat = st.prop('cabin-seat', 100, 96, bench, 134, 48, 0.5, 0).setVisible(false);
  const face = st.face(cast.ex.id, 134, 88, 8.8).setTint(...LAMP).setVisible(false);
  const row = eightOf(cast).map((npc, i) => {
    const sprite = st.add(st.scene.add.image(X(32 + i * 29), Y(118 - (i % 2) * 6), charKey(npc.id, 'down', 0)).setScale(3.1).setOrigin(0.5, 1).setVisible(false));
    return cast.taken.includes(npc.id) ? sprite.setTint(GRAY) : sprite;
  });
  const light = st.halo(134, 10, 330, '#ffb45c', 0.34);
  st.flicker(light, 0.24, 0.34, 230);
  const night = st.wash(0x05030a, 0);
  st.motes(10, 0xffc878, 0.35);
  // O vagão nunca para quieto, e o trilho bate de dois em dois
  st.play(st.root, { angle: { from: -0.22, to: 0.22 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  st.every(1700, () => {
    audio.step('stone', 0.22, -0.2);
    st.after(150, () => audio.step('stone', 0.18, 0.2));
  });
  const show = (who: 'face' | 'seat' | 'row' | 'none') => {
    seat.setVisible(who === 'face' || who === 'seat');
    face.setVisible(who === 'face');
    row.forEach((sprite) => sprite.setVisible(who === 'row'));
  };
  const lit = () => {
    st.move(night, { alpha: 0, duration: 500 });
    st.move(stone, { alpha: 0, duration: 200 });
  };

  return (act, who, mood) => {
    if (act === 'tunnel') {
      st.move(stone, { alpha: 1, duration: 160, delay: 700 });
      st.after(700, () => audio.whoosh());
      st.after(1100, () => {
        audio.snuff();
        st.move(night, { alpha: 0.96, duration: 260 });
      });
      st.zoom(1.14, 7000, 134, 60);
      st.after(3600, () => {
        show('row');
        row.forEach((sprite, i) => st.play(sprite, { y: `-=${6}`, duration: 120, delay: i * 50, yoyo: true }));
        audio.latch();
        lit();
      });
      return;
    }
    if (act === 'dark') {
      show('none');
      st.zoom(1.1, 8000, 134, 50);
      st.after(900, () => {
        audio.snuff();
        st.move(night, { alpha: 0.74, duration: 420 });
      });
      return;
    }
    lit();
    if (act === 'row') {
      show('row');
      st.zoom(1.12, 8000, 134, 92);
    } else if (act === 'tie') {
      show('face');
      face.setMood(mood ?? 'neutral').setTint(...LAMP);
      st.move(face, { alpha: { from: 0, to: 1 }, y: { from: Y(94), to: Y(88) }, duration: 900, ease: 'Cubic.easeOut' });
      st.zoom(1.16, 9000, 134, 74);
    } else if (act === 'faded') {
      show('face');
      face.setVisible(false);
      const other = st.face(who[0], 134, 88, 8.8).setTint(...LAMP);
      other.setMood('smile');
      st.zoom(1.2, 7000, 134, 74);
      st.after(1500, () => {
        audio.creak();
        other.setTint(GRAY);
        st.play(other, { alpha: 0.34, duration: 3200, ease: 'Sine.easeInOut' });
      });
    } else if (act === 'gone') {
      show('seat');
      st.zoom(1.14, 9000, 134, 78);
    } else {
      show('none');
      st.zoom(1.24, 11_000, 134, 50);
    }
  };
};

// --- O envelope ---

const sheetArt = (ctx: Ctx): void => {
  rect(ctx, 2, 3, 150, 92, 'rgba(10,4,8,0.6)');
  rect(ctx, 0, 0, 150, 92, '#b89c70');
  rect(ctx, 0, 0, 150, 90, '#ecdcb8');
  for (let i = 0; i < 75; i++) {
    rect(ctx, i, Math.round(i * 0.62), 1, 1, '#b8976c');
    rect(ctx, 149 - i, Math.round(i * 0.62), 1, 1, '#b8976c');
  }
  rect(ctx, 0, 0, 150, 1, '#fff6dc');
};
const slash = (ctx: Ctx, x0: number, x1: number): void => {
  for (let i = 0; i < 9; i++) rect(ctx, x0 + ((x1 - x0) * i) / 8, 6 + i, 2, 1, '#5e101c');
};
const waxArt = (ctx: Ctx): void => {
  disc(ctx, 10, 10, 9, '#4a0c16');
  disc(ctx, 10, 9, 8, '#a8283a');
  rect(ctx, 5, 4, 5, 1, '#e88a98');
  slash(ctx, 5, 9);
  slash(ctx, 13, 9);
};
const cardArt = (ctx: Ctx): void => {
  rect(ctx, 0, 0, 104, 62, '#b8a888');
  rect(ctx, 0, 0, 104, 60, '#fbf2dc');
  // 4 à direita, 2 à esquerda, 5 à direita: tantos riscos quantos passos
  [[4, 1], [2, -1], [5, 1]].forEach(([n, way], r) => {
    const y = 14 + r * 16;
    for (let i = 0; i < n; i++) rect(ctx, 34 + i * 9, y - 4, 2, 9, '#2a1420');
    const ax = way > 0 ? 88 : 12;
    rect(ctx, ax - 5, y, 11, 1, '#8a2434');
    for (let k = 0; k < 4; k++) {
      rect(ctx, ax + way * (5 - k), y - k, 1, 1, '#8a2434');
      rect(ctx, ax + way * (5 - k), y + k, 1, 1, '#8a2434');
    }
  });
};

export const seal: Setup = (st) => {
  st.plate('tablecloth', ART.tablecloth);
  const lamp = st.halo(214, 30, 330, '#ff9a40', 0.3);
  st.flicker(lamp, 0.2, 0.3, 210);
  const envelope = st.prop('seal-sheet', 156, 98, sheetArt, 134, 72).setAngle(-3);
  const spots = [[-34, 2], [0, 8], [34, 2]];
  const wax = spots.map(([dx, dy]) => st.prop('seal-wax', 20, 20, waxArt, 134 + dx, 66 + dy));
  const card = st.prop('seal-card', 104, 62, cardArt, 134, 72).setAngle(2).setAlpha(0);
  const flame = st.prop('flame', 9, 12, ART.flame, 134, 112, 0.5, 1).setVisible(false);
  const glowing = st.halo(134, 104, 210, '#ffb648', 0);
  const night = st.wash(0x05030a, 0);
  st.motes(10, 0xffc878, 0.4);
  const whole = (left: number) => {
    card.setAlpha(0);
    envelope.setAlpha(1);
    wax.forEach((w, i) => w.setAlpha(i < left ? 1 : 0));
  };
  return (act) => {
    st.move(night, { alpha: 0, duration: 300 });
    flame.setVisible(false);
    st.move(glowing, { alpha: 0, duration: 200 });
    if (act === 'whole') {
      whole(3);
      st.zoom(1.22, 8000, 134, 72);
      st.move(envelope, { y: { from: Y(40), to: Y(72) }, duration: 600, ease: 'Cubic.easeOut' });
      st.move(wax, { alpha: { from: 0, to: 1 }, duration: 300, delay: 500 });
    } else if (act === 'cut') {
      whole(2);
      st.zoom(1.3, 8000, 150, 72);
      const half = st.prop('seal-wax', 20, 20, waxArt, 168, 68);
      st.after(900, () => {
        audio.latch();
        st.play(half, { x: X(196), y: Y(128), angle: 70, duration: 620, ease: 'Quad.easeIn' });
      });
    } else if (act === 'open') {
      whole(0);
      audio.page();
      st.move(card, { alpha: 1, y: { from: Y(104), to: Y(66) }, duration: 1000, delay: 500, ease: 'Cubic.easeOut' });
      st.zoom(1.34, 9000, 134, 66);
    } else {
      // Queima de baixo para cima
      whole(0);
      envelope.setAlpha(0);
      card.setAlpha(1).setPosition(X(134), Y(66)).setAngle(0);
      st.zoom(1.24, 8000, 134, 76);
      const burn = { t: 62 };
      const ash = (): void => {
        card.setCrop(0, 0, 104, Math.max(0, burn.t));
        flame.setPosition(X(134 + Math.sin(burn.t / 4) * 34), Y(37 + burn.t));
        glowing.setPosition(flame.x, flame.y - 20);
      };
      st.after(1100, () => {
        audio.snuff();
        flame.setVisible(true).setScale(PIXEL * 1.9);
        st.move(glowing, { alpha: 0.55, duration: 300 });
        st.play(burn, { t: 0, duration: 4200, ease: 'Sine.easeIn', onUpdate: ash, onComplete: () => {
          card.setAlpha(0);
          flame.setVisible(false);
          st.move(glowing, { alpha: 0, duration: 500 });
          st.move(night, { alpha: 0.4, duration: 1200 });
        } } as object);
      });
    }
  };
};

// --- A estação ---

const platformArt = (ctx: Ctx): void => {
  rect(ctx, 0, 112, PW, 3, '#6a6480');
  dither(ctx, 0, 115, PW, BACK_H - 115, ['#3c364c', '#1c1828']);
  for (let x = from(34); x < PW + BLEED; x += 34) rect(ctx, x, 115, 1, 25, '#221d30');
};
const lampPost = (ctx: Ctx): void => {
  rect(ctx, 14, 10, 3, 84, '#120e1a');
  rect(ctx, 10, 92, 11, 4, '#120e1a');
  rect(ctx, 6, 6, 19, 3, '#120e1a');
  glow(ctx, 15, 15, 15, '#ffce80', 0.9);
  rect(ctx, 12, 10, 7, 8, '#ffe8b0');
};
const signArt = (ctx: Ctx): void => {
  rect(ctx, 8, 20, 3, 46, '#120e1a');
  rect(ctx, 63, 20, 3, 46, '#120e1a');
  rect(ctx, 0, 2, 74, 20, '#120e1a');
  rect(ctx, 2, 4, 70, 16, '#e8dcc0');
  rect(ctx, 3, 5, 68, 14, '#24304c');
};
const upRoad = (ctx: Ctx): void => {
  hill(ctx, PW, BACK_H, '#15122a', (x) => 104 - Math.max(0, x - 110) * 0.3 + Math.sin(x / 19) * 2);
  for (let i = 0; i < 90; i++) {
    const t = i / 90;
    rect(ctx, 20 + t * 180 - (1 - t) * 10, 138 - t * 58, 30 * (1 - t) + 4, 1, i % 6 ? '#3a3450' : '#4c4666');
  }
  for (const [x, h] of [[6, 66], [34, 40], [248, 54], [266, 70]]) pine(ctx, x, BACK_H, h, '#0a0716');
};

export const stop: Setup = (st) => {
  st.plate('cabin-sky', nightSky);
  st.plate('stop-ridge', (ctx) => hill(ctx, PW, BACK_H, '#1a1434', (x) => 82 - Math.exp(-(((x - 226) / 46) ** 2)) * 26 + Math.sin(x / 21) * 4));
  // Lá no alto, a casa, com uma janela acesa
  const far = st.prop('house-night', 126, 90, ART.houseNight, 226, 70, 0.5, 1).setScale(PIXEL * 0.36);
  const pane = st.box(226, 54, 1.4, 2, 0xffce70);
  const station = st.add(st.scene.add.container(0, 0));
  const into = <T extends Phaser.GameObjects.GameObject>(o: T): T => st.add(o, station);
  into(st.prop('stop-pines', PW + BLEED * 2, BACK_H, (ctx) => {
    for (let x = 0; x < PW + BLEED * 2; x += 30) pine(ctx, x + 10, 114, 24 + ((x * 7) % 22), '#0e0a1e');
  }, -BLEED, 0, 0, 0));
  const { root: train, panes } = convoy(st.scene, 'trem-noite', '#241a34', '#6a4a58', 0xffb95c);
  into(train).setPosition(X(-300), Y(64));
  into(st.plate('stop-platform', platformArt));
  into(st.prop('stop-lamp', 31, 96, lampPost, 84, 114, 0.5, 1));
  const sign = into(st.prop('stop-sign', 74, 66, signArt, 166, 114, 0.5, 1));
  const name = into(st.scene.add.text(X(166), Y(60), 'VELHART', { fontFamily: FONT.title, fontSize: '27px', color: '#f0e6cc', letterSpacing: 3 } as Phaser.Types.GameObjects.Text.TextStyle).setResolution(2).setOrigin(0.5));
  const glowing = into(st.halo(84, 36, 190, '#ffce80', 0.34));
  st.flicker(glowing, 0.26, 0.34, 260);
  const people = into(st.scene.add.container(0, 0));
  const road = st.plate('stop-road', upRoad).setVisible(false);
  const big = st.prop('house-night', 126, 90, ART.houseNight, 212, 82, 0.5, 1).setVisible(false);
  const eye = st.box(210, 45, 3, 4, 0xffce70).setVisible(false);
  const walker = st.add(st.scene.add.image(X(40), Y(132), charKey('player', 'right', 0)).setScale(3.4).setOrigin(0.5, 1).setVisible(false));
  st.rain({ x: 0, y: 0, w: PW, h: BACK_H }, 90, 0.36);
  const night = st.wash(0x05030a, 0);
  const halt = CARS * 75 * PIXEL;
  const clatter = (n: number, gap = 420) => {
    for (let i = 0; i < n; i++) st.after(200 + i * gap, () => audio.step('stone', 0.4, i % 2 ? 0.2 : -0.2));
  };
  const line_ = (who: string[], x0: number, gap: number) => {
    people.removeAll(true);
    who.forEach((id, i) => people.add(st.scene.add.image(X(x0 + i * gap), Y(132 - (i % 2) * 5), charKey(id, 'down', 0)).setScale(3.2).setOrigin(0.5, 1)));
  };
  const scene = (walking: boolean, velhart: boolean) => {
    station.setVisible(!walking);
    for (const part of [sign, name, far, pane]) part.setVisible(velhart && !walking);
    for (const part of [road, big, eye, walker]) part.setVisible(walking);
  };

  return (act, who) => {
    // Só a última parada tem placa: as outras não têm nome
    scene(act === 'walk', act !== 'leave');
    st.move(night, { alpha: 0, duration: 300 });
    people.removeAll(true);
    panes.forEach((p) => p.setFillStyle(0xffb95c));
    st.move(train, { x: X(134) - halt + 200, duration: 1 });
    if (act === 'leave') {
      // As costas de quem fica, e o trem que não espera
      line_(who, 134 - ((who.length - 1) * 30) / 2, 30);
      st.move(train, { x: '+=2600', duration: 5200, delay: 900, ease: 'Cubic.easeIn' });
      clatter(10);
      st.zoom(1.1, 7000, 134, 88);
    } else if (act === 'arrive') {
      st.move(train, { x: { from: X(134) - halt - 1700, to: X(134) - halt + 200 }, duration: 4200, ease: 'Cubic.easeOut' });
      clatter(8);
      st.after(900, () => audio.creak(true));
      st.after(4200, () => {
        audio.slam();
        st.shake(0.004, 220);
      });
      st.zoom(1.14, 8000, 160, 70);
    } else if (act === 'pass') {
      st.move(train, { x: { from: X(-300), to: X(300) + 400 }, duration: 3800 });
      clatter(9, 360);
      st.after(4200, () => st.move(night, { alpha: 0.5, duration: 2600 }));
      st.zoom(1.12, 9000, 166, 66);
    } else if (act === 'eight') {
      line_(who, 134 - ((who.length - 1) * 25) / 2, 25);
      people.list.forEach((p, i) => st.play(p, { alpha: { from: 0, to: 1 }, duration: 500, delay: 300 + i * 160 }));
      st.zoom(1.1, 9000, 134, 92);
    } else if (act === 'last') {
      panes.forEach((p, i) => p.setFillStyle(i === 17 ? 0xffe0a0 : 0x0c0818));
      st.move(train, { x: '+=2600', duration: 7600, delay: 600, ease: 'Sine.easeIn' });
      clatter(12, 460);
      st.zoom(1.14, 9000, 180, 66);
    } else {
      st.move(walker, { x: { from: X(36), to: X(150) }, y: { from: Y(134), to: Y(99) }, scale: { from: 3.6, to: 1.5 }, duration: 9000 });
      for (let i = 0; i < 14; i++) st.after(300 + i * 560, () => {
        walker.setTexture(charKey('player', 'right', (i % 2) + 1));
        audio.step('grass', 0.4, 0);
      });
      st.after(2600, () => st.thunder());
      st.zoom(1.22, 9500, 190, 62);
    }
  };
};
