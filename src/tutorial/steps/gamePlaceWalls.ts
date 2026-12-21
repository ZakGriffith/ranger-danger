import type { Step, StepContext } from '../Step';

export class GamePlaceWallsStep implements Step {
  readonly name = 'game_place_walls' as const;

  private wallsPlaced = 0;

  enter() {
    this.wallsPlaced = 0;
  }

  render(ctx: StepContext) {
    const { W, H, p } = ctx;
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
    ctx.overlay.fillStyle(0x000000, 0.15);
    ctx.overlay.fillRect(0, 0, W, H);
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
