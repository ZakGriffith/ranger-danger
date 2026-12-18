import type { GroundRequest, GroundLayers } from '../assets/art/ground.worker';

type Chunk = { cx: number; cy: number };

type PreparedChunk = Chunk & { layers?: GroundLayers };

export function releaseLayers(layers?: GroundLayers) {
  if (layers) for (const bitmap of Object.values(layers)) bitmap.close();
}

export function chunkCenter(position: number, extent: number) {
  // Spawn is on a four-chunk corner. Keep the same loaded window for the
  // first half chunk in every direction, including negative coordinates.
  return Math.floor(position / extent + 0.5);
}

export class GroundStream {
  private painting?: Chunk;
  private ready?: PreparedChunk;

  constructor(private readonly world: Omit<GroundRequest, 'cx' | 'cy'>, private worker?: Worker) {
    if (!worker) return;
    worker.onmessage = ({ data }: MessageEvent<GroundLayers>) => {
      this.ready = { ...this.painting!, layers: data };
      this.painting = undefined;
    };
    worker.onerror = () => {
      worker.terminate();
      this.worker = undefined;
      this.ready = this.painting;
      this.painting = undefined;
    };
  }

  // At most one painting and one texture upload per frame. Keep the rest
  // in the distance-sorted queue so a turn can change their priority.
  next(queue: Chunk[], cached: (chunk: Chunk) => boolean): PreparedChunk | undefined {
    if (this.painting) return;
    const result = this.ready;
    this.ready = undefined;
    const next = queue[0];
    if (next && this.worker && !cached(next)) {
      this.painting = queue.shift()!;
      this.worker.postMessage({ ...this.world, ...this.painting } satisfies GroundRequest);
    } else if (!result && next) {
      return queue.shift();
    }
    return result;
  }

  destroy() {
    this.worker?.terminate();
    releaseLayers(this.ready?.layers);
  }
}
