import type Phaser from 'phaser';

const INK = 0x32191c;
const RED = 0xf44329;
const LIGHT = 0xffedb4;

// Targets can be towers or walls. Keep the fine markings readable over their roofs.
export function createTargetCue(scene: Phaser.Scene, name: string, x = 0, y = 0) {
  return scene.add.graphics().setName(name).setPosition(x, y).setDepth(1500);
}

function crosshair(g: Phaser.GameObjects.Graphics, x: number, y: number) {
  g.lineStyle(4, INK, .95).lineBetween(x - 6, y, x + 6, y).lineBetween(x, y - 6, x, y + 6);
  g.lineStyle(2, LIGHT).lineBetween(x - 6, y, x + 6, y).lineBetween(x, y - 6, x, y + 6);
}

export function paintLandingCue(g: Phaser.GameObjects.Graphics, radius: number, aspect: number, progress: number) {
  const width = 2 * radius, height = width * aspect;
  g.clear().fillStyle(RED, .09 + .13 * progress).fillEllipse(0, 0, width, height);
  g.lineStyle(4, INK, .9).strokeEllipse(0, 0, width, height);
  g.lineStyle(2, RED).strokeEllipse(0, 0, width, height);
  // Only the pointers close in. The ring always marks the full player damage boundary.
  const gap = 7 * (1 - progress);
  for (let i = 0; i < 4; i++) {
    const edge = (i % 2 ? height : width) / 2 + gap;
    g.save().rotateCanvas(i * Math.PI / 2);
    g.fillStyle(INK).fillTriangle(edge - 3, 0, edge + 7, -6, edge + 7, 6);
    g.fillStyle(LIGHT).fillTriangle(edge, 0, edge + 5, -3, edge + 5, 3);
    g.restore();
  }
  crosshair(g, 0, 0);
}

// Queen orbs keep travelling through walls. Mark the next half-second of flight.
export function paintOrbGuide(g: Phaser.GameObjects.Graphics, orb: Phaser.Physics.Arcade.Sprite, remainingMs: number) {
  const { x: vx, y: vy } = (orb.body as Phaser.Physics.Arcade.Body).velocity;
  const seconds = Math.min(500, remainingMs) / 1000;
  const dx = vx * seconds, dy = vy * seconds;
  if (Math.hypot(dx, dy) < 16) return;
  for (let i = 1; i < 5; i++) {
    const x = orb.x + dx * i / 5, y = orb.y + dy * i / 5;
    g.fillStyle(INK, .9).fillCircle(x, y, 2.4);
    g.fillStyle(RED).fillCircle(x, y, 1.5);
  }
  crosshair(g, orb.x + dx, orb.y + dy);
}
