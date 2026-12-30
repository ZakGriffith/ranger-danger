import { GROUND_ASPECT } from '../../../state/groundImpact';
import type Phaser from 'phaser';
import { desertHash as hash } from '../desertNoise';
import { STRIKES, type FrontierStrikeState } from '../../../state/FrontierStrikeState';
import { paintCountdownRing } from '../impactWarning';

type Graphics = Phaser.GameObjects.Graphics;
const TAU = Math.PI * 2;
const INK = 0x153759;

export function paintVent(c: CanvasRenderingContext2D, x: number, y: number, progress: number) {
  // Keep every branch fixed as the fracture spreads out from the vent.
  let seed = 0;
  const rand = () => hash(x, y, ++seed);
  c.save();
  c.scale(1, GROUND_ASPECT);
  c.rotate((rand() - .5) * 2.6);
  const gap = 2.7 + rand() * 1.7;

  const seam = new Path2D(), forks = new Path2D();
  for (const side of [-1, 1]) {
    const bend = (rand() < .5 ? -1 : 1) * (4 + rand() * 5);
    const a = 6 + rand() * 6, b = a + 3 + rand() * 6;
    const tip = 28 + rand() * 13, end = bend * (rand() * 2 - .5);
    seam.moveTo(0, -gap);
    seam.lineTo(side * a, bend - 2);
    seam.lineTo(side * b, bend * .25 - 1.5);
    seam.lineTo(side * (b + 6), end - 1);
    seam.lineTo(side * tip, end + bend * .65);
    seam.lineTo(side * (b + 5), end + .5);
    seam.lineTo(side * (b + 1), bend * .25 + 1);
    seam.lineTo(side * a, bend + 2.5);
    seam.lineTo(0, gap);
    seam.closePath();

    const fork = (u: number, v: number, reach: number) => {
      const elbow = u + rand() * 13 - 5;
      forks.moveTo(side * (u - 1.2), v);
      forks.lineTo(side * (elbow - .6), v + reach * .48);
      forks.lineTo(side * (elbow + 6), v + reach * .73);
      forks.lineTo(side * (elbow + rand() * 11), v + reach);
      forks.lineTo(side * (elbow + 7.5), v + reach * .7);
      forks.lineTo(side * (elbow + 1), v + reach * .46);
      forks.lineTo(side * (u + 1.2), v);
      forks.closePath();
    };
    fork(a, bend, Math.sign(bend) * (11 + rand() * 15));
    if (rand() < .55) fork(b, bend * .25, -Math.sign(bend) * (8 + rand() * 9));
  }

  c.lineJoin = 'round';
  const frost = c.createRadialGradient(0, 0, 4, 0, 0, 34);
  frost.addColorStop(0, '#e6ffff');
  frost.addColorStop(.48, '#c5f5ffd9');
  frost.addColorStop(1, '#93ddff00');
  c.strokeStyle = frost;
  c.lineWidth = 1.4; c.stroke(forks);
  c.fillStyle = '#2c5279cb'; c.fill(forks);
  c.lineWidth = 3; c.stroke(seam);
  c.fillStyle = '#24517c'; c.fill(seam);
  c.save(); c.clip(seam);
  c.translate(0, 1.6);
  c.fillStyle = '#102f55'; c.fill(seam);
  c.translate(0, 1.4);
  const glow = c.createRadialGradient(0, 0, 0, 0, 0, 17);
  glow.addColorStop(0, '#7dffff'); glow.addColorStop(1, '#25c2ee00');
  c.fillStyle = glow; c.fill(seam);
  c.restore();

  const reach = 58 * progress;
  const mask = c.createRadialGradient(0, 0, Math.max(0, reach - 9), 0, 0, reach + 1);
  mask.addColorStop(0, '#fff');
  mask.addColorStop(1, '#fff0');
  c.globalCompositeOperation = 'destination-in';
  c.fillStyle = mask;
  c.fillRect(-60, -60, 120, 120);
  c.restore();
}

export function createVentPainter(scene: Phaser.Scene) {
  const texture = scene.textures.createCanvas('ice-cavern-vent', 208, 144)!;
  const image = scene.add.image(0, 0, texture).setScale(.5).setDepth(3).setVisible(false);
  image.once('destroy', () => texture.destroy());
  const c = texture.context;
  c.translate(104, 72);
  c.scale(2, 2);
  return (strike: FrontierStrikeState) => {
    const { phase, progress, x, y } = strike;
    image.setVisible(phase !== 'rest');
    if (phase === 'rest') return;
    image.setPosition(x, y).setAlpha(phase === 'impact' ? 1 - progress : Math.min(1, progress * 4));
    if (phase === 'warning') {
      c.clearRect(-52, -36, 104, 72);
      paintVent(c, x, y, progress);
      texture.refresh();
    }
  };
}

function shard(g: Graphics, x: number, y: number, h: number, lean: number) {
  const w = h * .24, tip = x + lean * h;
  g.fillStyle(0x25558c).fillTriangle(x - w, y, x + w, y, tip, y - h);
  g.lineStyle(2, INK).strokeTriangle(x - w, y, x + w, y, tip, y - h);
  g.fillStyle(0x64d7fb).fillTriangle(x - w, y, x + w * .34, y - 1, tip, y - h);
  g.fillStyle(0xeeffff).fillTriangle(x - w, y, x - w * .4, y - h * .26, tip, y - h);
  g.fillStyle(0xddfaff).fillTriangle(x - w, y, x + w, y, x, y - 4);
}

