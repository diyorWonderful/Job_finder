import React from 'react';
import { motion } from 'motion/react';
import { useMotionMode } from '../motion/MotionProvider';

interface SplitWordsProps {
  text: string;
  className?: string;
  staggerMs?: number;
  durationMs?: number;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Splits display headline into word spans while keeping full accessible text
 * on the <h1> via aria-label and preserving natural word wrapping on narrow viewports.
 */
export const SplitWords: React.FC<SplitWordsProps> = ({
  text,
  className = '',
  staggerMs = 60,
  durationMs = 700,
}) => {
  const { isFull, isLite } = useMotionMode();
  const words = text.trim().split(/\s+/);

  if (!isFull && !isLite) {
    return (
      <h1 aria-label={text} className={className}>
        {words.map((word, idx) => (
          <React.Fragment key={`${word}-${idx}`}>
            <span aria-hidden="true" className="inline-block">
              {word}
            </span>
            {idx < words.length - 1 ? ' ' : null}
          </React.Fragment>
        ))}
      </h1>
    );
  }

  if (isLite) {
    return (
      <h1 aria-label={text} className={className}>
        <motion.span
          aria-hidden="true"
          className="inline"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
        >
          {words.map((word, idx) => (
            <React.Fragment key={`${word}-${idx}`}>
              <span className="inline-block">{word}</span>
              {idx < words.length - 1 ? ' ' : null}
            </React.Fragment>
          ))}
        </motion.span>
      </h1>
    );
  }

  return (
    <h1 aria-label={text} className={className}>
      {words.map((word, idx) => (
        <React.Fragment key={`${word}-${idx}`}>
          <motion.span
            aria-hidden="true"
            className="inline-block will-change-transform"
            initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{
              duration: durationMs / 1000,
              delay: (idx * staggerMs) / 1000,
              ease: EASE_OUT_EXPO,
            }}
          >
            {word}
          </motion.span>
          {idx < words.length - 1 ? ' ' : null}
        </React.Fragment>
      ))}
    </h1>
  );
};
