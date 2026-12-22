import { getEvents } from '../../core/events';
import { pointAtSlot } from '../highlight';
import type { Step, StepContext } from '../Step';

export class GameSpeedStep implements Step {
  readonly name = 'game_speed' as const;
  private advanceAt = 0;

  enter(ctx: StepContext) {
    getEvents(ctx.scene.game.events).emit('tutorial-speed-unlocked');
    this.advanceAt = ctx.scene.time.now + 4000;
  }

  render(ctx: StepContext) {
    ctx.showPrompt('This button changes the game speed.', ctx.H - ctx.p(182));
    pointAtSlot(ctx, 'btnSpeed');
  }

  update(ctx: StepContext, time: number) {
    if (time >= this.advanceAt) ctx.advanceTo('game_level_upgrades');
  }
}
