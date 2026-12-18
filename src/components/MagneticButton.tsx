import React, { useRef, useState } from 'react';
import { useMotionMode } from '../motion/MotionProvider';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  href?: string;
  target?: string;
  rel?: string;
  strength?: number;
  className?: string;
  children: React.ReactNode;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  href,
  target,
  rel,
  strength = 0.24,
  className = '',
  children,
  ...rest
}) => {
  const { isFull, isTouch } = useMotionMode();
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const ref = useRef<HTMLElement>(null);

  const handleMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.ctrlKey || e.metaKey || !isFull || isTouch || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    setOffset({
      x: Math.max(-8, Math.min(8, dx)),
      y: Math.max(-8, Math.min(8, dy)),
    });
  };

  const reset = () => setOffset({ x: 0, y: 0 });

  const style: React.CSSProperties =
    isFull && !isTouch
      ? {
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
          transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
        }
      : {};

  const baseDisplay = /^(?:hidden|block|flex|inline-flex|grid)\b|\s(?:hidden|block|flex|inline-flex|grid)\b/.test(className)
    ? ''
    : 'inline-flex ';

  if (href) {
    return (
      <a
        ref={ref as React.RefObject<HTMLAnchorElement>}
        href={href}
        target={target}
        rel={rel}
        onPointerMove={handleMove}
        onPointerLeave={reset}
        style={style}
        className={`${baseDisplay}items-center justify-center min-h-[44px] whitespace-nowrap shrink-0 ${className}`}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      ref={ref as React.RefObject<HTMLButtonElement>}
      onPointerMove={handleMove}
      onPointerLeave={reset}
      style={style}
      className={`${baseDisplay}items-center justify-center min-h-[44px] whitespace-nowrap shrink-0 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};
