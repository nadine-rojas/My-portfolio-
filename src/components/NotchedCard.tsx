import { ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { buildNotchedSlabPath, SlabNotchConfig } from '../utils/portfolioLogic';

interface NotchedCardProps {
  children: ReactNode;
  notchConfig?: SlabNotchConfig;
  className?: string;
  innerClassName?: string;
  surfaceClassName?: string;
  id?: string;
}

export function NotchedCard({
  children,
  notchConfig,
  className = '',
  innerClassName = '',
  surfaceClassName = 'surface-titanium',
  id,
}: NotchedCardProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const spotlightLayerRef = useRef<HTMLDivElement>(null);
  const svgGradRef = useRef<SVGRadialGradientElement>(null);
  const rafRef = useRef<number>(0);

  const prefersReduced = useReducedMotion();
  const rawId = useId();
  const safeId = rawId.replace(/:/g, '');
  const clipId = `slab-clip-${safeId}`;
  const spotGradId = `slab-spot-${safeId}`;

  const [dims, setDims] = useState({ width: 880, height: 500 });

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        setDims({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = hostRef.current;
    if (!el) return;
    const clientX = e.clientX;
    const clientY = e.clientY;

    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const lx = clientX - rect.left;
      const ly = clientY - rect.top;
      if (spotlightLayerRef.current) {
        spotlightLayerRef.current.style.setProperty('--mx', `${lx.toFixed(1)}px`);
        spotlightLayerRef.current.style.setProperty('--my', `${ly.toFixed(1)}px`);
        spotlightLayerRef.current.style.opacity = '1';
      }
      if (svgGradRef.current) {
        svgGradRef.current.setAttribute('cx', `${lx.toFixed(1)}`);
        svgGradRef.current.setAttribute('cy', `${ly.toFixed(1)}`);
      }
    });
  };

  const handlePointerLeave = () => {
    cancelAnimationFrame(rafRef.current);
    if (spotlightLayerRef.current) {
      spotlightLayerRef.current.style.opacity = '0';
    }
  };

  const effectiveConfig = useMemo<SlabNotchConfig>(() => {
    const isNarrow = dims.width < 640;
    if (!notchConfig) {
      return { outerRadius: isNarrow ? 24 : 32, inset: 10 };
    }
    if (!isNarrow) {
      return { outerRadius: 32, inset: 10, ...notchConfig };
    }
    return {
      outerRadius: 24,
      inset: 8,
      bottomRight: notchConfig.bottomRight
        ? {
            ...notchConfig.bottomRight,
            width: Math.min(notchConfig.bottomRight.width, Math.round(dims.width * 0.56)),
            height: Math.min(notchConfig.bottomRight.height, 64),
          }
        : undefined,
      topLeft: undefined,
      bottomCenter: notchConfig.bottomCenter
        ? {
            ...notchConfig.bottomCenter,
            width: Math.min(notchConfig.bottomCenter.width, 130),
            height: 48,
          }
        : undefined,
    };
  }, [dims.width, notchConfig]);

  const { outerPath, innerPath } = useMemo(
    () => buildNotchedSlabPath(dims.width, dims.height, effectiveConfig),
    [dims.width, dims.height, effectiveConfig],
  );

  return (
    <div
      id={id}
      ref={hostRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative shadow-slab-deep ${className}`}
    >
      {/* Clipped Brushed-Metal / Glass Slab Body */}
      <div
        className={`relative w-full h-full ${surfaceClassName} ${innerClassName}`}
        style={{ clipPath: `url(#${clipId})` }}
      >
        {/* Top subtle brushed-metal specular rim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/35 to-transparent"
        />

        {/* Realistic rAF Cursor Spotlight across brushed titanium grain */}
        <div
          ref={spotlightLayerRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300 opacity-0"
          style={{
            background:
              'radial-gradient(440px circle at var(--mx, 50%) var(--my, 50%), rgba(0, 242, 255, 0.085), rgba(220, 245, 255, 0.035) 38%, transparent 72%)',
          }}
        />

        {children}
      </div>

      {/* Architectural Double Hairline Border SVG Overlay + Spotlight Inner Stroke */}
      <svg
        width={dims.width}
        height={dims.height}
        viewBox={`0 0 ${dims.width} ${dims.height}`}
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible z-10"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
            <path d={outerPath} />
          </clipPath>
          <radialGradient
            id={spotGradId}
            ref={svgGradRef}
            gradientUnits="userSpaceOnUse"
            cx={dims.width * 0.5}
            cy={dims.height * 0.35}
            r="240"
          >
            <stop offset="0%" stopColor="rgba(0, 242, 255, 0.65)" />
            <stop offset="45%" stopColor="rgba(180, 248, 255, 0.25)" />
            <stop offset="100%" stopColor="rgba(255, 255, 255, 0)" />
          </radialGradient>
        </defs>
        <path
          d={outerPath}
          fill="none"
          stroke="rgba(255, 255, 255, 0.14)"
          strokeWidth="1.2"
        />
        <motion.path
          d={innerPath}
          fill="none"
          stroke="rgba(255, 255, 255, 0.18)"
          strokeWidth="1"
          initial={prefersReduced ? false : { pathLength: 0.15, opacity: 0.4 }}
          whileInView={{ pathLength: 1, opacity: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        />
        <path
          d={innerPath}
          fill="none"
          stroke={`url(#${spotGradId})`}
          strokeWidth="1.35"
        />
      </svg>
    </div>
  );
}
