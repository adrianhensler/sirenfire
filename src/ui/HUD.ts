/**
 * HUD - Heads-up display showing ammo, heat, round timer, and other game state.
 */

import { AMMO_MAX, OVERHEAT_THRESHOLD, ROUND_DURATION } from '../config/constants';
import { ActiveDirective } from '../config/types';

export class HUD {
  render(
    ctx: CanvasRenderingContext2D,
    ammo: number,
    heat: number,
    roundTime: number,
    currentRound: number,
    isOverheated: boolean,
    activeDirective: ActiveDirective | null = null
  ): void {
    ctx.save();
    ctx.textAlign = 'left';
    ctx.font = '20px "Courier New"';

    const padding = 20;
    const lineHeight = 30;

    // Top-left: Round and Timer
    ctx.fillStyle = '#fff';
    ctx.fillText(`ROUND ${currentRound}`, padding, padding + lineHeight);

    const timeRemaining = Math.max(0, ROUND_DURATION - roundTime);
    const minutes = Math.floor(timeRemaining / 60);
    const seconds = Math.floor(timeRemaining % 60);
    ctx.fillText(
      `TIME ${minutes}:${seconds.toString().padStart(2, '0')}`,
      padding,
      padding + lineHeight * 2
    );

    // Top-right: Ammo
    ctx.textAlign = 'right';
    const rightX = ctx.canvas.width - padding;

    ctx.fillStyle = ammo > 5 ? '#0f0' : ammo > 0 ? '#ff0' : '#f00';
    ctx.fillText(`AMMO ${ammo}/${AMMO_MAX}`, rightX, padding + lineHeight);

    // Ammo bar
    const barWidth = 200;
    const barHeight = 20;
    const barX = rightX - barWidth;
    const barY = padding + lineHeight + 10;

    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barY, barWidth, barHeight);

    const ammoRatio = ammo / AMMO_MAX;
    ctx.fillStyle = ammo > 5 ? '#0f0' : ammo > 0 ? '#ff0' : '#f00';
    ctx.fillRect(barX, barY, barWidth * ammoRatio, barHeight);

    // Heat bar
    const heatY = barY + barHeight + 10;
    ctx.strokeStyle = '#333';
    ctx.strokeRect(barX, heatY, barWidth, barHeight);

    const heatRatio = Math.min(heat / OVERHEAT_THRESHOLD, 1.0);
    ctx.fillStyle = isOverheated
      ? '#f00'
      : heatRatio > 0.8
      ? '#f80'
      : heatRatio > 0.5
      ? '#ff0'
      : '#0f0';
    ctx.fillRect(barX, heatY, barWidth * heatRatio, barHeight);

    // Heat label
    ctx.textAlign = 'right';
    ctx.fillStyle = isOverheated ? '#f00' : '#fff';
    const heatText = isOverheated ? 'OVERHEAT' : `HEAT ${Math.floor(heat)}`;
    ctx.fillText(heatText, rightX, heatY + barHeight - 5);

    // Overheat warning (flash)
    if (isOverheated && Math.floor(Date.now() / 250) % 2 === 0) {
      ctx.fillStyle = '#f00';
      ctx.font = '24px "Courier New"';
      ctx.textAlign = 'center';
      ctx.fillText('WEAPON OVERHEATED', ctx.canvas.width / 2, 100);
    }

    // Active directive (center-top)
    if (activeDirective && !activeDirective.completed && !activeDirective.failed) {
      this.renderDirective(ctx, activeDirective);
    }

