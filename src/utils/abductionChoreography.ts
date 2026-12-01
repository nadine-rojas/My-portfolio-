import { clamp } from './portfolioLogic';

export interface SceneStageInfo {
  index: string;
  label: string;
  fullText: string;
}

export interface LaserBoltState {
  active: boolean;
  x: number;
  y: number;
  angle: number;
  opacity: number;
}

export interface AbductionFrameState {
  stage: SceneStageInfo;
  ufo: {
    x: number;
    y: number;
    scale: number;
    rotZ: number;
    rotY: number;
    beamIntensity: number;
    shakeX: number;
  };
  cow: {
    visible: boolean;
    x: number;
    y: number;
    scale: number;
    rotY: number;
    rotZ: number;
    headPitch: number;
    legKickAmount: number;
  };
  person: {
    visible: boolean;
    x: number;
    y: number;
    scale: number;
    rotY: number;
    armWaveAmount: number;
    aimAngle: number;
    blasterGlow: number;
  };
  lasers: LaserBoltState[];
  takeoffFlash: {
    active: boolean;
    x: number;
    y: number;
    progress: number;
  };
}

export const ABDUCTION_STAGES: SceneStageInfo[] = [
  { index: '01/05', label: 'AVISTAMIENTO', fullText: '01/05 // AVISTAMIENTO' },
  { index: '02/05', label: 'RAYO TRACTOR', fullText: '02/05 // RAYO TRACTOR' },
  { index: '03/05', label: 'DEFENSA', fullText: '03/05 // DEFENSA' },
  { index: '04/05', label: 'ABDUCCIÓN', fullText: '04/05 // ABDUCCIÓN' },
  { index: '05/05', label: 'MISIÓN CUMPLIDA', fullText: '05/05 // MISIÓN CUMPLIDA' },
];

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

export function getAbductionStage(progress: number): SceneStageInfo {
  const p = clamp(progress, 0, 1);
  if (p < 0.2) return ABDUCTION_STAGES[0];
  if (p < 0.42) return ABDUCTION_STAGES[1];
  if (p < 0.62) return ABDUCTION_STAGES[2];
  if (p < 0.8) return ABDUCTION_STAGES[3];
  return ABDUCTION_STAGES[4];
}

