import Phaser from 'phaser';
import { drawDesertQuicksand } from '../desertQuicksand';
import { drawFissuresCactus } from './paint';

export const FISSURES_CACTUS = { width: 64, height: 88, feetY: 82, count: 3 };
export const FISSURES_POOL = { width: 224, height: 176, rx: 76, ry: 52, frames: 6, variants: 3 };
export const fissuresPoolKey = (variant: number, frame: number) => `fissures_pool_${variant}_${frame}`;
export const fissuresCactusKey = (variant: number) => `fissures_cactus_${variant}`;

export function registerFissuresCactusTextures(scene: Phaser.Scene) {
  for (let i = 0; i < FISSURES_CACTUS.count; i++) {
    const key = fissuresCactusKey(i);
    if (scene.textures.exists(key)) continue;
    const c = document.createElement('canvas'); c.width = FISSURES_CACTUS.width * 2; c.height = FISSURES_CACTUS.height * 2;
    const ctx = c.getContext('2d')!; ctx.scale(2, 2);
    drawFissuresCactus(ctx, FISSURES_CACTUS.width / 2, FISSURES_CACTUS.feetY, i, .64);
    scene.textures.addCanvas(key, c)!.setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
}

export function registerFissuresTextures(scene: Phaser.Scene) {
  registerFissuresCactusTextures(scene);
  for (let variant = 0; variant < FISSURES_POOL.variants; variant++) {
    for (let frame = 0; frame < FISSURES_POOL.frames; frame++) {
      const key = fissuresPoolKey(variant, frame);
      if (scene.textures.exists(key)) continue;
      const c = document.createElement('canvas'); c.width = FISSURES_POOL.width * 2; c.height = FISSURES_POOL.height * 2;
      const ctx = c.getContext('2d')!; ctx.scale(2, 2);
      drawDesertQuicksand(ctx, { x: FISSURES_POOL.width / 2, y: FISSURES_POOL.height / 2,
        rx: FISSURES_POOL.rx, ry: FISSURES_POOL.ry, angle: 0, seed: variant * 3 + 1 }, frame * 1.2);
      scene.textures.addCanvas(key, c)!.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
  }
}
