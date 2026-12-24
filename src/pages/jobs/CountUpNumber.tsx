import React, { useEffect, useState } from 'react';
import { useMotionMode } from '../../motion/MotionProvider';

export const CountUpNumber: React.FC<{ value: number }> = ({ value }) => {
  const { isReduced, isLite, isSafeMode } = useMotionMode();
  const [display, setDisplay] = useState<number>(isReduced || isLite || isSafeMode ? value : 0);

  useEffect(() => {
    if (isReduced || isLite || isSafeMode || value <= 0) {
      setDisplay(value);
      return;
    }

    const duration = 520;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - k, 3);
      setDisplay(Math.round(value * eased));
      if (k < 1) {
        raf = window.requestAnimationFrame(tick);
      }
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [value, isReduced, isLite, isSafeMode]);

  return <span className="tabular-nums">{display}</span>;
};

export default CountUpNumber;
