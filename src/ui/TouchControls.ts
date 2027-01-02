import { pin, sideMargin } from '../design/screen';
import Phaser from 'phaser';
import { UI, VIEW } from '../design/constants';
import { button } from './kit';
import { remoteStick } from '../remote/stick';

/** Direcional virtual e botão de ação, só em telas de toque. */
export class TouchControls {
  private readonly finger = { x: 0, y: 0 };
  readonly enabled: boolean;
  private pointerId = -1;

  /** O dedo na tela ou, sem ele, o celular usado como controle. */
  get stick(): { x: number; y: number } {
    return this.pointerId >= 0 ? this.finger : remoteStick;
  }

  constructor(scene: Phaser.Scene, onAction: () => void, onLamp?: () => void) {
    this.enabled = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    if (!this.enabled) return;

    const base = scene.add.circle(0, 0, 46, UI.panel, 0.5).setStrokeStyle(2, UI.brass, 0.7).setDepth(8).setVisible(false);
    const knob = scene.add.circle(0, 0, 20, UI.brass, 0.75).setDepth(8).setVisible(false);
    const act = button(scene, VIEW.w - 64, VIEW.h - 166, 88, 64, 'Agir', onAction, { size: 20, tone: 'gold' }).root.setDepth(8);
    pin(scene, 1, act);
    if (onLamp) pin(scene, 1, button(scene, VIEW.w - 64, VIEW.h - 220, 88, 34, 'Luz', onLamp, { size: 15 }).root.setDepth(8));

    const local = (p: Phaser.Input.Pointer) => ({ x: p.x / VIEW.scale - sideMargin(), y: p.y / VIEW.scale });
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const at = local(p);
      if (this.pointerId >= 0 || at.x > VIEW.w * 0.5 || at.y < 60) return;
      this.pointerId = p.id;
      base.setPosition(at.x, at.y).setVisible(true);
      knob.setPosition(at.x, at.y).setVisible(true);
    });
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.id !== this.pointerId) return;
      const at = local(p);
      const v = new Phaser.Math.Vector2(at.x - base.x, at.y - base.y).limit(40);
      knob.setPosition(base.x + v.x, base.y + v.y);
      this.finger.x = v.length() < 8 ? 0 : v.x / 40;
      this.finger.y = v.length() < 8 ? 0 : v.y / 40;
    });
    const release = (p: Phaser.Input.Pointer) => {
      if (p.id !== this.pointerId) return;
      this.pointerId = -1;
      this.finger.x = this.finger.y = 0;
      base.setVisible(false);
      knob.setVisible(false);
    };
    scene.input.on('pointerup', release);
    scene.input.on('pointerupoutside', release);
  }
}
