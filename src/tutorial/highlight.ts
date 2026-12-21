import type { UIScene } from '../scenes/UIScene';
import type { StepContext } from './Step';

export function tutorialUI(ctx: StepContext) {
  return ctx.scene.scene.get('UI') as UIScene;
}

export function pointAtSlot(ctx: StepContext, slot: 'btnTower' | 'btnWall' | 'btnSpeed') {
  const bounds = tutorialUI(ctx)[slot].getBounds();
  ctx.drawArrow(bounds.centerX, bounds.top - ctx.p(4), 'down');
}
