/**
 * Pause-aware game time system.
 * Provides delta time that respects pause state.
 * All game systems should use Time.delta instead of raw frame delta.
 */

class TimeManager {
  private _delta: number = 0;
  private _rawDelta: number = 0;
  private _paused: boolean = false;
  private _totalTime: number = 0;

  /**
   * Current frame delta time in seconds.
   * Returns 0 when paused.
   */
  get delta(): number {
    return this._delta;
  }

  /**
   * Raw frame delta time in seconds.
   * NOT affected by pause - use for UI timers that should run during pause.
   */
  get rawDelta(): number {
    return this._rawDelta;
  }

  /**
   * Total elapsed game time in seconds (excludes paused time).
   */
  get totalTime(): number {
    return this._totalTime;
  }

  /**
   * Whether the game is currently paused.
   */
  get paused(): boolean {
    return this._paused;
  }

  /**
   * Update the time system with raw frame delta.
   * Call this once per frame from the main loop.
   *
   * @param rawDelta - Time since last frame in seconds
   */
  update(rawDelta: number): void {
    this._rawDelta = rawDelta;
    if (this._paused) {
      this._delta = 0;
    } else {
      this._delta = rawDelta;
      this._totalTime += rawDelta;
    }
  }

  /**
   * Pause the game time.
   * All systems using Time.delta will freeze.
   */
  pause(): void {
    this._paused = true;
  }

  /**
   * Resume the game time.
   */
  resume(): void {
    this._paused = false;
  }

  /**
   * Toggle pause state.
   */
  togglePause(): void {
    this._paused = !this._paused;
  }

  /**
   * Reset the time system (used when starting new game).
   */
  reset(): void {
    this._delta = 0;
    this._totalTime = 0;
    this._paused = false;
  }
}

// Singleton instance
export const Time = new TimeManager();
