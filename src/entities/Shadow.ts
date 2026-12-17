import Phaser from 'phaser';
import { measureOpaqueBounds } from './spriteBounds';

/** Shadows stay directly behind their y-sorted owner, including at negative world Y. */
// Tuning knobs.
const SHADOW_WIDTH_FRACTION = 0.9;   // shadow width = visible sprite width × this
const SHADOW_FLATNESS = 0.3;         // shadow height = shadow width × this
const SHADOW_COLOR = 0x000000;
const SHADOW_ALPHA = 0.25;
const SHADOW_DEPTH_BIAS = -0.5;      // applied to the owner sprite's current depth each frame
const CONTACT_SHADOW_OFFSET = 1.25;
const SHADOW_FLY_OFFSET = 20;        // extra world-px drop for flying entities to imply altitude

export class Shadow {
  private shape: Phaser.GameObjects.Ellipse | Phaser.GameObjects.Image;
  private groundOffset: number;

  /** Build a Shadow whose size and ground offset are derived from the
   *  texture's visible (non-transparent) pixel bounds, so transparent padding
   *  in the sprite sheet doesn't push the shadow away from the actual feet
   *  and doesn't oversize the ellipse. */
  static fromSprite(
    scene: Phaser.Scene,
    sprite: Phaser.GameObjects.Sprite,
    textureKey: string,
    opts: { flying?: boolean; contact?: boolean } = {},
  ): Shadow {
    // Crawlers need their whole footprint, not an oval below their lowest pixel.
    if (opts.contact) return new Shadow(scene, 0, 0, { contactSprite: sprite });
    const bounds = measureOpaqueBounds(scene, textureKey);
    let visibleWidth: number;
    let groundOffset: number;
    if (bounds) {
      visibleWidth = (bounds.right - bounds.left + 1) * sprite.scaleX;
      groundOffset = (bounds.bottom - sprite.displayOriginY) * sprite.scaleY;
    } else {
      // Tainted canvas or fully-transparent texture — fall back to display dims.
      visibleWidth = sprite.displayWidth;
      groundOffset = sprite.displayHeight * 0.5 * 0.85;
    }
    return new Shadow(scene, visibleWidth * SHADOW_WIDTH_FRACTION, groundOffset, opts);
  }

  constructor(
    scene: Phaser.Scene,
    width: number,
    groundOffset: number,
    opts: { flying?: boolean; contactSprite?: Phaser.GameObjects.Sprite } = {},
  ) {
    this.shape = opts.contactSprite
      ? scene.add.image(0, 0, opts.contactSprite.texture.key, opts.contactSprite.frame.name).setTintFill(SHADOW_COLOR).setAlpha(SHADOW_ALPHA)
      : scene.add.ellipse(0, 0, width, width * SHADOW_FLATNESS, SHADOW_COLOR, SHADOW_ALPHA);
    this.groundOffset = groundOffset + (opts.flying ? SHADOW_FLY_OFFSET : 0);
  }

  setVisible(visible: boolean): void {
    this.shape.setVisible(visible);
  }

  update(sprite: Phaser.GameObjects.Sprite): void {
    if (this.shape instanceof Phaser.GameObjects.Image) {
      this.shape.setTexture(sprite.texture.key, sprite.frame.name);
      this.shape.setOrigin(sprite.originX, sprite.originY);
      this.shape.setPosition(sprite.x, sprite.y + CONTACT_SHADOW_OFFSET);
      this.shape.setScale(sprite.scaleX, sprite.scaleY);
      this.shape.setRotation(sprite.rotation);
      this.shape.setFlip(sprite.flipX, sprite.flipY);
    } else {
      this.shape.setPosition(sprite.x, sprite.y + this.groundOffset);
      this.shape.setRotation(0);
    }
    this.shape.setDepth(sprite.depth + SHADOW_DEPTH_BIAS);
  }

  createSnapshot(): Phaser.GameObjects.Ellipse | Phaser.GameObjects.Image {
    const shape = this.shape;
    const copy = shape instanceof Phaser.GameObjects.Image
      ? shape.scene.add.image(shape.x, shape.y, shape.texture.key, shape.frame.name)
        .setOrigin(shape.originX, shape.originY).setFlip(shape.flipX, shape.flipY).setTintFill(SHADOW_COLOR)
      : shape.scene.add.ellipse(shape.x, shape.y, shape.width, shape.height, SHADOW_COLOR);
    return copy.setScale(shape.scaleX, shape.scaleY).setRotation(shape.rotation).setDepth(shape.depth).setAlpha(SHADOW_ALPHA);
  }

  destroy(): void {
    this.shape.destroy();
  }
}
