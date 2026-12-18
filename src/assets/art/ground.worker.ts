import { drawRiverFlowChunk } from './groundRiver';
import { drawRiverWoodsChunk } from './riverWoods';
import { createStonebridgeRockChunk } from './stonebridge';
import { CFG } from '../../config';
import type { Biome } from '../../levels';
import { StonebridgeRiverNet, type StonebridgeStyle } from '../../terrain/stonebridge';
import { drawGroundBase } from './groundBase';
import { generateRiverNet, type RiverNet } from './riverGeometry';

export type GroundRequest = {
  biome: Biome;
  levelId: number;
  seed: number;
  flow: boolean;
  bridgeStyle?: StonebridgeStyle;
  cx: number;
  cy: number;
};

export type GroundLayers = Partial<Record<'base' | 'woods' | 'flow' | 'rocks', ImageBitmap>>;

// One worker lives for one run. Rebuild the seeded network once instead of
// copying thousands of river samples across threads for each chunk.
let river: RiverNet | undefined;
self.onmessage = ({ data }: MessageEvent<GroundRequest>) => {
  const { biome, levelId, seed, bridgeStyle, cx, cy } = data;
  if (biome === 'river') river ??= bridgeStyle ? new StonebridgeRiverNet(bridgeStyle) : generateRiverNet(seed);
  const layers: GroundLayers = {};
  const paint = (layer: keyof GroundLayers, canvas: ReturnType<typeof drawGroundBase>) => {
    if (canvas) layers[layer] = (canvas as OffscreenCanvas).transferToImageBitmap();
  };
  paint('base', drawGroundBase(biome, levelId, river, cx, cy, CFG.chunkSize, CFG.tile));
  if (river) {
    paint('woods', drawRiverWoodsChunk(river, cx, cy, CFG.chunkSize));
    if (data.flow) paint('flow', drawRiverFlowChunk(river, cx, cy, CFG.chunkSize));
    if (river instanceof StonebridgeRiverNet) paint('rocks', createStonebridgeRockChunk(river, cx, cy, CFG.chunkSize));
  }
  self.postMessage(layers, { transfer: Object.values(layers) });
};
