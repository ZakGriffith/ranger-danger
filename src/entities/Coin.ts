import Phaser from 'phaser';
import { COIN_TEXTURE, coinFrame, type CoinTier } from '../assets/art/coins';

export class Coin extends Phaser.Physics.Arcade.Sprite {
  value = 1;
  tier: CoinTier = 'bronze';
  born = 0;
  collecting = false;

  constructor(scene: Phaser.Scene, x: number, y: number, tier: CoinTier = 'bronze') {
    super(scene, x, y, COIN_TEXTURE, coinFrame(tier, 0));
    this.setScale(0.5);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.tier = tier;
    this.value = tier === 'gold' ? 3 : tier === 'silver' ? 2 : 1;
    this.born = (scene as any).vTime ?? scene.time.now;
    // Match the y-sort for ground objects. North Falls re-sorts coins on landing.
    this.setDepth(100 + y * 0.1);
    this.setSize(24, 24).setOffset(20, 20);
    this.play(`coin-${tier}-spin`);
    // little pop on spawn
    this.setScale(0.3);
    scene.tweens.add({ targets: this, scale: 0.5, duration: 180, ease: 'Back.Out' });
  }
}
