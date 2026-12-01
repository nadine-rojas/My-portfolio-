import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, X } from 'lucide-react';
import { NadineProject } from '../data/nadineData';
import { MagneticPill } from './MagneticPill';
import { ProjectCardVisual } from './ProjectCardVisual';

interface ProjectModalProps {
  project: NadineProject | null;
  onClose: () => void;
}

export function ProjectModal({ project, onClose }: ProjectModalProps) {
  const glassRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = glassRef.current;
    if (!el) return;
    const cx = e.clientX;
    const cy = e.clientY;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      el.style.setProperty('--lx', `${(cx - rect.left).toFixed(1)}px`);
      el.style.setProperty('--ly', `${(cy - rect.top).toFixed(1)}px`);
    });
  };

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          initial={{ opacity: 0, backdropFilter: 'blur(0px)' }}
          animate={{ opacity: 1, backdropFilter: 'blur(16px)' }}
          exit={{ opacity: 0, backdropFilter: 'blur(0px)' }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="nadine-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#07090C]/76"
          onClick={onClose}
        >
          <motion.div
            layoutId={`project-portal-${project.id}`}
            ref={glassRef}
            onPointerMove={handlePointerMove}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[28px] surface-cyan-glass p-6 sm:p-8 text-[#F2F5F8] relative"
          >
            {/* Refractive beveled Liquid Glass edge */}
            <div aria-hidden="true" className="liquid-glass-rim" />

            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#96FFFF]/25 relative z-10">
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full led-cyan" aria-hidden="true" />
                <span className="font-mono text-[11px] tracking-[0.16em] text-[#D8FCFF]">
                  PORTAL {project.index} · {project.year}
                </span>
              </div>
              <MagneticPill
                onClick={onClose}
                aria-label="Cerrar detalle del proyecto"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full pill-glow-tactile text-[#E8FCFF] hover:text-[#00F2FF] text-xs font-medium cursor-pointer"
              >
                <span className="relative z-10">Cerrar</span>
                <X className="w-3.5 h-3.5 relative z-10" />
              </MagneticPill>
            </div>

            <div className="mt-5 h-52 sm:h-64 rounded-2xl overflow-hidden border border-[#96FFFF]/35 relative z-10">
              <ProjectCardVisual
                visualType={project.visualType}
                accentColor={project.accentColor}
              />
            </div>

            <div className="mt-6 space-y-4 relative z-10">
              <div>
                <div className="font-mono text-[11px] text-[#B8F8FF] uppercase tracking-wider">
                  {project.category}
                </div>
                <h3
                  id="nadine-modal-title"
                  className="mt-1 text-2xl sm:text-3xl font-bold text-[#F2F5F8]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {project.title}
                </h3>
              </div>

              <p className="text-sm text-[#ECFDFF] leading-relaxed">
                {project.longDescription}
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                {project.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-xl bg-[#071820]/60 border border-[#96FFFF]/35 text-xs text-[#E8FCFF]"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="pt-4 border-t border-[#96FFFF]/25 flex flex-wrap items-center gap-3">
                <MagneticPill
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full pill-glow-primary text-[#E8FFFF] text-xs font-semibold"
                >
                  <span className="relative z-10">Explorar en Linktree</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#00F2FF] relative z-10" />
                </MagneticPill>
                <MagneticPill
                  href={project.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full pill-glow-tactile text-[#E8FCFF] text-xs font-semibold"
                >
                  <span className="relative z-10">Ver GitHub</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#00F2FF] relative z-10" />
                </MagneticPill>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
