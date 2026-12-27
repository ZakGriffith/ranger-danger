import type Phaser from 'phaser';
import { add } from './canvas';
import { mageTowerArt, type MageKind } from './mageTowerArt';

const FOOT_Y = 20;
const DECK_Y = -37;
const CASTER_CENTER = -23;
const CASTER_Y = FOOT_Y + DECK_Y + CASTER_CENTER;
const IDLE = 32;
const WINDUP = 16;
const SWING = 6;
const RELEASE = IDLE + WINDUP + SWING;
const RECOVER = 12;

export function drawCrystalTower(c: CanvasRenderingContext2D, kind: MageKind, tier: number, full: boolean) {
  c.save();
  c.translate(0, FOOT_Y);
  const art = mageTowerArt(c, kind);
  art.tower(tier);
  if (full) {
    c.translate(0, DECK_Y);
    art.caster(0, 0, 0, 0);
  }
  c.restore();
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

function generateCaster(scene: Phaser.Scene, kind: MageKind) {
  const key = kind + '_mage';
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const width = 192, height = 128, columns = 9;
  const texture = scene.textures.createCanvas(key, columns * width, Math.ceil((RELEASE + RECOVER + 1) / columns) * height)!;
  const c = texture.context;
  const art = mageTowerArt(c, kind);
  function paint(i: number, phase: number, windup: number, cast: number, charge: number) {
    const x = i % columns * width, y = Math.floor(i / columns) * height;
    c.save();
    c.setTransform(2, 0, 0, 2, x + width / 2, y + height / 2 - CASTER_CENTER * 2);
    const tip = art.caster(phase, windup, cast, charge);
    c.restore();
    // Store the painted attachment point so mirrored and scaled casts stay aligned.
    texture.add(String(i), 0, x, y, width, height)!.customData = { x: tip.x, y: tip.y - CASTER_CENTER };
  }
  for (let i = 0; i < IDLE; i++) paint(i, i * 2 * Math.PI / IDLE, 0, 0, 0);
  if (kind === 'laser') {
    for (let i = 0; i < WINDUP; i++) {
      const w = smooth(i / WINDUP);
      paint(IDLE + i, 0, w, 0, w);
    }
    for (let i = 0; i < SWING; i++) {
      const k = smooth(i / SWING);
      paint(IDLE + WINDUP + i, 0, 1 - k, k, 1);
    }
  }
  for (let i = 0; i <= RECOVER; i++) {
    const k = 1 - smooth(i / RECOVER);
    paint(RELEASE + i, 0, 0, k, k);
  }
  texture.refresh();
}

export function createTowerMage(scene: Phaser.Scene, kind: MageKind, x: number, y: number) {
  return scene.add.sprite(x, y + CASTER_Y, kind + '_mage', '0').setScale(.5);
}

function pose(sprite: Phaser.GameObjects.Sprite, index: number) {
  const frame = String(index);
  if (sprite.frame.name !== frame) sprite.setFrame(frame);
}

export function restMage(sprite: Phaser.GameObjects.Sprite, clock: number, sinceShot: number, hold: number) {
  if (sinceShot < hold + 260) {
    pose(sprite, RELEASE + Math.round(RECOVER * Math.max(0, sinceShot - hold) / 260));
  } else {
    const phase = clock + Math.abs(sprite.x * 7 + sprite.y * 3);
    pose(sprite, Math.floor(phase / 2100 * IDLE) % IDLE);
  }
}

export function castMage(sprite: Phaser.GameObjects.Sprite, progress: number) {
  pose(sprite, IDLE + Math.floor((WINDUP + SWING) * progress));
  const tip = sprite.frame.customData as { x: number; y: number };
  return {
    x: sprite.x + (sprite.flipX ? -1 : 1) * tip.x * sprite.scaleX * 2,
    y: sprite.y + tip.y * sprite.scaleY * 2,
  };
}

export function generateCrystalTowers(scene: Phaser.Scene) {
  for (const kind of ['laser', 'lightning'] as const) {
    generateCaster(scene, kind);
    for (const tier of [0, 1, 2]) {
      for (const part of ['base', 'full'] as const) {
        if (tier && part === 'full') continue;
        const canvas = document.createElement('canvas');
        canvas.width = 192;
        canvas.height = part === 'base' ? 192 : 256;
        const c = canvas.getContext('2d')!;
        c.translate(canvas.width / 2, canvas.height / 2);
        c.scale(2, 2);
        drawCrystalTower(c, kind, tier, part === 'full');
        add(scene, `${kind}_${part}${tier ? '_' + tier : ''}`, canvas);
      }
    }
    const icon = document.createElement('canvas');
    icon.width = icon.height = 64;
    const c = icon.getContext('2d')!;
    c.translate(32, 54);
    c.scale(1.25, 1.25);
    mageTowerArt(c, kind).caster(0, 0, 0, 0);
    add(scene, 'ind_' + kind, icon);
  }
}
