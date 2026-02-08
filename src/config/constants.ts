/**
 * Game tuning constants.
 * All balance values live here for easy iteration.
 * This will be the most frequently edited file during playtesting.
 */

// =============================================================================
// CANVAS & DISPLAY
// =============================================================================

export const CANVAS_WIDTH = 1920;
export const CANVAS_HEIGHT = 1080;
export const GROUND_Y = CANVAS_HEIGHT - 100; // Where cities are located

// =============================================================================
// ROUND SYSTEM
// =============================================================================

export const ROUND_DURATION = 90; // seconds of active play
export const ROUND_SUMMARY_DURATION = 4; // seconds to show post-round summary

// =============================================================================
// AMMO SYSTEM
// =============================================================================

export const AMMO_MAX = 18;
export const AMMO_REGEN_INTERVAL = 4.0; // seconds per +1 ammo
export const STARTING_AMMO = 18;

// =============================================================================
// HEAT SYSTEM
// =============================================================================

export const HEAT_PER_SHOT = 12.0;
export const HEAT_DISSIPATION_RATE = 8.0; // heat units per second
export const OVERHEAT_THRESHOLD = 100.0;
export const OVERHEAT_LOCKOUT_DURATION = 2.2; // seconds

// =============================================================================
// INTERCEPTOR
// =============================================================================

export const INTERCEPTOR_SPEED = 450; // pixels per second
export const EXPLOSION_EXPAND_SPEED = 180; // pixels per second radius growth
export const EXPLOSION_MAX_RADIUS = 120; // pixels (increased for better hit detection)
export const EXPLOSION_LINGER_TIME = 0.6; // seconds at max radius (increased for catch window)
export const EXPLOSION_FADE_TIME = 0.3; // seconds fade out

// =============================================================================
// MISSILES
// =============================================================================

export const MISSILE_BASE_SPEED = 85; // pixels per second (Round 1 baseline)
export const MISSILE_SPEED_INCREMENT = 0.01; // 1% faster per missile spawned
export const MISSILE_DRIFT_MAX = 30; // pixels horizontal drift toward target

// Splitter specifics
export const SPLITTER_SPLIT_HEIGHT_RATIO = 0.40; // splits at 40% from top
export const SPLITTER_CHILD_SPEED_MULT = 1.3; // 30% faster than parent
export const SPLITTER_CHILD_SPREAD = 120; // pixels horizontal spread

// =============================================================================
// SPAWN RATES (per 90-second round)
// =============================================================================

export const SPAWN_SCHEDULES = [
  // Round 1
  { strikes: 10, splitters: 2 }, // ~16 total threats
  // Round 2
  { strikes: 12, splitters: 3 }, // ~21 total threats
  // Round 3
  { strikes: 14, splitters: 4 }, // ~26 total threats
  // Round 4
  { strikes: 17, splitters: 5 }, // ~32 total threats
  // Round 5+
  { strikes: 21, splitters: 6 }, // ~39 total threats
];

// Beat pacing: 90 seconds = 6 beats of 15 seconds each
// These weights control intensity distribution within a round
export const BEAT_INTENSITY_WEIGHTS = [
  0.6, // beat 1 (0-15s): gentle start
  0.8, // beat 2 (15-30s): ramp up
  1.0, // beat 3 (30-45s): steady
  1.0, // beat 4 (45-60s): steady
  1.2, // beat 5 (60-75s): pressure
  1.4, // beat 6 (75-90s): final surge
];

export const BEAT_DURATION = 15; // seconds per beat

// =============================================================================
// DIRECTIVES
// =============================================================================

export const DIRECTIVE_DURATION = 20; // seconds
export const DIRECTIVES_PER_ROUND = 3;
export const DIRECTIVE_MIN_SPACING = 15; // seconds between directives
export const DIRECTIVE_FIRST_DELAY = 10; // wait 10s before first directive

// Reward pools (weighted toward lower values)
export const AMMO_REWARD_PERCENTAGES = [5, 5, 10, 10, 15, 15, 20, 25]; // % of max ammo
export const HEAT_VENT_REWARDS = [25, 30, 40]; // flat heat reduction
export const BLAST_BOOST_DURATION = 12; // seconds
export const BLAST_BOOST_MULTIPLIER = 1.4; // 40% larger radius

// =============================================================================
// CITY DAMAGE MODEL
// =============================================================================

export const CITY_TOTAL_HITS = 8; // hits to destroy a city
export const CITY_ONLINE_THRESHOLD = 2; // hits before DEGRADED
export const CITY_DEGRADED_THRESHOLD = 5; // hits before CRITICAL
export const CITY_CRITICAL_THRESHOLD = 7; // hits before LOST

// Visual: 8 window-light segments
export const CITY_LIGHT_SEGMENTS = 8;

// =============================================================================
// GRID/COMMS DEGRADATION
// =============================================================================

// Degradation tied to total city damage (out of 24 possible hits across 3 cities)
export const GRID_BROWNOUT_THRESHOLD = 7; // total hits
export const GRID_OFFLINE_THRESHOLD = 15; // total hits

export const COMMS_INTERMITTENT_THRESHOLD = 7; // total hits
export const COMMS_LOST_THRESHOLD = 15; // total hits

// GRID visual effects
export const GRID_BROWNOUT_DIM = 0.85; // 15% darker
export const GRID_BROWNOUT_DESATURATE = 0.2; // 20% desaturation
export const GRID_OFFLINE_DIM = 0.70; // 30% darker
export const GRID_OFFLINE_DESATURATE = 0.4; // 40% desaturation

// COMMS effects
export const COMMS_INTERMITTENT_HIDE_CHANCE = 0.15; // 15% missiles invisible early
export const COMMS_INTERMITTENT_STATIC_CHANCE = 0.2; // 20% text corruption
export const COMMS_LOST_HIDE_CHANCE = 0.35; // 35% missiles invisible early
export const COMMS_LOST_STATIC_CHANCE = 0.5; // 50% text corruption
export const COMMS_MISSILE_VISIBILITY_THRESHOLD = 0.70; // visible at 70% descent

// =============================================================================
// CITIES LAYOUT
// =============================================================================

export const CITY_COUNT = 3;
export const CITY_WIDTH = 200;
export const CITY_HEIGHT = 120;
export const CITY_SPACING = (CANVAS_WIDTH - CITY_COUNT * CITY_WIDTH) / (CITY_COUNT + 1);

// Calculate city X positions
export const CITY_POSITIONS = Array.from({ length: CITY_COUNT }, (_, i) => ({
  x: CITY_SPACING + i * (CITY_WIDTH + CITY_SPACING),
  y: GROUND_Y - CITY_HEIGHT,
}));
