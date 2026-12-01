import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { NADINE_PROJECTS, NadineProject } from '../data/nadineData';
import { paintCardLiveFrame, paintCardStaticBase } from '../utils/warpCardPainter';
import {
  WARP_CARD_H,
  WARP_CARD_PAD,
  WARP_CARD_W,
  WARP_MESH_NX,
  WARP_MESH_NY,
  WARP_TEX_H,
  WARP_TEX_W,
  WARP_TRACK_STEP,
  buildWarpQuadMeshData,
  clamp,
  computeCardRenderOrder,
  computeStageScale,
  computeTargetScrollY,
  computeWarpVertexTransform,
  getActiveProjectIndex,
} from '../utils/warpCarouselMath';
import { MagneticPill } from './MagneticPill';

const VERTEX_SHADER_SRC = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aLocalPos;
layout(location = 1) in vec2 aUv;

uniform vec2 uViewport;
uniform float uStageScale;
uniform float uCardCenterX;

out vec2 vUv;
out vec2 vCardPos;
out float vW;
out float vSide;

void main() {
  float sx = uCardCenterX + aLocalPos.x;
  float sy = aLocalPos.y;

  float u = abs(sx) / 540.0;
  float w = smoothstep(0.56, 1.16, u);
  float side = sx >= 0.0 ? 1.0 : -1.0;

  sx += side * 420.0 * w * w * w;
  sy *= 1.0 + 2.4 * w * w;

  vec2 screenPx = vec2(sx, sy) * uStageScale;
  vec2 ndc = screenPx / (uViewport * 0.5);

  gl_Position = vec4(ndc, 0.0, 1.0);
  vUv = aUv;
  vCardPos = aLocalPos;
  vW = w;
  vSide = side;
}
`;

const FRAGMENT_SHADER_SRC = `#version 300 es
precision highp float;

uniform sampler2D uTex;
uniform float uCardAlpha;

in vec2 vUv;
in vec2 vCardPos;
in float vW;
in float vSide;

out vec4 fragColor;

float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

