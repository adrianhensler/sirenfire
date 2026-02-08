# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

SIRENFIRE is a browser-based missile defense game built with TypeScript, Vite, and Canvas 2D. It's a triage-focused arcade game where players defend three cities from incoming missile strikes while managing ammo, heat, and completing optional "directives" for rewards.

## Development Commands

```bash
# Start development server with hot reload
npm run dev

# Build for production (TypeScript compile + Vite build)
npm run build

# Preview production build
npm run preview

# Type check without emitting files
npm run typecheck
```

## Architecture

### Game Loop Architecture

The game uses a fixed-timestep game loop in `src/main.ts`:
- **Time.update(rawDelta)**: Handles pause state and provides `Time.delta` (0 when paused)
- **Game.update(Time.delta)**: Updates game state
- **Game.render(ctx)**: Renders current frame
- **Input.update()**: Clears "just pressed" states at end of frame

### Core Systems (Single Responsibility)

1. **Game** (`src/game/Game.ts`): State machine managing MENU → PLAYING → ROUND_SUMMARY → GAME_OVER
   - Handles input (ESC/P for pause, M for mute, R for restart)
   - Manages ammo regeneration and heat dissipation
   - Orchestrates Director and World

2. **World** (`src/game/World.ts`): Entity management and physics simulation
   - Manages entities: Cities, Missiles, Interceptors, Explosions
   - Performs collision detection (missiles vs explosions, missiles vs ground)
   - Uses object pooling for explosions
   - Tracks missile destruction stats

3. **Director** (`src/game/Director.ts`): Wave pacing and difficulty escalation
   - Generates beat-based spawn schedules (6 beats per 90s round)
   - Spawns missiles at calculated intervals with escalating speed (1% per missile)
   - Manages directive spawn timing (2-3 per round with 15s spacing)

4. **DirectiveManager** (`src/game/Directives.ts`): Optional objective system
   - Three directive types: HOLD_AIRSPACE, HIGH_ALT_ENGAGEMENT, MAX_IMPACTS
   - Rewards: AMMO_BOOST, HEAT_VENT, BLAST_BOOST (12s 40% radius increase)
   - Tracks completion and applies rewards

5. **HUD** (`src/ui/HUD.ts`): UI rendering
   - Shows ammo, heat, round time, active directives
   - Renders round summary with city status, grid/comms degradation

6. **AudioBus** (`src/audio/AudioBus.ts`): Web Audio procedural sound
   - Generates all audio procedurally (no audio files)
   - Three SFX: launch (low thunk), intercept (high snap), impact (boom + noise)
   - Atmospheric loops: siren oscillator + pink noise static
   - Intensity scales with total city damage (0-24 hits)

### Entity Classes

Located in `src/game/entities/`:
- **City.ts**: Takes damage, tracks state (ONLINE → DEGRADED → CRITICAL → LOST)
- **Missile.ts**: Strike or splitter type, targets city zones, 1% speed escalation
- **Interceptor.ts**: Player-fired projectile, travels at 450px/s
- **Explosion.ts**: Collision radius, lifecycle (expand → linger → fade)

### Configuration

All game balance values are centralized in `src/config/constants.ts`:
- Canvas dimensions: 1920x1080
- Round timing: 90s gameplay + 4s summary
- Ammo system: max 18, regenerates 1 per 4s, starts at 18
- Heat system: +12 per shot, -8/s dissipation, overheat at 100 locks for 2.2s
- Missile speeds: base 85px/s with 1% escalation per spawn
- Explosion: 120px max radius, 0.6s linger time
- Spawn schedules: 12-27 total threats per round (strikes + splitters)
- Beat weights: [0.6, 0.8, 1.0, 1.0, 1.2, 1.4] control intensity curve

Types are in `src/config/types.ts`.

### Key Mechanics

1. **Beat-Based Spawning**: Director uses intensity weights to create natural wave patterns
2. **Speed Escalation**: Each missile spawned increases all future missile speeds by 1%
3. **Splitter Missiles**: Split into 3 children at 40% screen height
4. **Heat/Ammo Trade-off**: Players balance firing rate vs overheat lockout
5. **Directives**: Optional 20s objectives with tangible rewards (not required to survive)
6. **Grid/Comms Degradation**: Visual/mechanical effects based on total city damage

### Path Aliases

TypeScript paths configured in `tsconfig.json`:
- `@/*` maps to `./src/*`

### Canvas Rendering

- DPI scaling handled in `main.ts setupCanvas()`
- Pixel-perfect rendering: `imageSmoothingEnabled = false`
- Game coordinates are 1920x1080 regardless of window size
- Input coordinates are automatically scaled to game space

## Code Patterns

### Singletons
- `Time`, `Input`, `AudioBus` are singleton utilities imported and used directly

### Entity Updates
All entities follow the pattern:
```typescript
update(dt: number): void {
  // Update position/state
  // Set alive = false when dead
}
```

### Collision Detection
World checks:
1. Interceptor target reach → spawn explosion
2. Explosion radius vs missiles
3. Missile ground impact → damage city

### Audio Initialization
AudioContext requires user interaction. `Game.handleInput()` initializes on first click/keypress.

## Testing Notes

This is a game project with no test framework currently configured. Manual playtesting is the primary verification method.

To test changes:
1. Run `npm run dev`
2. Open browser to localhost
3. Play through several rounds
4. Check browser console for errors
5. Verify balance changes feel correct

## Important Implementation Details

- **Pause State**: `Time.paused` stops game simulation but NOT the round summary timer (uses `Time.rawDelta`)
- **Directive Clearing**: Check `shouldClearDirective()` before spawning new ones
- **Explosion Pooling**: Return explosions to pool when `alive = false`
- **City Hit Tracking**: Initialize directive tracking with current hit count to avoid false failures
- **Blast Boost**: Applied to World, affects explosion max radius for duration
