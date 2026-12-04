import { CFG } from '../config';
import type { GameScene } from '../scenes/GameScene';
import { desertHash } from '../assets/art/desertNoise';
import { templeMosaicTile } from '../assets/art/desertTemple/layout';
import { templeRotorKey } from '../assets/art/desertTemple/rotor';
import { TEMPLE_PROP, templePropKey, templeDartLauncherKey, registerTempleTextures } from '../assets/art/desertTemple/textures';
import { gridGet, gridSet } from './Pathfinding';
import { TempleHazardSystem } from './TempleHazardSystem';

export const TEMPLE_VENT_TILE = 5;

export class DesertTempleSystem {
  private generated = new Set<string>();
  private hazards: TempleHazardSystem;
  constructor(private scene: GameScene) {
    this.hazards = new TempleHazardSystem(scene);
  }

  private canPlace(tiles: { x: number; y: number }[], margin = 0) {
    const scene = this.scene, t = CFG.tile;
    return tiles.every(p => {
      if (Math.abs(p.x) < 5 && Math.abs(p.y) < 5) return false;
      if (Math.hypot((p.x + .5) * t - scene.player.x, (p.y + .5) * t - scene.player.y) < 64) return false;
      for (let dy = -margin; dy <= margin; dy++) for (let dx = -margin; dx <= margin; dx++) if (gridGet(scene.grid, p.x + dx, p.y + dy) !== 0) return false;
      return true;
    });
  }

  private placeSolid(tx: number, ty: number, texture: string) {
    const scene = this.scene, t = CFG.tile, x = (tx + .5) * t, y = (ty + .5) * t;
    gridSet(scene.grid, tx, ty, 9);
    const zone = scene.add.zone(x, y, t, t); scene.physics.add.existing(zone, true); scene.wallGroup.add(zone);
    scene.pathing.syncWallTile(tx, ty, true);
    const image = scene.add.image(x, y + t / 2, texture).setDisplaySize(TEMPLE_PROP.width, TEMPLE_PROP.height)
      .setOrigin(.5, TEMPLE_PROP.feetY / TEMPLE_PROP.height).setDepth(100 + (y + t / 2) * .1);
    Object.assign(image, { _gx: tx, _gy: ty }); scene.templeBlockSprites.push(image);
    return image;
  }

  generateChunk(cx: number, cy: number) {
    const key = `${cx},${cy}`;
    if (this.generated.has(key)) return;
    this.generated.add(key);
    const scene = this.scene, cs = CFG.chunkSize, t = CFG.tile, x0 = cx * cs, y0 = cy * cs;
    registerTempleTextures(scene);
    let seed = ((Math.imul(scene.treeSeed, 1103515245) + Math.imul(cx, 73856093) + Math.imul(cy, 19349669) + 44017) >>> 0) || 1;
    const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
    const hash = (salt: number) => desertHash(cx, cy, scene.treeSeed + salt);
    // Short corner walls leave the central cross and chunk edges open to wide actors.
    for (const [lx, ly] of [[3, 3], [11, 3], [3, 11], [11, 11]]) {
      const horizontal = random() < .5;
      const tiles = [{ x: x0 + lx, y: y0 + ly }, { x: x0 + lx + (horizontal ? 1 : 0), y: y0 + ly + (horizontal ? 0 : 1) }];
      if (random() < .5) tiles.push({ x: x0 + lx + (horizontal ? 2 : 0), y: y0 + ly + (horizontal ? 0 : 2) });
      if (!this.canPlace(tiles, 1)) continue;
      for (const [index, p] of tiles.entries()) this.placeSolid(p.x, p.y, templePropKey(index === 0 ? random() < .16 ? 2 : 0 : 1));
    }
    const beamTile = templeMosaicTile(cx, cy);
    const beamX = (beamTile.x + .5) * t, beamY = (beamTile.y + .5) * t;
    let hasBeam = false;
    if (hash(601) < .36 && Math.hypot(beamX, beamY) > 320 && this.canPlace([beamTile], 2)) {
      const angle = hash(603) * Math.PI * 2;
      const image = this.placeSolid(beamTile.x, beamTile.y, templeRotorKey(angle));
      this.hazards.addEmitter(beamX, beamY, angle, hash(605) < .5 ? -1 : 1, hash(607) * 4200, image);
      hasBeam = true;
    }
    if (!hasBeam || hash(609) < .3) {
      const lx = hasBeam ? 13 : hash(611) < .5 ? 5 : 10, ly = hasBeam ? 6 : 8;
      const tiles = [{ x: x0 + lx, y: y0 + ly }];
      if (Math.abs(cx) + Math.abs(cy) > 1 && hash(613) < .6) tiles.push({ x: x0 + lx, y: y0 + ly + 2 });
      if (this.canPlace(tiles, 1) && tiles.every(p => Math.hypot((p.x + .5) * t, (p.y + .5) * t) > 190)) {
        for (const [index, p] of tiles.entries()) {
          // Bridge-style floor reservation blocks construction, while retaining ground traversal.
          gridSet(scene.grid, p.x, p.y, TEMPLE_VENT_TILE);
          this.hazards.addVent((p.x + .5) * t, (p.y + .5) * t, hash(615) * 4000 + index * 3800);
        }
      }
    }
    if (!hasBeam && hash(621) < .8) {
      const direction = Math.floor(hash(623) * 4);
      const [lx, ly] = [[3, 7], [7, 3], [12, 7], [7, 12]][direction];
      const tile = { x: x0 + lx, y: y0 + ly }, x = (tile.x + .5) * t, y = (tile.y + .5) * t;
      if (this.canPlace([tile], 1) && Math.hypot(x, y) > 190) {
        const image = this.placeSolid(tile.x, tile.y, templeDartLauncherKey(direction, 'dormant'));
        this.hazards.addLauncher(x, y, direction, hash(625) * 4300, image);
      }
    }
    scene.gridVersion++; scene._wallCheckCache.clear();
  }

  update(delta: number) { this.hazards.update(delta); }
}
