/**
 * World - Entity management, collision detection, and game simulation.
 */

import { City } from './entities/City';
import { Missile } from './entities/Missile';
import { Interceptor } from './entities/Interceptor';
import { Explosion } from './entities/Explosion';
import { CITY_POSITIONS, GROUND_Y, CITY_COUNT, CANVAS_WIDTH } from '../config/constants';
import { AudioBus } from '../audio/AudioBus';

export class World {
  // Entities
  private cities: City[] = [];
  private missiles: Missile[] = [];
  private interceptors: Interceptor[] = [];
  private explosions: Explosion[] = [];

  // Object pool for explosions
  private explosionPool: Explosion[] = [];

  // Stats
  private missilesDestroyed: number = 0;

  // Blast boost multiplier (default 1.0, can be increased by directives)
  private blastBoostMultiplier: number = 1.0;

  constructor() {
    this.initCities();
    this.initExplosionPool();
  }

  private initCities(): void {
    for (let i = 0; i < CITY_COUNT; i++) {
      const pos = CITY_POSITIONS[i];
      this.cities.push(new City(i, pos.x, pos.y));
    }
  }

  private initExplosionPool(): void {
    // Pre-allocate 20 explosions for object pooling
    for (let i = 0; i < 20; i++) {
      this.explosionPool.push(new Explosion(0, 0));
    }
  }

  update(dt: number): void {
    // Update all entities
    this.cities.forEach((city) => city.update(dt));
    this.missiles.forEach((missile) => missile.update(dt));
    this.interceptors.forEach((interceptor) => interceptor.update(dt));
    this.explosions.forEach((explosion) => explosion.update(dt));

    // Check for missile splitting (splitters)
    this.checkMissileSplitting();

    // Check for interceptors reaching target
    this.checkInterceptorTargets();

    // Check collisions
    this.checkExplosionCollisions();
    this.checkMissileImpacts();

    // Remove dead entities
    this.missiles = this.missiles.filter((m) => m.alive);
    this.interceptors = this.interceptors.filter((i) => i.alive);
    this.explosions = this.explosions.filter((e) => {
      if (!e.alive) {
        this.explosionPool.push(e); // Return to pool
        return false;
      }
      return true;
    });
  }

  render(ctx: CanvasRenderingContext2D): void {
    // Render in order: cities, missiles, interceptors, explosions
    this.cities.forEach((city) => city.render(ctx));
    this.missiles.forEach((missile) => missile.render(ctx));
    this.interceptors.forEach((interceptor) => interceptor.render(ctx));
    this.explosions.forEach((explosion) => explosion.render(ctx));
  }

  private checkInterceptorTargets(): void {
    this.interceptors.forEach((interceptor) => {
      if (interceptor.hasReachedTarget()) {
        const target = interceptor.getTarget();
        this.spawnExplosion(target.x, target.y);
        AudioBus.playIntercept();
        // Note: interceptor already set alive = false when it reached target
      }
    });
  }

  private checkMissileSplitting(): void {
    // Check for splitters that should split
    const newMissiles: Missile[] = [];

    this.missiles.forEach((missile) => {
      if (missile.shouldSplit()) {
        const children = missile.createSplitChildren();
        newMissiles.push(...children);
        // Parent missile is now dead (set by createSplitChildren)
      }
    });

    // Add new missiles from splits
    this.missiles.push(...newMissiles);
  }

  private checkExplosionCollisions(): void {
    // For each active explosion, check collision with missiles
    this.explosions.forEach((explosion) => {
      if (!explosion.isActive()) return;

      this.missiles.forEach((missile) => {
        if (!missile.alive) return;

        const pos = missile.getPosition();
        if (explosion.containsPoint(pos.x, pos.y)) {
          missile.alive = false;
          this.missilesDestroyed++;
        }
      });
    });
  }

  private checkMissileImpacts(): void {
    // Check if missiles hit the ground (and which city zone)
    this.missiles.forEach((missile) => {
      if (!missile.alive) return;

      const pos = missile.getPosition();
      if (pos.y >= GROUND_Y - 10) {
        missile.alive = false;

        // Determine which city was hit
        const cityIndex = missile.getTargetCityIndex();
        if (cityIndex >= 0 && cityIndex < this.cities.length) {
          this.cities[cityIndex].takeDamage(1);
          AudioBus.playImpact();
        }
      }
    });
  }

  private spawnExplosion(x: number, y: number): void {
    // Try to get from pool, otherwise create new
    let explosion = this.explosionPool.pop();
    if (explosion) {
      explosion.reset(x, y, this.blastBoostMultiplier);
    } else {
      explosion = new Explosion(x, y, this.blastBoostMultiplier);
    }
    this.explosions.push(explosion);
  }

  setBlastBoostMultiplier(multiplier: number): void {
    this.blastBoostMultiplier = multiplier;
  }

  // Public methods for game control

  spawnMissile(targetCityIndex?: number, speed?: number, type: 'strike' | 'splitter' = 'strike'): void {
    // Random spawn position at top of screen
    const x = Math.random() * CANVAS_WIDTH;
    const y = 0;

    // Target random city if not specified
    const cityIndex =
      targetCityIndex !== undefined ? targetCityIndex : Math.floor(Math.random() * CITY_COUNT);

    const targetPos = CITY_POSITIONS[cityIndex];
    const targetX = targetPos.x + Math.random() * 200; // Random position within city zone

    const missileType = type === 'splitter' ? 'SPLITTER' : 'STRIKE';
    this.missiles.push(new Missile(x, y, targetX, cityIndex, speed, missileType));
  }

  fireInterceptor(targetX: number, targetY: number): void {
    // Interceptors launch from bottom center
    const startX = CANVAS_WIDTH / 2;
    const startY = GROUND_Y;

    this.interceptors.push(new Interceptor(startX, startY, targetX, targetY));
  }

  getCities(): City[] {
    return this.cities;
  }

  getTotalCityDamage(): number {
    return this.cities.reduce((sum, city) => sum + city.getHitsTaken(), 0);
  }

  areAllCitiesDestroyed(): boolean {
    return this.cities.every((city) => city.isDestroyed);
  }

  getMissilesDestroyed(): number {
    return this.missilesDestroyed;
  }

  getActiveMissileCount(): number {
    return this.missiles.length;
  }

  reset(): void {
    // Reset cities
    this.cities = [];
    this.initCities();

    // Clear all entities
    this.missiles = [];
    this.interceptors = [];
    this.explosions = [];

    // Reset pool (return all explosions to pool)
    this.explosions.forEach((e) => this.explosionPool.push(e));
    this.explosions = [];

    // Reset stats
    this.missilesDestroyed = 0;

    // Reset blast boost
    this.blastBoostMultiplier = 1.0;
  }
}