    ctx.restore();
  }

  private renderDirective(ctx: CanvasRenderingContext2D, directive: ActiveDirective): void {
    const centerX = ctx.canvas.width / 2;
    const topY = 150;

    // Background box
    const boxWidth = 600;
    const boxHeight = 100;
    const boxX = centerX - boxWidth / 2;
    const boxY = topY;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(boxX, boxY, boxWidth, boxHeight);

    ctx.strokeStyle = '#0ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX, boxY, boxWidth, boxHeight);

    // Directive text
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0ff';
    ctx.font = '20px "Courier New"';

    const directiveName = this.getDirectiveName(directive.type);
    const cityName = `CITY-${directive.targetCityIndex + 1}`;
    ctx.fillText(`${directiveName} (${cityName})`, centerX, boxY + 25);

    // Timer
    const timeLeft = Math.ceil(directive.timeRemaining);
    ctx.fillStyle = timeLeft <= 5 ? '#f00' : '#fff';
    ctx.font = '24px "Courier New"';
    ctx.fillText(`${timeLeft}s`, centerX, boxY + 50);

    // Reward
    ctx.fillStyle = '#ff0';
    ctx.font = '18px "Courier New"';
    const rewardText = this.getRewardText(directive.reward);
    ctx.fillText(`→ REWARD: ${rewardText}`, centerX, boxY + 75);
  }

  private getDirectiveName(type: string): string {
    switch (type) {
      case 'HOLD_AIRSPACE':
        return 'HOLD AIRSPACE';
      case 'HIGH_ALT_ENGAGEMENT':
        return 'HIGH-ALT ENGAGEMENT';
      case 'MAX_IMPACTS':
        return 'MAX IMPACTS';
      default:
        return 'DIRECTIVE';
    }
  }

  private getRewardText(reward: { type: string; value: number }): string {
    switch (reward.type) {
      case 'AMMO_BOOST':
        return `+${reward.value}% AMMO`;
      case 'HEAT_VENT':
        return `-${reward.value} HEAT`;
      case 'BLAST_BOOST':
        return `+${Math.floor((reward.value - 1) * 100)}% BLAST RADIUS`;
      default:
        return 'UNKNOWN';
    }
  }

  renderRoundSummary(
    ctx: CanvasRenderingContext2D,
    round: number,
    cities: { state: string; index: number }[],
    gridStatus: string,
    commsStatus: string,
    casualtyLevel: string
  ): void {
    ctx.save();

    // Background dim
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    ctx.textAlign = 'center';
    ctx.font = '36px "Courier New"';
    ctx.fillStyle = '#fff';

    const centerX = ctx.canvas.width / 2;
    let y = 200;

    ctx.fillText(`ROUND ${round} COMPLETE`, centerX, y);
    y += 80;

    // City status
    ctx.font = '24px "Courier New"';
    ctx.textAlign = 'left';
    const leftX = centerX - 300;

    cities.forEach((city) => {
      const color =
        city.state === 'LOST'
          ? '#f00'
          : city.state === 'CRITICAL'
          ? '#f80'
          : city.state === 'DEGRADED'
          ? '#ff0'
          : '#0f0';

      ctx.fillStyle = color;
      ctx.fillText(`CITY-${city.index + 1}: ${city.state}`, leftX, y);
      y += 40;
    });

    y += 20;

    // GRID/COMMS
    ctx.fillStyle = gridStatus === 'OFFLINE' ? '#f00' : gridStatus === 'BROWNOUT' ? '#ff0' : '#0f0';
    ctx.fillText(`GRID: ${gridStatus}`, leftX, y);
    y += 40;

    ctx.fillStyle = commsStatus === 'LOST' ? '#f00' : commsStatus === 'INTERMITTENT' ? '#ff0' : '#0f0';
    ctx.fillText(`COMMS: ${commsStatus}`, leftX, y);
    y += 40;

    // Casualties
    const casualtyColor =
      casualtyLevel === 'CATASTROPHIC'
        ? '#f00'
        : casualtyLevel === 'SEVERE'
        ? '#f80'
        : casualtyLevel === 'MODERATE'
        ? '#ff0'
        : '#0f0';

    ctx.fillStyle = casualtyColor;
    ctx.fillText(`EST. CASUALTIES: ${casualtyLevel}`, leftX, y);
    y += 80;

    // Continue message
    ctx.textAlign = 'center';
    ctx.font = '20px "Courier New"';
    ctx.fillStyle = '#666';
    ctx.fillText('NEXT ROUND STARTING...', centerX, y);

    ctx.restore();
  }
}
