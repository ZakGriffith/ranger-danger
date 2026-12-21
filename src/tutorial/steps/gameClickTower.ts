import type { Step, StepContext } from '../Step';

export const gameClickTower: Step = {
  name: 'game_click_tower',

  render(ctx: StepContext) {
    ctx.showPrompt(
      ctx.isMobile
        ? 'Tap your Arrow Tower to see its range and upgrades.'
        : 'Click your Arrow Tower to see its range and upgrades.',
      ctx.p(150),
    );
  },

  onTowerSelected(ctx: StepContext) {
    ctx.resumeGame();
    ctx.advanceTo('game_upgrade_tower');
  },
};
