import Phaser from 'phaser';
import { CFG } from '../config';
import type { GameScene } from '../scenes/GameScene';
import { canReachFromSpawnDirections, gridGet, gridSet } from './Pathfinding';
import { FISSURES_CACTUS, FISSURES_POOL, fissuresCactusKey, fissuresPoolKey, registerFissuresTextures } from '../assets/art/fissures/textures';
import { contourBounds, contourIntersectsRect, quicksandCollisionSlices, quicksandContour, type QuicksandPool } from '../assets/art/fissures/quicksandGeometry';

type PoolVisual = { image: Phaser.GameObjects.Image; variant: number; phase: number; frame: number;
  bounds: { left: number; right: number; top: number; bottom: number } };

export class FissuresTerrainSystem {
  private generated = new Set<string>();
  private pools: PoolVisual[] = [];
  private elapsed = 0;

  constructor(private scene: GameScene) {}

  generateChunk(cx: number, cy: number) {
    const key = `${cx},${cy}`;
    if (this.generated.has(key)) return;
    this.generated.add(key);
    registerFissuresTextures(this.scene);
    let seed = ((Math.imul(this.scene.treeSeed, 1103515245) + Math.imul(cx, 73856093) + Math.imul(cy, 19349669) + 8803) >>> 0) || 1;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    this.placeCacti(cx, cy, random);
    this.placePools(cx, cy, random);
  }

  private reachable(cx: number, cy: number) {
    const scene = this.scene, cs = CFG.chunkSize;
    const nearSpawn = Math.abs(cx * cs) < scene.spawnDist + cs && Math.abs(cy * cs) < scene.spawnDist + cs;
    return !nearSpawn || canReachFromSpawnDirections(scene.grid, Math.floor(scene.player.x / CFG.tile), Math.floor(scene.player.y / CFG.tile), scene.spawnDist, 3);
  }

  private placeCacti(cx: number, cy: number, random: () => number) {
    const scene = this.scene, t = CFG.tile, cs = CFG.chunkSize;
    let placed = 0;
    for (let attempt = 0; attempt < 24 && placed < 4; attempt++) {
      const tx = cx * cs + 1 + Math.floor(random() * (cs - 3)), ty = cy * cs + 1 + Math.floor(random() * (cs - 3));
      const tiles = [{ x: tx, y: ty }];
      if (random() > .45) tiles.push({ x: tx + 1, y: ty + (random() > .5 ? 1 : 0) });
      if (tiles.some(p => gridGet(scene.grid, p.x, p.y) !== 0 || (Math.abs(p.x) < 4 && Math.abs(p.y) < 4)
        || (Math.abs(p.x * t + t / 2 - scene.player.x) < t * 1.5 && Math.abs(p.y * t + t / 2 - scene.player.y) < t * 1.5))) continue;
      for (const p of tiles) gridSet(scene.grid, p.x, p.y, 7);
      if (!this.reachable(cx, cy)) { for (const p of tiles) gridSet(scene.grid, p.x, p.y, 0); continue; }
      for (const [index, p] of tiles.entries()) {
        const x = (p.x + .5) * t, y = (p.y + .5) * t;
        const blocker = scene.add.zone(x, y, t, t);
        scene.physics.add.existing(blocker, true); scene.wallGroup.add(blocker);
        scene.pathing.syncWallTile(p.x, p.y, true);
        const variant = index === 0 ? Math.floor(random() * FISSURES_CACTUS.count) : 1;
        const image = scene.add.image(x, y, fissuresCactusKey(variant))
          .setDisplaySize(FISSURES_CACTUS.width, FISSURES_CACTUS.height)
          .setOrigin(.5, FISSURES_CACTUS.feetY / FISSURES_CACTUS.height).setDepth(100 + y * .1);
        Object.assign(image, { _gx: p.x, _gy: p.y }); scene.cactusSprites.push(image);
      }
      placed++;
    }
    if (placed) { scene.gridVersion++; scene._wallCheckCache.clear(); }
  }

  private placePools(cx: number, cy: number, random: () => number) {
    const scene = this.scene, t = CFG.tile, extent = CFG.chunkSize * t;
    let placed = 0;
    for (let attempt = 0; attempt < 18 && placed < 2; attempt++) {
      const variant = Math.floor(random() * FISSURES_POOL.variants);
      const pool: QuicksandPool = { x: cx * extent + 105 + random() * (extent - 210),
        y: cy * extent + 90 + random() * (extent - 180), rx: 59 + random() * 28,
        ry: 37 + random() * 21, angle: (random() - .5) * 1.3, seed: variant * 3 + 1 };
      const contour = quicksandContour(pool), bounds = contourBounds(contour);
      if (bounds.left < 136 && bounds.right > -136 && bounds.top < 136 && bounds.bottom > -136) continue;
      if (contourIntersectsRect(contour, scene.player.x - 26, scene.player.y - 26, scene.player.x + 26, scene.player.y + 26)) continue;
      const tiles: { x: number; y: number }[] = [];
      for (let y = Math.floor(bounds.top / t); y <= Math.floor(bounds.bottom / t); y++) {
        for (let x = Math.floor(bounds.left / t); x <= Math.floor(bounds.right / t); x++) {
          if (contourIntersectsRect(contour, x * t, y * t, (x + 1) * t, (y + 1) * t)) tiles.push({ x, y });
        }
      }
      if (tiles.some(p => gridGet(scene.grid, p.x, p.y) !== 0)) continue;
      // The tile reservation prevents building across water; movement uses only
      // the curved surface below, so dry portions of a reserved tile stay walkable.
      for (const p of tiles) gridSet(scene.grid, p.x, p.y, 8);
      if (!this.reachable(cx, cy)) { for (const p of tiles) gridSet(scene.grid, p.x, p.y, 0); continue; }
      for (const slice of quicksandCollisionSlices(contour)) {
        const blocker = scene.add.zone(slice.x, slice.y, slice.width, slice.height);
        scene.physics.add.existing(blocker, true); scene.desertTerrain.playerBlockers.add(blocker);
      }
      const image = scene.add.image(pool.x, pool.y, fissuresPoolKey(variant, 0))
        .setScale(pool.rx / FISSURES_POOL.rx / 2, pool.ry / FISSURES_POOL.ry / 2).setRotation(pool.angle).setDepth(1);
      scene.quicksandSprites.push(image);
      this.pools.push({ image, variant, phase: Math.floor(random() * 10), frame: 0, bounds });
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
      if (frame !== pool.frame) { pool.image.setTexture(fissuresPoolKey(pool.variant, frame)); pool.frame = frame; }
    }
  }
}
