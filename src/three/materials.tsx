import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { worldState } from './CameraRig';

export interface SharedSceneMaterials {
  cheapGlass: THREE.MeshPhysicalMaterial;
  cardGlass: THREE.MeshPhysicalMaterial;
  shieldGlass: THREE.MeshPhysicalMaterial;
  glowRim: THREE.MeshStandardMaterial;
  primaryBlueMetal: THREE.MeshStandardMaterial;
  deepNavyMetal: THREE.MeshStandardMaterial;
  brightCase: THREE.MeshStandardMaterial;
  radarSweep: THREE.MeshBasicMaterial;
  tubeCore: THREE.MeshStandardMaterial;
}

export function createRoundedCardGeometry(width = 1.15, height = 0.72, radius = 0.1): THREE.ExtrudeGeometry {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw * 0.45, hh * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.025,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.center();
  return geo;
}

export function createShieldGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.35);
  shape.quadraticCurveTo(0.82, 1.18, 1.05, 0.92);
  shape.lineTo(1.05, 0.12);
  shape.bezierCurveTo(1.05, -0.62, 0.56, -1.16, 0, -1.42);
  shape.bezierCurveTo(-0.56, -1.16, -1.05, -0.62, -1.05, 0.12);
  shape.lineTo(-1.05, 0.92);
  shape.quadraticCurveTo(-0.82, 1.18, 0, 1.35);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.035,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.center();
  return geo;
}

export function useSharedSceneMaterials(): SharedSceneMaterials {
  const mats = useMemo<SharedSceneMaterials>(() => {
    const cheapGlass = new THREE.MeshPhysicalMaterial({
      color: '#6BE3FF',
      transparent: true,
      opacity: 0.25,
      roughness: 0.1,
      metalness: 0.06,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.25,
      side: THREE.DoubleSide,
    });

    const cardGlass = new THREE.MeshPhysicalMaterial({
      color: '#17BEFF',
      transparent: true,
      opacity: 0.24,
      roughness: 0.1,
      metalness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.2,
    });

    const shieldGlass = new THREE.MeshPhysicalMaterial({
      color: '#17BEFF',
      transparent: true,
      opacity: 0.26,
      roughness: 0.12,
      metalness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.15,
    });

    const glowRim = new THREE.MeshStandardMaterial({
      color: '#6BE3FF',
      emissive: '#17BEFF',
      emissiveIntensity: 0.72,
      roughness: 0.2,
      metalness: 0.65,
      transparent: true,
      opacity: 0.88,
    });

    const primaryBlueMetal = new THREE.MeshStandardMaterial({
      color: '#0A63FF',
      metalness: 0.82,
      roughness: 0.22,
    });

    const deepNavyMetal = new THREE.MeshStandardMaterial({
      color: '#021A6E',
      metalness: 0.56,
      roughness: 0.34,
    });

    const brightCase = new THREE.MeshStandardMaterial({
      color: '#F4F8FF',
      metalness: 0.18,
      roughness: 0.3,
    });

    const radarSweep = new THREE.MeshBasicMaterial({
      color: '#17BEFF',
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const tubeCore = new THREE.MeshStandardMaterial({
      color: '#6BE3FF',
      emissive: '#0A63FF',
      emissiveIntensity: 0.85,
      roughness: 0.25,
      metalness: 0.35,
      transparent: true,
      opacity: 0.75,
    });

    return {
      cheapGlass,
      cardGlass,
      shieldGlass,
      glowRim,
      primaryBlueMetal,
      deepNavyMetal,
      brightCase,
      radarSweep,
      tubeCore,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  return mats;
}

export function useDataTheme(): 'dark' | 'light' {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof document === 'undefined') return 'dark';
    return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    const root = document.documentElement;
    const read = () => {
      setTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
    };
    read();
    const obs = new MutationObserver(read);
    obs.observe(root, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    return () => obs.disconnect();
  }, []);

  return theme;
}

const FOG_DARK = new THREE.Color('#020F4A');
const FOG_LIGHT = new THREE.Color('#DCEBFF');
const GLASS_DARK = new THREE.Color('#6BE3FF');
const GLASS_LIGHT = new THREE.Color('#0A63FF');
const CARD_DARK = new THREE.Color('#17BEFF');
const CARD_LIGHT = new THREE.Color('#0238B4');

export const ThemeFogAndMaterialSync: React.FC<{
  materials: SharedSceneMaterials;
  enableFog: boolean;
}> = ({ materials, enableFog }) => {
  const { scene } = useThree();
  const theme = useDataTheme();
  const targetRef = useRef({
    isLight: theme === 'light',
  });
  targetRef.current.isLight = theme === 'light';

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const isLight = targetRef.current.isLight;
    // 400ms smooth transition
    const lambda = 9;

    const glassTarget = isLight ? GLASS_LIGHT : GLASS_DARK;
    const cardTarget = isLight ? CARD_LIGHT : CARD_DARK;

    materials.cheapGlass.color.lerp(glassTarget, 1 - Math.exp(-lambda * dt));
    materials.cardGlass.color.lerp(cardTarget, 1 - Math.exp(-lambda * dt));
    materials.cardGlass.opacity = THREE.MathUtils.damp(
      materials.cardGlass.opacity,
      isLight ? 0.18 : 0.24,
      lambda,
      dt
    );
    materials.glowRim.emissiveIntensity = THREE.MathUtils.damp(
      materials.glowRim.emissiveIntensity,
      (isLight ? 0.48 : 0.78) * (0.55 + worldState.mood * 0.45),
      lambda,
      dt
    );

    if (enableFog && scene.fog instanceof THREE.Fog) {
      const fogTarget = isLight ? FOG_LIGHT : FOG_DARK;
      scene.fog.color.lerp(fogTarget, 1 - Math.exp(-lambda * dt));
      const moodFactor = THREE.MathUtils.clamp(worldState.mood, 0.15, 1);
      // Mood modulates fog reach so active hero/stations pop cleanly while distant stations fade into fog
      const targetNear = THREE.MathUtils.lerp(9, 6, moodFactor);
      const targetFar = THREE.MathUtils.lerp(30, 22, moodFactor);
      scene.fog.near = THREE.MathUtils.damp(scene.fog.near, targetNear, 4, dt);
      scene.fog.far = THREE.MathUtils.damp(scene.fog.far, targetFar, 4, dt);
    }
  });

  return enableFog ? <fog attach="fog" args={[theme === 'light' ? '#DCEBFF' : '#020F4A', 6, 22]} /> : null;
};
