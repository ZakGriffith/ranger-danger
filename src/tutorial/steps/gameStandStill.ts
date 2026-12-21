import type { Step, StepContext } from '../Step';

export class GameStandStillStep implements Step {
  readonly name = 'game_stand_still' as const;
  private readyAt = 0;

  enter(ctx: StepContext) {
    this.readyAt = ctx.scene.time.now + 3500;
  }

  render(ctx: StepContext) {
    ctx.showPrompt(
      'Your Ranger aims and fires automatically!\nStand still for a moment to shoot twice as fast.',
      ctx.p(150),
    );
  }

  update(ctx: StepContext, time: number) {
    if (time >= this.readyAt) ctx.advanceTo('game_kill');
  }
}
