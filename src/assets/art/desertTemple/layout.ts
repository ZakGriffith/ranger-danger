import { CFG } from '../../../config';

export function templeMosaicTile(cx: number, cy: number) {
  const middle = Math.floor(CFG.chunkSize / 2);
  return { x: cx * CFG.chunkSize + middle, y: cy * CFG.chunkSize + middle };
}
