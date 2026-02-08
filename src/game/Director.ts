/**
 * Director - Game pacing and spawn control.
 * Manages enemy spawn schedules, beat-based intensity, and difficulty escalation.
 */

import { World } from './World';
import { DirectiveManager } from './Directives';
import {
  SPAWN_SCHEDULES,
  BEAT_DURATION,
  BEAT_INTENSITY_WEIGHTS,
  MISSILE_BASE_SPEED,
  MISSILE_SPEED_INCREMENT,
  ROUND_DURATION,
  DIRECTIVES_PER_ROUND,
  DIRECTIVE_DURATION,
  DIRECTIVE_MIN_SPACING,
  DIRECTIVE_FIRST_DELAY,
} from '../config/constants';

interface SpawnEvent {
  time: number;
  type: 'strike' | 'splitter';
  targetCityIndex: number;
  speed: number;
}

export class Director {
  private currentRound: number = 1;
  private roundTime: number = 0;
  private spawnSchedule: SpawnEvent[] = [];
  private nextSpawnIndex: number = 0;
  private totalMissilesSpawned: number = 0; // For speed escalation

  // Directive management
  private directiveManager: DirectiveManager;
  private directiveSpawnTimes: number[] = [];
  private nextDirectiveIndex: number = 0;

  constructor() {
    this.directiveManager = new DirectiveManager();
    this.generateSpawnSchedule(1);
    this.generateDirectiveSchedule();
  }

  update(dt: number, world: World): void {
    this.roundTime += dt;

    // Check for missile spawns
    while (
      this.nextSpawnIndex < this.spawnSchedule.length &&
      this.spawnSchedule[this.nextSpawnIndex].time <= this.roundTime
    ) {
      const spawn = this.spawnSchedule[this.nextSpawnIndex];
      world.spawnMissile(spawn.targetCityIndex, spawn.speed, spawn.type);
      this.totalMissilesSpawned++;
      this.nextSpawnIndex++;
    }

    // Check for directive spawns
    while (
      this.nextDirectiveIndex < this.directiveSpawnTimes.length &&
      this.directiveSpawnTimes[this.nextDirectiveIndex] <= this.roundTime
    ) {
      this.directiveManager.spawnDirective(world);
      this.nextDirectiveIndex++;
    }

    // Update active directive
    this.directiveManager.update(dt, world);
  }

  /**
   * Generate spawn schedule for the current round.
   * Uses beat-based pacing for natural intensity curves.
   */
  private generateSpawnSchedule(round: number): void {
    this.spawnSchedule = [];

    // Get spawn counts for this round (with fallback to last entry)
    const scheduleIndex = Math.min(round - 1, SPAWN_SCHEDULES.length - 1);
    const schedule = SPAWN_SCHEDULES[scheduleIndex];

    const totalSpawns = schedule.strikes + schedule.splitters;
    const spawns: SpawnEvent[] = [];

    // Distribute spawns across beats based on intensity weights
    const numBeats = BEAT_INTENSITY_WEIGHTS.length;
    const spawnsByBeat: number[] = [];
    let totalWeight = 0;

    // Calculate total weight
    BEAT_INTENSITY_WEIGHTS.forEach((weight) => (totalWeight += weight));

    // Distribute spawns proportionally to weights
    for (let i = 0; i < numBeats; i++) {
      const beatSpawns = Math.round((BEAT_INTENSITY_WEIGHTS[i] / totalWeight) * totalSpawns);
      spawnsByBeat.push(beatSpawns);
    }

    // Adjust to ensure we spawn exactly the right number
    let actualTotal = spawnsByBeat.reduce((sum, count) => sum + count, 0);
    if (actualTotal < totalSpawns) {
      // Add missing spawns to peak beat
      const peakBeat = BEAT_INTENSITY_WEIGHTS.indexOf(Math.max(...BEAT_INTENSITY_WEIGHTS));
      spawnsByBeat[peakBeat] += totalSpawns - actualTotal;
    } else if (actualTotal > totalSpawns) {
      // Remove excess from earliest beat
      spawnsByBeat[0] -= actualTotal - totalSpawns;
    }

    // Generate spawn events within each beat
    let splitterCount = 0;
    for (let beatIndex = 0; beatIndex < numBeats; beatIndex++) {
      const beatStart = beatIndex * BEAT_DURATION;
      const beatSpawnCount = spawnsByBeat[beatIndex];

      for (let i = 0; i < beatSpawnCount; i++) {
        // Random time within beat
        const time = beatStart + Math.random() * BEAT_DURATION;

        // Determine type (splitters are distributed evenly)
        const shouldBeSplitter = splitterCount < schedule.splitters;
        const type = shouldBeSplitter && Math.random() < 0.3 ? 'splitter' : 'strike';
        if (type === 'splitter') splitterCount++;

        // Random target city
        const targetCityIndex = Math.floor(Math.random() * 3);

        // Calculate speed with 1% escalation per missile spawned
        const speedMultiplier = Math.pow(1 + MISSILE_SPEED_INCREMENT, this.totalMissilesSpawned);
        const speed = MISSILE_BASE_SPEED * speedMultiplier;

        spawns.push({ time, type, targetCityIndex, speed });
      }
    }

    // Sort by time
    this.spawnSchedule = spawns.sort((a, b) => a.time - b.time);
    this.nextSpawnIndex = 0;
  }

  /**
   * Generate directive spawn schedule for the round.
   * Spawns 2-3 directives with min 15s spacing, first after 10s delay.
   */
  private generateDirectiveSchedule(): void {
    this.directiveSpawnTimes = [];

    let currentTime = DIRECTIVE_FIRST_DELAY;

    for (let i = 0; i < DIRECTIVES_PER_ROUND; i++) {
      // Ensure we don't spawn past round end - directive duration
      if (currentTime + DIRECTIVE_DURATION > ROUND_DURATION) break;

      this.directiveSpawnTimes.push(currentTime);

      // Add spacing plus some random jitter
      currentTime += DIRECTIVE_MIN_SPACING + Math.random() * 5;
    }

    this.nextDirectiveIndex = 0;
  }

  /**
   * Advance to next round.
   */
  nextRound(): void {
    this.currentRound++;
    this.roundTime = 0;
    this.generateSpawnSchedule(this.currentRound);
    this.generateDirectiveSchedule();
    this.directiveManager.reset();
  }

  /**
   * Reset director state.
   */
  reset(): void {
    this.currentRound = 1;
    this.roundTime = 0;
    this.totalMissilesSpawned = 0;
    this.generateSpawnSchedule(1);
    this.generateDirectiveSchedule();
    this.directiveManager.reset();
  }

  /**
   * Check if round time is complete.
   */
  isRoundComplete(): boolean {
    return this.roundTime >= ROUND_DURATION;
  }

  getCurrentRound(): number {
    return this.currentRound;
  }

  getRoundTime(): number {
    return this.roundTime;
  }

  getSpawnsRemaining(): number {
    return this.spawnSchedule.length - this.nextSpawnIndex;
  }

  getDirectiveManager(): DirectiveManager {
    return this.directiveManager;
  }
}
