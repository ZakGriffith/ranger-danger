export type GroundContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export function groundSurface(width: number, height: number) {
  if (typeof document === 'undefined') return new OffscreenCanvas(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}
