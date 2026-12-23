import type { Step, StepContext } from '../Step';

export class GameDoneStep implements Step {
  readonly name = 'game_done' as const;
  tipEndsAt = 0;

  enter(ctx: StepContext) {
    this.tipEndsAt = ctx.scene.time.now + 5000;
  }

  render(ctx: StepContext) {
    ctx.showPrompt(
      'Training’s over, Ranger.\nSurvive the waves and defeat the Ancient Ram!',
      ctx.p(150),
    );
  }

  update(ctx: StepContext, time: number) {
    if (time >= this.tipEndsAt) ctx.advanceTo('complete');
  }
}
