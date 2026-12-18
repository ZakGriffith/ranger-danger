import type { Step, StepContext } from '../Step';

/** "Great job, Ranger!" — final beat before the tutorial wraps up. */
export const gameDone: Step = {
  name: 'game_done',

  render(ctx: StepContext) {
    ctx.showClickPrompt(
      'Great job, Ranger!\nClear the waves, then defeat the Ancient Ram!',
      ctx.p(150),
      'complete',
    );
  },
};
