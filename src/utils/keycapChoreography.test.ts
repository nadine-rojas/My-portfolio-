import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KEYCAP_RING_COUNTS,
  TOTAL_KEYCAPS,
  computeCoreIntensity,
  computeKeycapFrame,
  generateKeycapDescriptors,
  getKeycapPhase,
} from './keycapChoreography';

test('KEYCAP_RING_COUNTS sums to exactly 77 keycaps across 9 rings', () => {
  const sum = KEYCAP_RING_COUNTS.reduce((acc, n) => acc + n, 0);
  assert.equal(KEYCAP_RING_COUNTS.length, 9);
  assert.equal(sum, TOTAL_KEYCAPS);
  const descs = generateKeycapDescriptors();
  assert.equal(descs.length, 77);
});

test('10 hero keycaps spell BUILD and NIXAI cleanly in Stage 3 and single-line NIXAI in Stage 4', () => {
  const descs = generateKeycapDescriptors();
  const buildKeys = descs.filter((d) => d.wordRole === 'build');
  const nixaiKeys = descs.filter((d) => d.wordRole === 'nixai');

  assert.equal(buildKeys.map((d) => d.glyph).join(''), 'BUILD');
  assert.equal(nixaiKeys.map((d) => d.glyph).join(''), 'NIXAI');

  // Stage 3 (progress = 0.72): two-line BUILD / NIXAI
  const b0 = computeKeycapFrame(buildKeys[0], 0.72, 0);
  const n0 = computeKeycapFrame(nixaiKeys[0], 0.72, 0);
  assert.ok(b0.y > 0.4, 'BUILD row sits above center');
  assert.ok(n0.y < -0.4, 'NIXAI row sits below center');

  // Stage 4 (progress = 0.98): NIXAI centered single-line, BUILD & background drop down
  const nCenter = computeKeycapFrame(nixaiKeys[2], 0.98, 0);
  const bDropped = computeKeycapFrame(buildKeys[0], 0.98, 0);
  const other = descs.find((d) => d.wordRole === 'none')!;
  const otherDropped = computeKeycapFrame(other, 0.98, 0);

  assert.ok(Math.abs(nCenter.y) < 0.25, 'NIXAI centers at y ~ 0');
  assert.ok(bDropped.y < -4, 'BUILD keys fall into dark void');
  assert.ok(otherDropped.y < -4, 'Remaining keys fall into dark void');
});

test('getKeycapPhase and computeCoreIntensity track all 3 scroll phases reversibly', () => {
  assert.equal(getKeycapPhase(0.1).label, 'Sphere');
  assert.equal(getKeycapPhase(0.4).label, 'Break-up');
  assert.equal(getKeycapPhase(0.75).label, 'Build');

  const coreIdle = computeCoreIntensity(0.05);
  const coreBreak = computeCoreIntensity(0.46);
  assert.ok(coreBreak > coreIdle * 2, 'Core glows intensely during break-up');

  const descs = generateKeycapDescriptors();
  const pA = computeKeycapFrame(descs[12], 0.42, 1.5);
  const pB = computeKeycapFrame(descs[12], 0.42, 1.5);
  assert.deepEqual(pA, pB);
});
