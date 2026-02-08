/**
 * Main game state machine.
 * Orchestrates: Menu → Playing → RoundSummary → GameOver
 */

import { GameState, GameStats, CasualtyLevel, GridStatus, CommsStatus } from '../config/types';
import { Time } from '../util/Time';
import { Input } from '../util/Input';
import { World } from './World';
import { Director } from './Director';
import { HUD } from '../ui/HUD';
import { AudioBus } from '../audio/AudioBus';
import { Background } from '../rendering/Background';
import { PostEffects } from '../rendering/PostEffects';
import { Embers } from '../rendering/Embers';
import {
  AMMO_MAX,
  STARTING_AMMO,
  AMMO_REGEN_INTERVAL,
  HEAT_PER_SHOT,
  HEAT_DISSIPATION_RATE,
  OVERHEAT_THRESHOLD,
  OVERHEAT_LOCKOUT_DURATION,
  GROUND_Y,
  GRID_BROWNOUT_THRESHOLD,
  GRID_OFFLINE_THRESHOLD,
  COMMS_INTERMITTENT_THRESHOLD,
  COMMS_LOST_THRESHOLD,
  ROUND_SUMMARY_DURATION,
} from '../config/constants';

export class Game {
  private state: GameState = 'MENU';
  private stats: GameStats = {
    currentRound: 0,
    totalMissilesDestroyed: 0,
    totalDirectivesCompleted: 0,
    totalDirectivesAttempted: 0,
  };

  // Game systems
  private world: World;
  private director: Director;
  private hud: HUD;

  // Rendering systems
  private background: Background;
  private embers: Embers;

  // Ammo system
  private ammo: number = STARTING_AMMO;
  private ammoRegenTimer: number = 0;

  // Heat system
  private heat: number = 0;
  private isOverheated: boolean = false;
  private overheatLockoutTimer: number = 0;

  // Round summary timer
  private summaryTimer: number = 0;

  constructor() {
    this.world = new World();
    this.director = new Director();
    this.hud = new HUD();
    this.background = new Background();
    this.embers = new Embers();
  }

