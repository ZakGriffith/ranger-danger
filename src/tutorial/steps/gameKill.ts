import type { Step, StepContext } from '../Step';

const SNAKES = 6;

export class GameKillStep implements Step {
  readonly name = 'game_kill' as const;
  private kills = 0;
  private finishedAt = 0;

  enter(ctx: StepContext) {
    // Start counting before the first spawn, even at maximum game speed.
    this.kills = 0;
    this.finishedAt = 0;
    ctx.spawnTutorialEnemies(SNAKES);
  }

  render(ctx: StepContext) {
    ctx.showPrompt(
      `Here come the snakes! Stand still to fire faster.\nMove away if they get too close.\nSnakes defeated  ${this.kills}/${SNAKES}`,
      ctx.p(150),
    );
  }

  onKill(ctx: StepContext) {
    this.kills++;
    if (this.kills === SNAKES) this.finishedAt = ctx.scene.time.now;
    ctx.showStep();
  }

  update(ctx: StepContext, time: number) {
    if (this.kills === SNAKES && time >= this.finishedAt + 500) ctx.advanceTo('game_loot_coins');
  }
}