export function computeAbductionFrame(
  progress: number,
  marginX: number,
  groundY: number,
  skyY: number,
): AbductionFrameState {
  const p = clamp(progress, 0, 1);
  const stage = getAbductionStage(p);

  const rightX = marginX;
  const leftX = -marginX;

  // Defaults
  let ufoX = rightX;
  let ufoY = skyY;
  let ufoScale = 1;
  let ufoRotZ = 0;
  let ufoRotY = 0;
  let beamIntensity = 0;
  let shakeX = 0;

  let cowVisible = true;
  let cowX = rightX;
  let cowY = groundY;
  let cowScale = 1;
  let cowRotY = -0.35;
  let cowRotZ = 0;
  let cowHeadPitch = 0;
  let legKickAmount = 0;

  let personVisible = false;
  let personX = leftX - 3.8;
  let personY = groundY;
  let personScale = 1;
  let personRotY = 0.4;
  let armWaveAmount = 0;
  let aimAngle = 0.48;
  let blasterGlow = 0;

  const lasers: LaserBoltState[] = [];
  const takeoffFlash = {
    active: false,
    x: rightX,
    y: skyY + 0.6,
    progress: 0,
  };

  if (p < 0.2) {
    // Act 1 [0% - 20%]: UFO arrives at top-right, cow rests peacefully bottom-right
    const t = smoothstep(0.0, 0.16, p);
    ufoX = lerp(rightX + 0.55, rightX, t);
    ufoY = lerp(skyY + 0.55, skyY, t);
    ufoScale = lerp(0.88, 1.0, t);
    ufoRotZ = lerp(-0.16, -0.04, t);
    cowY = groundY;
    cowRotY = -0.38;
  } else if (p < 0.42) {
    // Act 2 [20% - 42%]: UFO hovers above cow, activates cyan tractor beam, cow levitates
    const tLift = smoothstep(0.22, 0.42, p);
    const tBeamIn = smoothstep(0.2, 0.24, p);
    ufoX = rightX;
    ufoY = lerp(skyY, skyY - 0.12, tBeamIn);
    ufoRotZ = 0;
    beamIntensity = tBeamIn;

    cowY = lerp(groundY, groundY + 2.05, tLift);
    cowRotY = -0.38 + tLift * Math.PI * 1.4;
    cowRotZ = Math.sin(tLift * Math.PI * 2) * 0.12;
    legKickAmount = tLift;
  } else if (p < 0.62) {
    // Act 3 [42% - 62%]: Person enters from left, shoots UFO; UFO shakes & drops cow
    const tEnter = smoothstep(0.42, 0.47, p);
    const tDrop = smoothstep(0.46, 0.56, p);
    const hitStart = 0.46;
    const hitEnd = 0.58;
    const hitActive = p >= hitStart && p <= hitEnd;
    const hitEnvelope = hitActive
      ? Math.sin(((p - hitStart) / (hitEnd - hitStart)) * Math.PI)
      : 0;

    personVisible = true;
    personX = lerp(leftX - 3.8, leftX, tEnter);
    personY = groundY;
    personRotY = 0.55;
    aimAngle = 0.52;
    blasterGlow = hitEnvelope;

    // Beam cuts off on hit
    const beamCut = 1 - smoothstep(0.43, 0.465, p);
    beamIntensity = beamCut;

    // UFO tilts/shakes comically
    ufoX = rightX;
    ufoY = skyY - 0.12 + Math.sin(p * 85) * 0.08 * hitEnvelope;
    shakeX = Math.sin(p * 120) * 0.18 * hitEnvelope;
    ufoRotZ = Math.sin(p * 105) * 0.28 * hitEnvelope;

    // Cow drops back down with a cute bounce
    const bounce =
      tDrop > 0.72
        ? Math.abs(Math.sin(((tDrop - 0.72) / 0.28) * Math.PI)) * 0.28
        : 0;
    cowY = lerp(groundY + 2.05, groundY, tDrop) + bounce;
    cowRotY = lerp(-0.38 + Math.PI * 1.4, -0.38 + Math.PI * 2, tDrop);
    cowRotZ = (1 - tDrop) * 0.1;
    legKickAmount = 1 - tDrop;

    // 3 rapid laser bursts from person's blaster toward UFO
    const muzzleX = personX + 0.45;
    const muzzleY = groundY + 0.88;
    const dx = ufoX - muzzleX;
    const dy = ufoY - muzzleY;
    const boltAngle = Math.atan2(dy, dx);

    const shotWindows: [number, number][] = [
      [0.45, 0.505],
      [0.49, 0.545],
      [0.53, 0.585],
    ];
    for (const [s0, s1] of shotWindows) {
      if (p >= s0 && p <= s1) {
        const u = (p - s0) / (s1 - s0);
        lasers.push({
          active: true,
          x: lerp(muzzleX, ufoX - 0.25, u),
          y: lerp(muzzleY, ufoY - 0.15, u),
          angle: boltAngle,
          opacity: 1 - Math.pow(u, 4),
        });
      }
    }
  } else if (p < 0.8) {
    // Act 4 [62% - 80%]: UFO flies to person and abducts them; cow waits alone looking up
    const tFly = smoothstep(0.62, 0.68, p);
    const tAbduct = smoothstep(0.68, 0.79, p);
    const tBeamOn = smoothstep(0.665, 0.695, p);
    const tBeamOff = 1 - smoothstep(0.775, 0.8, p);

    ufoX = lerp(rightX, leftX, tFly);
    ufoY = skyY + Math.sin(tFly * Math.PI) * 0.42;
    ufoRotZ = Math.sin(tFly * Math.PI) * 0.16;
    beamIntensity = tBeamOn * tBeamOff;

    personVisible = tAbduct < 0.96;
    personX = leftX;
    personY = lerp(groundY, skyY - 0.15, tAbduct);
    personScale = tAbduct > 0.72 ? lerp(1, 0.06, (tAbduct - 0.72) / 0.28) : 1;
    personRotY = 0.55 + tAbduct * Math.PI * 1.6;
    armWaveAmount = tAbduct;
    aimAngle = -0.3;

    // Cow left alone looking up curiously
    cowVisible = true;
    cowX = rightX;
    cowY = groundY;
    cowRotY = -0.52;
    cowHeadPitch = 0.46;
  } else {
    // Act 5 [80% - 100%]: UFO returns to lonely cow, abducts her, triumphant takeoff & cyan flash
    const tReturn = smoothstep(0.8, 0.86, p);
    const tCowAbduct = smoothstep(0.86, 0.955, p);
    const tTakeoff = smoothstep(0.955, 1.0, p);

    const tBeamOn = smoothstep(0.845, 0.875, p);
    const tBeamOff = 1 - smoothstep(0.94, 0.96, p);

    ufoX = lerp(leftX, rightX, tReturn);
    ufoY =
      skyY +
      Math.sin(tReturn * Math.PI) * 0.36 +
      lerp(0, 4.9, tTakeoff * tTakeoff);
    ufoRotZ =
      -Math.sin(tReturn * Math.PI) * 0.15 + lerp(0, 0.28, tTakeoff);
    ufoRotY = tTakeoff * Math.PI * 1.8;
    ufoScale = lerp(1.0, 0.55, tTakeoff);
    beamIntensity = tBeamOn * tBeamOff;

    cowVisible = tCowAbduct < 0.95;
    cowX = rightX;
    cowY = lerp(groundY, skyY - 0.15, tCowAbduct);
    cowScale =
      tCowAbduct > 0.74
        ? lerp(1, 0.05, (tCowAbduct - 0.74) / 0.26)
        : 1;
    cowRotY = -0.52 + tCowAbduct * Math.PI * 2.1;
    cowRotZ = Math.sin(tCowAbduct * Math.PI * 2) * 0.14;
    cowHeadPitch = lerp(0.46, 0.1, tCowAbduct);
    legKickAmount = tCowAbduct > 0.02 ? 1 : 0;

    if (tTakeoff > 0.02) {
      takeoffFlash.active = true;
      takeoffFlash.x = rightX;
      takeoffFlash.y = skyY + 0.9;
      takeoffFlash.progress = tTakeoff;
    }
  }

  return {
    stage,
    ufo: {
      x: ufoX,
      y: ufoY,
      scale: ufoScale,
      rotZ: ufoRotZ,
      rotY: ufoRotY,
      beamIntensity,
      shakeX,
    },
    cow: {
      visible: cowVisible,
      x: cowX,
      y: cowY,
      scale: cowScale,
      rotY: cowRotY,
      rotZ: cowRotZ,
      headPitch: cowHeadPitch,
      legKickAmount,
    },
    person: {
      visible: personVisible,
      x: personX,
      y: personY,
      scale: personScale,
      rotY: personRotY,
      armWaveAmount,
      aimAngle,
      blasterGlow,
    },
    lasers,
    takeoffFlash,
  };
}
