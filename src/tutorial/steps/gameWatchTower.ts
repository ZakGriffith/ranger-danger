import type { Step, StepContext } from '../Step';

const SNAKES = 9;

export class GameWatchTowerStep implements Step {
  readonly name = 'game_watch_tower' as const;
  private kills = 0;
  private spawnAt = 0;

  enter(ctx: StepContext) {
    this.kills = 0;
    this.spawnAt = ctx.scene.time.now + 1000;
  }

  render(ctx: StepContext) {
    ctx.showPrompt(
      `Your tower fires at enemies in range.\nTry leading enemies past it.\nSnakes defeated  ${this.kills}/${SNAKES}`,
      ctx.p(150),
    );
  }

  update(ctx: StepContext, time: number) {
    if (time < this.spawnAt) return;
    const active = ctx.gameScene.enemies.countActive();
    if (this.kills >= SNAKES && active === 0) {
      ctx.advanceTo('game_press_wall', 600);
      return;
    }
    // Both the Ranger and the tower score kills. Avoid spawning a spare pair
    // just before the counter fills.
    const remaining = SNAKES - this.kills - active;
    if (active < 3 && remaining > 0) ctx.spawnTutorialEnemies(Math.min(2, remaining));
  }

  onKill(ctx: StepContext) {
    this.kills++;
    ctx.showStep();
  }
}
