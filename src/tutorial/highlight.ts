import type { UIScene } from '../scenes/UIScene';
import type { StepContext } from './Step';

export function tutorialUI(ctx: StepContext) {
  return ctx.scene.scene.get('UI') as UIScene;
}

export function highlightSlot(ctx: StepContext, slot: 'btnTower' | 'btnWall' | 'btnSpeed') {
  const bounds = tutorialUI(ctx)[slot].getBounds();
  ctx.drawDimWithRect(bounds.x, bounds.y, bounds.width, bounds.height);
  ctx.drawArrow(bounds.centerX, bounds.top - ctx.p(22), 'down');
}
