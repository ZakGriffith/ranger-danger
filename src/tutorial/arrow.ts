import { drawTutorialArrowCanvas, menuTexture } from '../assets/art/menuChrome';

const angles = { up: 180, down: 0, right: -90 };

export function addTutorialArrow(scene: Phaser.Scene, x: number, y: number, dir: keyof typeof angles, size: number) {
  const texture = menuTexture(scene, 'tutorial_arrow', drawTutorialArrowCanvas);
  // Scale around the tip so each arrow stays on its target, even during the three HUD callouts.
  const arrow = scene.add.image(x, y, texture).setOrigin(0.5, 30 / 32)
    .setAngle(angles[dir]).setDisplaySize(size, size).setDepth(102);
  const bounce = scene.tweens.add({
    targets: arrow, scale: arrow.scale * 1.24, duration: 440,
    ease: 'Sine.easeInOut', yoyo: true, repeat: -1,
  });
  arrow.once('destroy', () => bounce.stop());
  return arrow;
}
