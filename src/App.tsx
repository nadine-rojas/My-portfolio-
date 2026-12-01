import { useEffect, useState } from 'react';
import { LayoutGroup, MotionConfig, useScroll, useSpring } from 'framer-motion';
import { AboutBlock } from './components/AboutBlock';
import { AuroraMeshBackground } from './components/AuroraMeshBackground';
import { CleanFooter } from './components/CleanFooter';
import { KeycapSphereHero } from './components/KeycapSphereHero';
import { LiquidGlassDefs } from './components/LiquidGlassDefs';
import { Preloader } from './components/Preloader';
import { ProjectModal } from './components/ProjectModal';
import { ProjectsWarpCarousel } from './components/ProjectsWarpCarousel';
import { StackBlock } from './components/StackBlock';
import { NadineProject } from './data/nadineData';

export default function App() {
  const [selectedProject, setSelectedProject] = useState<NadineProject | null>(
    null,
  );

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 320,
    damping: 34,
    mass: 0.35,
    restDelta: 0.001,
  });

  useEffect(() => {
    if (!selectedProject) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProject(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedProject]);

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup>
        <div className="min-h-screen bg-[#07090C] text-[#F2F5F8] relative">
          {/* Global SVG Liquid Glass optical refraction filter */}
          <LiquidGlassDefs />

          {/* Minimalist 3D Dot Sphere Preloader (0% -> 100%) */}
          <Preloader />

          {/* Part 1: Scroll-driven 3D Keycap Sphere Hero (340vh sticky stage) */}
          <KeycapSphereHero />

          {/* Part 2 & 3: Modular Liquid Glass Portfolio Body + Warp Cards WebGL 2 + Panoramic 3D Footer */}
          <div className="relative bg-[#07090C]">
            {/* Subtle Volumetric Aurora Mesh (low opacity 0.18) */}
            <AuroraMeshBackground smoothProgress={smoothProgress} />

            <main className="relative z-10 py-20 space-y-20">
              <div className="max-w-5xl mx-auto px-6 space-y-20">
                <AboutBlock onSelectProject={setSelectedProject} />
                <StackBlock />
              </div>

              <ProjectsWarpCarousel onSelectProject={setSelectedProject} />

              <div className="max-w-5xl mx-auto px-6">
                <CleanFooter />
              </div>
            </main>
          </div>

          {/* Frosted Liquid Glass Refractive Portal Modal */}
          <ProjectModal
            project={selectedProject}
            onClose={() => setSelectedProject(null)}
          />
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
}