void main() {
  float d = sdRoundedBox(vCardPos, vec2(200.0, 260.0), 32.0);
  float aa = fwidth(d) * 0.9 + vW * 150.0;
  float mask = 1.0 - smoothstep(-aa * 0.4, aa * 0.6, d);

  if (mask <= 0.001) {
    discard;
  }

  vec3 col;
  if (vW < 0.002) {
    col = texture(uTex, clamp(vUv, vec2(0.001), vec2(0.999))).rgb;
  } else {
    float sm = vW * 0.30;
    float ca = vW * 0.022;
    vec2 dir = normalize(vec2(vSide, vCardPos.y * 0.0016));

    vec3 sum = vec3(0.0);
    float wSum = 0.0;
    for (int i = 0; i < 32; i++) {
      float t = float(i) / 31.0;
      float wt = 1.0 - 0.58 * t;
      vec2 baseUv = clamp(vUv - dir * (t * sm), vec2(0.002), vec2(0.998));
      float r = texture(uTex, clamp(baseUv + dir * ca, vec2(0.002), vec2(0.998))).r;
      float g = texture(uTex, baseUv).g;
      float b = texture(uTex, clamp(baseUv - dir * ca, vec2(0.002), vec2(0.998))).b;
      sum += vec3(r, g, b) * wt;
      wSum += wt;
    }
    col = sum / max(wSum, 0.0001);

    float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    float hi = smoothstep(0.54, 0.96, luma);
    col += vec3(0.18, 0.92, 1.0) * hi * (0.10 + vW * 0.32);
  }

  float alpha = mask * uCardAlpha;
  fragColor = vec4(col * alpha, alpha);
}
`;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas').getContext('webgl2');
    if (!probe) return true;
    const ext = probe.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
    const gpu = String(probe.getParameter(param));
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface ProjectsWarpCarouselProps {
  onSelectProject: (project: NadineProject) => void;
}

export function ProjectsWarpCarousel({ onSelectProject }: ProjectsWarpCarouselProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReduced = useReducedMotion();

  const [activeIndex, setActiveIndex] = useState(0);
  const [stageScale, setStageScale] = useState(1);
  const [isVisible, setIsVisible] = useState(false);
  const [fallback2D, setFallback2D] = useState(false);

  const offsetRef = useRef(0);
  const swipeDeltaRef = useRef(0);
  const touchStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    lastX: number;
    horizontalLocked: boolean;
  }>({ active: false, startX: 0, startY: 0, lastX: 0, horizontalLocked: false });

  const baseCanvasesRef = useRef<HTMLCanvasElement[]>([]);
  const liveCanvasesRef = useRef<HTMLCanvasElement[]>([]);
  const fontsLoadedRef = useRef(false);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });

  const rawOffset = useTransform(scrollYProgress, [0, 1], [0, NADINE_PROJECTS.length - 1]);
  const smoothOffset = useSpring(rawOffset, {
    stiffness: 175,
    damping: 28,
    mass: 0.55,
    restDelta: 0.0005,
  });

  const activeOffsetMotion = prefersReduced ? rawOffset : smoothOffset;

  useMotionValueEvent(activeOffsetMotion, 'change', (latest) => {
    offsetRef.current = latest;
    const nextIdx = getActiveProjectIndex(latest, NADINE_PROJECTS.length);
    setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));
  });

  const scrollToIndex = useCallback(
    (index: number) => {
      const section = sectionRef.current;
      if (!section) return;
      const clampedIdx = clamp(index, 0, NADINE_PROJECTS.length - 1);
      const rect = section.getBoundingClientRect();
      const sectionTop = window.scrollY + rect.top;
      const targetY = computeTargetScrollY(
        sectionTop,
        rect.height,
        window.innerHeight,
        clampedIdx,
        NADINE_PROJECTS.length,
      );
      window.scrollTo({
        top: targetY,
        behavior: prefersReduced ? 'auto' : 'smooth',
      });
    },
    [prefersReduced],
  );

  // Observe section visibility to pause WebGL 2 loop off-screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setIsVisible(Boolean(entry?.isIntersecting));
      },
      { threshold: 0.01 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Build 2.4x (960x1248) offscreen base & live Canvas 2D surfaces once and re-bake on font load
  const rebakeAllCardBases = useCallback(() => {
    if (baseCanvasesRef.current.length !== NADINE_PROJECTS.length) {
      baseCanvasesRef.current = NADINE_PROJECTS.map(() => document.createElement('canvas'));
      liveCanvasesRef.current = NADINE_PROJECTS.map(() => document.createElement('canvas'));
    }
    NADINE_PROJECTS.forEach((proj, idx) => {
      paintCardStaticBase(baseCanvasesRef.current[idx], proj);
      paintCardLiveFrame(
        liveCanvasesRef.current[idx],
        baseCanvasesRef.current[idx],
        proj,
        0,
        idx === 0,
      );
    });
  }, []);

  useEffect(() => {
    rebakeAllCardBases();
    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (cancelled || fontsLoadedRef.current) return;
        fontsLoadedRef.current = true;
        rebakeAllCardBases();
      });
    }
    return () => {
      cancelled = true;
    };
  }, [rebakeAllCardBases]);

  // WebGL 2 Engine + Automatic Canvas 2D Fallback + Context Loss Recovery
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const mesh = buildWarpQuadMeshData(
      WARP_MESH_NX,
      WARP_MESH_NY,
      WARP_CARD_W,
      WARP_CARD_H,
      WARP_CARD_PAD,
    );

    let gl: WebGL2RenderingContext | null = null;
    let program: WebGLProgram | null = null;
    let vao: WebGLVertexArrayObject | null = null;
    let vbo: WebGLBuffer | null = null;
    let ibo: WebGLBuffer | null = null;
    let textures: WebGLTexture[] = [];
    let uViewportLoc: WebGLUniformLocation | null = null;
    let uStageScaleLoc: WebGLUniformLocation | null = null;
    let uCardCenterXLoc: WebGLUniformLocation | null = null;
    let uCardAlphaLoc: WebGLUniformLocation | null = null;
    let uTexLoc: WebGLUniformLocation | null = null;
    let use2DFallback = fallback2D;

    const cleanupGL = () => {
      if (!gl) return;
      textures.forEach((tex) => gl?.deleteTexture(tex));
      textures = [];
      if (ibo) gl.deleteBuffer(ibo);
      if (vbo) gl.deleteBuffer(vbo);
      if (vao) gl.deleteVertexArray(vao);
      if (program) gl.deleteProgram(program);
      ibo = null;
      vbo = null;
      vao = null;
      program = null;
    };

    const initGL = (): boolean => {
      try {
        const ctx = canvas.getContext('webgl2', {
          alpha: true,
          premultipliedAlpha: true,
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
        });
        if (!ctx) return false;
        gl = ctx;

        const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
        const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
        if (!vs || !fs) return false;

        const prog = gl.createProgram();
        if (!prog) return false;
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          gl.deleteProgram(prog);
          return false;
        }
        program = prog;

        uViewportLoc = gl.getUniformLocation(program, 'uViewport');
        uStageScaleLoc = gl.getUniformLocation(program, 'uStageScale');
        uCardCenterXLoc = gl.getUniformLocation(program, 'uCardCenterX');
        uCardAlphaLoc = gl.getUniformLocation(program, 'uCardAlpha');
        uTexLoc = gl.getUniformLocation(program, 'uTex');

        vao = gl.createVertexArray();
        vbo = gl.createBuffer();
        ibo = gl.createBuffer();
        gl.bindVertexArray(vao);

        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);

        // Stride = 4 floats (16 bytes): aLocalPos (vec2), aUv (vec2)
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
        gl.bindVertexArray(null);

        // Create 6 GPU textures initialized with liveCanvases
        textures = NADINE_PROJECTS.map((_, idx) => {
          const tex = gl!.createTexture()!;
          gl!.bindTexture(gl!.TEXTURE_2D, tex);
          gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
          gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
          gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
          gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
          const src = liveCanvasesRef.current[idx];
          if (src) {
            gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, src);
          } else {
            gl!.texImage2D(
              gl!.TEXTURE_2D,
              0,
              gl!.RGBA,
              WARP_TEX_W,
              WARP_TEX_H,
              0,
              gl!.RGBA,
              gl!.UNSIGNED_BYTE,
              null,
            );
          }
          return tex;
        });

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.clearColor(0, 0, 0, 0);
        return true;
      } catch {
        return false;
      }
    };

    if (!use2DFallback) {
      const ok = initGL();
      if (!ok) {
        use2DFallback = true;
        setFallback2D(true);
      }
    }

    let viewW = stage.clientWidth || window.innerWidth;
    let viewH = stage.clientHeight || window.innerHeight;
    let currentScale = computeStageScale(viewW, viewH);
    setStageScale(currentScale);

    const handleResize = () => {
      viewW = stage.clientWidth || window.innerWidth;
      viewH = stage.clientHeight || window.innerHeight;
      currentScale = computeStageScale(viewW, viewH);
      setStageScale(currentScale);
      const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(viewW * dpr));
      canvas.height = Math.max(1, Math.round(viewH * dpr));
      if (gl && !use2DFallback) {
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
    };
    handleResize();

    const ro = new ResizeObserver(handleResize);
    ro.observe(stage);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      use2DFallback = true;
      setFallback2D(true);
    };
    const onContextRestored = () => {
      cleanupGL();
      if (initGL()) {
        use2DFallback = false;
        setFallback2D(false);
        handleResize();
      }
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    let rafId = 0;
    let lastUploadTime = 0;
    let lastStaticSyncFont = false;
    const startMs = performance.now();

    const draw2DFallbackFrame = (effectiveOffset: number) => {
      const ctx2d = canvas.getContext('2d');
      if (!ctx2d) return;
      const dpr = canvas.width / Math.max(1, viewW);
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx2d.clearRect(0, 0, viewW, viewH);

      const order = computeCardRenderOrder(NADINE_PROJECTS.length, effectiveOffset);
      for (const idx of order) {
        const cardCenterX = (idx - effectiveOffset) * WARP_TRACK_STEP;
        const warped = computeWarpVertexTransform(0, 0, cardCenterX);
        const dist = Math.abs(idx - effectiveOffset);
        if (dist > 2.4) continue;

        const w = WARP_CARD_W * currentScale * (1 - Math.min(0.18, warped.w * 0.14));
        const h = WARP_CARD_H * currentScale * (1 + warped.w * 0.35);
        const cx = viewW * 0.5 + warped.x * currentScale;
        const cy = viewH * 0.5;
        const alpha = clamp(1.15 - dist * 0.38, 0.12, 1);

        const src = liveCanvasesRef.current[idx];
        if (!src) continue;
        ctx2d.save();
        ctx2d.globalAlpha = alpha;
        ctx2d.drawImage(src, cx - w * 0.5, cy - h * 0.5, w, h);
        ctx2d.restore();
      }
    };

    const drawFrame = (nowMs: number) => {
      const timeSec = prefersReduced ? 0 : (nowMs - startMs) * 0.001;

      if (!touchStateRef.current.active && Math.abs(swipeDeltaRef.current) > 0.001) {
        swipeDeltaRef.current *= 0.84;
        if (Math.abs(swipeDeltaRef.current) < 0.002) swipeDeltaRef.current = 0;
      }

      const effectiveOffset = clamp(
        offsetRef.current + swipeDeltaRef.current,
        0,
        NADINE_PROJECTS.length - 1,
      );
      const centeredIdx = getActiveProjectIndex(effectiveOffset, NADINE_PROJECTS.length);

      // Update active card animated gauge cleanly (throttled for Software WebGL)
      const uploadIntervalMs = isSoftwareGl ? 90 : 16;
      const shouldUpdateGauge =
        !prefersReduced && nowMs - lastUploadTime >= uploadIntervalMs;

      if (shouldUpdateGauge || fontsLoadedRef.current !== lastStaticSyncFont) {
        lastUploadTime = nowMs;
        if (fontsLoadedRef.current && !lastStaticSyncFont) {
          lastStaticSyncFont = true;
          if (gl && !use2DFallback) {
            NADINE_PROJECTS.forEach((proj, idx) => {
              const base = baseCanvasesRef.current[idx];
              const live = liveCanvasesRef.current[idx];
              if (base && live && textures[idx]) {
                paintCardLiveFrame(live, base, proj, timeSec, idx === centeredIdx);
                gl!.bindTexture(gl!.TEXTURE_2D, textures[idx]);
                gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, live);
              }
            });
          }
        } else {
          const base = baseCanvasesRef.current[centeredIdx];
          const live = liveCanvasesRef.current[centeredIdx];
          if (base && live) {
            paintCardLiveFrame(
              live,
              base,
              NADINE_PROJECTS[centeredIdx],
              timeSec,
              true,
            );
            if (gl && !use2DFallback && textures[centeredIdx]) {
              gl.bindTexture(gl.TEXTURE_2D, textures[centeredIdx]);
              gl.texImage2D(
                gl.TEXTURE_2D,
                0,
                gl.RGBA,
                gl.RGBA,
                gl.UNSIGNED_BYTE,
                live,
              );
            }
          }
        }
      }

      if (use2DFallback || !gl || !program || !vao) {
        draw2DFallbackFrame(effectiveOffset);
      } else {
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);
        gl.bindVertexArray(vao);
        gl.uniform2f(uViewportLoc, viewW, viewH);
        gl.uniform1f(uStageScaleLoc, currentScale);
        gl.uniform1i(uTexLoc, 0);

        const order = computeCardRenderOrder(NADINE_PROJECTS.length, effectiveOffset);
        for (const idx of order) {
          const cardCenterX = (idx - effectiveOffset) * WARP_TRACK_STEP;
          if (Math.abs(cardCenterX) > 1080) continue;

          const dist = Math.abs(idx - effectiveOffset);
          const alpha = clamp(1.25 - dist * 0.34, 0.0, 1.0);
          if (alpha <= 0.01) continue;

          gl.uniform1f(uCardCenterXLoc, cardCenterX);
          gl.uniform1f(uCardAlphaLoc, alpha);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, textures[idx]);
          gl.drawElements(gl.TRIANGLES, mesh.indexCount, gl.UNSIGNED_SHORT, 0);
        }
        gl.bindVertexArray(null);
      }
    };

    let running = isVisible;
    const tick = (now: number) => {
      if (!running) return;
      drawFrame(now);
      if (running) {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (running) {
      drawFrame(performance.now());
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      running = false;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      cleanupGL();
    };
  }, [fallback2D, isVisible, prefersReduced]);

  const activeProject = NADINE_PROJECTS[activeIndex] ?? NADINE_PROJECTS[0];

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width * 0.5);
    const halfCenter = WARP_CARD_W * stageScale * 0.52;
    if (dx < -halfCenter && activeIndex > 0) {
      scrollToIndex(activeIndex - 1);
    } else if (dx > halfCenter && activeIndex < NADINE_PROJECTS.length - 1) {
      scrollToIndex(activeIndex + 1);
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    touchStateRef.current = {
      active: true,
      startX: t.clientX,
      startY: t.clientY,
      lastX: t.clientX,
      horizontalLocked: false,
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const st = touchStateRef.current;
    if (!st.active || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - st.startX;
    const dy = t.clientY - st.startY;
    st.lastX = t.clientX;

    if (!st.horizontalLocked && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      st.horizontalLocked = true;
    }
    if (st.horizontalLocked) {
      swipeDeltaRef.current = clamp(-dx / (WARP_CARD_W * stageScale * 0.85), -0.75, 0.75);
    }
  };

  const handleTouchEnd = () => {
    const st = touchStateRef.current;
    if (!st.active) return;
    const dx = st.lastX - st.startX;
    if (st.horizontalLocked && Math.abs(dx) > 32) {
      if (dx < 0 && activeIndex < NADINE_PROJECTS.length - 1) {
        scrollToIndex(activeIndex + 1);
      } else if (dx > 0 && activeIndex > 0) {
        scrollToIndex(activeIndex - 1);
      }
    }
    touchStateRef.current.active = false;
    touchStateRef.current.horizontalLocked = false;
  };

  const centerHitW = Math.round(WARP_CARD_W * stageScale);
  const centerHitH = Math.round(WARP_CARD_H * stageScale);

  const projectPills = useMemo(
    () =>
      NADINE_PROJECTS.map((p, idx) => ({
        id: p.id,
        title: p.title,
        idx,
      })),
    [],
  );

  return (
    <section
      id="proyectos"
      ref={sectionRef}
      aria-labelledby="projects-warp-heading"
      data-testid="warp-carousel-section"
      data-active-project={activeProject.id}
      className="relative h-[420vh] w-full"
    >
      <div
        ref={stageRef}
        onClick={handleStageClick}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="sticky top-0 h-screen w-full flex flex-col items-center justify-between overflow-hidden select-none touch-pan-y"
      >
        {/* Subtle clean ambient radial backdrop (keeps #07090C pure & deep) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(65% 52% at 50% 50%, rgba(0, 242, 255, 0.06) 0%, rgba(7, 9, 12, 0) 75%)',
          }}
        />

        {/* Top Editorial Header aligned cleanly with max-w-5xl grid */}
        <header className="relative z-20 w-full max-w-5xl mx-auto px-6 pt-6 sm:pt-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3 pointer-events-none">
          <div>
            <p className="font-mono text-[10px] sm:text-[11px] tracking-[0.2em] text-[#00F2FF] uppercase mb-1">
              03 · Proyectos Destacados
            </p>
            <h2
              id="projects-warp-heading"
              className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#F2F5F8]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Productos Web &amp;{' '}
              <span
                className="italic font-normal text-[1.75rem] sm:text-[2.25rem] lg:text-[2.6rem] text-[#00F2FF]"
                style={{ fontFamily: 'var(--font-serif-accent)' }}
              >
                Mundos 3D
              </span>
            </h2>
          </div>

          <div
            className="pointer-events-auto hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full pill-glow-tactile"
            role="tablist"
            aria-label="Seleccionar proyecto"
          >
            {projectPills.map((item) => {
              const active = item.idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Ir a ${item.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    scrollToIndex(item.idx);
                  }}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    active
                      ? 'w-7 bg-[#00F2FF] shadow-[0_0_10px_#00F2FF]'
                      : 'w-2 bg-white/25 hover:bg-white/55'
                  }`}
                />
              );
            })}
          </div>
        </header>

        {/* Full-bleed WebGL 2 Warp Cards Canvas */}
        <canvas
          ref={canvasRef}
          data-testid="warp-carousel-canvas"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full z-10 pointer-events-none"
        />

        {/* Accessible Center Card Portal Trigger matching exact center card box */}
        <div className="relative z-20 flex-1 w-full flex items-center justify-center pointer-events-none">
          <motion.button
            type="button"
            layoutId={isVisible ? `project-portal-${activeProject.id}` : undefined}
            onClick={(e) => {
              e.stopPropagation();
              onSelectProject(activeProject);
            }}
            data-testid="warp-center-card-trigger"
            aria-label={`Abrir detalles de ${activeProject.title}`}
            style={{ width: centerHitW, height: centerHitH }}
            className="pointer-events-auto rounded-[32px] bg-transparent cursor-pointer focus-visible:outline-2 focus-visible:outline-[#00F2FF] focus-visible:outline-offset-4 group relative"
          >
            <span className="sr-only">
              {activeProject.title} — {activeProject.subtitle}. Abrir modal de proyecto.
            </span>
            <span
              aria-hidden="true"
              className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-200 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#07090C]/75 border border-[#96FFFF]/40 font-mono text-[10px] text-[#E8FFFF]"
            >
              PORTAL
              <ArrowUpRight className="w-3 h-3 text-[#00F2FF]" />
            </span>
          </motion.button>
        </div>

        {/* Bottom Discrete "Glow & Tactile" Controls */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative z-20 pb-5 sm:pb-7 px-4 flex flex-col items-center gap-2"
        >
          <div className="inline-flex items-center gap-2 sm:gap-3 px-2.5 py-1.5 rounded-full pill-glow-tactile">
            <MagneticPill
              onClick={() => scrollToIndex(activeIndex - 1)}
              aria-label="Proyecto anterior"
              maxPullPx={2.5}
              className={`w-9 h-9 rounded-full flex items-center justify-center border border-white/15 bg-[#12161E]/90 text-[#F2F5F8] transition-opacity cursor-pointer ${
                activeIndex === 0
                  ? 'opacity-35 pointer-events-none'
                  : 'hover:text-[#00F2FF] hover:border-[#00F2FF]/45'
              }`}
            >
              <ArrowLeft className="w-4 h-4 relative z-10" />
            </MagneticPill>

            <button
              type="button"
              onClick={() => onSelectProject(activeProject)}
              className="inline-flex items-center gap-2.5 px-3 sm:px-4 py-1.5 rounded-full hover:bg-white/5 transition-colors cursor-pointer"
              aria-label={`Ver detalles de ${activeProject.title}`}
            >
              <span className="w-1.5 h-1.5 rounded-full led-cyan shrink-0" aria-hidden="true" />
              <span
                data-testid="warp-active-label"
                className="font-mono text-[11px] sm:text-xs tracking-[0.14em] text-[#E8FCFF] uppercase whitespace-nowrap"
              >
                {activeProject.index} / 0{NADINE_PROJECTS.length} — {activeProject.title}
              </span>
            </button>

            <MagneticPill
              onClick={() => scrollToIndex(activeIndex + 1)}
              aria-label="Siguiente proyecto"
              maxPullPx={2.5}
              className={`w-9 h-9 rounded-full flex items-center justify-center border border-white/15 bg-[#12161E]/90 text-[#F2F5F8] transition-opacity cursor-pointer ${
                activeIndex === NADINE_PROJECTS.length - 1
                  ? 'opacity-35 pointer-events-none'
                  : 'hover:text-[#00F2FF] hover:border-[#00F2FF]/45'
              }`}
            >
              <ArrowRight className="w-4 h-4 relative z-10" />
            </MagneticPill>
          </div>

          <p className="font-mono text-[10px] tracking-[0.12em] text-[#8D97A5] text-center">
            Click en la tarjeta central para abrir detalles ↗
          </p>
        </div>
      </div>
    </section>
  );
}
