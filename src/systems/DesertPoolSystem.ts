import type Phaser from 'phaser';
import { CFG } from '../config';
import type { GameScene } from '../scenes/GameScene';
import { canReachFromSpawnDirections, gridGet, gridSet } from './Pathfinding';
import { FISSURES_POOL, fissuresPoolKey } from '../assets/art/fissures/textures';
import { dunesPoolKey } from '../assets/art/sandDunes/textures';
import { contourBounds, contourIntersectsRect, quicksandContour, type QuicksandPool } from '../assets/art/fissures/quicksandGeometry';

type PoolVisual = { image: Phaser.GameObjects.Image; variant: number; phase: number; frame: number;
  poolKey: (variant: number, frame: number) => string;
  bounds: { left: number; right: number; top: number; bottom: number } };

export class DesertPoolSystem {
  private pools: PoolVisual[] = [];
  private elapsed = 0;
  constructor(private scene: GameScene) {}

  private reachable(cx: number, cy: number) {
    const scene = this.scene, cs = CFG.chunkSize;
    const nearSpawn = Math.abs(cx * cs) < scene.spawnDist + cs && Math.abs(cy * cs) < scene.spawnDist + cs;
    return !nearSpawn || canReachFromSpawnDirections(scene.grid, Math.floor(scene.player.x / CFG.tile), Math.floor(scene.player.y / CFG.tile), scene.spawnDist, 3);
  }

  generateChunk(cx: number, cy: number, random: () => number, profile: 'fissures' | 'dunes' = 'fissures') {
    const scene = this.scene, t = CFG.tile, extent = CFG.chunkSize * t;
    const dunes = profile !== 'fissures';
    const poolKey = dunes ? dunesPoolKey : fissuresPoolKey;
    const target = dunes ? 2 : random() < .6 ? 1 : 0;
    let placed = 0;
    for (let attempt = 0; attempt < 32 && placed < target; attempt++) {
      const variant = Math.floor(random() * FISSURES_POOL.variants);
      const pool: QuicksandPool = dunes
        ? { x: cx * extent + 256 + (random() - .5) * 160,
          y: cy * extent + (placed === 0 ? 148 : 364) + (random() - .5) * 76,
          rx: 118 + random() * 42, ry: 48 + random() * 22, angle: (random() - .5), seed: variant * 3 + 1 }
        : { x: cx * extent + 100 + random() * (extent - 200), y: cy * extent + 85 + random() * (extent - 170),
          rx: 36 + random() * 17, ry: 24 + random() * 10, angle: (random() - .5) * 1.3, seed: variant * 3 + 1 };
      const contour = quicksandContour(pool), bounds = contourBounds(contour);
      if (dunes && (bounds.left < cx * extent + 36 || bounds.right > (cx + 1) * extent - 36
        || bounds.top < cy * extent + 36 || bounds.bottom > (cy + 1) * extent - 36)) continue;
      if (dunes && this.pools.some(p => bounds.left < p.bounds.right + 48 && bounds.right > p.bounds.left - 48
        && bounds.top < p.bounds.bottom + 48 && bounds.bottom > p.bounds.top - 48)) continue;
      if (bounds.left < 136 && bounds.right > -136 && bounds.top < 136 && bounds.bottom > -136) continue;
      if (contourIntersectsRect(contour, scene.player.x - 26, scene.player.y - 26, scene.player.x + 26, scene.player.y + 26)) continue;
      const tiles: { x: number; y: number }[] = [];
      for (let y = Math.floor(bounds.top / t); y <= Math.floor(bounds.bottom / t); y++) {
        for (let x = Math.floor(bounds.left / t); x <= Math.floor(bounds.right / t); x++) {
          if (contourIntersectsRect(contour, x * t, y * t, (x + 1) * t, (y + 1) * t)) tiles.push({ x, y });
        }
      }
      if (tiles.some(p => gridGet(scene.grid, p.x, p.y) !== 0)) continue;
      if (dunes && tiles.some(p => {
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (gridGet(scene.grid, p.x + dx, p.y + dy) !== 0) return true;
        }
        return false;
      })) continue;
      // Build reservations remain tiled; sinking follows the painted shoreline.
      for (const p of tiles) gridSet(scene.grid, p.x, p.y, 8);
      if (!this.reachable(cx, cy)) { for (const p of tiles) gridSet(scene.grid, p.x, p.y, 0); continue; }
      scene.quicksand.addSurface(contour);
      const image = scene.add.image(pool.x, pool.y, poolKey(variant, 0))
        .setScale(pool.rx / FISSURES_POOL.rx / 2, pool.ry / FISSURES_POOL.ry / 2).setRotation(pool.angle).setDepth(1);
      scene.quicksandSprites.push(image);
      this.pools.push({ image, poolKey, variant, phase: Math.floor(random() * 10), frame: 0, bounds });
      placed++;
    }
    if (placed) { scene.gridVersion++; scene._wallCheckCache.clear(); }
  }
  update(delta: number) {
    this.elapsed += delta;
    const view = this.scene.cameras.main.worldView, steps = [0, 1, 2, 3, 4, 5, 4, 3, 2, 1];
    for (const pool of this.pools) {
      const b = pool.bounds;
      const visible = b.right + 32 >= view.left && b.left - 32 <= view.right && b.bottom + 32 >= view.top && b.top - 32 <= view.bottom;
      pool.image.setVisible(visible);
      if (!visible) continue;
      const frame = steps[(Math.floor(this.elapsed / 900) + pool.phase) % steps.length];
      if (frame !== pool.frame) { pool.image.setTexture(pool.poolKey(pool.variant, frame)); pool.frame = frame; }
    }
  }
}
