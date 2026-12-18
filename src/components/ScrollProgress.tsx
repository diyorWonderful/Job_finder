import React, { useEffect, useRef } from 'react';
import { useMotionMode } from '../motion/MotionProvider';

/**
 * Ambient pointer glow on `(hover: hover)` desktop devices in `full` mode.
 * Scroll progress hairline now lives inside the floating Header pill.
 */
export const ScrollProgress: React.FC = () => {
  const { isFull, isTouch } = useMotionMode();
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isFull || isTouch) return;
    const onPointerMove = (e: PointerEvent) => {
      if (e.ctrlKey || e.metaKey || e.pointerType === 'touch' || !glowRef.current) return;
      glowRef.current.style.transform = `translate3d(${e.clientX - 180}px, ${e.clientY - 180}px, 0)`;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [isFull, isTouch]);

  if (!isFull || isTouch) return null;

  return (
    <div
      ref={glowRef}
      aria-hidden="true"
      className="fixed top-0 left-0 w-[22.5rem] h-[22.5rem] rounded-full pointer-events-none z-0 opacity-30 dark:opacity-40"
      style={{
        background:
          'radial-gradient(circle, rgba(23,190,255,0.2) 0%, rgba(10,86,240,0.07) 45%, transparent 72%)',
        transform: 'translate3d(-999px, -999px, 0)',
      }}
    />
  );
};
