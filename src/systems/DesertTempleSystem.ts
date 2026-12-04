import { CFG } from '../config';
import type { GameScene } from '../scenes/GameScene';
import { desertHash } from '../assets/art/desertNoise';
import { templeMosaicTile, templeRoom } from '../assets/art/desertTemple/layout';
import { templeRotorKey } from '../assets/art/desertTemple/rotor';
import { TEMPLE_PROP, templePropKey, templeDartLauncherKey, registerTempleTextures } from '../assets/art/desertTemple/textures';
import { gridSet } from './Pathfinding';
import { TempleHazardSystem } from './TempleHazardSystem';

export const TEMPLE_VENT_TILE = 5;

export class DesertTempleSystem {
  private generated = new Set<string>();
  private hazards: TempleHazardSystem;
  constructor(private scene: GameScene) {
    this.hazards = new TempleHazardSystem(scene);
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
    const room = templeRoom(cx, cy);
    const hash = (salt: number) => desertHash(cx, cy, scene.treeSeed + salt);
    for (const wall of room.walls) {
      const tx = x0 + wall.x, ty = y0 + wall.y;
      const texture = wall.dart !== undefined ? templeDartLauncherKey(wall.dart, 'dormant')
        : templePropKey(wall.column ? 0 : 4);
      const image = this.placeSolid(tx, ty, texture);
      if (wall.dart !== undefined) this.hazards.addLauncher((tx + .5) * t, (ty + .5) * t, wall.dart, hash(625) * 4300, image);
    }
    if (room.kind === 'burial') this.placeSolid(x0 + 8, y0 + 8, templePropKey(5));
    if (room.beam) {
      const tile = templeMosaicTile(cx, cy), angle = Math.PI * (hash(603) < .5 ? 0 : 1);
      const image = this.placeSolid(tile.x, tile.y, templeRotorKey(angle));
      this.hazards.addEmitter((tile.x + .5) * t, (tile.y + .5) * t, angle, 1, hash(607) * 4200, image);
    }
    for (const [index, vent] of room.vents.entries()) {
      const tx = x0 + vent.x, ty = y0 + vent.y;
      gridSet(scene.grid, tx, ty, TEMPLE_VENT_TILE);
      this.hazards.addVent((tx + .5) * t, (ty + .5) * t, hash(615) * 3000 + index * 3800);
    }
    scene.gridVersion++; scene._wallCheckCache.clear();
  }

  update(delta: number) { this.hazards.update(delta); }
}
