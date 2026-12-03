import { CFG } from '../config';
import type { GameScene } from '../scenes/GameScene';
import { canReachFromSpawnDirections, gridGet, gridSet } from './Pathfinding';
import { FISSURES_CACTUS, fissuresCactusKey, registerFissuresTextures } from '../assets/art/fissures/textures';
import { DesertPoolSystem } from './DesertPoolSystem';

export class FissuresTerrainSystem {
  private generated = new Set<string>();
  private pools: DesertPoolSystem;

  constructor(private scene: GameScene) { this.pools = new DesertPoolSystem(scene); }

  generateChunk(cx: number, cy: number) {
    const key = `${cx},${cy}`;
    if (this.generated.has(key)) return;
    this.generated.add(key);
    registerFissuresTextures(this.scene);
    let seed = ((Math.imul(this.scene.treeSeed, 1103515245) + Math.imul(cx, 73856093) + Math.imul(cy, 19349669) + 8803) >>> 0) || 1;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    this.placeCacti(cx, cy, random);
    this.pools.generateChunk(cx, cy, random);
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

  update(delta: number) { this.pools.update(delta); }
}
