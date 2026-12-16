import Phaser from 'phaser';
import { getWallTexture } from '../assets/art/wallTextures';
import { ARROW_TOWER_PROJECTILE_TEXTURE, getArrowTowerArcherIdleKey } from '../assets/art/arrowTower/rig';
import { getCannonTowerGunIdleKey } from '../assets/art/cannonTower/rig';
import { CANNON_TOWER_PROJECTILE_TEXTURE } from '../assets/art/cannonTower/textures';

// Texture keys for all static (non-animated, non-particle) world art. Used by
// the DEBUG_EXPORT_STATIC_SPRITES flag to dump the procedural art to disk so
// it can be replaced with hand-drawn PNGs.
const STATIC_TEXTURE_KEYS: string[] = [
  // Tower components
  ARROW_TOWER_PROJECTILE_TEXTURE,
  CANNON_TOWER_PROJECTILE_TEXTURE,
  'foundation',
  // Tower bases
  't_base', 't_base_1', 't_base_2',
  'c_base', 'c_base_1', 'c_base_2',
  // Tree clusters
  ...Array.from({ length: 16 }, (_, i) => `tree_cluster_${i}`),
  // Infected plant clusters
  ...Array.from({ length: 16 }, (_, i) => `infected_plant_${i}`),
  // Castle floor spikes
  'castle_wall_0_0', 'castle_tomb_0',
  'castle_trap_dormant', 'castle_trap_warning', 'castle_trap_active',
  // Off-screen indicators (HUD-ish but static art)
  'ind_arrow', 'ind_cannon', 'ind_boss', 'ind_ptr',
  // Misc
  'spider_web',
  'ui_check',
];

function textureToCanvas(scene: Phaser.Scene, key: string): HTMLCanvasElement | null {
  if (!scene.textures.exists(key)) return null;
  const src = scene.textures.get(key).getSourceImage();
  if (src instanceof HTMLCanvasElement) return src;
  const c = document.createElement('canvas');
  c.width = (src as HTMLImageElement).width;
  c.height = (src as HTMLImageElement).height;
  c.getContext('2d')!.drawImage(src as HTMLImageElement, 0, 0);
  return c;
}

function downloadCanvas(canvas: HTMLCanvasElement, filename: string): Promise<void> {
  return new Promise(resolve => {
    canvas.toBlob(blob => {
      if (!blob) { resolve(); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      // Revoke after a beat so the click() download had a chance to grab the blob.
      setTimeout(() => URL.revokeObjectURL(url), 100);
      resolve();
    }, 'image/png');
  });
}

/**
 * Download every static texture as a PNG. Files land in the browser's Downloads
 * folder named after their texture key (e.g. `wall_0.png`, `tree_cluster_5.png`).
 *
 * Chrome / Edge will prompt the user to "Allow multiple file downloads" — click
 * Allow once and the remaining files come through silently.
 *
 * The 50 ms stagger keeps Safari + Firefox happy; without it some downloads get
 * skipped on those browsers.
 */
export async function exportStaticSprites(scene: Phaser.Scene): Promise<void> {
  let exported = 0, missing = 0;
  const towerTops = ([0, 1, 2] as const).flatMap(tier => [
    getArrowTowerArcherIdleKey(scene, tier), getCannonTowerGunIdleKey(scene, tier),
  ]);
  const wallStages = Array.from({ length: 16 }, (_, mask) =>
    ([0, 1, 2, 3] as const).map(stage => getWallTexture(scene, mask, stage, 0)));
  for (const key of [...wallStages.flat(), ...STATIC_TEXTURE_KEYS, ...towerTops]) {
    const canvas = textureToCanvas(scene, key);
    if (!canvas) {
      console.warn(`[exportStaticSprites] missing texture: ${key}`);
      missing++;
      continue;
    }
    await downloadCanvas(canvas, `${key}.png`);
    exported++;
    await new Promise(r => setTimeout(r, 50));
  }
  console.log(`[exportStaticSprites] exported ${exported} PNGs (${missing} missing)`);
}