function cracks(g: Graphics, r: number, progress: number) {
  for (let i = 0; i < 9; i++) {
    const a = i * TAU / 9 + .13 * Math.sin(i * 11);
    let x = 0, y = 0;
    const reach = Math.min(1, progress * 1.22 + .1) * r * (.86 + .14 * Math.sin(17 * i));
    for (let j = 1; j <= 4; j++) {
      const t = a + (j % 2 ? .12 : -.1);
      const u = Math.cos(t) * reach * j / 4, v = Math.sin(t) * reach * j / 4;
      g.lineStyle(4 - j * .64, INK).lineBetween(x, y, u, v);
      g.lineStyle(1.1, 0xbfffff).lineBetween(x, y - 1.3, u, v - 1.3);
      if (j === 3) g.lineStyle(1, INK).lineBetween(x, y, x + Math.cos(a + .8) * reach * .39, y + Math.sin(a + .8) * reach * .39);
      x = u; y = v;
    }
  }
}

function mist(g: Graphics, r: number, p: number, erupt: boolean) {
  for (let i = 0; i < 18; i++) {
    const t = erupt ? p : (p * 1.7 + i * .381) % 1;
    const a = i * 2.4, reach = erupt ? r * Math.sqrt(t) : 12 * t;
    const x = Math.cos(a) * reach, y = Math.sin(a) * reach * GROUND_ASPECT - t * (erupt ? 20 : 29);
    const size = (erupt ? 16 : 6 * p) * (.6 + .6 * t);
    g.fillStyle(i % 2 ? 0xf4ffff : 0xa6eafa, (1 - t) * (erupt ? .68 : .48 * p)).fillCircle(x, y, size);
    g.fillStyle(0xffffff, (1 - t) * (erupt ? 1 : p)).fillCircle(x + 3, y - size, 1.5);
  }
}

function openWater(g: Graphics, r: number, p: number) {
  const open = Math.min(1, .7 + p * 3, (1 - p) * 2.4);
  const points = Array.from({ length: 19 }, (_, i) => {
    const a = i * TAU / 19, d = r * (.9 + .1 * Math.cos(i * 23)) * open;
    return { x: d * Math.cos(a), y: d * Math.sin(a) };
  });
  g.fillStyle(0x155988).fillPoints(points, true);
  g.lineStyle(7 * open, 0xe9ffff).strokePoints(points, true);
  g.lineStyle(3 * open, INK).strokePoints(points, true);
  for (let i = 0; i < 8; i++) {
    const x = Math.sin(i * 18) * .53 * r * open, y = (i - 3.5) * r * .19 * open;
    const d = open * (5 + i % 3 * 2);
    g.fillStyle(0x9ceafb).fillTriangle(x - d, y, x + d, y - 3, x - 2, y + d * .6);
    g.lineStyle(1.3, 0xf1ffff, open).lineBetween(x - d, y, x + d, y - 3);
  }
}

export function paintFrost(g: Graphics, strike: FrontierStrikeState) {
  const { kind, progress: p, phase } = strike;
  const { radius: r } = STRIKES[kind];
  const erupt = phase === 'impact';
  if (kind === 'vent') mist(g, r, p, erupt);
  if (kind === 'fracture') {
    g.save().scaleCanvas(1, GROUND_ASPECT);
    if (erupt) openWater(g, r, p);
    else cracks(g, r, p);
    g.restore();
  }
  if (kind === 'spikes') {
    if (!erupt) {
      g.save().scaleCanvas(1, GROUND_ASPECT);
      cracks(g, r, p);
      g.restore();
      for (let i = 0; i < 6; i++) {
        const a = i * TAU / 6;
        shard(g, 28 * Math.cos(a), 16 * Math.sin(a), 4 + p * 8, Math.cos(a) * .3);
      }
    } else {
      const rise = Math.min(1, .35 + p * 6, (1 - p) * 2);
      for (let i = -2; i <= 2; i++) {
        shard(g, i * 13, 9 - Math.abs(i) * 3, (52 - 13 * Math.abs(i)) * rise, i * .19);
      }
    }
  }
}

export function paintFrostWave(g: Graphics, strike: FrontierStrikeState) {
  const { angle, length, progress: p } = strike;
  const { radius: r, color } = STRIKES.wave;
  const c = Math.cos(angle), s = Math.sin(angle);
  if (strike.phase === 'warning') {
    g.save().rotateCanvas(angle);
    g.lineStyle(r * 2, 0x0b2a56, .35).lineBetween(0, 0, length, 0);
    for (const side of [-r, r]) {
      g.lineStyle(5, INK, .95).lineBetween(0, side, length, side);
      g.lineStyle(2, color).lineBetween(0, side, length, side);
    }
    for (let d = 46; d < length; d += 44) {
      const u = d + p * 10;
      g.lineStyle(3, 0xf1ffff, .95).lineBetween(u - 8, -9, u, 0).lineBetween(u, 0, u - 8, 9);
    }
    g.restore();
    g.fillStyle(color, .18 + p * .23).fillEllipse(0, -13, 78, 52);
    g.lineStyle(2, color).strokeEllipse(0, 0, 2 * r, 2 * r * GROUND_ASPECT);
    paintCountdownRing(g, 0, 0, r, p);
    return;
  }
  const front = p * length;
  for (let i = -2; i <= 2; i++) {
    const offset = i * 13;
    const x = c * front - s * offset, y = s * front + c * offset;
    g.lineStyle(10, color, .35).lineBetween(x, y, x - c * 28, y - s * 28);
    shard(g, x, y + 6, 27 + Math.cos(i * 2 + front / 9) * 7, c * .27);
  }
}
