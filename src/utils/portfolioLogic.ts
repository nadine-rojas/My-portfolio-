export interface SlabNotchConfig {
  outerRadius?: number;
  inset?: number;
  bottomRight?: { width: number; height: number; fillet?: number };
  topLeft?: { width: number; height: number; fillet?: number };
  bottomCenter?: { width: number; height: number; fillet?: number };
}

export interface SearchableProject {
  id: string;
  title: string;
  category: string;
  description: string;
  tags: string[];
}

export interface TiltResult {
  rotateX: number;
  rotateY: number;
  glareX: number;
  glareY: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function formatScrollProgress(progress: number): string {
  const pct = Math.round(clamp(progress, 0, 1) * 100);
  return `${pct.toString().padStart(2, '0')}%`;
}

export function filterProjects<T extends SearchableProject>(
  projects: T[],
  query: string,
): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return projects;
  return projects.filter(
    (p) =>
      p.title.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.tags.some((t) => t.toLowerCase().includes(q)),
  );
}

export function computeTiltTransform(
  relX: number,
  relY: number,
  maxDeg = 7,
): TiltResult {
  const nx = clamp(relX, -0.5, 0.5) * 2; // -1..1
  const ny = clamp(relY, -0.5, 0.5) * 2; // -1..1
  return {
    rotateX: Number((-ny * maxDeg).toFixed(2)),
    rotateY: Number((nx * maxDeg).toFixed(2)),
    glareX: Number(((nx * 0.5 + 0.5) * 100).toFixed(1)),
    glareY: Number(((ny * 0.5 + 0.5) * 100).toFixed(1)),
  };
}

export function computeMagneticOffset(
  relX: number,
  relY: number,
  maxPx = 4,
): { x: number; y: number } {
  const nx = clamp(relX, -1, 1);
  const ny = clamp(relY, -1, 1);
  return {
    x: Number((nx * maxPx).toFixed(2)),
    y: Number((ny * maxPx).toFixed(2)),
  };
}

export function computeAuroraShift(progress: number): {
  cyanY: number;
  abyssalX: number;
  violetY: number;
} {
  const p = clamp(progress, 0, 1);
  return {
    cyanY: Number((-p * 14).toFixed(2)),
    abyssalX: Number(((p - 0.5) * 16).toFixed(2)),
    violetY: Number((p * 10).toFixed(2)),
  };
}

