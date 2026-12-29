import { FRONTIER } from '../../state/frontier';
import { frontierGround } from './frontier/ground';
import { paintForestLandmarks } from './forestLandmarks';
import { paintStonebridgeChunk } from './stonebridge';
import { createDeepwoodGroundCanvas } from './deepwood/ground';
import { createCityGround } from './lostCity/ground';
import { DEEPWOOD_RUINS_ID, LOST_CITY_ID } from '../../levels';
import { StonebridgeRiverNet } from '../../terrain/stonebridge';
import { MEADOW_TILE_PX, drawMeadowChunk } from './groundMeadow';
import { FOREST_TILE_PX, drawForestChunk } from './groundForest';
import { INFECTED_TILE_PX, drawInfectedChunk } from './groundInfected';
import { CASTLE_TILE_PX, drawCastleChunk } from './groundCastle';
import { RIVER_TILE_PX, drawRiverChunk } from './groundRiver';
import { createFissuresGroundCanvas } from './fissures/ground';
import { createDunesGroundCanvas } from './sandDunes/ground';
import { createTempleGroundCanvas } from './desertTemple/ground';
import type { RiverNet } from './riverGeometry';
import { groundSurface } from './groundSurface';

export function drawGroundBase(
  biome: string, sceneLevelId: number, riverNet: RiverNet | null | undefined,
  chunkX: number, chunkY: number, chunkSize: number, tileSize: number,
) {
  const extent = chunkSize * tileSize;
  if (FRONTIER[sceneLevelId]) return frontierGround(sceneLevelId,chunkX,chunkY,extent);
  if (biome === 'forest' && sceneLevelId === DEEPWOOD_RUINS_ID) {
    return createDeepwoodGroundCanvas(chunkX * extent, chunkY * extent, extent);
  }
  if (biome === 'desert' && sceneLevelId === LOST_CITY_ID) {
    return createCityGround(chunkX * extent, chunkY * extent, extent);
  }
  if (biome === 'desert' && (sceneLevelId === 6 || sceneLevelId === 7 || sceneLevelId === 8)) {
    const paint = sceneLevelId === 6 ? createFissuresGroundCanvas : sceneLevelId === 7 ? createDunesGroundCanvas : createTempleGroundCanvas;
    return paint(chunkX * extent, chunkY * extent, extent);
  }
  const hd = biome === 'grasslands' ? { tilePx: MEADOW_TILE_PX, draw: drawMeadowChunk }
           : biome === 'forest' ? { tilePx: FOREST_TILE_PX, draw: drawForestChunk }
           : biome === 'infected' ? { tilePx: INFECTED_TILE_PX, draw: drawInfectedChunk }
           : biome === 'castle' ? { tilePx: CASTLE_TILE_PX, draw: drawCastleChunk }
           : biome === 'river' && riverNet ? { tilePx: RIVER_TILE_PX, draw: (buf: Uint8ClampedArray, size: number, x0: number, y0: number) => drawRiverChunk(buf, size, x0, y0, riverNet, riverNet instanceof StonebridgeRiverNet ? 'stonebridge' : 'riverlands') }
           : null;
  if (!hd) return null;
  const size = chunkSize * hd.tilePx;
  const canvas = groundSurface(size, size);
  const ctx = canvas.getContext('2d')!;
  const pixels = ctx.createImageData(size, size);
  hd.draw(pixels.data, size, chunkX * size, chunkY * size);
  ctx.putImageData(pixels, 0, 0);
  if (biome === 'forest') paintForestLandmarks(ctx, sceneLevelId, chunkX, chunkY, chunkSize, hd.tilePx);
  if (riverNet instanceof StonebridgeRiverNet) {
    paintStonebridgeChunk(ctx, chunkX * extent, chunkY * extent, extent, hd.tilePx / tileSize);
  }
  return canvas;
}
