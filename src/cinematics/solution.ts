import Phaser from 'phaser';
import { onTrain } from '../data/venue';
import { ROOMS, WORLD_HEIGHT, WORLD_WIDTH, GATED_DOORS } from '../data/world';
import { UI, VIEW, WIDE } from '../design/constants';
import { audio } from '../systems/AudioSystem';
import type { RunState } from '../systems/RunState';
import { Beat, FaceBeat, NightBeat, solve } from '../systems/Solution';
import { drawPaper, drawPlan } from '../ui/floorPlan';
import { heading, label } from '../ui/kit';
import { LivePortrait } from '../ui/LivePortrait';
import { after, halo, Shot, titleCard } from './shots';

/** A folha com a planta: cabe na tela em qualquer lugar. O trem é uma fita, e fica no meio. */
const sheet = () => {
  const scale = onTrain() ? 0.2 : 0.372;
  return { scale, x: (VIEW.w - WORLD_WIDTH * scale) / 2, y: onTrain() ? 226 : 53, w: WORLD_WIDTH * scale, h: WORLD_HEIGHT * scale };
};
/** No trem os rostos não cabem no vagão: empilham-se em cima, e o culpado anda embaixo. */
const LIFT = 50;
const DROP = 62;
const RED = 0xb8261f;

const middle = (roomId: string) => {
  const PLAN = sheet();
  const SCALE = PLAN.scale;
  const room = ROOMS.find((r) => r.id === roomId)!;
  return { x: PLAN.x + (room.x + room.w / 2) * SCALE, y: PLAN.y + (room.y + room.h / 2) * SCALE, w: room.w * SCALE, h: room.h * SCALE, left: PLAN.x + room.x * SCALE, top: PLAN.y + room.y * SCALE };
};

/** A planta inteira, com a cena do crime em vermelho. */
function plan(scene: Phaser.Scene, crimeRoom: string): void {
  scene.add.rectangle(WIDE.x, 0, WIDE.w, VIEW.h, 0x0c0810).setOrigin(0);
  const PLAN = sheet();
  const SCALE = PLAN.scale;
  const key = `solution-${crimeRoom}`;
  if (!scene.textures.exists(key)) {
    const k = SCALE * 2;
    const texture = scene.textures.createCanvas(key, Math.ceil(WORLD_WIDTH * k), Math.ceil(WORLD_HEIGHT * k))!;
    const ctx = texture.context;
    drawPaper(ctx, texture.width, texture.height);
    ctx.save();
    ctx.scale(k, k);
    drawPlan(ctx, { visited: new Set(ROOMS.map((r) => r.id)), opened: new Set(GATED_DOORS.map((d) => d.id)), crimeRoom, graves: 0 });
    ctx.restore();
    texture.refresh();
  }
  scene.add.image(PLAN.x, PLAN.y, key).setOrigin(0).setDisplaySize(PLAN.w, PLAN.h);
  scene.add.rectangle(PLAN.x, PLAN.y, PLAN.w, PLAN.h, 0x2a1810, 0.22).setOrigin(0);
}

function words(scene: Phaser.Scene, text: string, delay: number): void {
  const line = label(scene, VIEW.w / 2, VIEW.h - 58, text, { size: 16, color: '#efe0c0', wrap: 740, align: 'center', lineSpacing: 1, stroke: '#0c0810', strokeThickness: 5 }).setOrigin(0.5, 1).setAlpha(0).setDepth(20);
  scene.tweens.add({ targets: line, alpha: 1, duration: 500, delay });
}

function face(scene: Phaser.Scene, id: string, x: number, y: number, size = 1.15): LivePortrait {
  const portrait = new LivePortrait(scene, x, y, id, size);
  return portrait.setDepth(6);
}

