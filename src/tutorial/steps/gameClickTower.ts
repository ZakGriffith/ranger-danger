import type { Step, StepContext } from '../Step';

export const gameClickTower: Step = {
  name: 'game_click_tower',

  render(ctx: StepContext) {
    const tower = ctx.gameScene.towers[0];
    const camera = ctx.gameScene.cameras.main;
    const arrow = ctx.drawArrow(0, 0, 'down');
    const verb = ctx.isMobile ? 'Tap' : 'Click';
    let promptY = 0;
    const followTower = () => {
      const x = (tower.x - camera.worldView.x) * camera.zoom;
      const y = (tower.y - camera.worldView.y) * camera.zoom;
      const top = (tower.top.y - tower.top.displayHeight * tower.top.originY - camera.worldView.y) * camera.zoom;
      const fromBelow = top < ctx.p(116);
      arrow.setAngle(fromBelow ? 180 : 0).setPosition(x, fromBelow ? y + ctx.p(48) : top)
        .setVisible(y > 0 && y < ctx.H);

      // Leave a gap between the two thresholds so small movements don't flip the card back and forth.
      const upper = ctx.p(150);
      const nextY = top < upper + ctx.p(promptY === upper ? 70 : 100) ? ctx.H - upper : upper;
      if (nextY !== promptY) {
        promptY = nextY;
        ctx.showPrompt(`${verb} your Arrow Tower to see its range and upgrades.`, promptY);
      }
    };
    followTower();
    ctx.scene.events.on('prerender', followTower);
    arrow.once('destroy', () => ctx.scene.events.off('prerender', followTower));
  },

  onTowerSelected(ctx: StepContext) {
    ctx.resumeGame();
    ctx.advanceTo('game_upgrade_tower');
  },
};
