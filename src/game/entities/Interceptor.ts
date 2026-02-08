/**
 * Interceptor entity - Travels upward to target position and spawns explosion.
 */

import { Entity } from '../../config/types';
import { INTERCEPTOR_SPEED } from '../../config/constants';
import { distance } from '../../util/Math';

export class Interceptor implements Entity {
  x: number;
  y: number;
  alive: boolean = true;

  private targetX: number;
  private targetY: number;
  private vx: number;
  private vy: number;
  private reachedTarget: boolean = false;

  constructor(startX: number, startY: number, targetX: number, targetY: number) {
    this.x = startX;
    this.y = startY;
    this.targetX = targetX;
    this.targetY = targetY;

    // Calculate velocity to reach target
    const dx = targetX - startX;
    const dy = targetY - startY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > 0) {
      this.vx = (dx / dist) * INTERCEPTOR_SPEED;
      this.vy = (dy / dist) * INTERCEPTOR_SPEED;
    } else {
      this.vx = 0;
      this.vy = -INTERCEPTOR_SPEED; // Default: straight up
    }
  }

  update(dt: number): void {
    if (!this.alive || this.reachedTarget) return;

    // Move toward target
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Check if reached target (within small threshold)
    const dist = distance(this.x, this.y, this.targetX, this.targetY);
    if (dist < 10) {
      this.reachedTarget = true;
      this.alive = false; // Will be replaced by explosion
    }

    // Failsafe: if goes off screen, mark as dead
    if (this.y < -50 || this.x < -50 || this.x > 2000) {
      this.alive = false;
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    if (!this.alive) return;

    // Draw interceptor as a line with trail
    ctx.strokeStyle = '#0ff';
    ctx.lineWidth = 2;

    // Trail (line from current position back along velocity)
    const trailLength = 20;
    const trailX = this.x - (this.vx / INTERCEPTOR_SPEED) * trailLength;
    const trailY = this.y - (this.vy / INTERCEPTOR_SPEED) * trailLength;

    ctx.beginPath();
    ctx.moveTo(trailX, trailY);
    ctx.lineTo(this.x, this.y);
    ctx.stroke();

    // Tip (circle)
    ctx.fillStyle = '#0ff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  hasReachedTarget(): boolean {
    return this.reachedTarget;
  }

  getTarget(): { x: number; y: number } {
    return { x: this.targetX, y: this.targetY };
  }
}
