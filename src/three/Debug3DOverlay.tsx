import React, { useEffect, useState } from 'react';
import { scrollState } from './scrollState';
import { worldState } from './CameraRig';

interface DebugSnapshot {
  p: string;
  station: string;
  groups: string;
  webglCount: number;
}

export const Debug3DOverlay: React.FC = () => {
  const isDevDebug =
    Boolean(import.meta.env?.DEV) &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('debug3d') === '1';

  const [snap, setSnap] = useState<DebugSnapshot>({
    p: '0.000',
    station: 'hero',
    groups: '',
    webglCount: 0,
  });

  useEffect(() => {
    if (!isDevDebug) return;

    const read = () => {
      const count = (window as unknown as { __jfWebglCount?: number }).__jfWebglCount ?? 0;
      const groups = Array.from(worldState.visibleGroups).sort().join(', ') || 'none';
      setSnap({
        p: scrollState.p.toFixed(3),
        station: worldState.station,
        groups,
        webglCount: count,
      });
    };

    read();
    const id = window.setInterval(read, 160);
    return () => window.clearInterval(id);
  }, [isDevDebug]);

  if (!isDevDebug) return null;

  return (
    <aside
      data-testid="debug3d-panel"
      aria-label="3D Debug Telemetry"
      style={{ zIndex: 'var(--z-toast)' }}
      className="fixed bottom-4 left-4 max-w-[min(100vw-2rem,24rem)] px-3.5 py-2.5 rounded-xl border border-[#17BEFF]/50 bg-[#020F4A]/92 text-[#F4F8FF] text-xs font-mono leading-relaxed shadow-xl pointer-events-none select-text"
    >
      <div>p: {snap.p}</div>
      <div>station: {snap.station}</div>
      <div>groups: {snap.groups}</div>
      <div>__jfWebglCount: {snap.webglCount}</div>
    </aside>
  );
};
