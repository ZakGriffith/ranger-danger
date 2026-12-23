import type { Step, StepContext } from '../Step';

export class GameStandStillStep implements Step {
  readonly name = 'game_stand_still' as const;
  tipEndsAt = 0;
  private latestAt = 0;

  enter(ctx: StepContext) {
    this.tipEndsAt = ctx.scene.time.now + 6000;
    this.latestAt = ctx.scene.time.now + 8000;
  }

  render(ctx: StepContext) {
    ctx.showPrompt(
      'Your Ranger aims and fires automatically!\nYou shoot at half speed while moving.',
      ctx.p(150),
    );
  }

  update(ctx: StepContext, time: number) {
    // Allow a moment to stop running without requiring the player to stop.
    const { velocity } = ctx.gameScene.player.body as Phaser.Physics.Arcade.Body;
    if (velocity.x || velocity.y) {
      this.tipEndsAt = Math.min(this.latestAt, Math.max(this.tipEndsAt, time + 1000));
    }
    if (time >= this.tipEndsAt) ctx.advanceTo('game_kill');
  }
}