  update(dt: number): void {
    // Handle state transitions and input
    this.handleInput();

    switch (this.state) {
      case 'MENU':
        this.updateMenu(dt);
        break;
      case 'PLAYING':
        this.updatePlaying(dt);
        break;
      case 'ROUND_SUMMARY':
        // Use raw delta for round summary timer (not affected by pause)
        this.updateRoundSummary(Time.rawDelta);
        break;
      case 'GAME_OVER':
        this.updateGameOver(dt);
        break;
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    switch (this.state) {
      case 'MENU':
        this.renderMenu(ctx);
        break;
      case 'PLAYING':
        this.renderPlaying(ctx);
        break;
      case 'ROUND_SUMMARY':
        this.renderRoundSummary(ctx);
        break;
      case 'GAME_OVER':
        this.renderGameOver(ctx);
        break;
    }
  }

  private handleInput(): void {
    // Initialize audio on first interaction
    if (!AudioBus.isInitialized()) {
      if (Input.mouseJustPressed || Input.isKeyJustPressed('enter') || Input.isKeyJustPressed(' ')) {
        AudioBus.init();
      }
    }

    // Global input handling (pause, mute, restart)
    if (Input.isKeyJustPressed('escape') || Input.isKeyJustPressed('p')) {
      if (this.state === 'PLAYING') {
        Time.togglePause();
        AudioBus.setDucked(Time.paused);
      }
    }

    // Mute toggle
    if (Input.isKeyJustPressed('m')) {
      AudioBus.toggleMute();
    }

    // Restart
    if (Input.isKeyJustPressed('r')) {
      if (this.state === 'MENU' || this.state === 'GAME_OVER') {
        this.startNewGame();
      } else if (this.state === 'PLAYING') {
        this.startNewGame();
      }
    }

    // Firing (only during PLAYING state and not paused)
    if (this.state === 'PLAYING' && !Time.paused) {
      if (Input.mouseJustPressed) {
        this.tryFireInterceptor();
      }
    }
  }

  private updateMenu(_dt: number): void {
    // Check for start game input
    if (Input.mouseJustPressed || Input.isKeyJustPressed('enter') || Input.isKeyJustPressed(' ')) {
      this.startNewGame();
    }
  }

  private updatePlaying(dt: number): void {
    // Update director (handles spawns and round timing)
    this.director.update(dt, this.world);

    // Check for completed directives and apply rewards
    const directiveManager = this.director.getDirectiveManager();
    if (directiveManager.shouldClearDirective()) {
      const activeDirective = directiveManager.getActiveDirective();
      if (activeDirective && activeDirective.completed) {
        // Apply reward
        const { ammo, heat } = directiveManager.applyReward(activeDirective.reward);
        this.ammo = Math.min(AMMO_MAX, this.ammo + ammo);
        this.heat = Math.max(0, this.heat + heat);
      }
    }

    // Apply blast boost multiplier to world
    const blastBoostMultiplier = directiveManager.getBlastBoostMultiplier();
    this.world.setBlastBoostMultiplier(blastBoostMultiplier);

    // Update world (with blast boost if active)
    this.world.update(dt);

    // Update atmospheric intensity based on city damage
    AudioBus.updateAtmosphericIntensity(this.world.getTotalCityDamage());

    // Update embers (more spawn with damage)
    this.embers.update(dt, this.world.getTotalCityDamage());

    // Update ammo regeneration
    this.updateAmmoRegen(dt);

    // Update heat dissipation
    this.updateHeat(dt);

    // Check game over condition
    if (this.world.areAllCitiesDestroyed()) {
      this.state = 'GAME_OVER';
      Time.pause();
      return;
    }

    // Check if round is complete
    if (this.director.isRoundComplete()) {
      this.state = 'ROUND_SUMMARY';
      this.summaryTimer = 0;
      Time.pause();
    }
  }

  private updateRoundSummary(dt: number): void {
    this.summaryTimer += dt;

    // Auto-advance to next round after summary duration
    if (this.summaryTimer >= ROUND_SUMMARY_DURATION) {
      this.director.nextRound();
      this.stats.currentRound = this.director.getCurrentRound();
      this.state = 'PLAYING';
      Time.resume();
    }
  }

  private updateGameOver(_dt: number): void {
    // Wait for restart input
  }

  private updateAmmoRegen(dt: number): void {
    if (this.ammo >= AMMO_MAX) return;

    this.ammoRegenTimer += dt;
    if (this.ammoRegenTimer >= AMMO_REGEN_INTERVAL) {
      this.ammoRegenTimer = 0;
      this.ammo = Math.min(this.ammo + 1, AMMO_MAX);
    }
  }

  private updateHeat(dt: number): void {
    // Handle overheat lockout
    if (this.isOverheated) {
      this.overheatLockoutTimer -= dt;
      if (this.overheatLockoutTimer <= 0) {
        this.isOverheated = false;
      }
    }

    // Dissipate heat
    if (this.heat > 0) {
      this.heat = Math.max(0, this.heat - HEAT_DISSIPATION_RATE * dt);
    }
  }

  private tryFireInterceptor(): void {
    // Check if can fire
    if (this.ammo <= 0) return;
    if (this.isOverheated) return;

    // Fire at mouse position
    const targetX = Input.mouseX;
    const targetY = Input.mouseY;

    // Don't fire at ground or below
    if (targetY >= GROUND_Y - 50) return;

    this.world.fireInterceptor(targetX, targetY);

    // Play launch sound
    AudioBus.playLaunch();

    // Consume ammo
    this.ammo--;

    // Add heat
    this.heat += HEAT_PER_SHOT;
    if (this.heat >= OVERHEAT_THRESHOLD) {
      this.isOverheated = true;
      this.overheatLockoutTimer = OVERHEAT_LOCKOUT_DURATION;
      this.heat = OVERHEAT_THRESHOLD; // Cap at threshold
    }
  }

  private renderMenu(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    ctx.fillStyle = '#fff';
    ctx.font = '48px "Courier New"';
    ctx.textAlign = 'center';
    ctx.fillText('SIRENFIRE', ctx.canvas.width / 2, ctx.canvas.height / 2 - 50);

    ctx.font = '24px "Courier New"';
    ctx.fillText('CLICK TO START', ctx.canvas.width / 2, ctx.canvas.height / 2 + 50);

    ctx.font = '16px "Courier New"';
    ctx.fillStyle = '#666';
    ctx.fillText('ESC/P: PAUSE  |  M: MUTE  |  R: RESTART', ctx.canvas.width / 2, ctx.canvas.height - 50);
  }

  private renderPlaying(ctx: CanvasRenderingContext2D): void {
    // Render background (starfield, gradient, cityscape, ground)
    this.background.render(ctx, this.director.getRoundTime());

    // Render world (cities, missiles, interceptors, explosions)
    this.world.render(ctx);

    // Render embers (intensity based on damage)
    this.embers.render(ctx);

    // Render HUD with active directive
    const activeDirective = this.director.getDirectiveManager().getActiveDirective();
    this.hud.render(
      ctx,
      this.ammo,
      this.heat,
      this.director.getRoundTime(),
      this.director.getCurrentRound(),
      this.isOverheated,
      activeDirective
    );

    // Post-processing effects
    const damageIntensity = this.world.getTotalCityDamage() / 24; // 0-1
    PostEffects.renderAtmosphericOverlay(ctx, damageIntensity);
    PostEffects.renderScanLines(ctx);
    PostEffects.renderVignette(ctx);

    // Show pause overlay if paused
    if (Time.paused) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

      ctx.fillStyle = '#fff';
      ctx.font = '48px "Courier New"';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', ctx.canvas.width / 2, ctx.canvas.height / 2);

      ctx.font = '24px "Courier New"';
      ctx.fillText('ESC/P TO RESUME', ctx.canvas.width / 2, ctx.canvas.height / 2 + 50);
    }
  }

