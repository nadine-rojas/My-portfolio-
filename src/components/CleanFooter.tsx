import { useState } from 'react';
import { ArrowUpRight, Check, Copy, Github, Link2 } from 'lucide-react';
import { NADINE_PROFILE } from '../data/nadineData';
import { FooterAlienLoop } from './FooterAlienLoop';
import { MagneticPill } from './MagneticPill';
import { NotchedCard } from './NotchedCard';

export function CleanFooter() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(NADINE_PROFILE.email);
    } catch {
      const temp = document.createElement('textarea');
      temp.value = NADINE_PROFILE.email;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2600);
  };

  return (
    <footer
      id="contacto"
      aria-label="Contacto y escena 3D de pie de página"
      className="pt-4 pb-8 space-y-6"
    >
      {/* Panoramic Modular Notched Plate housing the autonomous 3D Alien Abduction Loop */}
      <NotchedCard
        notchConfig={{ outerRadius: 32, inset: 10 }}
        innerClassName="p-3 sm:p-4"
      >
        <FooterAlienLoop />
      </NotchedCard>

      {/* Clean Bottom Strip */}
      <div className="rounded-[28px] surface-titanium border border-white/15 px-6 sm:px-9 py-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="space-y-1">
          <div className="font-mono text-xs tracking-[0.14em] text-[#E6EDF5]">
            NADINE ROJAS · NIXAI &amp; ARX STUDIO · {NADINE_PROFILE.year}
          </div>
          <p className="text-xs text-[#8D97A5]">
            Disponible para productos web interactivos, experiencias 3D y dirección técnica.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <MagneticPill
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full pill-glow-tactile text-xs font-mono text-[#F2F5F8] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#00F2FF]"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#00F2FF] relative z-10" />
                <span className="text-[#00F2FF] relative z-10">
                  COPIED // READY
                </span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#00F2FF] relative z-10" />
                <span className="relative z-10">{NADINE_PROFILE.email}</span>
              </>
            )}
          </MagneticPill>

          <MagneticPill
            href={NADINE_PROFILE.github}
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub de Nadine Rojas"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full pill-glow-tactile text-xs font-medium text-[#E6EDF5] hover:text-[#00F2FF] whitespace-nowrap shrink-0"
          >
            <Github className="w-3.5 h-3.5 relative z-10" />
            <span className="relative z-10">GitHub</span>
          </MagneticPill>

          <MagneticPill
            href={NADINE_PROFILE.linktree}
            target="_blank"
            rel="noreferrer"
            aria-label="Linktree de Nadine Rojas"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full pill-glow-tactile text-xs font-medium text-[#E6EDF5] hover:text-[#00F2FF] whitespace-nowrap shrink-0"
          >
            <Link2 className="w-3.5 h-3.5 relative z-10" />
            <span className="relative z-10">Linktree</span>
            <ArrowUpRight className="w-3 h-3 relative z-10" />
          </MagneticPill>
        </div>
      </div>
    </footer>
  );
}
