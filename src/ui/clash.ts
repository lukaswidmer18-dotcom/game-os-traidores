import Phaser from 'phaser';
import { inRoom } from '../data/rooms';
import { nameOf } from '../data/npcs';
import { UI, VIEW, WIDE } from '../design/constants';
import { Conflict } from '../systems/CaseFile';
import { heading, label } from './kit';
import { LivePortrait } from './LivePortrait';

/**
 * Tela partida quando duas versões colidem. Os dois rostos usam o mesmo humor
 * de propósito: a cena diz QUE há mentira, nunca de quem.
 */
export function showClash(scene: Phaser.Scene, conflict: Conflict, claimUI: (objs: Phaser.GameObjects.GameObject[]) => void = () => {}): void {
  const mine = conflict.b === 'player';
  const own = conflict.a === conflict.b;
  const other = mine ? conflict.a : conflict.b;
  const { w, h } = VIEW;
  const top = 120;
  const bottom = 400;
  const cx = w / 2;
  const half = (points: number[][], color: number) => {
    const g = scene.add.graphics();
    g.fillStyle(color, 1).fillPoints(points.map(([x, y]) => new Phaser.Math.Vector2(x, y)), true);
    g.fillStyle(0xffffff, 0.05);
    for (let i = 0; i < 9; i++) g.fillRect(points[0][0] < cx ? WIDE.x : cx + 40, top + 8 + i * 31, WIDE.w / 2 - 40, 9);
    return g;
  };
  const face = (id: string, x: number, flip: boolean) => new LivePortrait(scene, x, top + 146, id, 8).setMood('angry').setFlipX(flip);
  const name = (id: string, x: number) => heading(scene, x, top + 12, nameOf(id), 30, UI.text).setOrigin(x < cx ? 0 : 1, 0);

  const left = scene.add.container(-WIDE.w, 0, [
    half([[WIDE.x, top], [cx + 34, top], [cx - 34, bottom], [WIDE.x, bottom]], 0x7a2028), face(conflict.a, 190, false), name(conflict.a, 24),
  ]);
  const right = scene.add.container(WIDE.w, 0, [
    half([[cx + 34, top], [WIDE.x + WIDE.w, top], [WIDE.x + WIDE.w, bottom], [cx - 34, bottom]], 0x26345e), face(other, w - 190, true), name(other, w - 24),
  ]);
  const shade = scene.add.rectangle(WIDE.x, 0, WIDE.w, h, 0x05020a, 0).setOrigin(0);
  const crack = scene.add.graphics().setAlpha(0);
  crack.lineStyle(7, 0xffe7ac, 1).beginPath().moveTo(cx + 36, top - 8);
  for (let i = 1; i <= 8; i++) crack.lineTo(cx + 36 - i * 9 + (i % 2 ? 15 : -11), top - 8 + i * 37);
  crack.strokePath();
  const title = heading(scene, cx, 346, 'Contradição', 74).setOrigin(0.5).setAlpha(0).setScale(2.4).setStroke('#1a0810', 14);
  const detail = label(scene, cx, bottom + 14, mine ? conflict.chalk ? `O giz levou até outro lugar: ${inRoom(conflict.room)}.` : `Você viu essa pessoa ${inRoom(conflict.room)}.` : own ? `Agora foi ${inRoom(conflict.room)}. Antes não era.` : conflict.line ? `Ninguém passou ${inRoom(conflict.room).replace(/^n/, 'pel')} naquela noite.` : `As duas versões não cabem ${inRoom(conflict.room)}.`, { size: 20, fontStyle: 'bold', stroke: '#0a0510', strokeThickness: 5 })
    .setOrigin(0.5, 0).setAlpha(0);
  const root = scene.add.container(0, 0, [shade, left, right, crack, title, detail]).setDepth(60);
  claimUI([root]);

  scene.tweens.add({ targets: shade, fillAlpha: 0.72, duration: 160 });
  scene.tweens.add({ targets: [left, right], x: 0, duration: 260, ease: 'Expo.easeOut' });
  scene.tweens.add({ targets: crack, alpha: 1, delay: 240, duration: 50 });
  scene.tweens.add({ targets: title, alpha: 1, scale: 1, delay: 260, duration: 200, ease: 'Cubic.easeIn' });
  scene.tweens.add({ targets: detail, alpha: 1, delay: 560, duration: 200 });
  scene.time.delayedCall(460, () => scene.cameras.getCamera('ui')?.shake(180, 0.006) ?? scene.cameras.main.shake(180, 0.006));
  scene.time.delayedCall(1850, () => {
    scene.tweens.add({ targets: left, x: -WIDE.w, duration: 240, ease: 'Cubic.easeIn' });
    scene.tweens.add({ targets: right, x: WIDE.w, duration: 240, ease: 'Cubic.easeIn' });
    scene.tweens.add({ targets: [shade, crack, title, detail], alpha: 0, duration: 220, onComplete: () => scene.time.delayedCall(60, () => root.destroy(true)) });
  });
}
