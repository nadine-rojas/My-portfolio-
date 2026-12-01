import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildNotchedSlabPath,
  computeAuroraShift,
  computeMagneticOffset,
  computeTiltTransform,
  filterProjects,
  formatScrollProgress,
} from './portfolioLogic';
import {
  computeAbductionFrame,
  getAbductionStage,
} from './abductionChoreography';
import { NADINE_PROJECTS } from '../data/nadineData';

test('buildNotchedSlabPath produces valid closed SVG paths for outer and inner borders', () => {
  const { outerPath, innerPath } = buildNotchedSlabPath(960, 520, {
    outerRadius: 32,
    inset: 10,
    bottomRight: { width: 260, height: 74, fillet: 20 },
  });

  assert.ok(outerPath.startsWith('M '));
  assert.ok(outerPath.endsWith('Z'));
  assert.ok(innerPath.startsWith('M '));
  assert.ok(innerPath.endsWith('Z'));
  assert.notEqual(outerPath, innerPath);
});

test('buildNotchedSlabPath supports topLeft + bottomCenter dual notches', () => {
  const { outerPath, innerPath } = buildNotchedSlabPath(960, 540, {
    outerRadius: 32,
    inset: 10,
    topLeft: { width: 170, height: 74 },
    bottomCenter: { width: 140, height: 56 },
  });

  assert.ok(outerPath.includes('Q '));
  assert.ok(innerPath.includes('Q '));
});

test('filterProjects matches title, category, description, and tech tags', () => {
  assert.equal(filterProjects(NADINE_PROJECTS, '').length, 6);
  const voxel = filterProjects(NADINE_PROJECTS, 'Voxel');
  assert.equal(voxel.length, 1);
  assert.equal(voxel[0].id, 'voxelworld-3d');

  const threejs = filterProjects(NADINE_PROJECTS, 'Three.js');
  assert.equal(threejs.length, 2);

  const audio = filterProjects(NADINE_PROJECTS, 'Web Audio');
  assert.equal(audio.length, 2);
  const pacman = filterProjects(NADINE_PROJECTS, 'fantasmas');
  assert.equal(pacman.length, 1);
  assert.equal(pacman[0].id, 'pacman-3d');
});

test('computeTiltTransform bounds rotation and calculates glare percentage', () => {
  const center = computeTiltTransform(0, 0, 8);
  assert.equal(center.rotateX, 0);
  assert.equal(center.rotateY, 0);
  assert.equal(center.glareX, 50);
  assert.equal(center.glareY, 50);

  const corner = computeTiltTransform(0.5, -0.5, 8);
  assert.equal(corner.rotateY, 8);
  assert.equal(corner.rotateX, 8);
  assert.equal(corner.glareX, 100);
  assert.equal(corner.glareY, 0);
});

test('formatScrollProgress pads values between 00% and 100%', () => {
  assert.equal(formatScrollProgress(-0.2), '00%');
  assert.equal(formatScrollProgress(0.07), '07%');
  assert.equal(formatScrollProgress(1.5), '100%');
});

test('getAbductionStage maps progress to all 5 HUD stage labels', () => {
  assert.equal(getAbductionStage(0.05).fullText, '01/05 // AVISTAMIENTO');
  assert.equal(getAbductionStage(0.3).fullText, '02/05 // RAYO TRACTOR');
  assert.equal(getAbductionStage(0.5).fullText, '03/05 // DEFENSA');
  assert.equal(getAbductionStage(0.7).fullText, '04/05 // ABDUCCIÓN');
  assert.equal(getAbductionStage(0.9).fullText, '05/05 // MISIÓN CUMPLIDA');
});

test('computeAbductionFrame choreographs all 5 acts accurately and deterministically', () => {
  const marginX = 6;
  const groundY = -2.8;
  const skyY = 2.3;

  // Act 1: UFO arriving, cow grounded, person hidden
  const act1 = computeAbductionFrame(0.05, marginX, groundY, skyY);
  assert.equal(act1.ufo.beamIntensity, 0);
  assert.equal(act1.cow.visible, true);
  assert.equal(act1.cow.y, groundY);
  assert.equal(act1.person.visible, false);

  // Act 2: Tractor beam active, cow levitating
  const act2 = computeAbductionFrame(0.34, marginX, groundY, skyY);
  assert.ok(act2.ufo.beamIntensity > 0.9);
  assert.ok(act2.cow.y > groundY + 0.5);
  assert.ok(act2.cow.legKickAmount > 0);

  // Act 3: Person appears, fires laser, beam drops
  const act3 = computeAbductionFrame(0.48, marginX, groundY, skyY);
  assert.equal(act3.person.visible, true);
  assert.ok(act3.lasers.length >= 1);
  assert.equal(act3.ufo.beamIntensity, 0);

  // Act 4: UFO moves to left side, abducts person, cow looks up alone
  const act4 = computeAbductionFrame(0.73, marginX, groundY, skyY);
  assert.ok(act4.ufo.x < 0);
  assert.ok(act4.person.y > groundY + 1.0);
  assert.ok(act4.person.armWaveAmount > 0);
  assert.equal(act4.cow.y, groundY);
  assert.ok(act4.cow.headPitch > 0.3);

  // Act 5: Cow absorbed, then UFO blasts upward with cyan flash
  const act5Abduct = computeAbductionFrame(0.91, marginX, groundY, skyY);
  assert.ok(act5Abduct.ufo.x > 0);
  assert.ok(act5Abduct.cow.y > groundY + 1.5);
  const act5End = computeAbductionFrame(0.99, marginX, groundY, skyY);
  assert.equal(act5End.cow.visible, false);
  assert.equal(act5End.takeoffFlash.active, true);
  assert.ok(act5End.ufo.y > skyY + 2.0);
});

test('computeMagneticOffset clamps pointer pull within +/- maxPx', () => {
  const zero = computeMagneticOffset(0, 0, 4);
  assert.equal(zero.x, 0);
  assert.equal(zero.y, 0);

  const clamped = computeMagneticOffset(2.5, -3.0, 4);
  assert.equal(clamped.x, 4);
  assert.equal(clamped.y, -4);
});

test('computeAuroraShift computes smooth bounded layer offsets across scroll', () => {
  const start = computeAuroraShift(0);
  const end = computeAuroraShift(1);
  assert.equal(start.cyanY, 0);
  assert.equal(end.cyanY, -14);
  assert.equal(start.abyssalX, -8);
  assert.equal(end.abyssalX, 8);
});
