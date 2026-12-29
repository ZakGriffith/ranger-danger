import type { GameScene } from '../scenes/GameScene';
import { getRegistry } from '../core/registry';

export function clearOfHud(scene: GameScene, point: { x: number; y: number }, margin: number): boolean {
  const camera = scene.cameras.main;
  const x = camera.x + (point.x - camera.worldView.x) * camera.zoom;
  const y = camera.y + (point.y - camera.worldView.y) * camera.zoom;
  const inset = margin * camera.zoom;
  return !getRegistry(scene.game).get('hudBounds').some(rect =>
    x + inset > rect.left && x - inset < rect.right && y + inset > rect.top && y - inset < rect.bottom);
}
