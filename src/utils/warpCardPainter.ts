import { NadineProject } from '../data/nadineData';
import { WARP_CARD_RADIUS, WARP_TEX_H, WARP_TEX_SCALE, WARP_TEX_W } from './warpCarouselMath';

const W = WARP_TEX_W; // 960
const H = WARP_TEX_H; // 1248
const S = WARP_TEX_SCALE; // 2.4

// Bottom gauge dirty region (for fast sub-image updates if desired, or compositing)
export const GAUGE_PANEL_X = Math.round(52 * S);
export const GAUGE_PANEL_Y = Math.round(360 * S); // 864
export const GAUGE_PANEL_W = W - GAUGE_PANEL_X * 2;
export const GAUGE_PANEL_H = H - GAUGE_PANEL_Y - Math.round(28 * S);

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  } else if (current && lines.length === maxLines) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > 3 ? `${last.slice(0, -3)}...` : last;
  }
  return lines;
}

function drawProjectEmblem(
  ctx: CanvasRenderingContext2D,
  project: NadineProject,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 36);
  const bgGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  bgGrad.addColorStop(0, 'rgba(7, 10, 15, 0.72)');
  bgGrad.addColorStop(1, 'rgba(18, 25, 34, 0.44)');
  ctx.fillStyle = bgGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.clip();

  // Subtle schematic grid inside emblem frame
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1.5;
  for (let gx = x + 48; gx < x + w; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
    ctx.stroke();
  }
  for (let gy = y + 48; gy < y + h; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.stroke();
  }

  const cx = x + w * 0.5;
  const cy = y + h * 0.5;

  switch (project.visualType) {
    case 'linkapp': {
      // Sleek modular catalog & storefront cards
      ctx.strokeStyle = '#00F0FF';
      ctx.lineWidth = 3;
      roundRectPath(ctx, cx - 190, cy - 82, 175, 164, 24);
      ctx.fillStyle = 'rgba(0, 240, 255, 0.08)';
      ctx.fill();
      ctx.stroke();

      roundRectPath(ctx, cx + 15, cy - 82, 175, 74, 18);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.stroke();

      roundRectPath(ctx, cx + 15, cy + 8, 175, 74, 18);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#00F0FF';
      ctx.beginPath();
      ctx.arc(cx - 102, cy - 16, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#07090C';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PDF', cx - 102, cy - 15);

      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(cx - 148, cy + 32, 92, 10);
      ctx.fillStyle = 'rgba(0,240,255,0.7)';
      ctx.fillRect(cx + 42, cy - 49, 118, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(cx + 42, cy + 41, 95, 10);
      break;
    }

    case 'routineflow': {
      // Crisp habit ring + adaptive schedule timeline
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.22)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(cx - 135, cy, 62, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#67E8F9';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx - 135, cy, 62, -Math.PI * 0.5, Math.PI * 0.95);
      ctx.stroke();

      ctx.fillStyle = '#E8FFFF';
      ctx.font = '700 28px "Geist", "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('86%', cx - 135, cy + 2);

      for (let r = 0; r < 3; r++) {
        const ry = cy - 62 + r * 52;
        roundRectPath(ctx, cx - 22, ry, 230, 36, 12);
        ctx.fillStyle = r === 1 ? 'rgba(103, 232, 249, 0.16)' : 'rgba(255,255,255,0.05)';
        ctx.fill();
        ctx.strokeStyle = r === 1 ? 'rgba(103, 232, 249, 0.55)' : 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = r <= 1 ? '#67E8F9' : 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.arc(cx + 4, ry + 18, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'lumiquest': {
      // Virtual piano keys + interconnected learning nodes
      const keysW = 340;
      const startX = cx - keysW / 2;
      const whiteW = keysW / 7;
      for (let k = 0; k < 7; k++) {
        roundRectPath(ctx, startX + k * whiteW + 3, cy - 30, whiteW - 6, 108, 10);
        ctx.fillStyle = k === 2 || k === 4 ? 'rgba(167, 139, 250, 0.34)' : 'rgba(255, 255, 255, 0.1)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      for (const bk of [0, 1, 3, 4, 5]) {
        roundRectPath(ctx, startX + (bk + 0.68) * whiteW, cy - 30, whiteW * 0.62, 62, 8);
        ctx.fillStyle = '#120E1D';
        ctx.fill();
        ctx.strokeStyle = '#A78BFA';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      // Constellation stars above piano
      const pts = [
        [cx - 120, cy - 66],
        [cx - 35, cy - 82],
        [cx + 55, cy - 64],
        [cx + 135, cy - 78],
      ];
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.stroke();
      pts.forEach(([px, py]) => {
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'voxelworld': {
      // Isometric wireframe voxel cluster with cyan edges
      const drawIsoCube = (ox: number, oy: number, r: number, highlight: boolean) => {
        const dx = r * 0.866;
        const dy = r * 0.5;
        ctx.beginPath();
        ctx.moveTo(ox, oy - r);
        ctx.lineTo(ox + dx, oy - dy);
        ctx.lineTo(ox, oy);
        ctx.lineTo(ox - dx, oy - dy);
        ctx.closePath();
        ctx.fillStyle = highlight ? 'rgba(39, 224, 255, 0.28)' : 'rgba(39, 224, 255, 0.1)';
        ctx.fill();
        ctx.strokeStyle = '#27E0FF';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(ox - dx, oy - dy);
        ctx.lineTo(ox, oy);
        ctx.lineTo(ox, oy + r);
        ctx.lineTo(ox - dx, oy + dy);
        ctx.closePath();
        ctx.fillStyle = 'rgba(15, 26, 28, 0.72)';
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(ox + dx, oy - dy);
        ctx.lineTo(ox, oy);
        ctx.lineTo(ox, oy + r);
        ctx.lineTo(ox + dx, oy + dy);
        ctx.closePath();
        ctx.fillStyle = 'rgba(39, 224, 255, 0.14)';
        ctx.fill();
        ctx.stroke();
      };
      drawIsoCube(cx - 56, cy + 20, 44, false);
      drawIsoCube(cx + 56, cy + 20, 44, false);
      drawIsoCube(cx, cy - 16, 48, true);
      break;
    }

    case 'pacman': {
      // Neon 3D maze corridors + iconic wedge + cyan/magenta dots
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.6)';
      ctx.lineWidth = 4;
      roundRectPath(ctx, cx - 210, cy - 74, 420, 148, 22);
      ctx.stroke();
      roundRectPath(ctx, cx - 150, cy - 36, 95, 72, 12);
      ctx.stroke();
      roundRectPath(ctx, cx + 55, cy - 36, 95, 72, 12);
      ctx.stroke();

      // Pac silhouette
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy);
      ctx.arc(cx - 10, cy, 34, 0.42, Math.PI * 2 - 0.42);
      ctx.closePath();
      ctx.fill();

      // Power pellets + magenta ghost silhouette
      for (const px of [cx + 46, cx + 82, cx + 118]) {
        ctx.fillStyle = '#00F0FF';
        ctx.beginPath();
        ctx.arc(px, cy, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FF2BD6';
      ctx.beginPath();
      ctx.arc(cx - 115, cy, 24, Math.PI, 0);
      ctx.lineTo(cx - 91, cy + 24);
      ctx.lineTo(cx - 103, cy + 16);
      ctx.lineTo(cx - 115, cy + 24);
      ctx.lineTo(cx - 127, cy + 16);
      ctx.lineTo(cx - 139, cy + 24);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'y2kos': {
      // Overlapping chrome & translucent Y2K desktop windows
      roundRectPath(ctx, cx - 190, cy - 72, 230, 134, 18);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      roundRectPath(ctx, cx - 30, cy - 42, 230, 134, 18);
      ctx.fillStyle = 'rgba(0, 242, 255, 0.14)';
      ctx.fill();
      ctx.strokeStyle = '#00F2FF';
      ctx.stroke();

      // Window header dots
      for (let d = 0; d < 3; d++) {
        ctx.fillStyle = d === 0 ? '#00F2FF' : 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(cx - 2 + d * 20, cy - 18, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(cx - 4, cy + 16, 176, 12);
      ctx.fillStyle = 'rgba(0,242,255,0.5)';
      ctx.fillRect(cx - 4, cy + 40, 118, 12);
      break;
    }
  }

  ctx.restore();
}

/**
 * Renders the static 960x1248 architectural card face onto an offscreen canvas.
 */
export function paintCardStaticBase(
  canvas: HTMLCanvasElement,
  project: NadineProject,
): void {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, W, H);

  // Outer rounded background
  roundRectPath(ctx, 2, 2, W - 4, H - 4, WARP_CARD_RADIUS * S);
  const baseGrad = ctx.createLinearGradient(0, 0, W, H);
  baseGrad.addColorStop(0, project.cardBg);
  baseGrad.addColorStop(0.52, project.cardBg);
  baseGrad.addColorStop(1, '#090C11');
  ctx.fillStyle = baseGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Subtle brushed aluminum vertical micro-texture
  ctx.fillStyle = 'rgba(255, 255, 255, 0.022)';
  for (let x = 0; x < W; x += 6) {
    ctx.fillRect(x, 0, 2, H);
  }

  // Top-left radial ambient accent sheen
  const glow = ctx.createRadialGradient(W * 0.2, H * 0.14, 10, W * 0.2, H * 0.14, W * 0.8);
  glow.addColorStop(0, `${project.accentColor}26`);
  glow.addColorStop(0.5, `${project.accentColor}0A`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Top metallic highlight rim
  const topRim = ctx.createLinearGradient(0, 0, 0, 220);
  topRim.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
  topRim.addColorStop(1, 'transparent');
  ctx.fillStyle = topRim;
  ctx.fillRect(0, 0, W, 220);

  ctx.restore();

  // Double fine interior architectural borders (1px CSS = 2.4px at 2.4x)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, 3, 3, W - 6, H - 6, WARP_CARD_RADIUS * S);
  ctx.stroke();

  const innerInset = 24;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2.4;
  roundRectPath(
    ctx,
    innerInset,
    innerInset,
    W - innerInset * 2,
    H - innerInset * 2,
    (WARP_CARD_RADIUS - 10) * S,
  );
  ctx.stroke();

  const padX = 64;

  // Top bar: Index / Year + Chip pill
  ctx.fillStyle = 'rgba(230, 237, 245, 0.72)';
  ctx.font = '500 24px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${project.index} // ${project.year}`, padX, 88);

  ctx.font = '600 21px "JetBrains Mono", monospace';
  const chipTextW = ctx.measureText(project.chipLabel).width;
  const chipW = chipTextW + 58;
  const chipH = 44;
  const chipX = W - padX - chipW;
  const chipY = 66;
  roundRectPath(ctx, chipX, chipY, chipW, chipH, 22);
  ctx.fillStyle = 'rgba(7, 9, 12, 0.64)';
  ctx.fill();
  ctx.strokeStyle = `${project.accentColor}88`;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = project.accentColor;
  ctx.beginPath();
  ctx.arc(chipX + 24, chipY + chipH * 0.5, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#E8F6FF';
  ctx.textAlign = 'right';
  ctx.fillText(project.chipLabel, W - padX - 20, chipY + chipH * 0.5 + 1);

  // Bespoke clean wireframe emblem box
  drawProjectEmblem(ctx, project, padX, 146, W - padX * 2, 270);

  // Subtitle
  ctx.fillStyle = project.accentColor;
  ctx.font = '600 23px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(project.subtitle, padX, 456);

  // Title (Geist)
  ctx.fillStyle = '#F4F7FB';
  const titleFontSize = project.title.length > 14 ? 64 : 74;
  ctx.font = `700 ${titleFontSize}px "Geist", "Space Grotesk", sans-serif`;
  const titleLines = wrapLines(ctx, project.title, W - padX * 2, 2);
  let cursorY = 498;
  for (const line of titleLines) {
    ctx.fillText(line, padX, cursorY);
    cursorY += titleFontSize * 1.08;
  }

  // Concise description
  ctx.fillStyle = '#B8C4D2';
  ctx.font = '400 28px "Geist", "Plus Jakarta Sans", sans-serif';
  const descLines = wrapLines(ctx, project.description, W - padX * 2, 3);
  cursorY += 12;
  for (const line of descLines) {
    ctx.fillText(line, padX, cursorY);
    cursorY += 40;
  }

  // Stack tags row (max 3 tags)
  let tagX = padX;
  const tagY = 788;
  ctx.font = '500 20px "JetBrains Mono", monospace';
  for (const tag of project.tags.slice(0, 3)) {
    const tw = ctx.measureText(tag).width + 34;
    if (tagX + tw > W - padX) break;
    roundRectPath(ctx, tagX, tagY, tw, 42, 14);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#DCE6F2';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, tagX + tw * 0.5, tagY + 22);
    tagX += tw + 14;
  }
}

/**
 * Composites static base + animated gauge micro-indicator onto liveCanvas.
 */
export function paintCardLiveFrame(
  liveCanvas: HTMLCanvasElement,
  baseCanvas: HTMLCanvasElement,
  project: NadineProject,
  timeSec: number,
  isCentered: boolean,
): void {
  if (liveCanvas.width !== W || liveCanvas.height !== H) {
    liveCanvas.width = W;
    liveCanvas.height = H;
  }
  const ctx = liveCanvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(baseCanvas, 0, 0);

  const gx = GAUGE_PANEL_X;
  const gy = GAUGE_PANEL_Y;
  const gw = GAUGE_PANEL_W;
  const gh = GAUGE_PANEL_H;
  const t = isCentered ? timeSec : 0.45;

  // Recessed gauge compartment
  roundRectPath(ctx, gx, gy, gw, gh, 36);
  ctx.fillStyle = 'rgba(7, 10, 14, 0.62)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const innerX = gx + 36;
  const innerW = gw - 72;

  switch (project.visualType) {
    case 'linkapp': {
      // Metric bars rising + cyan micro-LED pulsing
      ctx.fillStyle = 'rgba(200, 232, 240, 0.72)';
      ctx.font = '500 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('CONVERSIÓN // CLICS', innerX, gy + 44);

      const pulse = 0.5 + 0.5 * Math.sin(t * 4.2);
      ctx.save();
      ctx.fillStyle = '#00F0FF';
      ctx.shadowColor = '#00F0FF';
      ctx.shadowBlur = 10 + pulse * 14;
      ctx.beginPath();
      ctx.arc(gx + gw - 44, gy + 44, 8 + pulse * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const bars = 12;
      const barGap = 14;
      const barW = (innerW - barGap * (bars - 1)) / bars;
      const baseLineY = gy + gh - 38;
      const maxBarH = gh - 120;

      for (let i = 0; i < bars; i++) {
        const wave = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.4 - i * 0.42));
        const bh = Math.max(22, wave * maxBarH);
        const bx = innerX + i * (barW + barGap);
        const by = baseLineY - bh;
        const grad = ctx.createLinearGradient(0, by, 0, baseLineY);
        grad.addColorStop(0, '#00F0FF');
        grad.addColorStop(1, 'rgba(0, 240, 255, 0.16)');
        roundRectPath(ctx, bx, by, barW, bh, 8);
        ctx.fillStyle = grad;
        ctx.fill();
      }
      break;
    }

    case 'routineflow': {
      // 5 daily streak pills filling sequentially left -> right
      ctx.fillStyle = 'rgba(200, 245, 255, 0.75)';
      ctx.font = '500 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('RACHA DIARIA // 5 DÍAS', innerX, gy + 44);

      const cycle = (t * 0.55) % 1;
      const filledCount = cycle * 5.6;
      const days = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE'];
      const pillGap = 16;
      const pillW = (innerW - pillGap * 4) / 5;
      const pillY = gy + 92;
      const pillH = gh - 134;

      for (let i = 0; i < 5; i++) {
        const px = innerX + i * (pillW + pillGap);
        const fillAmt = Math.max(0, Math.min(1, filledCount - i));
        roundRectPath(ctx, px, pillY, pillW, pillH, 22);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.fill();
        ctx.strokeStyle =
          fillAmt > 0.2 ? 'rgba(103, 232, 249, 0.65)' : 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 2;
        ctx.stroke();

        if (fillAmt > 0) {
          ctx.save();
          roundRectPath(ctx, px + 3, pillY + 3, pillW - 6, pillH - 6, 19);
          ctx.clip();
          const fillH = (pillH - 6) * fillAmt;
          const grad = ctx.createLinearGradient(0, pillY + pillH - fillH, 0, pillY + pillH);
          grad.addColorStop(0, '#67E8F9');
          grad.addColorStop(1, 'rgba(0, 242, 255, 0.28)');
          ctx.fillStyle = grad;
          ctx.fillRect(px + 3, pillY + pillH - 3 - fillH, pillW - 6, fillH);
          ctx.restore();
        }

        ctx.fillStyle = fillAmt > 0.55 ? '#071318' : 'rgba(230, 245, 255, 0.78)';
        ctx.font = '700 21px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(days[i], px + pillW * 0.5, pillY + pillH * 0.5);
      }
      break;
    }

    case 'lumiquest': {
      // 8 gamified progress bars with gentle pulse
      ctx.fillStyle = 'rgba(225, 215, 255, 0.78)';
      ctx.font = '500 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('MÓDULOS GAMIFICADOS // XP', innerX, gy + 44);

      const count = 8;
      const gap = 16;
      const bw = (innerW - gap * (count - 1)) / count;
      const baseLine = gy + gh - 38;
      const maxH = gh - 122;

      for (let i = 0; i < count; i++) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 2.8 - i * 0.55);
        const hRatio = 0.42 + (i / (count - 1)) * 0.34 + pulse * 0.22;
        const bh = hRatio * maxH;
        const bx = innerX + i * (bw + gap);
        const by = baseLine - bh;

        roundRectPath(ctx, bx, gy + 84, bw, maxH, 12);
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fill();

        const grad = ctx.createLinearGradient(0, by, 0, baseLine);
        grad.addColorStop(0, '#38BDF8');
        grad.addColorStop(0.55, '#A78BFA');
        grad.addColorStop(1, 'rgba(167, 139, 250, 0.22)');
        roundRectPath(ctx, bx, by, bw, bh, 12);
        ctx.fillStyle = grad;
        ctx.fill();
      }
      break;
    }

    case 'voxelworld': {
      // Sliding horizontal day/night ruler with fixed cyan needle
      ctx.fillStyle = 'rgba(195, 248, 255, 0.78)';
      ctx.font = '500 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('CICLO DÍA / NOCHE // 24H', innerX, gy + 44);

      const rulerY = gy + 94;
      const rulerH = gh - 134;
      roundRectPath(ctx, innerX, rulerY, innerW, rulerH, 22);
      ctx.fillStyle = 'rgba(5, 14, 18, 0.85)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(39, 224, 255, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      roundRectPath(ctx, innerX + 2, rulerY + 2, innerW - 4, rulerH - 4, 20);
      ctx.clip();

      const shiftPx = (t * 95) % 160;
      const tickStep = 20;
      ctx.strokeStyle = 'rgba(200, 245, 255, 0.32)';
      ctx.fillStyle = 'rgba(200, 245, 255, 0.65)';
      ctx.font = '500 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';

      for (let tx = innerX - 160; tx < innerX + innerW + 160; tx += tickStep) {
        const xPos = tx - shiftPx;
        const tickIdx = Math.round((tx - innerX) / tickStep);
        const major = tickIdx % 4 === 0;
        const top = major ? rulerY + 34 : rulerY + 56;
        ctx.lineWidth = major ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.moveTo(xPos, top);
        ctx.lineTo(xPos, rulerY + rulerH - 22);
        ctx.stroke();
        if (major) {
          const hr = (((tickIdx / 4) * 3) % 24 + 24) % 24;
          ctx.fillText(`${hr.toString().padStart(2, '0')}H`, xPos, rulerY + 20);
        }
      }
      ctx.restore();

      // Fixed cyan center needle
      const needleX = innerX + innerW * 0.5;
      ctx.save();
      ctx.strokeStyle = '#27E0FF';
      ctx.shadowColor = '#27E0FF';
      ctx.shadowBlur = 16;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(needleX, rulerY - 8);
      ctx.lineTo(needleX, rulerY + rulerH + 8);
      ctx.stroke();
      ctx.fillStyle = '#E8FFFF';
      ctx.beginPath();
      ctx.arc(needleX, rulerY, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'pacman': {
      // 36-bar arcade histogram with sweeping luminous peak
      ctx.fillStyle = 'rgba(235, 215, 255, 0.78)';
      ctx.font = '500 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('AUDIO & SCORE // 36 CH', innerX, gy + 44);

      const bars = 36;
      const gap = 6;
      const bw = (innerW - gap * (bars - 1)) / bars;
      const baseLine = gy + gh - 36;
      const maxH = gh - 120;
      const peakPos = ((t * 0.48) % 1) * (bars - 1);

      for (let i = 0; i < bars; i++) {
        const dist = Math.abs(i - peakPos);
        const peakBoost = Math.exp(-(dist * dist) / 14);
        const ripple = 0.16 + 0.14 * Math.sin(i * 0.65 + t * 4.5);
        const ratio = Math.min(1, ripple + peakBoost * 0.78);
        const bh = Math.max(14, ratio * maxH);
        const bx = innerX + i * (bw + gap);
        const by = baseLine - bh;

        const isHot = dist < 4.5;
        ctx.fillStyle = isHot
          ? dist < 1.8
            ? '#00F0FF'
            : '#FF2BD6'
          : 'rgba(255, 255, 255, 0.2)';
        roundRectPath(ctx, bx, by, bw, bh, 4);
        ctx.fill();
      }
      break;
    }

    case 'y2kos': {
      // Geometric iris / radar rotating & gently breathing aperture
      ctx.fillStyle = 'rgba(225, 235, 245, 0.78)';
      ctx.font = '500 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('SYSTEM IRIS // RADAR OS', innerX, gy + 44);

      const rcx = gx + gw * 0.5;
      const rcy = gy + gh * 0.58;
      const outerR = Math.min(gh * 0.34, 96);
      const aperture = 0.42 + 0.26 * Math.sin(t * 2.1);

      ctx.save();
      ctx.translate(rcx, rcy);

      // Outer concentric rings
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, outerR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(0, 242, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(0, 0, outerR * 0.68, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating radar sweep wedge
      ctx.save();
      ctx.rotate(t * 1.45);
      const sweep = ctx.createRadialGradient(0, 0, 4, 0, 0, outerR);
      sweep.addColorStop(0, 'rgba(0, 242, 255, 0.42)');
      sweep.addColorStop(1, 'rgba(0, 242, 255, 0.05)');
      ctx.fillStyle = sweep;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, outerR, -0.45, 0.45);
      ctx.closePath();
      ctx.fill();

      // Iris geometric segments
      ctx.strokeStyle = '#00F2FF';
      ctx.lineWidth = 2.6;
      const blades = 6;
      for (let b = 0; b < blades; b++) {
        const ang = (b / blades) * Math.PI * 2;
        const rIn = outerR * (0.28 + aperture * 0.32);
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * rIn, Math.sin(ang) * rIn);
        ctx.lineTo(Math.cos(ang + 0.36) * outerR * 0.92, Math.sin(ang + 0.36) * outerR * 0.92);
        ctx.stroke();
      }
      ctx.restore();

      // Crosshairs + glowing iris core
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-outerR - 24, 0);
      ctx.lineTo(outerR + 24, 0);
      ctx.moveTo(0, -outerR - 14);
      ctx.lineTo(0, outerR + 14);
      ctx.stroke();

      ctx.fillStyle = '#00F2FF';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
  }
}
