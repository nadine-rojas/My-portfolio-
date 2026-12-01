import { clamp } from './portfolioLogic';

export const KEYCAP_RING_COUNTS = [1, 4, 10, 15, 17, 15, 10, 4, 1] as const;
export const TOTAL_KEYCAPS = 77;

export type KeycapPhaseId = 0 | 1 | 2;

export interface KeycapPhaseInfo {
  id: KeycapPhaseId;
  code: string;
  label: string;
  scrollTarget: number;
}

export const KEYCAP_PHASES: KeycapPhaseInfo[] = [
  { id: 0, code: '01', label: 'Sphere', scrollTarget: 0.04 },
  { id: 1, code: '02', label: 'Break-up', scrollTarget: 0.42 },
  { id: 2, code: '03', label: 'Build', scrollTarget: 0.72 },
];

export interface KeycapDescriptor {
  index: number;
  ring: number;
  slotInRing: number;
  ringCount: number;
  glyph: string;
  atlasCol: number;
  atlasRow: number;
  spherePos: [number, number, number];
  normal: [number, number, number];
  phi: number;
  theta: number;
  wordRole: 'none' | 'build' | 'nixai';
  wordSlot: number; // 0..4 when wordRole !== 'none'
  seed: number;
}

export interface KeycapPose {
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
}

// 8x8 glyph atlas order (64 cells)
export const ATLAS_GLYPHS: string[] = [
  'B', 'U', 'I', 'L', 'D', 'N', 'X', 'A',
  'Q', 'W', 'E', 'R', 'T', 'Y', 'O', 'P',
  'S', 'F', 'G', 'H', 'J', 'K', 'Z', 'C',
  'V', 'M', '3', 'D', '0', '1', '2', '4',
  '5', '6', '7', '8', '9', '/', '+', '*',
  '▲', '◆', '●', '◈', '⌘', '⌥', '⇧', '↵',
  '←', '↑', '→', '↓', '✦', '◎', '△', '□',
  'R', 'X', 'A', 'I', 'N', 'B', 'U', 'L',
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

export function getKeycapPhase(progress: number): KeycapPhaseInfo {
  const p = clamp(progress, 0, 1);
  if (p < 0.25) return KEYCAP_PHASES[0];
  if (p < 0.55) return KEYCAP_PHASES[1];
  return KEYCAP_PHASES[2];
}

export function generateKeycapDescriptors(radius = 2.68): KeycapDescriptor[] {
  const list: KeycapDescriptor[] = [];

  // Pre-assigned hero indices near the front face of the sphere (theta ~ 0)
  // Ring 3 (15 keys) -> 'B','U','I','L','D'
  // Ring 5 (15 keys) -> 'N','I','X','A','I'
  const buildAssignments = new Map<string, { letter: string; slot: number }>([
    ['3:0', { letter: 'B', slot: 0 }],
    ['3:1', { letter: 'U', slot: 1 }],
    ['3:2', { letter: 'I', slot: 2 }],
    ['3:13', { letter: 'L', slot: 3 }],
    ['3:14', { letter: 'D', slot: 4 }],
  ]);

  const nixaiAssignments = new Map<string, { letter: string; slot: number }>([
    ['5:0', { letter: 'N', slot: 0 }],
    ['5:1', { letter: 'I', slot: 1 }],
    ['5:2', { letter: 'X', slot: 2 }],
    ['5:13', { letter: 'A', slot: 3 }],
    ['5:14', { letter: 'I', slot: 4 }],
  ]);

  let idx = 0;
  const ringTotal = KEYCAP_RING_COUNTS.length; // 9

  for (let r = 0; r < ringTotal; r++) {
    const count = KEYCAP_RING_COUNTS[r];
    // Polar angle phi from north pole (0) to south pole (PI)
    const phi = (r / (ringTotal - 1)) * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);

    for (let s = 0; s < count; s++) {
      // Stagger odd rings slightly for organic staggered keycap packing
      const ringStagger = r % 2 === 1 ? Math.PI / count : 0;
      const theta = (s / count) * Math.PI * 2 + ringStagger;

      const nx = sinPhi * Math.sin(theta);
      const ny = cosPhi;
      const nz = sinPhi * Math.cos(theta);

      const keyId = `${r}:${s}`;
      const buildHit = buildAssignments.get(keyId);
      const nixaiHit = nixaiAssignments.get(keyId);

      let wordRole: KeycapDescriptor['wordRole'] = 'none';
      let wordSlot = -1;
      let glyph = ATLAS_GLYPHS[(idx * 7 + r * 3) % 48];

      if (buildHit) {
        wordRole = 'build';
        wordSlot = buildHit.slot;
        glyph = buildHit.letter;
      } else if (nixaiHit) {
        wordRole = 'nixai';
        wordSlot = nixaiHit.slot;
        glyph = nixaiHit.letter;
      }

      const atlasIndex = Math.max(0, ATLAS_GLYPHS.indexOf(glyph));
      const atlasCol = atlasIndex % 8;
      const atlasRow = Math.floor(atlasIndex / 8);

      list.push({
        index: idx,
        ring: r,
        slotInRing: s,
        ringCount: count,
        glyph,
        atlasCol,
        atlasRow,
        spherePos: [nx * radius, ny * radius, nz * radius],
        normal: [nx, ny, nz],
        phi,
        theta,
        wordRole,
        wordSlot,
        seed: ((idx * 137.5) % 360) * (Math.PI / 180),
      });
      idx++;
    }
  }

  return list;
}