function buildSingleSlabPath(
  ox: number,
  oy: number,
  w: number,
  h: number,
  r: number,
  config: SlabNotchConfig,
): string {
  const maxR = Math.max(4, Math.min(r, w / 4, h / 4));
  const tl = config.topLeft;
  const br = config.bottomRight;
  const bc = config.bottomCenter;

  const right = ox + w;
  const bottom = oy + h;

  const cmds: string[] = [];

  // Start at top-left (with optional topLeft concave notch)
  if (tl && tl.width > 0 && tl.height > 0) {
    const nw = Math.min(tl.width, w * 0.45);
    const nh = Math.min(tl.height, h * 0.35);
    const f = Math.min(tl.fillet ?? 18, maxR, nw * 0.4, nh * 0.4);
    cmds.push(`M ${ox + nw + f} ${oy}`);
    // Top edge to top-right
    cmds.push(`L ${right - maxR} ${oy}`);
    cmds.push(`Q ${right} ${oy} ${right} ${oy + maxR}`);
    // Right edge down
    if (br && br.width > 0 && br.height > 0) {
      const bw = Math.min(br.width, w * 0.55);
      const bh = Math.min(br.height, h * 0.32);
      const bf = Math.min(br.fillet ?? 20, maxR, bw * 0.4, bh * 0.45);
      cmds.push(`L ${right} ${bottom - bh - bf}`);
      cmds.push(`Q ${right} ${bottom - bh} ${right - bf} ${bottom - bh}`);
      cmds.push(`L ${right - bw + bf} ${bottom - bh}`);
      cmds.push(`Q ${right - bw} ${bottom - bh} ${right - bw} ${bottom - bh + bf}`);
      cmds.push(`L ${right - bw} ${bottom - bf}`);
      cmds.push(`Q ${right - bw} ${bottom} ${right - bw - bf} ${bottom}`);
    } else {
      cmds.push(`L ${right} ${bottom - maxR}`);
      cmds.push(`Q ${right} ${bottom} ${right - maxR} ${bottom}`);
    }

    // Bottom edge (with optional bottomCenter concave notch)
    if (bc && bc.width > 0 && bc.height > 0) {
      const cw = Math.min(bc.width, w * 0.4);
      const ch = Math.min(bc.height, h * 0.25);
      const cf = Math.min(bc.fillet ?? 18, cw * 0.3, ch * 0.45);
      const cx = ox + w / 2;
      const cRight = cx + cw / 2;
      const cLeft = cx - cw / 2;
      cmds.push(`L ${cRight + cf} ${bottom}`);
      cmds.push(`Q ${cRight} ${bottom} ${cRight} ${bottom - cf}`);
      cmds.push(`L ${cRight} ${bottom - ch + cf}`);
      cmds.push(`Q ${cRight} ${bottom - ch} ${cRight - cf} ${bottom - ch}`);
      cmds.push(`L ${cLeft + cf} ${bottom - ch}`);
      cmds.push(`Q ${cLeft} ${bottom - ch} ${cLeft} ${bottom - ch + cf}`);
      cmds.push(`L ${cLeft} ${bottom - cf}`);
      cmds.push(`Q ${cLeft} ${bottom} ${cLeft - cf} ${bottom}`);
    }

    // Bottom-left corner
    cmds.push(`L ${ox + maxR} ${bottom}`);
    cmds.push(`Q ${ox} ${bottom} ${ox} ${bottom - maxR}`);
    // Left edge up into topLeft notch
    cmds.push(`L ${ox} ${oy + nh + f}`);
    cmds.push(`Q ${ox} ${oy + nh} ${ox + f} ${oy + nh}`);
    cmds.push(`L ${ox + nw - f} ${oy + nh}`);
    cmds.push(`Q ${ox + nw} ${oy + nh} ${ox + nw} ${oy + nh - f}`);
    cmds.push(`L ${ox + nw} ${oy + f}`);
    cmds.push(`Q ${ox + nw} ${oy} ${ox + nw + f} ${oy}`);
    cmds.push('Z');
    return cmds.join(' ');
  }

  // Standard top-left rounded corner
  cmds.push(`M ${ox + maxR} ${oy}`);
  cmds.push(`L ${right - maxR} ${oy}`);
  cmds.push(`Q ${right} ${oy} ${right} ${oy + maxR}`);

  if (br && br.width > 0 && br.height > 0) {
    const bw = Math.min(br.width, w * 0.55);
    const bh = Math.min(br.height, h * 0.32);
    const bf = Math.min(br.fillet ?? 20, maxR, bw * 0.4, bh * 0.45);
    cmds.push(`L ${right} ${bottom - bh - bf}`);
    cmds.push(`Q ${right} ${bottom - bh} ${right - bf} ${bottom - bh}`);
    cmds.push(`L ${right - bw + bf} ${bottom - bh}`);
    cmds.push(`Q ${right - bw} ${bottom - bh} ${right - bw} ${bottom - bh + bf}`);
    cmds.push(`L ${right - bw} ${bottom - bf}`);
    cmds.push(`Q ${right - bw} ${bottom} ${right - bw - bf} ${bottom}`);
  } else {
    cmds.push(`L ${right} ${bottom - maxR}`);
    cmds.push(`Q ${right} ${bottom} ${right - maxR} ${bottom}`);
  }

  if (bc && bc.width > 0 && bc.height > 0) {
    const cw = Math.min(bc.width, w * 0.4);
    const ch = Math.min(bc.height, h * 0.25);
    const cf = Math.min(bc.fillet ?? 18, cw * 0.3, ch * 0.45);
    const cx = ox + w / 2;
    const cRight = cx + cw / 2;
    const cLeft = cx - cw / 2;
    cmds.push(`L ${cRight + cf} ${bottom}`);
    cmds.push(`Q ${cRight} ${bottom} ${cRight} ${bottom - cf}`);
    cmds.push(`L ${cRight} ${bottom - ch + cf}`);
    cmds.push(`Q ${cRight} ${bottom - ch} ${cRight - cf} ${bottom - ch}`);
    cmds.push(`L ${cLeft + cf} ${bottom - ch}`);
    cmds.push(`Q ${cLeft} ${bottom - ch} ${cLeft} ${bottom - ch + cf}`);
    cmds.push(`L ${cLeft} ${bottom - cf}`);
    cmds.push(`Q ${cLeft} ${bottom} ${cLeft - cf} ${bottom}`);
  }

  cmds.push(`L ${ox + maxR} ${bottom}`);
  cmds.push(`Q ${ox} ${bottom} ${ox} ${bottom - maxR}`);
  cmds.push(`L ${ox} ${oy + maxR}`);
  cmds.push(`Q ${ox} ${oy} ${ox + maxR} ${oy}`);
  cmds.push('Z');
  return cmds.join(' ');
}

export function buildNotchedSlabPath(
  width: number,
  height: number,
  config: SlabNotchConfig = {},
): { outerPath: string; innerPath: string } {
  const w = Math.max(120, Math.round(width));
  const h = Math.max(120, Math.round(height));
  const outerR = config.outerRadius ?? 32;
  const inset = config.inset ?? 10;

  const outerPath = buildSingleSlabPath(0, 0, w, h, outerR, config);

  // Inner parallel hairline stroke offset by `inset`
  const innerConfig: SlabNotchConfig = {
    outerRadius: Math.max(8, outerR - inset),
    topLeft: config.topLeft
      ? {
          width: Math.max(0, config.topLeft.width),
          height: Math.max(0, config.topLeft.height),
          fillet: Math.max(8, (config.topLeft.fillet ?? 18) - 4),
        }
      : undefined,
    bottomRight: config.bottomRight
      ? {
          width: Math.max(0, config.bottomRight.width),
          height: Math.max(0, config.bottomRight.height),
          fillet: Math.max(8, (config.bottomRight.fillet ?? 20) - 4),
        }
      : undefined,
    bottomCenter: config.bottomCenter
      ? {
          width: Math.max(0, config.bottomCenter.width + inset * 2),
          height: Math.max(0, config.bottomCenter.height),
          fillet: Math.max(8, (config.bottomCenter.fillet ?? 18) - 4),
        }
      : undefined,
  };

  const innerPath = buildSingleSlabPath(
    inset,
    inset,
    w - inset * 2,
    h - inset * 2,
    Math.max(8, outerR - inset),
    innerConfig,
  );

  return { outerPath, innerPath };
}
