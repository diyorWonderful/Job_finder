import React from 'react';
import { useTheme } from '../utils/theme';

/**
 * Pure CSS ambient page backdrop for Iteration 2 (no WebGL shaders).
 */
export const ShaderBackdrop: React.FC<{ active?: boolean }> = () => {
  const { theme } = useTheme();

  const bg =
    theme === 'dark'
      ? 'radial-gradient(1200px circle at 76% 18%, rgba(23,190,255,0.22), transparent 55%), radial-gradient(900px circle at 18% 72%, rgba(10,86,240,0.28), transparent 60%), linear-gradient(160deg, #020F4A 0%, #021A6E 55%, #0238B4 100%)'
      : 'radial-gradient(1100px circle at 78% 18%, rgba(23,190,255,0.2), transparent 55%), radial-gradient(900px circle at 20% 78%, rgba(10,99,255,0.12), transparent 60%), linear-gradient(160deg, #F2F6FF 0%, #E4EEFF 52%, #DCE9FF 100%)';

  return (
    <div
      aria-hidden="true"
      data-testid="shader-backdrop-css"
      className="fixed inset-0 -z-10 pointer-events-none transition-colors duration-300"
      style={{ background: bg }}
    />
  );
};
