import test from 'node:test';
import assert from 'node:assert/strict';
import { FOOTER_LOOP_DURATION, computeFooterAlienFrame } from './footerAlienChoreography';

test('computeFooterAlienFrame runs all 5 acts seamlessly over an 18s loop', () => {
  // Act 1 (2.5s): UFO beams cow upward
  const act1 = computeFooterAlienFrame(2.5);
  assert.ok(act1.ufo.beamIntensity > 0.9, 'Tractor beam active in Act 1');
  assert.ok(act1.cow.y > -1.2, 'Cow levitates in Act 1');
  assert.equal(act1.person.visible, false);

  // Act 2 (4.9s): Person appears and fires laser bursts; cow drops back down
  const act2 = computeFooterAlienFrame(4.9);
  assert.equal(act2.person.visible, true);
  assert.ok(act2.lasers.length >= 1, 'Laser burst active at 4.9s');

  // Act 3 (9.8s): Person abducted while lonely cow watches
  const act3 = computeFooterAlienFrame(9.8);
  assert.ok(act3.person.y > -0.8, 'Person lifted in tractor beam');
  assert.equal(act3.cow.visible, true);
  assert.ok(act3.cow.headPitch > 0.3, 'Lonely cow looks up');

  // Act 4 (13.8s): UFO returns and abducts the lonely cow
  const act4 = computeFooterAlienFrame(13.8);
  assert.equal(act4.person.visible, false);
  assert.ok(act4.cow.y > -0.9, 'Cow abducted in Act 4');
  assert.ok(act4.ufo.beamIntensity > 0.9);

  // Act 5 (16.5s): Triumphant takeoff + cyan flash
  const act5 = computeFooterAlienFrame(16.5);
  assert.equal(act5.takeoffFlash.active, true);
  assert.ok(act5.ufo.y > 1.2);

  // Seamless modulo wrap
  const start = computeFooterAlienFrame(0);
  const wrap = computeFooterAlienFrame(FOOTER_LOOP_DURATION);
  assert.deepEqual(start, wrap);
});
