/**
 * Math utilities for game calculations.
 */

/**
 * Linear interpolation between two values.
 */
export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t;
}

/**
 * Clamp a value between min and max.
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Calculate distance between two points.
 */
export function distance(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Calculate angle from point 1 to point 2 in radians.
 */
export function angle(x1: number, y1: number, x2: number, y2: number): number {
  return Math.atan2(y2 - y1, x2 - x1);
}

/**
 * Seeded random number generator (for deterministic gameplay/debug).
 */
export class SeededRandom {
  private seed: number;

  constructor(seed: number = Date.now()) {
    this.seed = seed;
  }

  /**
   * Get next random number between 0 and 1.
   */
  next(): number {
    // Simple LCG algorithm
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }

  /**
   * Get random number between min and max (inclusive).
   */
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /**
   * Get random integer between min and max (inclusive).
   */
  int(min: number, max: number): number {
    return Math.floor(this.range(min, max + 1));
  }

  /**
   * Get random element from array.
   */
  choice<T>(array: T[]): T {
    return array[this.int(0, array.length - 1)];
  }

  /**
   * Reset seed.
   */
  setSeed(seed: number): void {
    this.seed = seed;
  }
}

// Global RNG instance (use Math.random() for non-deterministic)
export const RNG = new SeededRandom();
