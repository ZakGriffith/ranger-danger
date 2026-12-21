import type { Step, StepContext } from '../Step';

export class GameStandStillStep implements Step {
  readonly name = 'game_stand_still' as const;
  private readyAt = 0;
  private latestAt = 0;

  enter(ctx: StepContext) {
    this.readyAt = ctx.scene.time.now + 6000;
    this.latestAt = ctx.scene.time.now + 8000;
  }

  render(ctx: StepContext) {
    ctx.showPrompt(
      'Your Ranger aims and fires automatically!\nStand still for a moment to shoot twice as fast.',
      ctx.p(150),
    );
  }

  update(ctx: StepContext, time: number) {
    // Allow a moment to stop running without requiring the player to stop.
    const { velocity } = ctx.gameScene.player.body as Phaser.Physics.Arcade.Body;
    if (velocity.x || velocity.y) {
      this.readyAt = Math.min(this.latestAt, Math.max(this.readyAt, time + 1000));
    }
    if (time >= this.readyAt) ctx.advanceTo('game_kill');
  }
}