  private renderRoundSummary(ctx: CanvasRenderingContext2D): void {
    const cities = this.world.getCities().map((city, i) => ({
      state: city.state,
      index: i,
    }));

    const gridStatus = this.getGridStatus();
    const commsStatus = this.getCommsStatus();
    const casualtyLevel = this.getCasualtyLevel();

    this.hud.renderRoundSummary(
      ctx,
      this.director.getCurrentRound(),
      cities,
      gridStatus,
      commsStatus,
      casualtyLevel
    );
  }

  private renderGameOver(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    ctx.fillStyle = '#f00';
    ctx.font = '48px "Courier New"';
    ctx.textAlign = 'center';
    ctx.fillText('ALL CITIES LOST', ctx.canvas.width / 2, ctx.canvas.height / 2 - 50);

    ctx.fillStyle = '#fff';
    ctx.font = '24px "Courier New"';
    ctx.fillText(
      `SURVIVED ${this.director.getCurrentRound()} ROUNDS`,
      ctx.canvas.width / 2,
      ctx.canvas.height / 2 + 20
    );
    ctx.fillText(
      `MISSILES DESTROYED: ${this.world.getMissilesDestroyed()}`,
      ctx.canvas.width / 2,
      ctx.canvas.height / 2 + 60
    );

    ctx.font = '20px "Courier New"';
    ctx.fillStyle = '#666';
    ctx.fillText('PRESS R TO RESTART', ctx.canvas.width / 2, ctx.canvas.height / 2 + 120);
  }

  private startNewGame(): void {
    this.state = 'PLAYING';
    this.stats = {
      currentRound: 1,
      totalMissilesDestroyed: 0,
      totalDirectivesCompleted: 0,
      totalDirectivesAttempted: 0,
    };

    // Reset systems
    this.world.reset();
    this.director.reset();
    this.embers.reset();
    this.ammo = STARTING_AMMO;
    this.heat = 0;
    this.isOverheated = false;
    this.overheatLockoutTimer = 0;
    this.summaryTimer = 0;
    this.ammoRegenTimer = 0;

    Time.reset();
    Time.resume();
  }

  private getGridStatus(): GridStatus {
    const totalDamage = this.world.getTotalCityDamage();
    if (totalDamage >= GRID_OFFLINE_THRESHOLD) return 'OFFLINE';
    if (totalDamage >= GRID_BROWNOUT_THRESHOLD) return 'BROWNOUT';
    return 'STABLE';
  }

  private getCommsStatus(): CommsStatus {
    const totalDamage = this.world.getTotalCityDamage();
    if (totalDamage >= COMMS_LOST_THRESHOLD) return 'LOST';
    if (totalDamage >= COMMS_INTERMITTENT_THRESHOLD) return 'INTERMITTENT';
    return 'OK';
  }

  private getCasualtyLevel(): CasualtyLevel {
    const totalDamage = this.world.getTotalCityDamage();
    if (totalDamage >= 18) return 'CATASTROPHIC';
    if (totalDamage >= 12) return 'SEVERE';
    if (totalDamage >= 6) return 'MODERATE';
    return 'MINOR';
  }
}
