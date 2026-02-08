/**
 * Floating ember particle system.
 * Spawns more embers as city damage increases, creating atmospheric dread.
 */

import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../config/constants';

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  brightness: number;
  life: number;
  maxLife: number;
}

export class Embers {
  private embers: Ember[] = [];
  private spawnTimer: number = 0;

  update(dt: number, damageIntensity: number): void {
    // Spawn rate increases with damage (0-24 hits)
    const spawnRate = damageIntensity * 0.5; // 0 to 12 embers per second at max damage

    if (spawnRate > 0) {
      this.spawnTimer += dt;
      const spawnInterval = 1 / spawnRate;

      while (this.spawnTimer >= spawnInterval) {
        this.spawnTimer -= spawnInterval;
        this.spawnEmber();
      }
    }

    // Update existing embers
    this.embers.forEach((ember) => {
      ember.x += ember.vx * dt;
      ember.y += ember.vy * dt;
      ember.life -= dt;

      // Drift slightly
      ember.vx += (Math.random() - 0.5) * 10 * dt;
      ember.vy += (Math.random() - 0.5) * 5 * dt;

      // Clamp velocity
      ember.vx = Math.max(-30, Math.min(30, ember.vx));
      ember.vy = Math.max(-50, Math.min(20, ember.vy));
    });

    // Remove dead embers or those that went off-screen
    this.embers = this.embers.filter(
      (e) =>
        e.life > 0 &&
        e.x >= -20 &&
        e.x <= CANVAS_WIDTH + 20 &&
        e.y >= -20 &&
        e.y <= CANVAS_HEIGHT + 20
    );
  }

  render(ctx: CanvasRenderingContext2D): void {
    ctx.save();

    this.embers.forEach((ember) => {
      const alpha = (ember.life / ember.maxLife) * ember.brightness;

      // Ember glow
      const gradient = ctx.createRadialGradient(ember.x, ember.y, 0, ember.x, ember.y, ember.size * 2);
      gradient.addColorStop(0, `rgba(255, 150, 80, ${alpha * 0.8})`);
      gradient.addColorStop(0.5, `rgba(255, 100, 50, ${alpha * 0.4})`);
      gradient.addColorStop(1, `rgba(255, 50, 20, 0)`);

      ctx.fillStyle = gradient;
      ctx.fillRect(ember.x - ember.size * 2, ember.y - ember.size * 2, ember.size * 4, ember.size * 4);

      // Bright center
      ctx.fillStyle = `rgba(255, 220, 180, ${alpha})`;
      ctx.fillRect(ember.x - ember.size / 2, ember.y - ember.size / 2, ember.size, ember.size);
    });

    ctx.restore();
  }

  private spawnEmber(): void {
    // Spawn from top or sides
    let x: number, y: number;

    if (Math.random() < 0.7) {
      // From top
      x = Math.random() * CANVAS_WIDTH;
      y = -10;
    } else {
      // From sides
      x = Math.random() < 0.5 ? -10 : CANVAS_WIDTH + 10;
      y = Math.random() * CANVAS_HEIGHT * 0.5;
    }

    this.embers.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 20,
      vy: Math.random() * 30 + 10, // Mostly downward
      size: Math.random() * 2 + 1,
      brightness: Math.random() * 0.6 + 0.3,
      life: Math.random() * 8 + 5,
      maxLife: 10,
    });
  }

  reset(): void {
    this.embers = [];
    this.spawnTimer = 0;
  }
}
