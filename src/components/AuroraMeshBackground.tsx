import { useEffect, useRef } from 'react';
import { MotionValue, useReducedMotion } from 'framer-motion';
import { computeAuroraShift } from '../utils/portfolioLogic';

interface AuroraMeshBackgroundProps {
  smoothProgress: MotionValue<number>;
}

export function AuroraMeshBackground({ smoothProgress }: AuroraMeshBackgroundProps) {
  const cyanRef = useRef<HTMLDivElement>(null);
  const abyssalRef = useRef<HTMLDivElement>(null);
  const violetRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const apply = (val: number) => {
      if (prefersReduced) return;
      const { cyanY, abyssalX, violetY } = computeAuroraShift(val);
      if (cyanRef.current) {
        cyanRef.current.style.transform = `translate3d(0, ${cyanY}vh, 0)`;
      }
      if (abyssalRef.current) {
        abyssalRef.current.style.transform = `translate3d(${abyssalX}vw, 0, 0)`;
      }
      if (violetRef.current) {
        violetRef.current.style.transform = `translate3d(0, ${violetY}vh, 0)`;
      }
    };

    apply(smoothProgress.get());
    return smoothProgress.on('change', apply);
  }, [smoothProgress, prefersReduced]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
    >
      {/* Glacial Cyan volumetric aurora */}
      <div
        ref={cyanRef}
        className="absolute -top-32 left-[-8%] w-[62vw] h-[54vh] rounded-full opacity-[0.20]"
        style={{
          background:
            'radial-gradient(circle at 45% 45%, rgba(0, 224, 240, 0.36) 0%, rgba(0, 145, 175, 0.14) 45%, transparent 74%)',
          filter: 'blur(68px)',
          willChange: 'transform',
        }}
      />

      {/* Abyssal Deep Blue mesh */}
      <div
        ref={abyssalRef}
        className="absolute top-[28%] right-[-10%] w-[58vw] h-[56vh] rounded-full opacity-[0.24]"
        style={{
          background:
            'radial-gradient(circle at 55% 50%, rgba(14, 92, 168, 0.42) 0%, rgba(10, 38, 72, 0.18) 52%, transparent 76%)',
          filter: 'blur(76px)',
          willChange: 'transform',
        }}
      />

      {/* Whisper of dark violet in lower depth plane */}
      <div
        ref={violetRef}
        className="absolute bottom-[-14%] left-[22%] w-[54vw] h-[46vh] rounded-full opacity-[0.18]"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(92, 54, 168, 0.34) 0%, rgba(36, 20, 74, 0.14) 50%, transparent 76%)',
          filter: 'blur(78px)',
          willChange: 'transform',
        }}
      />
    </div>
  );
}
