import { GROUND_ASPECT } from '../../state/groundImpact';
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

// Keep the damage boundary stationary. Only the ivory stroke measures time.
export function paintCountdownRing(g: Phaser.GameObjects.Graphics, x: number, y: number, radius: number, progress: number, aspect = GROUND_ASPECT) {
  const diameter = 2 * (radius - 3) * (1 - progress);
  if (diameter < 2) return;
  g.lineStyle(4.5, INK, .8).strokeEllipse(x, y, diameter, diameter * aspect);
  g.lineStyle(2.5, 0xfff5da).strokeEllipse(x, y, diameter, diameter * aspect);
}

export function paintAreaCue(g: Phaser.GameObjects.Graphics, x: number, y: number, radius: number, progress: number, color = RED) {
  const w = radius * 2, h = w * GROUND_ASPECT;
  g.fillStyle(color, .13).fillEllipse(x, y, w, h);
  g.lineStyle(4, INK, .9).strokeEllipse(x, y, w, h);
  g.lineStyle(2, color).strokeEllipse(x, y, w, h);
  paintCountdownRing(g, x, y, radius, progress);
}

export function paintLandingCue(g: Phaser.GameObjects.Graphics, radius: number, aspect: number, progress: number) {
  const width = 2 * radius, height = width * aspect;
  g.clear().fillStyle(RED, .09 + .13 * progress).fillEllipse(0, 0, width, height);
  g.lineStyle(4, INK, .9).strokeEllipse(0, 0, width, height);
  g.lineStyle(2, RED).strokeEllipse(0, 0, width, height);
  paintCountdownRing(g, 0, 0, radius, progress, aspect);
  for (let i = 0; i < 4; i++) {
    const edge = (i % 2 ? height : width) / 2 + 2;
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
