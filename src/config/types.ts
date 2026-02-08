/**
 * TypeScript interfaces and types for game entities and state.
 */

// =============================================================================
// GAME STATE
// =============================================================================

export type GameState = 'MENU' | 'PLAYING' | 'ROUND_SUMMARY' | 'GAME_OVER';

export interface GameStats {
  currentRound: number;
  totalMissilesDestroyed: number;
  totalDirectivesCompleted: number;
  totalDirectivesAttempted: number;
}

// =============================================================================
// CITY STATE
// =============================================================================

export type CityState = 'ONLINE' | 'DEGRADED' | 'CRITICAL' | 'LOST';

export interface CityStatus {
  index: number;
  state: CityState;
  hitsTaken: number;
}

// =============================================================================
// GRID/COMMS STATUS
// =============================================================================

export type GridStatus = 'STABLE' | 'BROWNOUT' | 'OFFLINE';
export type CommsStatus = 'OK' | 'INTERMITTENT' | 'LOST';

// =============================================================================
// DIRECTIVE TYPES
// =============================================================================

export type DirectiveType =
  | 'HOLD_AIRSPACE'
  | 'HIGH_ALT_ENGAGEMENT'
  | 'MAX_IMPACTS';

export type RewardType =
  | 'AMMO_BOOST'
  | 'HEAT_VENT'
  | 'BLAST_BOOST';

export interface DirectiveReward {
  type: RewardType;
  value: number; // percentage or flat amount depending on type
}

export interface ActiveDirective {
  type: DirectiveType;
  targetCityIndex: number;
  duration: number;
  timeRemaining: number;
  reward: DirectiveReward;
  condition: DirectiveCondition;
  completed: boolean;
  failed: boolean;
}

export interface DirectiveCondition {
  // HOLD_AIRSPACE: no impacts in target city zone
  maxImpacts?: number;

  // HIGH_ALT_ENGAGEMENT: detonations must be above threshold
  altitudeThreshold?: number;
  lowAltViolations?: number;

  // Shared tracking
  impactsInZone?: number;
}

// =============================================================================
// MISSILE TYPES
// =============================================================================

export type MissileType = 'STRIKE' | 'SPLITTER';

// =============================================================================
// ENTITY INTERFACES
// =============================================================================

export interface Entity {
  x: number;
  y: number;
  alive: boolean;
  update(dt: number): void;
  render(ctx: CanvasRenderingContext2D): void;
}

// =============================================================================
// CASUALTIES ESTIMATE
// =============================================================================

export type CasualtyLevel = 'MINOR' | 'MODERATE' | 'SEVERE' | 'CATASTROPHIC';
