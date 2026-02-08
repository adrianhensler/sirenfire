/**
 * SIRENFIRE - Main entry point
 * Sets up canvas, DPI scaling, input, and game loop.
 */

import { Game } from './game/Game';
import { Time } from './util/Time';
import { Input } from './util/Input';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from './config/constants';

// =============================================================================
// CANVAS SETUP
// =============================================================================

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
if (!canvas) {
  throw new Error('Canvas element not found');
}

const ctx = canvas.getContext('2d');
if (!ctx) {
  throw new Error('Could not get 2D context');
}

/**
 * Setup canvas with DPI scaling for crisp rendering on high-DPI displays.
 */
function setupCanvas(context: CanvasRenderingContext2D): void {
  const dpr = window.devicePixelRatio || 1;

  // Set display size (CSS pixels)
  const displayWidth = window.innerWidth;
  const displayHeight = window.innerHeight;

  // Calculate scale to fit game resolution to window
  const scaleX = displayWidth / CANVAS_WIDTH;
  const scaleY = displayHeight / CANVAS_HEIGHT;
  const scale = Math.min(scaleX, scaleY);

  const scaledWidth = CANVAS_WIDTH * scale;
  const scaledHeight = CANVAS_HEIGHT * scale;

  canvas.style.width = `${scaledWidth}px`;
  canvas.style.height = `${scaledHeight}px`;

  // Center canvas
  canvas.style.position = 'absolute';
  canvas.style.left = `${(displayWidth - scaledWidth) / 2}px`;
  canvas.style.top = `${(displayHeight - scaledHeight) / 2}px`;

  // Set actual size in memory (scaled for DPI)
  canvas.width = CANVAS_WIDTH * dpr;
  canvas.height = CANVAS_HEIGHT * dpr;

  // Scale drawing context to match DPI
  context.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Disable image smoothing for pixel-perfect rendering
  context.imageSmoothingEnabled = false;
}

// Handle window resize
window.addEventListener('resize', () => setupCanvas(ctx));
setupCanvas(ctx);

// =============================================================================
// INPUT INITIALIZATION
// =============================================================================

Input.init(canvas);

// =============================================================================
// GAME INSTANCE
// =============================================================================

const game = new Game();

// =============================================================================
// GAME LOOP
// =============================================================================

let lastTime = 0;

function gameLoop(currentTime: number): void {
  if (!ctx) return; // Safety check (should never happen)

  // Calculate delta time in seconds
  const rawDelta = Math.min((currentTime - lastTime) / 1000, 0.1); // Cap at 100ms to prevent spiral of death
  lastTime = currentTime;

  // Update time system (handles pause)
  Time.update(rawDelta);

  // Update game
  game.update(Time.delta);

  // Render game
  game.render(ctx);

  // Update input (clear "just pressed" states)
  Input.update();

  // Continue loop
  requestAnimationFrame(gameLoop);
}

// Start game loop
requestAnimationFrame((time) => {
  lastTime = time;
  requestAnimationFrame(gameLoop);
});

console.log('SIRENFIRE initialized');
console.log(`Canvas: ${CANVAS_WIDTH}x${CANVAS_HEIGHT}`);
console.log(`DPI: ${window.devicePixelRatio}`);
