/**
 * Input handling system.
 * Tracks mouse position, clicks, and keyboard state.
 */

import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../config/constants';

class InputManager {
  // Mouse state
  private _mouseX: number = 0;
  private _mouseY: number = 0;
  private _mousePressed: boolean = false;
  private _mouseJustPressed: boolean = false;

  // Keyboard state (using Set for multiple simultaneous keys)
  private _keysDown: Set<string> = new Set();
  private _keysJustPressed: Set<string> = new Set();

  // Canvas reference for coordinate transformation
  private canvas: HTMLCanvasElement | null = null;

  /**
   * Current mouse X position (canvas coordinates).
   */
  get mouseX(): number {
    return this._mouseX;
  }

  /**
   * Current mouse Y position (canvas coordinates).
   */
  get mouseY(): number {
    return this._mouseY;
  }

  /**
   * Whether mouse button is currently pressed.
   */
  get mousePressed(): boolean {
    return this._mousePressed;
  }

  /**
   * Whether mouse button was just pressed this frame.
   * Automatically cleared after reading.
   */
  get mouseJustPressed(): boolean {
    const value = this._mouseJustPressed;
    this._mouseJustPressed = false;
    return value;
  }

  /**
   * Check if a key is currently held down.
   */
  isKeyDown(key: string): boolean {
    return this._keysDown.has(key.toLowerCase());
  }

  /**
   * Check if a key was just pressed this frame.
   * Automatically cleared after reading.
   */
  isKeyJustPressed(key: string): boolean {
    const pressed = this._keysJustPressed.has(key.toLowerCase());
    if (pressed) {
      this._keysJustPressed.delete(key.toLowerCase());
    }
    return pressed;
  }

  /**
   * Initialize input system with canvas element.
   * Sets up event listeners.
   */
  init(canvasElement: HTMLCanvasElement): void {
    this.canvas = canvasElement;

    // Mouse events
    canvasElement.addEventListener('mousemove', this.handleMouseMove.bind(this));
    canvasElement.addEventListener('mousedown', this.handleMouseDown.bind(this));
    canvasElement.addEventListener('mouseup', this.handleMouseUp.bind(this));

    // Keyboard events (on window to catch all keys)
    window.addEventListener('keydown', this.handleKeyDown.bind(this));
    window.addEventListener('keyup', this.handleKeyUp.bind(this));

    // Prevent context menu on right-click
    canvasElement.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /**
   * Clean up event listeners.
   */
  destroy(): void {
    if (this.canvas) {
      this.canvas.removeEventListener('mousemove', this.handleMouseMove.bind(this));
      this.canvas.removeEventListener('mousedown', this.handleMouseDown.bind(this));
      this.canvas.removeEventListener('mouseup', this.handleMouseUp.bind(this));
    }
    window.removeEventListener('keydown', this.handleKeyDown.bind(this));
    window.removeEventListener('keyup', this.handleKeyUp.bind(this));
  }

  /**
   * Call this once per frame to clear "just pressed" states.
   */
  update(): void {
    // "just pressed" states are cleared when accessed
    // but we clear any unread ones here
    this._mouseJustPressed = false;
    this._keysJustPressed.clear();
  }

  private handleMouseMove(event: MouseEvent): void {
    if (!this.canvas) return;

    const rect = this.canvas.getBoundingClientRect();
    // Scale to logical game resolution (not physical canvas size with DPI)
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;

    this._mouseX = (event.clientX - rect.left) * scaleX;
    this._mouseY = (event.clientY - rect.top) * scaleY;
  }

  private handleMouseDown(event: MouseEvent): void {
    if (event.button === 0) { // Left click only
      this._mousePressed = true;
      this._mouseJustPressed = true;
    }
  }

  private handleMouseUp(event: MouseEvent): void {
    if (event.button === 0) {
      this._mousePressed = false;
    }
  }

  private handleKeyDown(event: KeyboardEvent): void {
    const key = event.key.toLowerCase();
    if (!this._keysDown.has(key)) {
      this._keysJustPressed.add(key);
    }
    this._keysDown.add(key);
  }

  private handleKeyUp(event: KeyboardEvent): void {
    const key = event.key.toLowerCase();
    this._keysDown.delete(key);
    this._keysJustPressed.delete(key);
  }
}

// Singleton instance
export const Input = new InputManager();
