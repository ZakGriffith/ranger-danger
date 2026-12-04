import { CFG } from '../config';
import Phaser from 'phaser';
import { DEEPWOOD_RUINS_ID } from '../levels';
import { deepwoodSector, deepwoodSites, DEEPWOOD_SECTOR_SIZE } from '../terrain/deepwoodRuins';
import { createDeepwoodStructureCanvas, DEEPWOOD_ART } from '../assets/art/deepwoodRuins';
import { forestLandmarkTile, isForestLandmarkSolid } from '../terrain/forestLandmarks';
import { gridSet } from './Pathfinding';
import type { GameScene } from '../scenes/GameScene';

export class ForestLandmarkSystem {
  private generated = new Set<string>();
  private sectors = new Map<string, Phaser.GameObjects.Image[]>();

  constructor(private scene: GameScene) {}

  refreshAround(cx: number, cy: number) {
    const scene = this.scene;
    if (scene.levelId !== DEEPWOOD_RUINS_ID) return;
    const center = deepwoodSector(cx * CFG.chunkSize, cy * CFG.chunkSize);
    for (const [key, images] of this.sectors) {
      const [sx, sy] = key.split(',').map(Number);
      if (Math.abs(sx - center.sx) > 1 || Math.abs(sy - center.sy) > 1) {
        images.forEach(image => image.destroy()); this.sectors.delete(key);
      }
    }
    for (let sy = center.sy - 1; sy <= center.sy + 1; sy++) for (let sx = center.sx - 1; sx <= center.sx + 1; sx++) {
      const key = `${sx},${sy}`;
      if (this.sectors.has(key)) continue;
      const images: Phaser.GameObjects.Image[] = [];
      for (const site of deepwoodSites(sx,sy)) {
        const texture = `deepwood_${site.kind}`, bounds = DEEPWOOD_ART[site.kind];
        if (!scene.textures.exists(texture)) scene.textures.addCanvas(texture,createDeepwoodStructureCanvas(site.kind))!
          .setFilter(Phaser.Textures.FilterMode.LINEAR);
        const x = (sx * DEEPWOOD_SECTOR_SIZE + site.x) * CFG.tile;
        const y = (sy * DEEPWOOD_SECTOR_SIZE + site.y) * CFG.tile;
        images.push(scene.add.image(x+bounds.x,y+bounds.y,texture).setOrigin(0)
          .setDisplaySize(bounds.width,bounds.height).setDepth(100+(y+bounds.depthY)*.1));
      }
      this.sectors.set(key,images);
    }
  }

  generateChunk(cx: number, cy: number) {
    const key = `${cx},${cy}`;
    if (this.generated.has(key)) return;
    this.generated.add(key);
    const scene = this.scene, t = CFG.tile, cs = CFG.chunkSize;
    for (let y = 0; y < cs; y++) for (let x = 0; x < cs; x++) {
      const gx = cx * cs + x, gy = cy * cs + y;
      if (!isForestLandmarkSolid(forestLandmarkTile(scene.levelId, gx, gy))) continue;
      gridSet(scene.grid, gx, gy, 10);
      const wall = scene.add.zone((gx + .5) * t, (gy + .5) * t, t, t);
      scene.physics.add.existing(wall, true);
      scene.wallGroup.add(wall);
      scene.pathing.syncWallTile(gx, gy, true);
    }
  }
}
