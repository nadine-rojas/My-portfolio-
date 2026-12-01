import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

interface PreloaderProps {
  onComplete?: () => void;
}

export function Preloader({ onComplete }: PreloaderProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const initialBypass = (() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1';
  })();

  const [progress, setProgress] = useState(initialBypass ? 100 : 0);
  const [phase, setPhase] = useState<'loading' | 'revealing' | 'done'>(
    initialBypass ? 'done' : 'loading',
  );
  const progressRef = useRef(initialBypass ? 100 : 0);

  useEffect(() => {
    if (initialBypass) {
      onComplete?.();
      return;
    }

    const durationMs = prefersReduced ? 350 : 1200;
    const start = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / durationMs));
      // Smooth ease-out curve
      const eased = 1 - Math.pow(1 - t, 2.4);
      const pct = Math.max(0, Math.min(100, Math.round(eased * 100)));
      progressRef.current = pct;
      setProgress(pct);

      if (t < 1) {
        raf = requestAnimationFrame(step);
      } else {
        setPhase('revealing');
        window.setTimeout(() => {
          setPhase('done');
          onComplete?.();
        }, prefersReduced ? 120 : 620);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [initialBypass, onComplete, prefersReduced]);

  // Minimalist 3D Dot Sphere canvas inside Preloader
  useEffect(() => {
    if (phase === 'done') return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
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
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const size = 220;
    renderer.setSize(size, size);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 20);
    camera.position.set(0, 0, 5.2);

    // Fibonacci sphere of 160 crisp glowing points (Cyan -> Violet -> Magenta)
    const count = 160;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const cCyan = new THREE.Color('#27E0FF');
    const cViolet = new THREE.Color('#7A5CFF');
    const cMagenta = new THREE.Color('#FF2BD6');
    const tmp = new THREE.Color();

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const radius = 1.35;
      positions[i * 3] = Math.cos(theta) * r * radius;
      positions[i * 3 + 1] = y * radius;
      positions[i * 3 + 2] = Math.sin(theta) * r * radius;

      const u = (y + 1) * 0.5;
      if (u < 0.5) {
        tmp.copy(cCyan).lerp(cViolet, u * 2);
      } else {
        tmp.copy(cViolet).lerp(cMagenta, (u - 0.5) * 2);
      }
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.08,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      sizeAttenuation: true,
    });

    const dotSphere = new THREE.Points(geo, mat);
    scene.add(dotSphere);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const rotSpeed = prefersReduced ? 0.2 : 1.15;
      dotSphere.rotation.y += dt * rotSpeed;
      dotSphere.rotation.x += dt * rotSpeed * 0.35;

      // Contract smoothly when reaching 100%
      if (progressRef.current >= 100) {
        dotSphere.scale.multiplyScalar(Math.max(0.05, 1 - dt * 5.2));
        mat.opacity = Math.max(0, mat.opacity - dt * 3.5);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [phase, prefersReduced]);

  return (
    <AnimatePresence>
      {phase !== 'done' && (
        <motion.div
          data-testid="portfolio-preloader"
          aria-live="polite"
          aria-label="Cargando portfolio"
          initial={{ clipPath: 'circle(150% at 50% 50%)', opacity: 1 }}
          animate={
            phase === 'revealing'
              ? { clipPath: 'circle(0% at 50% 50%)', opacity: 0 }
              : { clipPath: 'circle(150% at 50% 50%)', opacity: 1 }
          }
          transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[100] bg-[#07090C] flex flex-col items-center justify-center select-none pointer-events-auto"
        >
          {/* Subtle radial cyan halo expanding cleanly */}
          <motion.div
            aria-hidden="true"
            animate={
              phase === 'revealing'
                ? { scale: 6, opacity: 0 }
                : { scale: 1, opacity: 0.35 }
            }
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="absolute w-40 h-40 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(39,224,255,0.45) 0%, rgba(122,92,255,0.2) 50%, transparent 72%)',
              filter: 'blur(24px)',
            }}
          />

          <div
            ref={mountRef}
            className="w-[220px] h-[220px] relative z-10"
            aria-hidden="true"
          />

          <div className="mt-2 flex flex-col items-center gap-1.5 relative z-10">
            <span className="font-mono text-[11px] tracking-[0.22em] text-[#9EB0C4] uppercase">
              Loading portfolio
            </span>
            <span
              className="font-mono text-lg font-semibold tabular-nums text-[#F2F5F8]"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {progress}%
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
