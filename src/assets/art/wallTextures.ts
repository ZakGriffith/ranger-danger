import type Phaser from 'phaser';
import { CFG } from '../../config';
import { WALL_ART_SCALE, WALL_TEXTURE_SIZE, drawFieldstoneWall, wallTextureKey } from './fieldstone';
import type { WallDamage } from './wallCracks';

// Cache only the damaged combinations that actually appear during play.
export function getWallTexture(scene: Phaser.Scene, mask: number, stage: WallDamage, pattern: number) {
  const key = wallTextureKey(mask, stage, pattern);
  if (scene.textures.exists(key)) return key;

  const resolution = 1 / WALL_ART_SCALE;
  const padding = (WALL_TEXTURE_SIZE - CFG.tile) / 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = WALL_TEXTURE_SIZE * resolution;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(resolution, resolution);
  ctx.translate(padding, padding);
  drawFieldstoneWall(ctx, mask, stage, pattern);
  scene.textures.addCanvas(key, canvas);
  return key;
}

export function generateWallTextures(scene: Phaser.Scene) {
  for (let mask = 0; mask < 16; mask++) getWallTexture(scene, mask, 0, 0);
}
