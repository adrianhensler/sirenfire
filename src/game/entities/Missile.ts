/**
 * Missile entities.
 * Strike: Falls straight down with drift toward target.
 * Splitter: Like Strike until split altitude, then splits into 3 children.
 */

import { Entity, MissileType } from '../../config/types';
import {
  MISSILE_BASE_SPEED,
  MISSILE_DRIFT_MAX,
  GROUND_Y,
  SPLITTER_SPLIT_HEIGHT_RATIO,
  SPLITTER_CHILD_SPEED_MULT,
  SPLITTER_CHILD_SPREAD,
  CANVAS_HEIGHT,
} from '../../config/constants';

export class Missile implements Entity {
  x: number;
  y: number;
  alive: boolean = true;

  private targetX: number;
  private targetCityIndex: number;
  private speed: number;
  private type: MissileType;
  private hasSplit: boolean = false; // For splitters

  constructor(
    x: number,
    y: number,
    targetX: number,
    targetCityIndex: number,
    speed: number = MISSILE_BASE_SPEED,
    type: MissileType = 'STRIKE'
  ) {
    this.x = x;
    this.y = y;
    this.targetX = targetX;
    this.targetCityIndex = targetCityIndex;
    this.speed = speed;
    this.type = type;
  }

  update(dt: number): void {
    if (!this.alive) return;

    // Move downward
    this.y += this.speed * dt;

    // Drift toward target horizontally (subtle homing)
    const dx = this.targetX - this.x;
    const driftAmount = Math.min(Math.abs(dx), MISSILE_DRIFT_MAX * dt);
    this.x += Math.sign(dx) * driftAmount;

    // Check if reached ground
    if (this.y >= GROUND_Y) {
      this.alive = false;
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    if (!this.alive) return;

    // Different visuals for splitters
    const color = this.type === 'SPLITTER' ? '#ff0' : '#f00';

    ctx.strokeStyle = color;
    ctx.lineWidth = 2;

    // Trail (short line upward from tip)
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x, this.y - 15);
    ctx.stroke();

    // Warhead (circle at tip, larger for splitters)
    ctx.fillStyle = color;
    ctx.beginPath();
    const size = this.type === 'SPLITTER' ? 5 : 4;
    ctx.arc(this.x, this.y, size, 0, Math.PI * 2);
    ctx.fill();

    // Visual indicator for splitters (small cross)
    if (this.type === 'SPLITTER' && !this.hasSplit) {
      ctx.strokeStyle = '#ff0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(this.x - 3, this.y);
      ctx.lineTo(this.x + 3, this.y);
      ctx.moveTo(this.x, this.y - 3);
      ctx.lineTo(this.x, this.y + 3);
      ctx.stroke();
    }
  }

  /**
   * Check if splitter should split now.
   */
  shouldSplit(): boolean {
    if (this.type !== 'SPLITTER') return false;
    if (this.hasSplit) return false;

    const splitAltitude = CANVAS_HEIGHT * SPLITTER_SPLIT_HEIGHT_RATIO;
    return this.y >= splitAltitude;
  }

  /**
   * Generate child missiles for splitting.
   * Returns 3 new missiles with offset targets.
   */
  createSplitChildren(): Missile[] {
    if (this.type !== 'SPLITTER' || this.hasSplit) return [];

    this.hasSplit = true;
    this.alive = false;

    const children: Missile[] = [];
    const childSpeed = this.speed * SPLITTER_CHILD_SPEED_MULT;

    // Create 3 children with spread targets
    for (let i = -1; i <= 1; i++) {
      const offsetX = i * SPLITTER_CHILD_SPREAD;
      const childTargetX = this.targetX + offsetX;

      children.push(
        new Missile(
          this.x,
          this.y,
          childTargetX,
          this.targetCityIndex,
          childSpeed,
          'STRIKE' // Children are regular strikes
        )
      );
    }

    return children;
  }

  getTargetCityIndex(): number {
    return this.targetCityIndex;
  }

  getType(): MissileType {
    return this.type;
  }

  // For collision detection
  getPosition(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }

  hasSplitAlready(): boolean {
    return this.hasSplit;
  }
}
