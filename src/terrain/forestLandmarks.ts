import { DEEPWOOD_RUINS_ID, WENDIGO_GROVE_ID } from '../levels';
import { deepwoodTile } from './deepwoodRuins';

export type ForestLandmarkTile = 'forest' | 'floor' | 'wall' | 'clearing' | 'stone';

export function forestLandmarkTile(levelId: number, x: number, y: number): ForestLandmarkTile {
  if (levelId === DEEPWOOD_RUINS_ID) {
    return deepwoodTile(x, y);
  }
  if (levelId === WENDIGO_GROVE_ID) {
    const ax = Math.abs(x), ay = Math.abs(y);
    if ((ax === 7 && ay === 7) || (ax === 9 && ay === 3) || (ay === 9 && ax === 3)) return 'stone';
    if (Math.hypot(x, y) <= 12) return 'clearing';
  }
  return 'forest';
}

export function isForestLandmarkSolid(tile: ForestLandmarkTile): boolean {
  return tile === 'wall' || tile === 'stone';
}
