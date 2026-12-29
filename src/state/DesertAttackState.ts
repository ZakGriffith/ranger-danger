export type DesertAttack = 'sting' | 'charge' | 'needles' | 'lunge' | 'sand_hand' | 'slam' | 'solar' | 'quake';

export class DesertAttackState {
  phase: 'pursuit' | 'windup' | 'active' | 'recovery' = 'pursuit';
  attack: DesertAttack = 'sting';
  until = 0;
  private windupDuration = 0;
  nextAttack = 0;
  x = 0;
  y = 0;
  angle = 0;
  hit = false;

  windUp(attack: DesertAttack, now: number, duration: number, x: number, y: number, angle: number) {
    this.phase = 'windup';
    this.windupDuration = duration;
    this.attack = attack;
    this.until = now + duration;
    this.x = x; this.y = y; this.angle = angle;
    this.hit = false;
  }

  windupProgress(time: number) { return 1 - (this.until - time) / this.windupDuration; }

  recordHit() { this.hit = true; }

  strike(now: number, duration: number) { this.phase = 'active'; this.until = now + duration; }
  recover(now: number) { this.phase = 'recovery'; this.until = now + 450; }
  pursue(now: number, cooldown: number) { this.phase = 'pursuit'; this.nextAttack = now + cooldown; }
}
