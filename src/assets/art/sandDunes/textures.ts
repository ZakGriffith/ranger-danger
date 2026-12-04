import Phaser from 'phaser';
import { drawDesertQuicksand } from '../desertQuicksand';
import { FISSURES_POOL } from '../fissures/textures';
import { drawDunesProp } from './props';

export const DUNES_PROP = { width: 80, height: 104, feetY: 94, count: 6 };
export const dunesPropKey = (variant: number) => `dunes_prop_${variant}`;
export const dunesPoolKey = (variant: number, frame: number) => `dunes_pool_${variant}_${frame}`;
const COLORS = { dust: '#efd8a7', bank: '#bea16c', pool: ['#d7b779', '#b59459', '#80683f'], rock: ['#e8cfa0'] };

export function registerDunesTextures(scene: Phaser.Scene) {
  for (let variant = 0; variant < DUNES_PROP.count; variant++) {
    const key = dunesPropKey(variant);
    if (scene.textures.exists(key)) continue;
    const canvas = document.createElement('canvas'); canvas.width = DUNES_PROP.width * 2; canvas.height = DUNES_PROP.height * 2;
    const ctx = canvas.getContext('2d')!; ctx.scale(2, 2);
    drawDunesProp(ctx, DUNES_PROP.width / 2, DUNES_PROP.feetY, variant);
    scene.textures.addCanvas(key, canvas)!.setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
  for (let variant = 0; variant < FISSURES_POOL.variants; variant++) for (let frame = 0; frame < FISSURES_POOL.frames; frame++) {
    const key = dunesPoolKey(variant, frame);
    if (scene.textures.exists(key)) continue;
    const canvas = document.createElement('canvas'); canvas.width = FISSURES_POOL.width * 2; canvas.height = FISSURES_POOL.height * 2;
    const ctx = canvas.getContext('2d')!; ctx.scale(2, 2);
    drawDesertQuicksand(ctx, { x: FISSURES_POOL.width / 2, y: FISSURES_POOL.height / 2,
      rx: FISSURES_POOL.rx, ry: FISSURES_POOL.ry, angle: 0, seed: variant * 3 + 1 }, frame * 1.2, COLORS);
    scene.textures.addCanvas(key, canvas)!.setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
}
