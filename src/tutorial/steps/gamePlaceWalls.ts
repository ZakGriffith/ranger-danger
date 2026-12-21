import type { Step, StepContext } from '../Step';

export class GamePlaceWallsStep implements Step {
  readonly name = 'game_place_walls' as const;

  private wallsPlaced = 0;

  enter() {
    this.wallsPlaced = 0;
  }

  render(ctx: StepContext) {
    const { p } = ctx;
    const remaining = 3 - this.wallsPlaced;
    const controlsHint = ctx.isMobile
      ? 'Tap three open squares to build your walls.'
      : 'Drag across three squares, then release.';
    const instruction = this.wallsPlaced === 0 ? controlsHint
      : remaining === 1 ? 'Build one more wall.' : 'Build two more walls.';
    ctx.showPrompt(
      `${instruction}\nLeave a way through.\nWalls built  ${this.wallsPlaced}/3`,
      p(150),
    );
  }

  onWallPlaced(ctx: StepContext) {
    this.wallsPlaced++;
    if (this.wallsPlaced >= 3) {
      ctx.advanceTo('game_sell_walls');
    } else {
      ctx.showStep();
    }
  }
}
