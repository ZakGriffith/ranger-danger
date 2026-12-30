import type { WaveState } from './WaveState';

export type MeadowKind = 'snake' | 'badger' | 'rat';
export type IncomingPack = {
  angle: number;
  groups: { kind: MeadowKind; count: number }[];
};

// The HUD's 1× speed advances the simulation by 1.25 seconds per second.
const SECOND = 1250;
const PACK_WARNING_MS = 4 * SECOND;

function composition(wave: number, index: number, spawned: number, quota: number): IncomingPack['groups'] {
  const remaining = quota - spawned;
  const size = (wave === 0 ? 6 : 8) + Math.floor(4 * spawned / quota);
  // Split a short tail between the final two packs instead of sending one straggler.
  const count = remaining <= size ? remaining : Math.min(size, remaining - 5);
  const mix: (number | 'rats')[] = wave === 0 ? [2, 0, 3, 'rats', 2] : [3, 'rats', 4];
  const badgers = mix[index % mix.length];
  if (badgers === 'rats') return [{ kind: 'rat', count }];
  const groups: IncomingPack['groups'] = [{ kind: 'snake', count: count - badgers }];
  if (badgers) groups.push({ kind: 'badger', count: badgers });
  return groups;
}

export class MeadowPackState {
  private wave = -1;
  private index = 0;
  private nextAt = 0;
  incoming?: IncomingPack;

  advance(time: number, state: WaveState, quota: number): IncomingPack | undefined {
    const { wave, waveStartAt, waveBreakUntil, waveSpawned } = state;
    if (waveStartAt === Infinity || waveSpawned >= quota) return;
    if (wave !== this.wave) {
      this.wave = wave;
      this.index = 0;
      // Finishing training skips the build break. Still give the full first warning.
      this.nextAt = Math.max(waveStartAt, waveBreakUntil, time + PACK_WARNING_MS);
    }
    if (!this.incoming && time >= this.nextAt - PACK_WARNING_MS) {
      // A skipped update must not release an unannounced pack.
      if (time >= this.nextAt) this.nextAt = time + PACK_WARNING_MS;
      this.incoming = {
        angle: Math.random() * 2 * Math.PI,
        groups: composition(wave, this.index, waveSpawned, quota),
      };
    }
    if (!this.incoming || time < this.nextAt) return;

    const pack = this.incoming;
    this.incoming = undefined;
    this.index++;
    const progress = waveSpawned / quota;
    const seconds = wave === 0 ? 11 - 4 * progress : 8 - 2.5 * progress;
    this.nextAt += Math.round(seconds * SECOND);
    return pack;
  }
}
