/**
 * Explosion entity - Expanding ring that destroys missiles.
 * Lifecycle: expand → linger at max radius → fade out
 */

import { Entity } from '../../config/types';
import {
  EXPLOSION_EXPAND_SPEED,
  EXPLOSION_MAX_RADIUS,
  EXPLOSION_LINGER_TIME,
  EXPLOSION_FADE_TIME,
} from '../../config/constants';

type ExplosionPhase = 'expanding' | 'lingering' | 'fading';

export class Explosion implements Entity {
  x: number;
  y: number;
  alive: boolean = true;

  private currentRadius: number = 0;
  private maxRadius: number = EXPLOSION_MAX_RADIUS;
  private phase: ExplosionPhase = 'expanding';
  private phaseTimer: number = 0;
  private alpha: number = 1.0;

  constructor(x: number, y: number, radiusMultiplier: number = 1.0) {
    this.x = x;
    this.y = y;
    this.maxRadius = EXPLOSION_MAX_RADIUS * radiusMultiplier;
  }

  update(dt: number): void {
    if (!this.alive) return;

    switch (this.phase) {
      case 'expanding':
        this.currentRadius += EXPLOSION_EXPAND_SPEED * dt;
        if (this.currentRadius >= this.maxRadius) {
          this.currentRadius = this.maxRadius;
          this.phase = 'lingering';
          this.phaseTimer = 0;
        }
        break;

      case 'lingering':
        this.phaseTimer += dt;
        if (this.phaseTimer >= EXPLOSION_LINGER_TIME) {
          this.phase = 'fading';
          this.phaseTimer = 0;
        }
        break;

      case 'fading':
        this.phaseTimer += dt;
        this.alpha = 1.0 - this.phaseTimer / EXPLOSION_FADE_TIME;
        if (this.phaseTimer >= EXPLOSION_FADE_TIME) {
          this.alive = false;
        }
        break;
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    if (!this.alive) return;

    ctx.save();
    ctx.globalAlpha = this.alpha;

    // Outer ring
    ctx.strokeStyle = '#0ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.currentRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Inner ring (slightly smaller, brighter)
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.currentRadius * 0.7, 0, Math.PI * 2);
    ctx.stroke();

    // Core (bright dot at center during expand/linger)
    if (this.phase !== 'fading') {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(this.x, this.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Check if a point is within the explosion radius.
   * Only returns true during expanding and lingering phases (not during fade).
   */
  containsPoint(x: number, y: number): boolean {
    if (this.phase === 'fading') return false;

    const dx = x - this.x;
    const dy = y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    return dist <= this.currentRadius;
  }

  getCurrentRadius(): number {
    return this.currentRadius;
  }

  isActive(): boolean {
    return this.phase !== 'fading';
  }

  // Object pooling support
  reset(x: number, y: number, radiusMultiplier: number = 1.0): void {
    this.x = x;
    this.y = y;
    this.alive = true;
    this.currentRadius = 0;
    this.maxRadius = EXPLOSION_MAX_RADIUS * radiusMultiplier;
    this.phase = 'expanding';
    this.phaseTimer = 0;
    this.alpha = 1.0;
  }
}
