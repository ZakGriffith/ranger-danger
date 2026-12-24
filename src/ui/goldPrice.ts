import type Phaser from 'phaser';
import { drawGoldCoinCanvas } from '../assets/art/equipmentChrome';
import { menuTexture } from '../assets/art/menuChrome';

export function goldCoinTexture(scene: Phaser.Scene, sf: number): string {
  return menuTexture(scene, `gold_coin_${sf}`, () => drawGoldCoinCanvas(10, sf));
}

export function centerGoldPrice(
  cx: number, coin: Phaser.GameObjects.Image, amount: Phaser.GameObjects.Text,
  caption?: Phaser.GameObjects.Text,
) {
  const size = coin.displayWidth;
  const gap = size / 8;
  const prefix = caption ? caption.displayWidth + 3 * gap : 0;
  const left = cx - (prefix + size + gap + amount.displayWidth) / 2;
  if (caption) caption.setX(left + caption.displayWidth / 2);
  coin.setX(left + prefix + size / 2);
  amount.setX(left + prefix + size + gap + amount.displayWidth / 2);
}
