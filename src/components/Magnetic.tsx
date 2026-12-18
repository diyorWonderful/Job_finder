import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { useMotionMode } from '../motion/MotionProvider';

interface MagneticProps {
  children: React.ReactNode;
  maxOffset?: number;
  className?: string;
}

/**
 * Magnetic cursor attraction wrapper (up to 8px, spring physics).
 * Active strictly in `full` mode on `(hover: hover)` desktop pointers;
 * disabled on touch devices, `lite`, and `reduced` modes.
 */
export const Magnetic: React.FC<MagneticProps> = ({
  children,
  maxOffset = 8,
  className = '',
}) => {
  const { isFull, isTouch } = useMotionMode();
  const ref = useRef<HTMLDivElement>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 280, damping: 20, mass: 0.45 });
  const y = useSpring(rawY, { stiffness: 280, damping: 20, mass: 0.45 });

  const canMagnet =
    isFull &&
    !isTouch &&
    typeof window !== 'undefined' &&
    window.matchMedia('(hover: hover)').matches;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || !canMagnet || !ref.current || e.pointerType === 'touch') return;
    const rect = ref.current.getBoundingClientRect();
    const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2 || 1);
    const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2 || 1);
    rawX.set(Math.max(-maxOffset, Math.min(maxOffset, relX * maxOffset)));
    rawY.set(Math.max(-maxOffset, Math.min(maxOffset, relY * maxOffset)));
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  if (!canMagnet) {
    return <div className={`inline-block ${className}`}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      style={{ x, y }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`inline-block will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
};
