import type Phaser from 'phaser';
import { add } from './canvas';

type Kind = 'laser' | 'lightning';
type Ctx = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
const ink = '#2a2231';

function paint(c: Ctx, d: string, fill: Paint, width = 1.3) {
  const p = new Path2D(d);
  c.fillStyle = fill;
  c.fill(p);
  if (width) { c.strokeStyle = ink; c.lineWidth = width; c.stroke(p); }
}

function wash(c: Ctx, r: number, ...colors: string[]) {
  const g = c.createLinearGradient(-r, 0, r, 0);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

function stoneBase(c: Ctx, kind: Kind, tier: number) {
  const laser = kind === 'laser';
  const stone = wash(c, 24, '#8a8179', '#e7d3ac', '#a3948b', '#70596a', '#443849');
  const trim = wash(c, 22, '#884826', '#ffde80', '#c8863c', '#72402a');
  const color = laser ? '#c84935' : '#2289ac';
  c.fillStyle = '#17142670';
  c.beginPath(); c.ellipse(2, 17, 29, 10, 0, 0, Math.PI * 2); c.fill();
  paint(c, 'M-26 8L-15 1H15L26 8V18L12 25H-12L-26 18Z', stone, 2);
  paint(c, 'M-25 15L-12 21H12L25 15V18L12 24H-12L-25 18Z', '#3e314a88', 0);
  paint(c, 'M-18 19L-16 18L-16 21Z M-6 20L-5 25L-4 20Z M8 21V25L9 21Z M20 17L21 21L22 16Z', '#3f3344', 0);
  paint(c, 'M-22 6L-17 -9H17L22 6V14L10 20H-10L-22 14Z', stone, 2);
  paint(c, 'M-22 7L-10 12H10L22 7V14L10 20H-10L-22 14Z', '#241d324a', 0);
  paint(c, 'M-17 -9L-20 5L-9 10H9L20 5L17 -9Z', stone);
  paint(c, 'M-8 -7L-10 10V19L0 23L10 19V10L8 -7Z', '#413046');
  paint(c, 'M-6 -6L-7 16L0 20L7 16L6 -6Z', color);
  paint(c, laser ? 'M0 2L4 10L0 16L-4 10Z' : 'M1 3L-4 11H0L-2 17L5 8H1Z', '#ffdf89', 0);
  for (const side of [-1, 1]) {
    c.save(); c.scale(side, 1);
    paint(c, 'M12 0L19 -3L24 6V15L17 19L12 16Z', stone);
    paint(c, 'M12 0L17 4V19L12 16Z', '#42374e66', 0);
    paint(c, 'M16 4L19 3L21 10L19 13L16 11Z', tier ? trim : '#756468', .8);
    paint(c, 'M13 2L16 5L16 10L15 5Z M19 1L23 6L20 4Z', '#fff0b9', 0);
    if (tier > 0) paint(c, 'M19 15L24 13L26 16L18 20L13 18L13 15Z', trim);
    c.restore();
  }
  paint(c, 'M-24 -9L-14 -17H14L24 -9V-2L11 5H-11L-24 -2Z', tier ? trim : stone, 2);
  paint(c, 'M-24 -9L-13 -17H13L24 -9L11 -2H-11Z', '#533d48');
  paint(c, 'M-17 -9L-10 -14H10L17 -9L9 -4H-9Z', laser ? '#902e28' : '#1f4b6a');
  paint(c, 'M-23 -8L-10 -1H10L22 -7L11 .3H-11Z', '#fff1ba', 0);
  for (const x of [-16, -8, 0, 8, 16]) {
    const y = Math.abs(x) === 16 ? -1.2 : 1.6;
    c.fillStyle = '#533c39'; c.beginPath(); c.arc(x, y, 1.3, 0, 7); c.fill();
    c.fillStyle = tier ? '#ffefb4' : '#dac89c'; c.beginPath(); c.arc(x - .3, y - .4, .7, 0, 7); c.fill();
  }
  if (tier === 2) paint(c, 'M-12 0L0 3L12 0L7 6L0 8L-7 6Z', trim);
}

function crown(c: Ctx, kind: Kind, tier: number) {
  const laser = kind === 'laser';
  const trim = wash(c, 22, '#914b30', '#ffe895', '#bf712a', '#ffca63', '#855031');
  const light = laser ? '#ff7145' : '#57e4ff';
  for (const side of [-1, 1]) {
    c.save(); c.scale(side, 1);
    if (laser) {
      paint(c, 'M9 -8L14 -21L12 -30L21 -24L22 -12L17 -4L10 -2Z', trim, 1.8);
      paint(c, 'M14 -6L18 -15L17 -23L20 -20L20 -12Z', '#603042', 0);
    } else {
      paint(c, 'M12 -5L16 -16L14 -25H21L23 -12L20 -6Z', '#4a536b', 1.8);
      for (let j = 0; j < 3; j++) {
        c.save(); c.translate(17 + j * .7, -21 + j * 4);
        paint(c, 'M-6 -1Q0 -4 6 -1V1Q0 4 -6 1Z', trim, 1);
        c.restore();
      }
      c.fillStyle = light; c.strokeStyle = ink; c.lineWidth = 1.5;
      c.beginPath(); c.arc(17, -26, 4, 0, 2 * Math.PI); c.fill(); c.stroke();
      paint(c, 'M16 -27L9 -21L12 -21L6 -15L15 -22L12 -22Z', '#abfcff', 0);
    }
    if (tier > 0) paint(c, 'M18 -5L23 -19L27 -23L25 -9Z', trim);
    if (tier === 2) paint(c, 'M14 -27L21 -37L20 -28L25 -30L20 -22Z', light);
    c.restore();
  }
  paint(c, 'M-12 -8L-9 -14H9L12 -8L6 -4H-6Z', trim);
}

function gem(c: Ctx, kind: Kind, tier: number) {
  const laser = kind === 'laser';
  const color = laser ? '#ef3731' : '#209eef';
  const light = laser ? '#ff9b52' : '#7bf7ff';
  const dark = laser ? '#84152f' : '#34347d';
  c.save(); c.scale(1 + tier * .1, 1 + tier * .1);
  const halo = c.createRadialGradient(0, 0, 4, 0, 0, 19);
  halo.addColorStop(0, color + 'bb'); halo.addColorStop(1, color + '00');
  c.fillStyle = halo; c.fillRect(-19, -19, 38, 38);
  if (laser) {
    paint(c, 'M0 -16L10 -4L7 6L0 14L-8 6L-10 -4Z', dark, 1.8);
    paint(c, 'M0 -15L9 -4L0 12L-9 -4Z', color, 0);
    paint(c, 'M0 -15L-9 -4L-4 -2L0 11L3 -3Z', light, 0);
    paint(c, 'M0 -15L9 -4L3 -3Z', '#ff7770', 0);
    paint(c, 'M0 -12L-4 -3L0 5L1 -3Z', '#fff7ce', 0);
  } else {
    paint(c, 'M0 -12L9 -7L11 3L5 11H-5L-11 3L-9 -7Z', dark, 1.7);
    paint(c, 'M0 -11L9 -6L7 4L-3 9L-10 1L-8 -6Z', color, 0);
    paint(c, 'M0 -11L7 -6L-2 -3L-8 4L-8 -6Z', light, 0);
    paint(c, 'M8 -5L10 3L4 9L6 2Z', '#73c4f1', 0);
    paint(c, 'M3 -10L-6 2H-1L-3 10L6 -2H1Z', '#faffef', 0);
  }
  c.restore();
}

export function drawCrystalTower(c: Ctx, kind: Kind, tier: number, part: 'base' | 'gem' | 'full') {
  c.lineJoin = 'round';
  if (part !== 'gem') { stoneBase(c, kind, tier); crown(c, kind, tier); }
  if (part !== 'base') {
    c.save();
    if (part === 'full') c.translate(0, -24);
    gem(c, kind, tier);
    c.restore();
  }
}

// The pixel-art camera floors world positions before applying zoom. Draw the
// fractional part of a one-pixel move into the frames so the rest of the map stays crisp.
const HOVER_STEPS = 16;

function laserGemFrames(scene: Phaser.Scene, tier: number, key: string) {
  const size = 96;
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const texture = scene.textures.createCanvas(key, size * HOVER_STEPS, size)!;
  const c = texture.context;
  for (let i = 0; i < HOVER_STEPS; i++) {
    c.setTransform(2, 0, 0, 2, size * (i + .5), size / 2 + 2 * i / HOVER_STEPS);
    drawCrystalTower(c, 'laser', tier, 'gem');
    texture.add(String(i), 0, size * i, 0, size, size);
  }
  texture.refresh();
}

export function hoverLaserGem(sprite: Phaser.GameObjects.Sprite, baseY: number, elapsedMs: number) {
  const y = baseY - 24 + 1.75 * Math.sin(elapsedMs * Math.PI * 2 / 2800 + sprite.x);
  sprite.y = Math.round(y * HOVER_STEPS) / HOVER_STEPS;
  const frame = String((sprite.y - Math.floor(sprite.y)) * HOVER_STEPS);
  if (sprite.frame.name !== frame) sprite.setFrame(frame);
}

export function generateCrystalTowers(scene: Phaser.Scene) {
  for (const kind of ['laser', 'lightning'] as const) {
    for (const tier of [0, 1, 2]) {
      for (const part of ['base', 'gem', 'full'] as const) {
        if (tier && part === 'full') continue;
        const key = `${kind}_${part}${tier ? '_' + tier : ''}`;
        if (kind === 'laser' && part === 'gem') {
          laserGemFrames(scene, tier, key);
          continue;
        }
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = part === 'gem' ? 96 : 192;
        const c = canvas.getContext('2d')!;
        c.translate(canvas.width / 2, canvas.height / 2);
        c.scale(2, 2);
        drawCrystalTower(c, kind, tier, part);
        add(scene, key, canvas);
      }
    }
    const icon = document.createElement('canvas');
    icon.width = icon.height = 64;
    const c = icon.getContext('2d')!;
    c.translate(32, 32); c.scale(1.65, 1.65);
    drawCrystalTower(c, kind, 0, 'gem');
    add(scene, 'ind_' + kind, icon);
  }
}
