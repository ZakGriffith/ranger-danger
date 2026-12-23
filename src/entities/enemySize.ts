import type Phaser from 'phaser';

const SIZE_VARIATION = 0.08;

export function randomEnemySize(): number {
  return 1 + (Math.random() * 2 - 1) * SIZE_VARIATION;
}

// Arcade floors half-extents. A rounding error at an even pixel boundary
// would shift the physics center by a full pixel.
function sourceSize(worldSize: number, scale: number): number {
  const size = worldSize / scale;
  const drift = Math.floor(worldSize / 2) - Math.floor(size * scale / 2);
  return size * (1 + drift * Number.EPSILON);
}

export function applyEnemySize(sprite: Phaser.Physics.Arcade.Sprite, factor: number): void {
  const body = sprite.body as Phaser.Physics.Arcade.Body;
  const { displayOriginX, displayOriginY, scaleX, scaleY } = sprite;
  const width = body.sourceWidth * scaleX;
  const height = body.sourceHeight * scaleY;

  // Arcade scales the body and its offset with the sprite. Compensate around
  // the same origin so every pack member can use the same paths.
  sprite.setScale(scaleX * factor, scaleY * factor);
  body.setSize(sourceSize(width, sprite.scaleX), sourceSize(height, sprite.scaleY), false);
  body.setOffset(
    displayOriginX + (body.offset.x - displayOriginX) / factor,
    displayOriginY + (body.offset.y - displayOriginY) / factor,
  );
  body.updateFromGameObject();
}
