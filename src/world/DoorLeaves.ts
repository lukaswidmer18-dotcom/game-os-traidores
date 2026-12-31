import Phaser from 'phaser';
import { DOOR_SIZE, GATED_DOORS, getGatedDoorCenter, ROOMS } from '../data/world';
import type { Box } from './beam';
import { audio } from '../systems/AudioSystem';
import { RunState } from '../systems/RunState';

interface Leaf {
  rect: Phaser.GameObjects.Rectangle;
  axis: 'scaleX' | 'scaleY';
}

interface Door {
  x: number;
  y: number;
  leaves: Leaf[];
  open: boolean;
  /** Numa parede deitada: a porta liga o cômodo de cima ao de baixo. */
  flat: boolean;
}

/** Portas duplas que se abrem para quem passa. São só imagem: não bloqueiam ninguém. */
export class DoorLeaves {
  private readonly doors: Door[] = [];
  private readonly gates: Array<{ id: string; x: number; y: number; flat: boolean }> = [];

  constructor(private readonly scene: Phaser.Scene, private readonly run: RunState) {
    const seen = new Set<string>();
    const gated = GATED_DOORS.filter((d) => !run.openedDoors.has(d.id)).map((d) => ({ ...getGatedDoorCenter(d), id: d.id }));
    for (const room of ROOMS) {
      for (const way of room.doorways) {
        const horizontal = way.side === 'top' || way.side === 'bottom';
        const x = horizontal ? room.x + way.offset : way.side === 'left' ? room.x : room.x + room.w;
        const y = horizontal ? (way.side === 'top' ? room.y : room.y + room.h) : room.y + way.offset;
        const key = `${x},${y}`;
        if (seen.has(key)) continue;
        const gate = gated.find((g) => Math.abs(g.x - x) < 2 && Math.abs(g.y - y) < 2);
        if (gate) {
          seen.add(key);
          this.gates.push({ id: gate.id, x, y, flat: horizontal });
          continue;
        }
        seen.add(key);
        const half = DOOR_SIZE / 2;
        const leaves = [-1, 1].map((side): Leaf => {
          const rect = scene.add
            .rectangle(horizontal ? x + side * half : x, horizontal ? y : y + side * half, horizontal ? half : 7, horizontal ? 7 : half, 0x8a5530)
            .setOrigin(horizontal ? (side < 0 ? 0 : 1) : 0.5, horizontal ? 0.5 : side < 0 ? 0 : 1)
            .setStrokeStyle(1, 0x3a2016)
            .setDepth(-3);
          return { rect, axis: horizontal ? 'scaleX' : 'scaleY' };
        });
        this.doors.push({ x, y, leaves, open: false, flat: horizontal });
      }
    }
  }

  /** Portas fechadas seguram a luz. As trancadas, também. */
  shut(): Box[] {
    const half = DOOR_SIZE / 2;
    return [...this.doors.filter((d) => !d.open), ...this.gates.filter((g) => !this.run.openedDoors.has(g.id))]
      .map((d) => (d.flat ? { x: d.x - half, y: d.y - 4, w: DOOR_SIZE, h: 8 } : { x: d.x - 4, y: d.y - half, w: 8, h: DOOR_SIZE }));
  }

  update(player: { x: number; y: number }, others: Array<{ x: number; y: number }>): void {
    const near = (p: { x: number; y: number }, d: Door, r: number) => Math.abs(p.x - d.x) < r && Math.abs(p.y + 8 - d.y) < r;
    for (const door of this.doors) {
      const byPlayer = near(player, door, 38);
      const open = byPlayer || others.some((o) => near(o, door, 32));
      if (open === door.open) continue;
      door.open = open;
      if (byPlayer) audio.latch();
      else if (open) {
        const distance = Math.hypot(door.x - player.x, door.y - player.y);
        if (distance < 220) audio.latch((door.x - player.x) / 200);
      }
      for (const { rect, axis } of door.leaves) {
        this.scene.tweens.killTweensOf(rect);
        this.scene.tweens.add({ targets: rect, [axis]: open ? 0.2 : 1, duration: open ? 190 : 420, ease: open ? 'Back.easeOut' : 'Sine.easeInOut' });
      }
    }
  }
}
