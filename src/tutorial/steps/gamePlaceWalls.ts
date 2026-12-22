import type { Step, StepContext } from '../Step';

export class GamePlaceWallsStep implements Step {
  readonly name = 'game_place_walls' as const;

  private wallsPlaced = 0;

  enter() {
    this.wallsPlaced = 0;
  }

  render(ctx: StepContext) {
    const instruction = ctx.isMobile ? 'Tap to place walls' : 'Click or drag to place walls';
    ctx.showPrompt(`${instruction}\nWalls ${this.wallsPlaced}/3`, ctx.p(150));
  }

  onWallPlaced(ctx: StepContext) {
    this.wallsPlaced++;
    if (this.wallsPlaced >= 3) {
      ctx.advanceTo('game_finish_walls');
    } else {
      ctx.showStep();
    }
  }
}
