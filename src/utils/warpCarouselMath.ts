export const WARP_CARD_W = 400;
export const WARP_CARD_H = 520;
export const WARP_CARD_RADIUS = 32;
export const WARP_CARD_PAD = 90;
export const WARP_TEX_SCALE = 2.4;
export const WARP_TEX_W = Math.round(WARP_CARD_W * WARP_TEX_SCALE); // 960
export const WARP_TEX_H = Math.round(WARP_CARD_H * WARP_TEX_SCALE); // 1248

export const WARP_MESH_NX = 96;
export const WARP_MESH_NY = 28;

export const WARP_TRACK_STEP = 470;
export const WARP_HALF_WIDTH = 540.0;
export const WARP_CURVE_START = 0.56;
export const WARP_CURVE_END = 1.16;
export const WARP_PUSH_X = 420.0;
export const WARP_STRETCH_Y = 2.4;

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Exact CPU mirror of the Warp Cards WebGL 2 vertex shader math.
 * Used for hit-testing, layout calibration, and unit testing.
 */
export function computeWarpVertexTransform(
  localX: number,
  localY: number,
  cardCenterX: number,
): { x: number; y: number; w: number } {
  const sx = cardCenterX + localX;
  const u = Math.abs(sx) / WARP_HALF_WIDTH;
  const w = smoothstep(WARP_CURVE_START, WARP_CURVE_END, u);
  const signX = sx >= 0 ? 1 : -1;
  const warpedX = sx + signX * WARP_PUSH_X * w * w * w;
  const warpedY = localY * (1.0 + WARP_STRETCH_Y * w * w);
  return { x: warpedX, y: warpedY, w };
}

/**
 * Builds a reusable NX x NY deformable quad grid in canonical CSS px
 * centered at (0,0) covering [-cardW/2 - pad, +cardW/2 + pad] x [-cardH/2 - pad, +cardH/2 + pad].
 * Interleaved attributes: [localX, localY, u, v] (4 floats per vertex).
 */
export function buildWarpQuadMeshData(
  nx = WARP_MESH_NX,
  ny = WARP_MESH_NY,
  cardW = WARP_CARD_W,
  cardH = WARP_CARD_H,
  pad = WARP_CARD_PAD,
): { vertices: Float32Array; indices: Uint16Array; vertexCount: number; indexCount: number } {
  const cols = nx + 1;
  const rows = ny + 1;
  const vertexCount = cols * rows;
  const indexCount = nx * ny * 6;
  const vertices = new Float32Array(vertexCount * 4);
  const indices = new Uint16Array(indexCount);

  const halfMeshW = cardW * 0.5 + pad;
  const halfMeshH = cardH * 0.5 + pad;

  let vi = 0;
  for (let iy = 0; iy < rows; iy++) {
    const ty = iy / ny; // 0 (bottom) -> 1 (top)
    const localY = (ty * 2 - 1) * halfMeshH;
    // Canvas 2D Y=0 is top, so top edge (+halfH) -> v=0, bottom edge (-halfH) -> v=1
    const v = 0.5 - localY / cardH;

    for (let ix = 0; ix < cols; ix++) {
      const tx = ix / nx; // 0 (left) -> 1 (right)
      const localX = (tx * 2 - 1) * halfMeshW;
      const u = localX / cardW + 0.5;

      vertices[vi++] = localX;
      vertices[vi++] = localY;
      vertices[vi++] = u;
      vertices[vi++] = v;
    }
  }

  let ii = 0;
  for (let iy = 0; iy < ny; iy++) {
    for (let ix = 0; ix < nx; ix++) {
      const a = iy * cols + ix;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices[ii++] = a;
      indices[ii++] = b;
      indices[ii++] = d;
      indices[ii++] = a;
      indices[ii++] = d;
      indices[ii++] = c;
    }
  }

  return { vertices, indices, vertexCount, indexCount };
}

export function scrollProgressToOffset(progress: number, count: number): number {
  if (count <= 1) return 0;
  return clamp(progress, 0, 1) * (count - 1);
}

export function getActiveProjectIndex(offset: number, count: number): number {
  if (count <= 0) return 0;
  return clamp(Math.round(offset), 0, count - 1);
}

export function computeStageScale(viewportWidth: number, viewportHeight: number): number {
  const widthScale = viewportWidth < 768 ? (viewportWidth - 44) / WARP_CARD_W : viewportWidth / 1180;
  // Reserve headroom for top editorial title (~140px) and bottom tactile HUD (~110px)
  const availH = Math.max(320, viewportHeight - 245);
  const heightScale = availH / WARP_CARD_H;
  return clamp(Math.min(1.0, widthScale, heightScale), 0.54, 1.0);
}

export function computeTargetScrollY(
  sectionTop: number,
  sectionHeight: number,
  viewportHeight: number,
  targetIndex: number,
  count: number,
): number {
  const scrollable = Math.max(1, sectionHeight - viewportHeight);
  const maxIdx = Math.max(1, count - 1);
  const ratio = clamp(targetIndex / maxIdx, 0, 1);
  return Math.round(sectionTop + ratio * scrollable);
}

export function computeCardRenderOrder(count: number, offset: number): number[] {
  const order: number[] = [];
  for (let i = 0; i < count; i++) order.push(i);
  // Draw farthest cards first, closest/center card last
  order.sort((a, b) => Math.abs(b - offset) - Math.abs(a - offset));
  return order;
}
