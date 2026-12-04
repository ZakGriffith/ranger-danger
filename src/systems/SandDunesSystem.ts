import { CFG } from '../config';
import type { GameScene } from '../scenes/GameScene';
import { DUNES_PROP, dunesPropKey, registerDunesTextures } from '../assets/art/sandDunes/textures';
import { FISSURES_CACTUS, fissuresCactusKey, registerFissuresCactusTextures } from '../assets/art/fissures/textures';
import { canReachFromSpawnDirections, gridGet, gridSet } from './Pathfinding';
import { DesertPoolSystem } from './DesertPoolSystem';

export class SandDunesSystem {
  private generated = new Set<string>();
  private pools: DesertPoolSystem;
  constructor(private scene: GameScene) { this.pools = new DesertPoolSystem(scene); }

  generateChunk(cx: number, cy: number) {
    const key = `${cx},${cy}`;
    if (this.generated.has(key)) return;
    this.generated.add(key);
    const scene = this.scene, cs = CFG.chunkSize, t = CFG.tile;
    registerDunesTextures(scene); registerFissuresCactusTextures(scene);
    let seed = ((Math.imul(scene.treeSeed, 1103515245) + Math.imul(cx, 73856093) + Math.imul(cy, 19349669) + 22117) >>> 0) || 1;
    const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
    this.pools.generateChunk(cx, cy, random, 'dunes');
    // Empty chunk borders form connected dry routes, including far from spawn.
    for (let group = 0; group < 4; group++) {
      const cactus = group === 3, ruin = group === 2;
      for (let attempt = 0; attempt < 18; attempt++) {
        const tx = cx * cs + 2 + Math.floor(random() * (cs - 5)), ty = cy * cs + 2 + Math.floor(random() * (cs - 5));
        const tiles = [{ x: tx, y: ty }];
        if (!cactus) tiles.push({ x: tx + 1, y: ty });
        if (!cactus && random() < .4) tiles.push({ x: tx, y: ty + 1 });
        if (tiles.some(p => (Math.abs(p.x) < 4 && Math.abs(p.y) < 4)
          || Math.hypot((p.x + .5) * t - scene.player.x, (p.y + .5) * t - scene.player.y) < 64)) continue;
        if (tiles.some(p => {
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (gridGet(scene.grid, p.x + dx, p.y + dy) !== 0) return true;
          return false;
        })) continue;
        for (const p of tiles) gridSet(scene.grid, p.x, p.y, cactus ? 7 : 9);
        const nearSpawn = Math.abs(cx * cs) < scene.spawnDist + cs && Math.abs(cy * cs) < scene.spawnDist + cs;
        if (nearSpawn && !canReachFromSpawnDirections(scene.grid, Math.floor(scene.player.x / t), Math.floor(scene.player.y / t), scene.spawnDist, 3)) {
          for (const p of tiles) gridSet(scene.grid, p.x, p.y, 0);
          continue;
        }
        for (const [index, p] of tiles.entries()) {
          const x = (p.x + .5) * t, y = (p.y + .5) * t;
          const zone = scene.add.zone(x, y, t, t); scene.physics.add.existing(zone, true); scene.wallGroup.add(zone);
          scene.pathing.syncWallTile(p.x, p.y, true);
          const variant = ruin ? index === 0 ? 3 : random() < .6 ? 4 : 5 : Math.floor(random() * 3);
          const spec = cactus ? FISSURES_CACTUS : DUNES_PROP;
          const image = scene.add.image(x, cactus ? y : y + t / 2, cactus ? fissuresCactusKey(Math.floor(random() * 3)) : dunesPropKey(variant))
            .setDisplaySize(spec.width, spec.height).setOrigin(.5, spec.feetY / spec.height).setDepth(100 + (y + t / 2) * .1);
          Object.assign(image, { _gx: p.x, _gy: p.y });
          (cactus ? scene.cactusSprites : scene.templeBlockSprites).push(image);
        }
        scene.gridVersion++; scene._wallCheckCache.clear();
        break;
      }
    }
  }

  update(delta: number) { this.pools.update(delta); }
}
