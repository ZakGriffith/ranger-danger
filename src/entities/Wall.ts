import Phaser from 'phaser';
import { CFG } from '../config';
import { DEBUG } from '../debug.config';
import { WALL_ART_SCALE, wallTextureKey } from '../assets/art/fieldstone';
import { WALL_CRACK_PATTERNS } from '../assets/art/wallCracks';
import { getWallTexture } from '../assets/art/wallTextures';
import type { GameScene } from '../scenes/GameScene';

export class Wall extends Phaser.Physics.Arcade.Sprite {
  hp = CFG.wall.hp;
  maxHp = CFG.wall.hp;
  tileX: number;
  tileY: number;
  private readonly crackPattern: number;
  neighborMask = 0; // N=1, E=2, S=4, W=8

  constructor(scene: GameScene, tileX: number, tileY: number) {
    const wx = tileX * CFG.tile + CFG.tile / 2;
    const wy = tileY * CFG.tile + CFG.tile / 2;
    super(scene, wx, wy, wallTextureKey());
    this.setScale(WALL_ART_SCALE);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    // Full tile body
    const wallBody = CFG.tile;
    const body = this.body as Phaser.Physics.Arcade.StaticBody;
    body.setSize(wallBody, wallBody);
    body.position.set(wx - wallBody / 2, wy - wallBody / 2);
    this.tileX = tileX;
    this.tileY = tileY;
    this.crackPattern = this.pickCrackPattern(scene.walls);
    scene.depthSort.applyWallDepth(this);
  }

  private pickCrackPattern(walls: Wall[]): number {
    const scores = WALL_CRACK_PATTERNS.map(() => 0);
    for (const wall of walls) {
      const dx = Math.abs(wall.tileX - this.tileX), dy = Math.abs(wall.tileY - this.tileY);
      if (dx <= 1 && dy <= 1) {
        // Twelve patterns leave a choice even when filling a hole with eight neighbors.
        scores[wall.crackPattern] = Infinity;
        if (dx + dy === 1) {
          const neighbor = WALL_CRACK_PATTERNS[wall.crackPattern];
          WALL_CRACK_PATTERNS.forEach(({ split }, i) => {
            if (split === neighbor.split) scores[i]++;
          });
        }
      } else if (dx + dy <= 3) scores[wall.crackPattern]++;
    }
    const lowest = Math.min(...scores);
    return Phaser.Utils.Array.GetRandom(scores.flatMap((score, i) => score === lowest ? [i] : []));
  }

  hurt(amount: number) {
    if (DEBUG.noDamage) return;
    this.hp -= amount;
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(60, () => {
      if (!this.scene) return;
      this.clearTint();
    });
    this.updateTexture();
  }

  updateTexture() {
    const health = this.hp / this.maxHp;
    const stage = health === 1 ? 0 : health > .5 ? 1 : health > .25 ? 2 : 3;
    this.setTexture(getWallTexture(this.scene, this.neighborMask, stage, this.crackPattern));
  }
}
