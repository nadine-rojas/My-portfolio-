import { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode, useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { computeMagneticOffset } from '../utils/portfolioLogic';

type BaseProps = {
  children: ReactNode;
  className?: string;
  maxPullPx?: number;
};

type MagneticButtonProps = BaseProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

type MagneticAnchorProps = BaseProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
  };

export function MagneticPill(props: MagneticButtonProps | MagneticAnchorProps) {
  const { children, className = '', maxPullPx = 3.5 } = props;
  const elRef = useRef<HTMLElement>(null);
  const rafRef = useRef<number>(0);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = elRef.current;
    if (!el) return;
    const clientX = e.clientX;
    const clientY = e.clientY;

    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const localX = clientX - rect.left;
      const localY = clientY - rect.top;
      el.style.setProperty('--bx', `${localX.toFixed(1)}px`);
      el.style.setProperty('--by', `${localY.toFixed(1)}px`);

      if (!prefersReduced) {
        const relX = (localX / rect.width - 0.5) * 2;
        const relY = (localY / rect.height - 0.5) * 2;
        const { x, y } = computeMagneticOffset(relX, relY, maxPullPx);
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }
    });
  };

  const handlePointerLeave = () => {
    cancelAnimationFrame(rafRef.current);
    const el = elRef.current;
    if (el) {
      el.style.transform = 'translate3d(0px, 0px, 0)';
    }
  };

  const sharedClass = `group transition-transform duration-150 ease-out will-change-transform ${className}`;

  if ('href' in props && props.href !== undefined) {
    const { children: _c, className: _cl, maxPullPx: _m, ...anchorRest } = props;
    return (
      <a
        ref={elRef as React.RefObject<HTMLAnchorElement>}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={sharedClass}
        {...anchorRest}
      >
        <span aria-hidden="true" className="pill-spotlight-ring" />
        {children}
      </a>
    );
  }

  const { children: _c, className: _cl, maxPullPx: _m, type = 'button', ...btnRest } =
    props as MagneticButtonProps;
  return (
    <button
      ref={elRef as React.RefObject<HTMLButtonElement>}
      type={type}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={sharedClass}
      {...btnRest}
    >
      <span aria-hidden="true" className="pill-spotlight-ring" />
      {children}
    </button>
  );
}
