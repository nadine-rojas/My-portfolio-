import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WARP_CARD_H,
  WARP_CARD_PAD,
  WARP_CARD_W,
  WARP_MESH_NX,
  WARP_MESH_NY,
  buildWarpQuadMeshData,
  computeCardRenderOrder,
  computeStageScale,
  computeTargetScrollY,
  computeWarpVertexTransform,
  getActiveProjectIndex,
  scrollProgressToOffset,
} from './warpCarouselMath';

test('buildWarpQuadMeshData builds exact 96x28 deformable quad grid with 90px margin', () => {
  const mesh = buildWarpQuadMeshData();
  assert.equal(mesh.vertexCount, (WARP_MESH_NX + 1) * (WARP_MESH_NY + 1));
  assert.equal(mesh.indexCount, WARP_MESH_NX * WARP_MESH_NY * 6);

  // First vertex is bottom-left (-halfW - pad, -halfH - pad)
  const expectedMinX = -(WARP_CARD_W * 0.5 + WARP_CARD_PAD);
  const expectedMinY = -(WARP_CARD_H * 0.5 + WARP_CARD_PAD);
  assert.equal(mesh.vertices[0], expectedMinX);
  assert.equal(mesh.vertices[1], expectedMinY);

  // Last vertex is top-right (+halfW + pad, +halfH + pad)
  const lastBase = (mesh.vertexCount - 1) * 4;
  assert.equal(mesh.vertices[lastBase], -expectedMinX);
  assert.equal(mesh.vertices[lastBase + 1], -expectedMinY);
});

test('computeWarpVertexTransform leaves centered card crisp (w=0) and curves flanking edges', () => {
  // Center card corners at +-200, +-260 -> w must be 0
  const centerCorner = computeWarpVertexTransform(200, 260, 0);
  assert.equal(centerCorner.w, 0);
  assert.equal(centerCorner.x, 200);
  assert.equal(centerCorner.y, 260);

  // Right flanking card outer edge at cardCenterX=470, localX=200 => sx=670 (u > 1.16, w=1)
  const outerRight = computeWarpVertexTransform(200, 260, 470);
  assert.equal(outerRight.w, 1);
  assert.equal(outerRight.x, 670 + 420);
  assert.ok(Math.abs(outerRight.y - 260 * 3.4) < 1e-6);

  // Left flanking card outer edge pushes negatively outward
  const outerLeft = computeWarpVertexTransform(-200, -260, -470);
  assert.equal(outerLeft.w, 1);
  assert.equal(outerLeft.x, -670 - 420);
  assert.ok(Math.abs(outerLeft.y - -260 * 3.4) < 1e-6);
});

test('scroll mapping, active index, stage scale, scroll targeting, and render order work deterministically', () => {
  assert.equal(scrollProgressToOffset(0, 6), 0);
  assert.equal(scrollProgressToOffset(0.5, 6), 2.5);
  assert.equal(scrollProgressToOffset(1, 6), 5);

  assert.equal(getActiveProjectIndex(2.49, 6), 2);
  assert.equal(getActiveProjectIndex(2.51, 6), 3);

  assert.equal(computeStageScale(1440, 900), 1);
  const mobileScale = computeStageScale(390, 844);
  assert.ok(mobileScale > 0.6 && mobileScale < 0.9);

  assert.equal(computeTargetScrollY(1000, 3800, 900, 0, 6), 1000);
  assert.equal(computeTargetScrollY(1000, 3800, 900, 5, 6), 3900);

  const order = computeCardRenderOrder(6, 2.2);
  assert.equal(order[order.length - 1], 2);
  assert.equal(order[0], 5);
});
