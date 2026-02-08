/**
 * Background rendering - starfield, cityscape, atmospheric effects.
 * Static elements that provide visual depth without cluttering gameplay.
 */

import { CANVAS_WIDTH, CANVAS_HEIGHT, GROUND_Y } from '../config/constants';

interface Star {
  x: number;
  y: number;
  size: number;
  brightness: number;
  twinkleOffset: number;
}

export class Background {
  private stars: Star[] = [];
  private cityscapeBuildings: { x: number; y: number; width: number; height: number }[] = [];

  constructor() {
    this.generateStarfield();
    this.generateCityscape();
  }

  private generateStarfield(): void {
    // Generate 200 stars at random positions
    for (let i = 0; i < 200; i++) {
      this.stars.push({
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * (GROUND_Y - 200), // Keep stars above horizon
        size: Math.random() * 1.5 + 0.5,
        brightness: Math.random() * 0.5 + 0.3,
        twinkleOffset: Math.random() * Math.PI * 2,
      });
    }
  }

  private generateCityscape(): void {
    // Generate distant city silhouette behind game cities
    const buildingCount = 40;
    const horizonY = GROUND_Y;

    for (let i = 0; i < buildingCount; i++) {
      const x = (CANVAS_WIDTH / buildingCount) * i;
      const width = Math.random() * 60 + 30;
      const height = Math.random() * 150 + 50;

      this.cityscapeBuildings.push({
        x,
        y: horizonY - height,
        width,
        height,
      });
    }
  }

  render(ctx: CanvasRenderingContext2D, time: number): void {
    // Sky gradient (dark blue to black)
    const skyGradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    skyGradient.addColorStop(0, '#000814'); // Very dark blue at top
    skyGradient.addColorStop(0.5, '#001a2e'); // Slightly lighter
    skyGradient.addColorStop(1, '#000000'); // Black at horizon

    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y);

    // Starfield with subtle twinkling
    ctx.save();
    this.stars.forEach((star) => {
      const twinkle = Math.sin(time * 0.5 + star.twinkleOffset) * 0.2 + 0.8;
      ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness * twinkle})`;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    });
    ctx.restore();

    // Distant cityscape silhouette
    ctx.save();
    ctx.fillStyle = '#0a1929'; // Very dark blue-gray
    this.cityscapeBuildings.forEach((building) => {
      ctx.fillRect(building.x, building.y, building.width, building.height);

      // Building windows (sparse, mostly dark)
      if (Math.random() < 0.3) {
        const windowCount = Math.floor(building.height / 20);
        for (let i = 0; i < windowCount; i++) {
          const windowY = building.y + i * 20 + 5;
          ctx.fillStyle = 'rgba(255, 200, 100, 0.15)';
          ctx.fillRect(building.x + 5, windowY, building.width - 10, 8);
        }
        ctx.fillStyle = '#0a1929'; // Reset fill
      }
    });
    ctx.restore();

    // Ground gradient (dark to darker)
    const groundGradient = ctx.createLinearGradient(0, GROUND_Y, 0, CANVAS_HEIGHT);
    groundGradient.addColorStop(0, '#0d1b2a');
    groundGradient.addColorStop(1, '#000000');

    ctx.fillStyle = groundGradient;
    ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);

    // City light pollution (glow zones at city positions)
    this.renderCityGlow(ctx);
  }

  private renderCityGlow(ctx: CanvasRenderingContext2D): void {
    // Three glow zones corresponding to the three game cities
    const cityPositions = [
      CANVAS_WIDTH * 0.2,
      CANVAS_WIDTH * 0.5,
      CANVAS_WIDTH * 0.8,
    ];

    ctx.save();
    cityPositions.forEach((x) => {
      const gradient = ctx.createRadialGradient(x, GROUND_Y, 0, x, GROUND_Y, 300);
      gradient.addColorStop(0, 'rgba(255, 150, 50, 0.08)');
      gradient.addColorStop(0.5, 'rgba(255, 100, 30, 0.03)');
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = gradient;
      ctx.fillRect(x - 300, GROUND_Y - 300, 600, 400);
    });
    ctx.restore();
  }
}
