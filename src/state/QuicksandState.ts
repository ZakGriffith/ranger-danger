export const QUICKSAND = { speedMultiplier: .35, sinkMs: 9000, recoverMs: 1500 };

export class QuicksandState {
  progress = 0;
  inside = false;

  advance(inside: boolean, delta: number) {
    this.inside = inside;
    this.progress = Math.max(0, Math.min(1, this.progress + delta / (inside ? QUICKSAND.sinkMs : -QUICKSAND.recoverMs)));
    return this.progress === 1;
  }

  get speedMultiplier() { return this.inside ? QUICKSAND.speedMultiplier : 1; }
  get secondsLeft() { return Math.ceil((1 - this.progress) * QUICKSAND.sinkMs / 1000); }
}
