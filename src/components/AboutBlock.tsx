import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowUpRight,
  FolderKanban,
  Home,
  Mail,
  Search,
  User,
  X,
} from 'lucide-react';
import { NADINE_PROFILE, NADINE_PROJECTS, NadineProject } from '../data/nadineData';
import { filterProjects } from '../utils/portfolioLogic';
import { MagneticPill } from './MagneticPill';
import { NotchedCard } from './NotchedCard';

interface AboutBlockProps {
  onSelectProject: (project: NadineProject) => void;
}

export function AboutBlock({ onSelectProject }: AboutBlockProps) {
  const blockRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const liquidGlassRef = useRef<HTMLDivElement>(null);
  const glassRafRef = useRef<number>(0);
  const prefersReduced = useReducedMotion();

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const { scrollYProgress } = useScroll({
    target: blockRef,
    offset: ['start end', 'end start'],
  });

  const slabParallaxY = useTransform(scrollYProgress, [0, 1], [14, -14]);
  const heroTextY = useTransform(scrollYProgress, [0, 1], [18, -18]);
  const glassParallaxY = useTransform(scrollYProgress, [0, 1], [28, -28]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      cancelAnimationFrame(glassRafRef.current);
    };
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

  const matches = filterProjects(NADINE_PROJECTS, query);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
    }
  };

  const dockItems = [
    { id: 'hero-sphere', label: 'Inicio', icon: Home },
    { id: 'stack-enfoque', label: 'Sobre Mí', icon: User },
    { id: 'proyectos', label: 'Proyectos', icon: FolderKanban },
    { id: 'contacto', label: 'Contacto', icon: Mail },
  ];

  return (
    <section
      id="sobre-mi-bloque"
      ref={blockRef}
      aria-labelledby="about-name-heading"
      className="relative"
    >
      {/* Top Pill Search Bar + Geometric NR Monogram Tile */}
      <div className="flex items-center justify-between gap-4 mb-5">
        <div ref={searchRef} className="relative flex-1 max-w-md z-30">
          <div className="flex items-center gap-3 px-4 py-2.5 rounded-full pill-glow-tactile">
            <Search className="w-4 h-4 text-[#00F2FF] shrink-0" />
            <label htmlFor="project-search" className="sr-only">
              Buscar proyectos de Nadine
            </label>
            <input
              id="project-search"
              type="text"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Buscar proyectos de Nadine..."
              className="w-full bg-transparent text-xs sm:text-sm text-[#F2F5F8] placeholder:text-[#8D97A5] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpiar búsqueda"
                className="text-[#8D97A5] hover:text-[#F2F5F8] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {searchOpen && (
            <div
              role="listbox"
              aria-label="Resultados de proyectos"
              className="absolute left-0 right-0 mt-2 rounded-2xl surface-cyan-glass p-2 z-40"
            >
              <div aria-hidden="true" className="liquid-glass-rim" />
              {matches.length === 0 ? (
                <div className="px-3 py-2.5 text-xs text-[#D8F9FF]">
                  Sin coincidencias para «{query}».
                </div>
              ) : (
                <ul className="space-y-1 max-h-60 overflow-y-auto relative z-10">
                  {matches.map((proj) => (
                    <li key={proj.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectProject(proj);
                          setSearchOpen(false);
                        }}
                        className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left hover:bg-white/15 transition-colors cursor-pointer"
                      >
                        <div>
                          <div className="text-xs font-semibold text-[#F2F5F8]">
                            {proj.title}
                          </div>
                          <div className="text-[11px] text-[#B8F4FF]">
                            {proj.category}
                          </div>
                        </div>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#00F2FF] shrink-0" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <MagneticPill
          href="#hero-sphere"
          onClick={(e) => {
            e.preventDefault();
            scrollTo('hero-sphere');
          }}
          aria-label="Nadine Rojas Inicio"
          className="w-12 h-12 rounded-2xl pill-glow-tactile flex items-center justify-center shrink-0"
        >
          <span
            className="text-sm font-bold tracking-tight text-[#F2F5F8] relative z-10"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            N<span className="text-[#00F2FF]">R</span>
          </span>
        </MagneticPill>
      </div>

      {/* Main Brushed Titanium Card + Embedded Bottom-Right 4-Icon Dock */}
      <div className="relative">
        <motion.div style={{ y: prefersReduced ? 0 : slabParallaxY }}>
          <NotchedCard
            notchConfig={{
              outerRadius: 32,
              inset: 10,
              bottomRight: { width: 256, height: 74, fillet: 20 },
            }}
            innerClassName="p-7 sm:p-10 lg:p-11"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center pb-14 sm:pb-8">
              <motion.div
                style={{ y: prefersReduced ? 0 : heroTextY }}
                className="lg:col-span-7 space-y-5 relative z-0"
              >
                <p className="font-mono text-[11px] tracking-[0.2em] text-[#00F2FF] uppercase">
                  01 · {NADINE_PROFILE.microLabel}
                </p>

                <div className="relative">
                  <h2
                    id="about-name-heading"
                    className="text-[clamp(2.5rem,5.5vw,4.1rem)] font-bold tracking-[-0.03em] leading-[0.94] text-[#F2F5F8]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    NADINE
                    <span className="block">
                      ROJAS{' '}
                      <span
                        className="italic font-normal text-[clamp(1.85rem,3.8vw,2.95rem)] text-[#00F2FF] align-baseline ml-1"
                        style={{ fontFamily: 'var(--font-serif-accent)' }}
                      >
                        3D &amp; Web
                      </span>
                    </span>
                  </h2>
                </div>

                <p className="text-sm sm:text-base font-medium text-[#C8D0DC] max-w-md leading-relaxed">
                  {NADINE_PROFILE.role} · {NADINE_PROFILE.studios}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <MagneticPill
                    onClick={() => scrollTo('proyectos')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold text-[#E8FFFF] pill-glow-primary whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="relative z-10">Ver Proyectos</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#00F2FF] relative z-10" />
                  </MagneticPill>
                  <MagneticPill
                    onClick={() => scrollTo('contacto')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold text-[#F2F5F8] pill-glow-tactile whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="relative z-10">Contactar</span>
                  </MagneticPill>
                </div>
              </motion.div>

              {/* Elevated Liquid Glass Cyan Bio Sub-Panel */}
              <motion.div
                style={{ y: prefersReduced ? 0 : glassParallaxY }}
                className="lg:col-span-5 relative z-20 lg:mt-4 lg:-ml-4"
              >
                <div
                  ref={liquidGlassRef}
                  onPointerMove={handleGlassMove}
                  className="rounded-[26px] surface-cyan-glass p-6 sm:p-7 space-y-5 shadow-[0_36px_64px_-16px_rgba(0,0,0,0.9)]"
                >
                  <div aria-hidden="true" className="liquid-glass-rim" />

                  <div className="flex items-center justify-between gap-3 relative z-10">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full led-cyan" aria-hidden="true" />
                      <span className="w-1.5 h-1.5 rounded-full led-cyan opacity-80" aria-hidden="true" />
                      <span className="font-mono text-[10px] tracking-[0.18em] text-[#E6FFFF] ml-1">
                        SOBRE MÍ
                      </span>
                    </div>
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 18 18"
                      fill="none"
                      aria-hidden="true"
                      className="text-[#C8FFFF]"
                    >
                      <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.2" />
                      <line x1="9" y1="0" x2="9" y2="18" stroke="currentColor" strokeWidth="1" />
                      <line x1="0" y1="9" x2="18" y2="9" stroke="currentColor" strokeWidth="1" />
                    </svg>
                  </div>

                  <p className="text-xs sm:text-[13px] text-[#ECFDFF] leading-relaxed font-medium relative z-10">
                    {NADINE_PROFILE.bio}
                  </p>

                  <div className="pt-2 space-y-1.5 relative z-10">
                    <div className="flex items-center justify-between font-mono text-[10px] tracking-wider text-[#C6FBFF]">
                      <span>NIXAI · ARX</span>
                      <span>LIQUID GLASS · 3D</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#071820]/70 overflow-hidden p-[1px]">
                      <div className="h-full w-full rounded-full bg-gradient-to-r from-[#00F2FF] to-[#E6FFFF]" />
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </NotchedCard>
        </motion.div>

        {/* Bottom-Right Embedded 4-Button Dock nestled in concave notch */}
        <nav
          aria-label="Dock de navegación"
          className="mt-4 sm:mt-0 sm:absolute sm:bottom-0 sm:right-2 z-20 flex items-center justify-end gap-2.5"
        >
          {dockItems.map((item) => {
            const Icon = item.icon;
            return (
              <MagneticPill
                key={item.id}
                onClick={() => scrollTo(item.id)}
                aria-label={item.label}
                title={item.label}
                maxPullPx={3}
                className="w-12 h-12 sm:w-[54px] sm:h-[54px] rounded-2xl pill-glow-tactile flex flex-col items-center justify-center gap-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#00F2FF]"
              >
                <Icon className="w-4 h-4 text-[#B8C0CC] group-hover:text-[#00F2FF] transition-colors relative z-10" />
                <span className="text-[9px] font-mono text-[#8D97A5] group-hover:text-[#F2F5F8] relative z-10">
                  {item.label.split(' ')[0]}
                </span>
              </MagneticPill>
            );
          })}
        </nav>
      </div>
    </section>
  );
}
