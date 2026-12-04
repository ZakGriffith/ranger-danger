import type Phaser from 'phaser';
import type { GameScene } from '../scenes/GameScene';
import { TempleHazardState, TEMPLE_HAZARDS } from '../state/TempleHazardState';
import { TEMPLE_VENT, templeFireKey, templeVentKey } from '../assets/art/desertTemple/textures';
import { TEMPLE_FIRE_FRAMES } from '../assets/art/desertTemple/fire';
import { TempleDartSystem } from './TempleDartSystem';
import { TempleBeamSystem } from './TempleBeamSystem';

type Vent = { x: number; y: number; state: TempleHazardState; image: Phaser.GameObjects.Image; fire: Phaser.GameObjects.Image };
export class TempleHazardSystem {
  private vents: Vent[] = [];
  private beams: TempleBeamSystem;
  private elapsed = 0;
  private nextDamageAt = 0;
  private darts: TempleDartSystem;
  constructor(private scene: GameScene) { this.darts = new TempleDartSystem(scene); this.beams = new TempleBeamSystem(scene); }

  addVent(x: number, y: number, delay: number) {
    const image = this.scene.add.image(x, y, templeVentKey('dormant'))
      .setDisplaySize(TEMPLE_VENT.width, TEMPLE_VENT.height).setOrigin(.5, TEMPLE_VENT.feetY / TEMPLE_VENT.height)
      .setDepth(100 + y * .1 + .1);
    const fire = this.scene.add.image(x, y, templeFireKey(0))
      .setOrigin(.5, TEMPLE_VENT.feetY / TEMPLE_VENT.height)
      .setDepth(image.depth + .01).setVisible(false);
    this.vents.push({ x, y, image, fire, state: new TempleHazardState('vent', delay) });
  }

  addEmitter(x: number, y: number, angle: number, direction: number, delay: number, image: Phaser.GameObjects.Image) {
    this.beams.addEmitter(x, y, angle, direction, delay, image);
  }

  addLauncher(x: number, y: number, direction: number, delay: number, image: Phaser.GameObjects.Image) {
    this.darts.addLauncher(x, y, direction, delay, image);
  }

  update(delta: number) {
    const scene = this.scene;
    if (scene.physics.world.isPaused || scene.endState.dying || scene.endState.gameOver) return;
    this.elapsed += delta;
    const time = this.elapsed, view = scene.cameras.main.worldView, body = scene.player.body as Phaser.Physics.Arcade.Body;
    let damage = 0;
    for (const vent of this.vents) {
      const visible = vent.x >= view.left - 80 && vent.x <= view.right + 80 && vent.y >= view.top - 80 && vent.y <= view.bottom + 80;
      vent.image.setVisible(visible);
      if (!visible) { vent.fire.setVisible(false); continue; }
      vent.state.reveal(time);
      const { phase, elapsed } = vent.state.sample(time);
      const key = templeVentKey(phase);
      if (vent.image.texture.key !== key) vent.image.setTexture(key);
      vent.fire.setVisible(phase === 'active');
      if (phase === 'active') {
        const frame = Math.floor(elapsed * 30 / 1000) % TEMPLE_FIRE_FRAMES;
        const fireKey = templeFireKey(frame);
        if (vent.fire.texture.key !== fireKey) vent.fire.setTexture(fireKey);
        const remaining = TEMPLE_HAZARDS.vent.active - elapsed;
        const ramp = Math.min(1, elapsed / 300, remaining / 440);
        const strength = ramp * ramp * (3 - 2 * ramp);
        // Fire textures are painted at 2× resolution. Scale around the grate's center.
        vent.fire.setScale(.5 * (.45 + .55 * strength), .5 * (.06 + .94 * strength));
      }
      if (phase === 'active' && body.right > vent.x - 12 && body.left < vent.x + 12
        && body.bottom > vent.y - 11 && body.top < vent.y + 11) damage = TEMPLE_HAZARDS.vent.damage;
    }
    damage = Math.max(damage, this.beams.update(time, delta));
    damage = Math.max(damage, this.darts.update(time, delta));
    if (damage && time >= this.nextDamageAt) {
      this.nextDamageAt = time + TEMPLE_HAZARDS.damageInterval;
      scene.player.hurt(damage, scene); scene.hud.pushHud();
      if (scene.player.hp <= 0) scene.end.lose();
    }
  }
}