export function computeCoreIntensity(progress: number): number {
  const p = clamp(progress, 0, 1);
  if (p < 0.2) return lerp(0.24, 0.36, p / 0.2);
  if (p < 0.52) {
    const t = smoothstep(0.2, 0.45, p);
    return lerp(0.36, 1.35, t);
  }
  const fade = smoothstep(0.52, 0.68, p);
  return lerp(1.35, 0.0, fade);
}

export function computeKeycapFrame(
  desc: KeycapDescriptor,
  progress: number,
  elapsed: number,
): KeycapPose {
  const p = clamp(progress, 0, 1);
  const [sx, sy, sz] = desc.spherePos;
  const [nx, ny, nz] = desc.normal;

  // -------------------------------------------------------
  // STAGE 1 & 2 (0% - 55%): Sphere rotation + Cone Break-up
  // -------------------------------------------------------
  // Rings accelerate between 25% and 55%
  const tBreak = smoothstep(0.25, 0.55, p);
  const ringDir = desc.ring % 2 === 0 ? 1 : -1;
  const baseSpin = elapsed * 0.24;
  const accelSpin = tBreak * (1.2 + desc.ring * 0.18) * ringDir;
  const totalYaw = baseSpin + accelSpin;

  const cosY = Math.cos(totalYaw);
  const sinY = Math.sin(totalYaw);

  // Rotate base sphere position & normal around Y
  const rx = sx * cosY + sz * sinY;
  const rz = -sx * sinY + sz * cosY;

  // Non-intersecting cone break-up:
  // Outer equatorial rings flare wider and spread cleanly along cone angle;
  // polar/adjacent rings maintain strict monotonic separation.
  const coneProgress = smoothstep(0.26, 0.55, p);
  const ringCentered = (desc.ring - 4) / 4; // -1 (top) .. +1 (bottom)
  const radialBoost = 1 + coneProgress * (1.15 + (1 - Math.abs(ringCentered)) * 0.55);
  const coneYOffset = ringCentered * coneProgress * 1.45;
  const coneZPull = coneProgress * (desc.ring - 4) * -0.18;

  const bx = rx * radialBoost;
  const by = sy + coneYOffset;
  const bz = rz * radialBoost + coneZPull;

  // Base outward orientation Euler approximation
  const rotNormX = Math.asin(clamp(-ny, -1, 1));
  const rotNormY = Math.atan2(nx * cosY + nz * sinY, -nx * sinY + nz * cosY);
  const baseRotZ = tBreak * 0.35 * ringDir;

  // -------------------------------------------------------
  // STAGE 3 (55% - 82%): 10 Keys form "BUILD / NIXAI"
  // -------------------------------------------------------
  const tToWords = smoothstep(0.54, 0.72, p);
  const tFinalNixai = smoothstep(0.82, 0.96, p);
  const tDropRest = smoothstep(0.83, 0.99, p);

  const floatBob = Math.sin(elapsed * 1.65 + desc.seed) * 0.085;
  const floatTiltX = Math.sin(elapsed * 1.1 + desc.seed) * 0.06;
  const floatTiltY = Math.cos(elapsed * 0.9 + desc.seed) * 0.08;

  if (desc.wordRole === 'build') {
    // Top word: B U I L D at y = +0.58
    const targetX = (desc.wordSlot - 2) * 0.96;
    const targetY = 0.58 + floatBob;
    const targetZ = 2.45;

    // During 82% -> 100%, BUILD drops softly into darkness
    const dropY = targetY - tDropRest * 8.2;
    const dropZ = targetZ - tDropRest * 1.8;
    const dropScale = lerp(1.08, 0.35, tDropRest);

    return {
      x: lerp(bx, targetX, tToWords),
      y: lerp(by, dropY, tToWords),
      z: lerp(bz, dropZ, tToWords),
      rotX: lerp(rotNormX, floatTiltX + tDropRest * 1.2, tToWords),
      rotY: lerp(rotNormY, floatTiltY + tDropRest * 0.9, tToWords),
      rotZ: lerp(baseRotZ, tDropRest * 0.6, tToWords),
      scale: lerp(1, dropScale, tToWords),
    };
  }

  if (desc.wordRole === 'nixai') {
    // Bottom word in Stage 3 (y = -0.58), then smoothly centers to single-line (y = 0) in Stage 4
    const twoLineX = (desc.wordSlot - 2) * 0.96;
    const twoLineY = -0.58 + floatBob;
    const twoLineZ = 2.45;

    const singleLineX = (desc.wordSlot - 2) * 1.12;
    const singleLineY = 0.0 + floatBob * 0.7;
    const singleLineZ = 2.65;

    const stageWordX = lerp(twoLineX, singleLineX, tFinalNixai);
    const stageWordY = lerp(twoLineY, singleLineY, tFinalNixai);
    const stageWordZ = lerp(twoLineZ, singleLineZ, tFinalNixai);

    // Individual self-spin without collision when reordering into NIXAI
    const selfSpinY = Math.sin(tFinalNixai * Math.PI) * Math.PI * 2;
    const targetScale = lerp(1.08, 1.16, tFinalNixai);

    return {
      x: lerp(bx, stageWordX, tToWords),
      y: lerp(by, stageWordY, tToWords),
      z: lerp(bz, stageWordZ, tToWords),
      rotX: lerp(rotNormX, floatTiltX * (1 - tFinalNixai * 0.6), tToWords),
      rotY: lerp(rotNormY, floatTiltY * 0.5 + selfSpinY, tToWords),
      rotZ: lerp(baseRotZ, 0, tToWords),
      scale: lerp(1, targetScale, tToWords),
    };
  }

  // Remaining 67 outer keys: stay strictly behind z <= -1.4 in perimeter space so BUILD/NIXAI stays 100% unobstructed
  const orbitTheta = desc.theta + elapsed * 0.14 * ringDir + tToWords * 0.4;
  const outerRadius = 5.6 + (desc.index % 5) * 0.46;
  const orbitX = Math.sin(orbitTheta) * outerRadius;
  const orbitY = ((desc.ring - 4) * 0.92) + Math.sin(elapsed * 0.9 + desc.seed) * 0.25;
  const orbitZ = Math.cos(orbitTheta) * 2.1 - 3.6;

  const fallY = orbitY - tDropRest * (7.5 + (desc.index % 4) * 1.1);
  const fallScale = lerp(0.78, 0.2, tDropRest);

  return {
    x: lerp(bx, orbitX, tToWords),
    y: lerp(by, fallY, tToWords),
    z: lerp(bz, orbitZ, tToWords),
    rotX: lerp(rotNormX, floatTiltX + elapsed * 0.25 * tToWords, tToWords),
    rotY: lerp(rotNormY, floatTiltY + elapsed * 0.3 * ringDir * tToWords, tToWords),
    rotZ: lerp(baseRotZ, tDropRest * 0.8 * ringDir, tToWords),
    scale: lerp(1, fallScale, tToWords),
  };
}
