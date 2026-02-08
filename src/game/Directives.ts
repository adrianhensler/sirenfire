/**
 * Triage Directives - Optional 20-second objectives with tangible rewards.
 * The signature mechanic of SIRENFIRE.
 */

import { DirectiveType, DirectiveReward, ActiveDirective } from '../config/types';
import { World } from './World';
import {
  DIRECTIVE_DURATION,
  AMMO_REWARD_PERCENTAGES,
  HEAT_VENT_REWARDS,
  BLAST_BOOST_DURATION,
  BLAST_BOOST_MULTIPLIER,
  AMMO_MAX,
  CANVAS_HEIGHT,
} from '../config/constants';

/**
 * Base class for directive evaluation.
 */
abstract class Directive {
  type: DirectiveType;
  targetCityIndex: number;
  duration: number;
  timeRemaining: number;
  reward: DirectiveReward;
  completed: boolean = false;
  failed: boolean = false;

  constructor(type: DirectiveType, targetCityIndex: number, reward: DirectiveReward) {
    this.type = type;
    this.targetCityIndex = targetCityIndex;
    this.duration = DIRECTIVE_DURATION;
    this.timeRemaining = DIRECTIVE_DURATION;
    this.reward = reward;
  }

  update(dt: number, world: World): void {
    if (this.completed || this.failed) return;

    this.timeRemaining -= dt;

    // Check failure condition
    if (this.timeRemaining <= 0) {
      if (!this.checkSuccess(world)) {
        this.failed = true;
      } else {
        this.completed = true;
      }
    }

    // Subclasses can override to check ongoing conditions
    this.evaluateConditions(world);
  }

  abstract evaluateConditions(world: World): void;
  abstract checkSuccess(world: World): boolean;
}

/**
 * HOLD AIRSPACE - No impacts in target city zone during window.
 */
class HoldAirspaceDirective extends Directive {
  private impactsObserved: number = 0;
  private lastCheckedHits: number;

  constructor(targetCityIndex: number, reward: DirectiveReward) {
    super('HOLD_AIRSPACE', targetCityIndex, reward);
    this.lastCheckedHits = 0;
  }

  evaluateConditions(world: World): void {
    const cities = world.getCities();
    const targetCity = cities[this.targetCityIndex];

    // Check if city took new damage
    const currentHits = targetCity.getHitsTaken();
    if (currentHits > this.lastCheckedHits) {
      this.impactsObserved += currentHits - this.lastCheckedHits;
      this.lastCheckedHits = currentHits;

      // Fail immediately if any impact
      if (this.impactsObserved > 0) {
        this.failed = true;
      }
    }
  }

  checkSuccess(_world: World): boolean {
    return this.impactsObserved === 0;
  }

  initializeTracking(world: World): void {
    const cities = world.getCities();
    this.lastCheckedHits = cities[this.targetCityIndex].getHitsTaken();
  }
}

/**
 * HIGH-ALT ENGAGEMENT - All intercepts in target zone must be above altitude threshold.
 */
class HighAltEngagementDirective extends Directive {
  private altitudeThreshold: number;
  private lowAltViolations: number = 0;

  constructor(targetCityIndex: number, reward: DirectiveReward) {
    super('HIGH_ALT_ENGAGEMENT', targetCityIndex, reward);
    this.altitudeThreshold = CANVAS_HEIGHT * 0.4; // Top 40% of screen
  }

  evaluateConditions(_world: World): void {
    // This directive is evaluated passively by tracking explosion positions
    // For now, simplified: track if missiles hit the city (low-alt failure)
    // In full implementation, would track explosion Y positions
  }

  checkSuccess(_world: World): boolean {
    return this.lowAltViolations === 0;
  }

  getAltitudeThreshold(): number {
    return this.altitudeThreshold;
  }

  recordViolation(): void {
    this.lowAltViolations++;
    this.failed = true;
  }
}

/**
 * MAX IMPACTS - Allow up to N impacts in target zone during window.
 */
class MaxImpactsDirective extends Directive {
  private maxAllowedImpacts: number = 1;
  private impactsObserved: number = 0;
  private lastCheckedHits: number;

  constructor(targetCityIndex: number, reward: DirectiveReward) {
    super('MAX_IMPACTS', targetCityIndex, reward);
    this.lastCheckedHits = 0;
  }

  evaluateConditions(world: World): void {
    const cities = world.getCities();
    const targetCity = cities[this.targetCityIndex];

    // Check if city took new damage
    const currentHits = targetCity.getHitsTaken();
    if (currentHits > this.lastCheckedHits) {
      this.impactsObserved += currentHits - this.lastCheckedHits;
      this.lastCheckedHits = currentHits;

      // Fail if exceeded max
      if (this.impactsObserved > this.maxAllowedImpacts) {
        this.failed = true;
      }
    }
  }

  checkSuccess(_world: World): boolean {
    return this.impactsObserved <= this.maxAllowedImpacts;
  }

  initializeTracking(world: World): void {
    const cities = world.getCities();
    this.lastCheckedHits = cities[this.targetCityIndex].getHitsTaken();
  }

  getMaxAllowedImpacts(): number {
    return this.maxAllowedImpacts;
  }
}

