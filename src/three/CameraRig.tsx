import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { scrollState } from './scrollState';
import { measureStops, sample, type Stop } from './stops';
import { subscribeViewportWatch } from '../utils/viewportWatch';

export const worldState = {
  mood: 1,
  lastPointerAt: 0,
  station: 'hero',
  cameraZ: 6,
  pathProgress: 0,
  visibleGroups: new Set<string>(),
};

export function setGroupVisibleState(name: string, visible: boolean): void {
  if (visible) {
    worldState.visibleGroups.add(name);
  } else {
    worldState.visibleGroups.delete(name);
  }
}

function resolveNearestStation(p: number, stops: Stop[]): string {
  if (!stops.length) return 'hero';
  let best = stops[0];
  let bestDiff = Math.abs(p - best.p);
  for (let i = 1; i < stops.length; i++) {
    const diff = Math.abs(p - stops[i].p);
    if (diff < bestDiff) {
      best = stops[i];
      bestDiff = diff;
    }
  }
  return best.id;
}

interface CameraRigProps {
  parallax: boolean;
  onQuietStateChange?: (isQuietStationary: boolean) => void;
}

export default function CameraRig({ parallax, onQuietStateChange }: CameraRigProps) {
  const { camera, pointer } = useThree();
  const stopsRef = useRef<Stop[]>([]);
  const snappedRef = useRef(false);
  const quietActiveRef = useRef(false);
  const prevPointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const remeasure = () => {
      stopsRef.current = measureStops();
      if (!snappedRef.current && stopsRef.current.length > 0) {
        const p = scrollState.p;
        const initZ = sample(p, stopsRef.current, 'z');
        const initMood = sample(p, stopsRef.current, 'mood');
        camera.position.set(0, 0, initZ);
        camera.lookAt(0, 0, initZ - 8);
        worldState.mood = initMood;
        worldState.cameraZ = initZ;
        worldState.station = resolveNearestStation(p, stopsRef.current);
        snappedRef.current = true;
      }
    };

    remeasure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(remeasure) : null;
    ro?.observe(document.body);
    const langObs =
      typeof MutationObserver !== 'undefined' ? new MutationObserver(remeasure) : null;
    langObs?.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
      document.fonts.ready.then(remeasure).catch(() => {});
    }
    window.addEventListener('resize', remeasure, { passive: true });
    const unsubViewport = subscribeViewportWatch(remeasure);

    return () => {
      ro?.disconnect();
      langObs?.disconnect();
      window.removeEventListener('resize', remeasure);
      unsubViewport();
    };
  }, [camera]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const p = scrollState.p;
    const stops = stopsRef.current;

    const targetZ = sample(p, stops, 'z');
    const targetMood = sample(p, stops, 'mood');

    // First-frame snap safeguard if DOM stops loaded after initial effect
    if (!snappedRef.current && stops.length > 0) {
      camera.position.set(0, 0, targetZ);
      camera.lookAt(0, 0, targetZ - 8);
      worldState.mood = targetMood;
      worldState.cameraZ = targetZ;
      snappedRef.current = true;
    }

    worldState.mood = THREE.MathUtils.damp(worldState.mood, targetMood, 3.2, dt);
    worldState.station = resolveNearestStation(p, stops);
    worldState.pathProgress = THREE.MathUtils.damp(
      worldState.pathProgress,
      THREE.MathUtils.clamp(p, 0, 1),
      6,
      dt
    );
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 4.5, dt);
    worldState.cameraZ = camera.position.z;
    camera.position.x = THREE.MathUtils.damp(
      camera.position.x,
      parallax ? pointer.x * 0.6 : 0,
      3.2,
      dt
    );
    camera.position.y = THREE.MathUtils.damp(
      camera.position.y,
      parallax ? pointer.y * 0.35 : 0,
      3.2,
      dt
    );
    camera.lookAt(0, 0, camera.position.z - 8);

    // Track pointer activity for quiet low-power throttling
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (
      Math.abs(pointer.x - prevPointerRef.current.x) > 0.002 ||
      Math.abs(pointer.y - prevPointerRef.current.y) > 0.002
    ) {
      prevPointerRef.current.x = pointer.x;
      prevPointerRef.current.y = pointer.y;
      worldState.lastPointerAt = now;
    }

    if (onQuietStateChange) {
      const zSettled = Math.abs(camera.position.z - targetZ) < 0.03;
      const scrollIdle = now - scrollState.lastChangedAt > 450;
      const pointerIdle = now - worldState.lastPointerAt > 450;
      const isQuietNow =
        worldState.mood < 0.25 && targetMood < 0.25 && zSettled && scrollIdle && pointerIdle;

      if (isQuietNow !== quietActiveRef.current) {
        quietActiveRef.current = isQuietNow;
        onQuietStateChange(isQuietNow);
      }
    }
  });

  return null;
}
