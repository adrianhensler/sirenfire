/**
 * Post-processing effects - scan lines, vignette, atmospheric overlays.
 * Applied after all game rendering to enhance visual mood.
 */

import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../config/constants';

export class PostEffects {
  /**
   * Render subtle CRT scan lines.
   */
  static renderScanLines(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.lineWidth = 1;

    // Draw horizontal lines every 3 pixels
    for (let y = 0; y < CANVAS_HEIGHT; y += 3) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Render vignette to darken edges and focus attention.
   */
  static renderVignette(ctx: CanvasRenderingContext2D): void {
    ctx.save();

    const centerX = CANVAS_WIDTH / 2;
    const centerY = CANVAS_HEIGHT / 2;
    const maxRadius = Math.max(CANVAS_WIDTH, CANVAS_HEIGHT) * 0.8;

    const gradient = ctx.createRadialGradient(
      centerX,
      centerY,
      maxRadius * 0.3,
      centerX,
      centerY,
      maxRadius
    );

    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(0.7, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0.6)');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.restore();
  }

  /**
   * Render atmospheric overlay that intensifies with damage.
   * @param intensity 0-1, where 1 is maximum damage
   */
  static renderAtmosphericOverlay(ctx: CanvasRenderingContext2D, intensity: number): void {
    if (intensity <= 0) return;

    ctx.save();

    // Red/orange tint that gets stronger with damage
    const alpha = intensity * 0.08;
    ctx.fillStyle = `rgba(255, 80, 30, ${alpha})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.restore();
  }
}
