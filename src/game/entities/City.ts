/**
 * City entity - Defensive target with 8-hit damage model.
 * Visual states: ONLINE → DEGRADED → CRITICAL → LOST
 */

import { Entity, CityState } from '../../config/types';
import {
  CITY_WIDTH,
  CITY_HEIGHT,
  CITY_TOTAL_HITS,
  CITY_ONLINE_THRESHOLD,
  CITY_DEGRADED_THRESHOLD,
  CITY_CRITICAL_THRESHOLD,
  CITY_LIGHT_SEGMENTS,
} from '../../config/constants';

export class City implements Entity {
  x: number;
  y: number;
  alive: boolean = true;

  private index: number;
  private hitsTaken: number = 0;

  constructor(index: number, x: number, y: number) {
    this.index = index;
    this.x = x;
    this.y = y;
  }

  get state(): CityState {
    if (this.hitsTaken >= CITY_TOTAL_HITS) return 'LOST';
    if (this.hitsTaken > CITY_CRITICAL_THRESHOLD) return 'CRITICAL';
    if (this.hitsTaken > CITY_DEGRADED_THRESHOLD) return 'DEGRADED';
    if (this.hitsTaken > CITY_ONLINE_THRESHOLD) return 'DEGRADED';
    return 'ONLINE';
  }

  get isDestroyed(): boolean {
    return this.hitsTaken >= CITY_TOTAL_HITS;
  }

  takeDamage(amount: number = 1): void {
    this.hitsTaken += amount;
    if (this.hitsTaken >= CITY_TOTAL_HITS) {
      this.alive = false;
    }
  }

  update(_dt: number): void {
    // Cities are static
  }

  render(ctx: CanvasRenderingContext2D): void {
    if (!this.alive) return;

    // Building outline
    ctx.strokeStyle = this.getOutlineColor();
    ctx.lineWidth = 2;
    ctx.strokeRect(this.x, this.y, CITY_WIDTH, CITY_HEIGHT);

    // Window light strips (8 segments)
    const segmentHeight = CITY_HEIGHT / CITY_LIGHT_SEGMENTS;
    const litSegments = CITY_LIGHT_SEGMENTS - this.hitsTaken;

    for (let i = 0; i < CITY_LIGHT_SEGMENTS; i++) {
      const segmentY = this.y + i * segmentHeight;

      // Bottom segments stay lit (damage from top down visually)
      const isLit = i >= (CITY_LIGHT_SEGMENTS - litSegments);

      ctx.fillStyle = isLit ? this.getLightColor() : '#111';
      ctx.fillRect(
        this.x + 10,
        segmentY + 2,
        CITY_WIDTH - 20,
        segmentHeight - 4
      );
    }

    // City label
    ctx.fillStyle = '#666';
    ctx.font = '14px "Courier New"';
    ctx.textAlign = 'center';
    ctx.fillText(
      `CITY-${this.index + 1}`,
      this.x + CITY_WIDTH / 2,
      this.y + CITY_HEIGHT + 20
    );

    // State indicator
    ctx.fillStyle = this.getStateColor();
    ctx.fillText(
      this.state,
      this.x + CITY_WIDTH / 2,
      this.y + CITY_HEIGHT + 35
    );
  }

  private getOutlineColor(): string {
    switch (this.state) {
      case 'ONLINE': return '#0f0';
      case 'DEGRADED': return '#ff0';
      case 'CRITICAL': return '#f80';
      case 'LOST': return '#f00';
    }
  }

  private getLightColor(): string {
    switch (this.state) {
      case 'ONLINE': return '#0f0';
      case 'DEGRADED': return '#ff0';
      case 'CRITICAL': return '#f80';
      case 'LOST': return '#f00';
    }
  }

  private getStateColor(): string {
    switch (this.state) {
      case 'ONLINE': return '#0f0';
      case 'DEGRADED': return '#ff0';
      case 'CRITICAL': return '#f80';
      case 'LOST': return '#f00';
    }
  }

  // Helper for collision detection
  containsPoint(x: number, y: number): boolean {
    return (
      x >= this.x &&
      x <= this.x + CITY_WIDTH &&
      y >= this.y &&
      y <= this.y + CITY_HEIGHT
    );
  }

  getHitsTaken(): number {
    return this.hitsTaken;
  }
}
