import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useMotionMode } from '../motion/MotionProvider';
import { LiquidLogo } from './LiquidLogo';

const SESSION_KEY = 'jobfinder_preloader_done';

export const Preloader: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const { isFull, isSafeMode } = useMotionMode();
  const [phase, setPhase] = useState<'draw' | 'liquid' | 'reveal' | 'done'>('draw');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';
    const seen = window.sessionStorage.getItem(SESSION_KEY) === '1';

    if (!isFull || isSafeMode || autostart || seen) {
      window.sessionStorage.setItem(SESSION_KEY, '1');
      setPhase('done');
      onComplete();
      return;
    }

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.sessionStorage.setItem(SESSION_KEY, '1');
      setPhase('done');
      onComplete();
    };

    const t1 = window.setTimeout(() => setPhase('liquid'), 700);
    const t2 = window.setTimeout(() => setPhase('reveal'), 1120);
    const t3 = window.setTimeout(finish, 1520);
    // Hard 3s emergency timeout so UI can never stay blocked
    const emergency = window.setTimeout(finish, 3000);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(emergency);
    };
  }, [isFull, isSafeMode, onComplete]);

  if (phase === 'done' || isSafeMode) return null;

  return (
    <div
      aria-hidden="true"
      data-testid="preloader"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#020F4A] transition-[clip-path,opacity] duration-400 ease-out"
      style={{
        clipPath: phase === 'reveal' ? 'circle(0% at 50% 50%)' : 'circle(140% at 50% 50%)',
        opacity: phase === 'reveal' ? 0 : 1,
      }}
    >
      <div className="relative w-36 h-36 flex items-center justify-center">
        {phase === 'draw' ? (
          <svg viewBox="0 0 180 180" className="w-36 h-36">
            {/* Magnifying glass stroke draw */}
            <motion.circle
              cx="80"
              cy="76"
              r="42"
              fill="none"
              stroke="#17BEFF"
              strokeWidth="10"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            />
            <motion.path
              d="M111 107 L144 140"
              fill="none"
              stroke="#6BE3FF"
              strokeWidth="12"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.28, delay: 0.2 }}
            />
            {/* Briefcase spring pop */}
            <motion.g
              initial={{ scale: 0.2, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 18, delay: 0.28 }}
              style={{ transformOrigin: '80px 78px' }}
            >
              <rect x="56" y="64" width="48" height="30" rx="7" fill="#FFFFFF" />
              <path d="M68 64 V58 C68 55 70 53 73 53 H87 C90 53 92 55 92 58 V64" stroke="#6BE3FF" strokeWidth="4" fill="none" />
            </motion.g>
            {/* Three sequential cyan sparkles */}
            <motion.circle
              cx="32"
              cy="44"
              r="3.5"
              fill="#6BE3FF"
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: [0, 1, 0.3], scale: [0, 1.2, 1] }}
              transition={{ duration: 0.35, delay: 0.38 }}
            />
            <motion.circle
              cx="132"
              cy="40"
              r="4"
              fill="#17BEFF"
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: [0, 1, 0.3], scale: [0, 1.2, 1] }}
              transition={{ duration: 0.35, delay: 0.48 }}
            />
            <motion.circle
              cx="128"
              cy="104"
              r="3"
              fill="#6BE3FF"
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: [0, 1, 0.3], scale: [0, 1.2, 1] }}
              transition={{ duration: 0.35, delay: 0.58 }}
            />
          </svg>
        ) : (
          <LiquidLogo size={144} interactive={false} spreadMode />
        )}
      </div>
      <p className="mt-4 text-sm font-semibold tracking-wide text-[#CBE6FF]">
        Job<span className="text-[#17BEFF]">Finder</span>
      </p>
    </div>
  );
};