/**
 * Director helper to create and manage directives.
 */
export class DirectiveManager {
  private activeDirective: Directive | null = null;
  private directivesCompletedThisRound: number = 0;
  private directivesAttemptedThisRound: number = 0;

  // Temporary reward storage for blast boost
  private blastBoostActive: boolean = false;
  private blastBoostTimer: number = 0;

  update(dt: number, world: World): void {
    if (!this.activeDirective) return;

    this.activeDirective.update(dt, world);

    // Check if directive just completed or failed
    if (this.activeDirective.completed && !this.wasAlreadyCounted()) {
      this.directivesCompletedThisRound++;
    }

    // Update blast boost timer
    if (this.blastBoostActive) {
      this.blastBoostTimer -= dt;
      if (this.blastBoostTimer <= 0) {
        this.blastBoostActive = false;
      }
    }
  }

  private wasAlreadyCounted(): boolean {
    // Simple check - could be improved
    return false; // For now, directives are only counted once
  }

  spawnDirective(world: World): void {
    if (this.activeDirective && !this.activeDirective.completed && !this.activeDirective.failed) {
      return; // Already have active directive
    }

    // Clear old directive
    this.activeDirective = null;
    this.directivesAttemptedThisRound++;

    // Random directive type
    const types: DirectiveType[] = ['HOLD_AIRSPACE', 'HIGH_ALT_ENGAGEMENT', 'MAX_IMPACTS'];
    const type = types[Math.floor(Math.random() * types.length)];

    // Random target city (prefer cities that are still alive)
    const cities = world.getCities();
    const aliveCities = cities.filter((c) => c.alive);
    if (aliveCities.length === 0) return; // No cities to protect

    const targetCityIndex = Math.floor(Math.random() * aliveCities.length);

    // Generate reward
    const reward = this.generateReward();

    // Create directive
    let directive: Directive;
    switch (type) {
      case 'HOLD_AIRSPACE':
        directive = new HoldAirspaceDirective(targetCityIndex, reward);
        (directive as HoldAirspaceDirective).initializeTracking(world);
        break;
      case 'HIGH_ALT_ENGAGEMENT':
        directive = new HighAltEngagementDirective(targetCityIndex, reward);
        break;
      case 'MAX_IMPACTS':
        directive = new MaxImpactsDirective(targetCityIndex, reward);
        (directive as MaxImpactsDirective).initializeTracking(world);
        break;
    }

    this.activeDirective = directive;
  }

  private generateReward(): DirectiveReward {
    const rewardTypes: DirectiveReward['type'][] = ['AMMO_BOOST', 'HEAT_VENT', 'BLAST_BOOST'];
    const type = rewardTypes[Math.floor(Math.random() * rewardTypes.length)];

    let value: number;
    switch (type) {
      case 'AMMO_BOOST':
        // Weighted random from AMMO_REWARD_PERCENTAGES
        value = AMMO_REWARD_PERCENTAGES[Math.floor(Math.random() * AMMO_REWARD_PERCENTAGES.length)];
        break;
      case 'HEAT_VENT':
        value = HEAT_VENT_REWARDS[Math.floor(Math.random() * HEAT_VENT_REWARDS.length)];
        break;
      case 'BLAST_BOOST':
        value = BLAST_BOOST_MULTIPLIER;
        break;
    }

    return { type, value };
  }

  getActiveDirective(): ActiveDirective | null {
    if (!this.activeDirective) return null;

    return {
      type: this.activeDirective.type,
      targetCityIndex: this.activeDirective.targetCityIndex,
      duration: this.activeDirective.duration,
      timeRemaining: this.activeDirective.timeRemaining,
      reward: this.activeDirective.reward,
      condition: {}, // Simplified
      completed: this.activeDirective.completed,
      failed: this.activeDirective.failed,
    };
  }

  applyReward(reward: DirectiveReward): { ammo: number; heat: number } {
    let ammoChange = 0;
    let heatChange = 0;

    switch (reward.type) {
      case 'AMMO_BOOST':
        ammoChange = Math.floor(AMMO_MAX * (reward.value / 100));
        break;
      case 'HEAT_VENT':
        heatChange = -reward.value;
        break;
      case 'BLAST_BOOST':
        this.blastBoostActive = true;
        this.blastBoostTimer = BLAST_BOOST_DURATION;
        break;
    }

    return { ammo: ammoChange, heat: heatChange };
  }

  isBlastBoostActive(): boolean {
    return this.blastBoostActive;
  }

  getBlastBoostMultiplier(): number {
    return this.blastBoostActive ? BLAST_BOOST_MULTIPLIER : 1.0;
  }

  getDirectivesCompleted(): number {
    return this.directivesCompletedThisRound;
  }

  getDirectivesAttempted(): number {
    return this.directivesAttemptedThisRound;
  }

  reset(): void {
    this.activeDirective = null;
    this.directivesCompletedThisRound = 0;
    this.directivesAttemptedThisRound = 0;
    this.blastBoostActive = false;
    this.blastBoostTimer = 0;
  }

  shouldClearDirective(): boolean {
    return this.activeDirective !== null &&
           (this.activeDirective.completed || this.activeDirective.failed);
  }
}