/** Cada um no seu cômodo; o culpado sai de onde jurou ter ficado e vai até a cena. */
function night(beat: NightBeat): Shot {
  return {
    caption: beat.caption, duration: 9200,
    build(scene) {
      plan(scene, beat.crimeRoom);
      const seats = new Map<string, number>();
      const others = beat.people.filter((p) => p.id !== beat.culpritId);
      for (const { id, room } of others) {
        const at = middle(room);
        const together = others.filter((p) => p.room === room).length;
        const seat = seats.get(room) ?? 0;
        seats.set(room, seat + 1);
        const portrait = (onTrain() ? face(scene, id, at.x, at.y - LIFT - seat * 37) : face(scene, id, at.x + (seat - (together - 1) / 2) * Math.min(29, (at.w - 14) / together), at.y - 8)).setAlpha(0);
        scene.tweens.add({ targets: portrait, alpha: 1, delay: 350 + seat * 90, duration: 360 });
        if (id === beat.victimId) after(scene, 5200, () => {
          portrait.setTint(0x7c86a8).setMood('sad');
          audio.heartbeat();
        });
      }
      const goal = middle(beat.crimeRoom);
      const start = beat.said ? middle(beat.said) : goal;
      const low = onTrain() ? DROP : 22;
      const end = { x: goal.x + (beat.victimId && !onTrain() ? 30 : 0), y: onTrain() ? goal.y + low : goal.y };
      const ghost = scene.add.container(start.x, start.y + low).setDepth(7).setAlpha(0);
      if (beat.said && beat.said !== beat.crimeRoom) {
        const absent = new LivePortrait(scene, 0, 0, beat.culpritId, 1.15).setAlpha(0.4);
        ghost.add([absent, label(scene, 0, 20, '"eu estava aqui"', { size: 12, color: '#fff2d2', stroke: '#1a0e0c', strokeThickness: 4 }).setOrigin(0.5, 0)]);
        scene.tweens.add({ targets: ghost, alpha: 1, delay: 1300, duration: 400 });
      }
      const culprit = face(scene, beat.culpritId, start.x, start.y + low, 1.45).setDepth(9).setAlpha(0).setMood('nervous');
      const frame = scene.add.rectangle(start.x, start.y + low, 38, 47).setStrokeStyle(2.5, RED).setDepth(8.9).setAlpha(0);
      scene.tweens.add({ targets: [culprit, frame], alpha: 1, delay: 2500, duration: 300 });
      // O caminho se desenha com os passos
      const path = scene.add.graphics().setDepth(8);
      const curve = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(start.x, start.y + low),
        new Phaser.Math.Vector2((start.x + end.x) / 2 + (end.y - start.y) * 0.18, (start.y + end.y) / 2 - (end.x - start.x) * 0.18), new Phaser.Math.Vector2(end.x, end.y));
      let last = -1;
      scene.tweens.addCounter({
        from: 0, to: 1, delay: 2900, duration: 2100, ease: 'Sine.easeInOut',
        onUpdate: (tween) => {
          const t = tween.getValue() ?? 0;
          const p = curve.getPoint(t);
          culprit.setPosition(p.x, p.y);
          frame.setPosition(p.x, p.y);
          const step = Math.floor(t * 34);
          if (step > last) {
            last = step;
            path.fillStyle(RED, 0.95).fillCircle(p.x, p.y, 2.6);
            if (step % 4 === 0) audio.step('wood', 0.4, (p.x - VIEW.w / 2) / 400);
          }
        },
      });
      const alarm = scene.add.rectangle(goal.left, goal.top, goal.w, goal.h, RED, 0).setOrigin(0).setDepth(5);
      scene.tweens.add({ targets: alarm, fillAlpha: 0.42, delay: 4900, duration: 420, yoyo: true, repeat: 2 });
      after(scene, 4900, () => {
        audio.slam();
        culprit.setMood('angry');
        scene.cameras.main.shake(160, 0.004);
      });
      words(scene, beat.detail, 5400);
    },
  };
}

/** Rostos à frente, e o cômodo aceso ao fundo quando há um. */
function faces(beat: FaceBeat): Shot {
  return {
    // Sem planta, o título já está no quadro
    caption: beat.room ? beat.caption : '', duration: 7800,
    build(scene) {
      if (beat.room) {
        plan(scene, beat.room);
        const at = middle(beat.room);
        const ring = scene.add.circle(at.x, at.y, 74).setStrokeStyle(3, RED).setDepth(6).setScale(2.4).setAlpha(0);
        scene.tweens.add({ targets: ring, scale: 1, alpha: 1, delay: 500, duration: 700, ease: 'Cubic.easeOut' });
        after(scene, 1200, () => audio.chime());
        beat.faces.forEach((id, i) => {
          // O rosto fica do lado oposto ao cômodo, para não cobri-lo
      const PLAN = sheet();
          const x = at.x < VIEW.w / 2 ? PLAN.x + PLAN.w - 62 - i * 104 : PLAN.x + 62 + i * 104;
          scene.add.rectangle(x, 126, 88, 108, 0x0f0914).setStrokeStyle(2, UI.brass).setDepth(6);
          face(scene, id, x, 126, 3.4).setMood('angry');
        });
      } else {
        scene.add.rectangle(WIDE.x, 0, WIDE.w, VIEW.h, 0x0c0810).setOrigin(0);
        const glow = halo(scene, VIEW.w / 2, 236, 330, beat.kind === 'plan' ? '#8a2428' : '#8a5a2a', 0.5);
        scene.tweens.add({ targets: glow, alpha: 0.3, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        heading(scene, VIEW.w / 2, 74, beat.caption, 34, beat.kind === 'plan' ? '#e8a08c' : UI.gold).setOrigin(0.5, 0);
        const inPlan = beat.kind === 'plan';
        beat.faces.forEach((id, i) => {
          const x = VIEW.w / 2 + (i - (beat.faces.length - 1) / 2) * 170;
          const target = inPlan && beat.faces.length > 2 && i === beat.faces.length - 1;
          const box = scene.add.rectangle(x, 236, 124, 152, 0x0f0914).setStrokeStyle(2, target ? 0xd8c07a : RED);
          const portrait = new LivePortrait(scene, x, 236, id, 4.8).setMood(target ? 'sad' : beat.kind === 'proof' ? 'nervous' : 'smile');
          for (const part of [box, portrait]) {
            part.setAlpha(0);
            scene.tweens.add({ targets: part, alpha: 1, y: { from: 250, to: 236 }, delay: 300 + i * 380, duration: 460, ease: 'Cubic.easeOut' });
          }
        });
        after(scene, 300, () => audio.stinger(beat.kind === 'plan' ? 'discovery' : 'victory'));
      }
      words(scene, beat.detail, 1300);
    },
  };
}

const shot = (beat: Beat): Shot => (beat.kind === 'night' ? night(beat) : faces(beat));

/** O caso contado de cima. Vazio quando quem agiu foi o jogador. */
export function solutionFilm(run: RunState, won: boolean): Shot[] {
  const beats = solve(run, won);
  return beats.length === 0 ? [] : [titleCard('', 'O que a casa viu', won ? 'Agora que acabou, ela pode contar.' : 'Tarde demais, ela conta.'), ...beats.map(shot)];
}
