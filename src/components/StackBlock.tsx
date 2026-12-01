import { useEffect, useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { NADINE_PROFILE, TECH_STACK } from '../data/nadineData';
import { MagneticPill } from './MagneticPill';
import { NotchedCard } from './NotchedCard';

export function StackBlock() {
  const sectionRef = useRef<HTMLElement>(null);
  const liquidGlassRef = useRef<HTMLDivElement>(null);
  const glassRafRef = useRef<number>(0);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const silverCardY = useTransform(scrollYProgress, [0, 1], [18, -18]);
  const cyanCardY = useTransform(scrollYProgress, [0, 1], [34, -30]);

  useEffect(() => {
    return () => cancelAnimationFrame(glassRafRef.current);
  }, []);

  const handleGlassMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = liquidGlassRef.current;
    if (!el) return;
    const cx = e.clientX;
    const cy = e.clientY;
    cancelAnimationFrame(glassRafRef.current);
    glassRafRef.current = requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      el.style.setProperty('--lx', `${(cx - rect.left).toFixed(1)}px`);
      el.style.setProperty('--ly', `${(cy - rect.top).toFixed(1)}px`);
    });
  };

  const scrollToProjects = () => {
    const el = document.getElementById('proyectos');
    if (el) {
      el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
    }
  };

  return (
    <section
      id="stack-enfoque"
      ref={sectionRef}
      aria-labelledby="studio-stack-heading"
      className="relative"
    >
      {/* Top-Left Nested Micro Tile sitting inside the concave topLeft notch */}
      <div className="hidden sm:flex absolute top-0 left-0 z-20 items-center gap-2 px-4 py-3 rounded-2xl pill-glow-tactile">
        <span className="w-2 h-2 rounded-full led-cyan" aria-hidden="true" />
        <span className="font-mono text-[10px] tracking-[0.18em] text-[#E6EDF5]">
          02 · ENFOQUE
        </span>
      </div>

      <NotchedCard
        notchConfig={{
          outerRadius: 32,
          inset: 10,
          topLeft: { width: 146, height: 54, fillet: 18 },
          bottomCenter: { width: 146, height: 54, fillet: 18 },
        }}
        innerClassName="p-7 sm:p-10 lg:p-11 pb-16 sm:pb-20"
      >
        <div className="flex items-center justify-end mb-8 sm:mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full pill-glow-tactile">
            <span className="w-1.5 h-1.5 rounded-full led-cyan" aria-hidden="true" />
            <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.16em] text-[#E6EDF5]">
              EXPERIENCIA &amp; STACK TECNOLÓGICO
            </span>
          </div>
        </div>

        {/* Two Staggered Sub-Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
          {/* Card 1: Brushed Light Silver Card (NixAi & Arx Studio) */}
          <motion.div
            style={{ y: prefersReduced ? 0 : silverCardY }}
            className="lg:col-span-6 rounded-[26px] surface-brushed-silver text-[#0D1117] p-7 sm:p-8 flex flex-col justify-between relative z-10"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.18em] text-[#353D49]">
                <span>ESTUDIOS &amp; DIRECCIÓN</span>
                <span>2026</span>
              </div>

              <h2
                id="studio-stack-heading"
                className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#0B0F15]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                NixAi &amp;{' '}
                <span
                  className="italic font-normal text-[1.85rem] sm:text-[2.15rem]"
                  style={{ fontFamily: 'var(--font-serif-accent)' }}
                >
                  Arx Studio
                </span>
              </h2>

              <p className="text-xs sm:text-sm text-[#1F2530] leading-relaxed font-medium">
                Como fundadora de ambos estudios, lidero el diseño de arquitectura frontend, sistemas visuales modulares y mundos 3D en tiempo real potenciados por IA generativa y audio procedural.
              </p>
            </div>

            <div className="mt-7 pt-5 border-t border-[#0B0F15]/15 flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-[#2A313D]">
                Código abierto &amp; prototipos
              </span>
              <MagneticPill
                href={NADINE_PROFILE.github}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full pill-glow-tactile text-[#F2F5F8] text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <span className="relative z-10">→ Ver GitHub</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#00F2FF] relative z-10" />
              </MagneticPill>
            </div>
          </motion.div>

          {/* Card 2: Liquid Glass Cyan Card (Stack Chips + Linktree) */}
          <motion.div
            style={{ y: prefersReduced ? 0 : cyanCardY }}
            className="lg:col-span-6 lg:mt-8 relative z-20"
          >
            <div
              ref={liquidGlassRef}
              onPointerMove={handleGlassMove}
              className="h-full rounded-[26px] surface-cyan-glass p-7 sm:p-8 flex flex-col justify-between"
            >
              <div aria-hidden="true" className="liquid-glass-rim" />

              <div className="relative z-10">
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full led-cyan" aria-hidden="true" />
                    <span className="font-mono text-[10px] tracking-[0.18em] text-[#D8FCFF]">
                      STACK PRINCIPAL
                    </span>
                  </div>

                  <MagneticPill
                    href={NADINE_PROFILE.linktree}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full pill-glow-tactile text-[#E6FFFF] text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    <span className="relative z-10">→ Linktree</span>
                  </MagneticPill>
                </div>

                <div className="flex flex-wrap gap-2.5 mt-4">
                  {TECH_STACK.map((tech) => (
                    <span
                      key={tech}
                      className="px-3.5 py-1.5 rounded-xl bg-[#071820]/55 border border-[#96FFFF]/35 text-xs font-medium text-[#E8FCFF] shadow-[inset_0_1px_1px_rgba(220,255,255,0.3)]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-7 pt-4 border-t border-[#96FFFF]/25 flex items-center justify-between font-mono text-[10px] text-[#C8FBFF] relative z-10">
                <span>WEBGL · AUDIO · IA</span>
                <span>ARQUITECTURA MODULAR</span>
              </div>
            </div>
          </motion.div>
        </div>
      </NotchedCard>

      {/* Bottom-Center Embedded Vertical Scroll Capsule nestled in the concave notch */}
      <div className="flex justify-center -mt-11 relative z-20">
        <MagneticPill
          onClick={scrollToProjects}
          aria-label="Desplazar hacia la galería de proyectos"
          maxPullPx={3}
          className="inline-flex flex-col items-center gap-1.5 px-4 py-3 rounded-full pill-glow-tactile text-[10px] font-mono tracking-[0.18em] text-[#E6EDF5] hover:text-[#00F2FF] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#00F2FF]"
        >
          <span className="relative z-10">SCROLL</span>
          <motion.span
            className="relative z-10"
            animate={prefersReduced ? undefined : { y: [0, 3, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ArrowDown className="w-3.5 h-3.5 text-[#00F2FF]" />
          </motion.span>
        </MagneticPill>
      </div>
    </section>
  );
}
