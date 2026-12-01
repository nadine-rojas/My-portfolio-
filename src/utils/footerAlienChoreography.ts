import { clamp } from './portfolioLogic';

export const FOOTER_LOOP_DURATION = 18.0;

export interface FooterLaserState {
  active: boolean;
  x: number;
  y: number;
  angle: number;
  opacity: number;
}

export interface FooterAlienFrameState {
  phaseLabel: string;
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
  lasers: FooterLaserState[];
  takeoffFlash: {
    active: boolean;
    x: number;
    y: number;
    progress: number;
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

export function computeFooterAlienFrame(
  timeSeconds: number,
  cowX = -1.65,
  personXTarget = 1.95,
  groundY = -1.35,
  skyY = 1.18,
): FooterAlienFrameState {
  const t = ((timeSeconds % FOOTER_LOOP_DURATION) + FOOTER_LOOP_DURATION) % FOOTER_LOOP_DURATION;

  let phaseLabel = '01 // AVISTAMIENTO';
  let ufoX = cowX;
  let ufoY = skyY;
  let ufoScale = 1;
  let ufoRotZ = 0;
  let ufoRotY = 0;
  let beamIntensity = 0;
  let shakeX = 0;

  let cowVisible = true;
  let cowCurX = cowX;
  let cowY = groundY;
  let cowScale = 1;
  let cowRotY = 0.72;
  let cowRotZ = 0;
  let cowHeadPitch = 0;
  let legKickAmount = 0;

  let personVisible = false;
  let personX = personXTarget + 3.2;
  let personY = groundY;
  let personScale = 1;
  let personRotY = Math.PI - 0.35; // facing left toward UFO/cow
  let armWaveAmount = 0;
  let aimAngle = 0.42;
  let blasterGlow = 0;

  const lasers: FooterLaserState[] = [];
  const takeoffFlash = {
    active: false,
    x: cowX,
    y: skyY + 0.3,
    progress: 0,
  };

  if (t < 3.5) {
    // 0s - 3.5s: UFO floats in from top-left, stops above cow, activates beam, cow levitates
    phaseLabel = '01 // RAYO TRACTOR';
    const tEnter = smoothstep(0.0, 1.35, t);
    const tBeamIn = smoothstep(1.25, 1.7, t);
    const tLift = smoothstep(1.45, 3.5, t);

    ufoX = lerp(cowX - 3.4, cowX, tEnter);
    ufoY = lerp(skyY + 1.4, skyY, tEnter);
    ufoScale = lerp(0.85, 1.0, tEnter);
    ufoRotZ = lerp(-0.18, 0, tEnter);
    beamIntensity = tBeamIn;

    cowScale = smoothstep(0.0, 0.35, t);
    cowY = lerp(groundY, groundY + 1.35, tLift);
    cowRotY = 0.42 + tLift * Math.PI * 1.4;
    cowRotZ = Math.sin(tLift * Math.PI * 2) * 0.12;
    legKickAmount = tLift;
  } else if (t < 7.5) {
    // 3.5s - 7.5s: Person enters from right, fires light bursts; UFO wobbles & drops cow
    phaseLabel = '02 // DEFENSA LÁSER';
    const tPersonIn = smoothstep(3.5, 4.15, t);
    const tDrop = smoothstep(4.2, 5.8, t);
    const hitActive = t >= 4.0 && t <= 6.5;
    const hitEnvelope = hitActive
      ? Math.sin(((t - 4.0) / 2.5) * Math.PI)
      : 0;

    personVisible = true;
    personX = lerp(personXTarget + 3.2, personXTarget, tPersonIn);
    personY = groundY;
    personRotY = Math.PI - 0.38;
    aimAngle = 0.45;
    blasterGlow = hitEnvelope;

    beamIntensity = 1 - smoothstep(3.8, 4.2, t);
    ufoX = cowX;
    ufoY = skyY + Math.sin(t * 14) * 0.08 * hitEnvelope;
    shakeX = Math.sin(t * 22) * 0.15 * hitEnvelope;
    ufoRotZ = Math.sin(t * 18) * 0.28 * hitEnvelope;

    const bounce =
      tDrop > 0.7
        ? Math.abs(Math.sin(((tDrop - 0.7) / 0.3) * Math.PI)) * 0.24
        : 0;
    cowY = lerp(groundY + 1.35, groundY, tDrop) + bounce;
    cowRotY = lerp(0.42 + Math.PI * 1.4, 0.42 + Math.PI * 2, tDrop);
    cowRotZ = (1 - tDrop) * 0.12;
    legKickAmount = 1 - tDrop;

    const muzzleX = personX - 0.42;
    const muzzleY = groundY + 0.86;
    const dx = ufoX - muzzleX;
    const dy = ufoY - muzzleY;
    const boltAngle = Math.atan2(dy, dx);

    const shotWindows: [number, number][] = [
      [4.05, 4.65],
      [4.75, 5.35],
      [5.45, 6.05],
    ];
    for (const [s0, s1] of shotWindows) {
      if (t >= s0 && t <= s1) {
        const u = (t - s0) / (s1 - s0);
        lasers.push({
          active: true,
          x: lerp(muzzleX, ufoX + 0.25, u),
          y: lerp(muzzleY, ufoY - 0.12, u),
          angle: boltAngle,
          opacity: 1 - Math.pow(u, 4),
        });
      }
    }
  } else if (t < 11.5) {
    // 7.5s - 11.5s: UFO flies over to person, abducts them; lonely cow looks up
    phaseLabel = '03 // ABDUCCIÓN';
    const tFly = smoothstep(7.5, 8.6, t);
    const tBeamOn = smoothstep(8.45, 8.85, t);
    const tBeamOff = 1 - smoothstep(11.1, 11.45, t);
    const tAbduct = smoothstep(8.75, 11.2, t);

    ufoX = lerp(cowX, personXTarget, tFly);
    ufoY = skyY + Math.sin(tFly * Math.PI) * 0.28;
    ufoRotZ = -Math.sin(tFly * Math.PI) * 0.16;
    beamIntensity = tBeamOn * tBeamOff;

    personVisible = tAbduct < 0.96;
    personX = personXTarget;
    personY = lerp(groundY, skyY - 0.15, tAbduct);
    personScale = tAbduct > 0.72 ? lerp(1, 0.06, (tAbduct - 0.72) / 0.28) : 1;
    personRotY = Math.PI - 0.38 + tAbduct * Math.PI * 1.8;
    armWaveAmount = tAbduct;
    aimAngle = -0.3;

    // Lonely cow left alone looking up curiously
    cowVisible = true;
    cowCurX = cowX;
    cowY = groundY;
    cowRotY = 0.52;
    cowHeadPitch = 0.42;
  } else if (t < 15.5) {
    // 11.5s - 15.5s: UFO returns to lonely cow and abducts her inside
    phaseLabel = '04 // RESCATE OVNI';
    const tReturn = smoothstep(11.5, 12.6, t);
    const tBeamOn = smoothstep(12.45, 12.85, t);
    const tBeamOff = 1 - smoothstep(15.1, 15.45, t);
    const tCowAbduct = smoothstep(12.7, 15.25, t);

    ufoX = lerp(personXTarget, cowX, tReturn);
    ufoY = skyY + Math.sin(tReturn * Math.PI) * 0.28;
    ufoRotZ = Math.sin(tReturn * Math.PI) * 0.16;
    beamIntensity = tBeamOn * tBeamOff;

    cowVisible = tCowAbduct < 0.96;
    cowCurX = cowX;
    cowY = lerp(groundY, skyY - 0.15, tCowAbduct);
    cowScale = tCowAbduct > 0.74 ? lerp(1, 0.05, (tCowAbduct - 0.74) / 0.26) : 1;
    cowRotY = 0.52 + tCowAbduct * Math.PI * 2.1;
    cowRotZ = Math.sin(tCowAbduct * Math.PI * 2) * 0.14;
    cowHeadPitch = lerp(0.42, 0.1, tCowAbduct);
    legKickAmount = tCowAbduct > 0.02 ? 1 : 0;
  } else {
    // 15.5s - 18.0s: Triumphant tilt, rapid takeoff + cyan flash, smooth cow respawn for next loop
    phaseLabel = '05 // DESPEGUE';
    const tTilt = smoothstep(15.5, 16.05, t);
    const tTakeoff = smoothstep(16.05, 17.2, t);
    const tRespawn = smoothstep(17.25, 18.0, t);

    ufoX = cowX;
    ufoY = skyY + lerp(0, 4.4, tTakeoff * tTakeoff);
    ufoRotZ = Math.sin(tTilt * Math.PI) * 0.22 + lerp(0, -0.25, tTakeoff);
    ufoRotY = tTakeoff * Math.PI * 2.2;
    ufoScale = tTakeoff > 0.95 ? 0 : lerp(1.0, 0.45, tTakeoff);
    beamIntensity = 0;

    if (tTakeoff > 0.02 && tTakeoff < 0.98) {
      takeoffFlash.active = true;
      takeoffFlash.x = cowX;
      takeoffFlash.y = skyY + 0.3;
      takeoffFlash.progress = tTakeoff;
    }

    cowVisible = tRespawn > 0.05;
    cowCurX = cowX;
    cowY = groundY;
    cowScale = tRespawn;
    cowRotY = 0.42;
  }

  return {
    phaseLabel,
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
      x: cowCurX,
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
