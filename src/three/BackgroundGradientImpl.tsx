import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { ShaderGradient, ShaderGradientCanvas } from '@shadergradient/react';
import { useFrame, useThree } from '@react-three/fiber';
import type * as THREE from 'three';
import {
  DARK_PALETTES,
  easeInOutCubic,
  hexToRgb,
  lerpColorOklab,
  lerpNumber,
  type PalettePreset,
  type RgbColor,
} from './palettes';
import { webglBudget } from '../utils/webgl';

export interface BackgroundGradientImplProps {
  targetPalette: PalettePreset;
  paused: boolean;
  onReady: () => void;
  onContextLost: () => void;
}

interface UniformState {
  shaderUniforms: Record<string, { value: number }> | null;
  material: THREE.Material | null;
  c1: RgbColor;
  c2: RgbColor;
  c3: RgbColor;
  speed: number;
  strength: number;
  density: number;
}

const TRANSITION_SECONDS = 0.95; // 800-1200ms palette blend

const INITIAL_BASE = DARK_PALETTES.hero;

const ShaderUniformDriver: React.FC<{
  targetPalette: PalettePreset;
  paused: boolean;
  onReady: () => void;
  onContextLost: () => void;
}> = ({ targetPalette, paused, onReady, onContextLost }) => {
  const { scene, gl } = useThree((s) => ({ scene: s.scene, gl: s.gl }));

  const readyFiredRef = useRef(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const transitionRef = useRef({
    fromC1: hexToRgb(targetPalette.color1),
    fromC2: hexToRgb(targetPalette.color2),
    fromC3: hexToRgb(targetPalette.color3),
    fromSpeed: targetPalette.uSpeed,
    fromStrength: targetPalette.uStrength,
    fromDensity: targetPalette.uDensity,
    toC1: hexToRgb(targetPalette.color1),
    toC2: hexToRgb(targetPalette.color2),
    toC3: hexToRgb(targetPalette.color3),
    toSpeed: targetPalette.uSpeed,
    toStrength: targetPalette.uStrength,
    toDensity: targetPalette.uDensity,
    elapsed: TRANSITION_SECONDS,
  });

  const stateRef = useRef<UniformState>({
    shaderUniforms: null,
    material: null,
    c1: hexToRgb(targetPalette.color1),
    c2: hexToRgb(targetPalette.color2),
    c3: hexToRgb(targetPalette.color3),
    speed: targetPalette.uSpeed,
    strength: targetPalette.uStrength,
    density: targetPalette.uDensity,
  });

  const throttleRef = useRef(0);

  // Start smooth OKLab interpolation whenever targetPalette changes (without recreating MeshPhysicalMaterial)
  useEffect(() => {
    const tr = transitionRef.current;
    const st = stateRef.current;
    tr.fromC1 = { ...st.c1 };
    tr.fromC2 = { ...st.c2 };
    tr.fromC3 = { ...st.c3 };
    tr.fromSpeed = st.speed;
    tr.fromStrength = st.strength;
    tr.fromDensity = st.density;

    tr.toC1 = hexToRgb(targetPalette.color1);
    tr.toC2 = hexToRgb(targetPalette.color2);
    tr.toC3 = hexToRgb(targetPalette.color3);
    tr.toSpeed = targetPalette.uSpeed;
    tr.toStrength = targetPalette.uStrength;
    tr.toDensity = targetPalette.uDensity;
    tr.elapsed = 0;
  }, [targetPalette]);

  // Attach context loss handlers & acquire WebGL budget slot
  useEffect(() => {
    webglBudget.acquire('bg-shader');
    const canvas = gl.domElement;

    const handleLost = (ev: Event) => {
      ev.preventDefault();
      onContextLost();
    };
    canvas.addEventListener('webglcontextlost', handleLost, false);

    return () => {
      canvas.removeEventListener('webglcontextlost', handleLost, false);
      webglBudget.release('bg-shader');
      try {
        const ctx = gl.getContext();
        ctx.getExtension('WEBGL_lose_context')?.loseContext();
      } catch {
        // ignore if already lost
      }
    };
  }, [gl, onContextLost]);

  // Hook MeshPhysicalMaterial once before initial GLSL compile so we can mutate uC1..uC3 imperatively
  useLayoutEffect(() => {
    const mesh = scene.getObjectByName('shadergradient-mesh') as THREE.Mesh | undefined;
    if (!mesh || !mesh.material) return;
    const mat = mesh.material as THREE.Material;
    stateRef.current.material = mat;

    if (!mat.userData.__jfWrapped) {
      mat.userData.__jfWrapped = true;
      const origCompile = mat.onBeforeCompile;
      mat.onBeforeCompile = (shader, renderer) => {
        origCompile.call(mat, shader, renderer);
        stateRef.current.shaderUniforms = shader.uniforms;
      };
    }

    // Fallback check in case material was already compiled synchronously
    try {
      const matProps = gl.properties.get(mat) as { currentProgram?: { getUniforms?: () => unknown } } | undefined;
      if (matProps && 'uniforms' in matProps && (matProps as { uniforms?: Record<string, { value: number }> }).uniforms) {
        stateRef.current.shaderUniforms = (matProps as { uniforms: Record<string, { value: number }> }).uniforms;
      }
    } catch {
      // handled via onBeforeCompile hook above
    }
  }, [scene, gl]);

  useFrame((_, delta) => {
    if (!readyFiredRef.current) {
      readyFiredRef.current = true;
      onReady();
    }

    if (pausedRef.current || document.hidden) return;

    // Throttle uniform transitions cleanly to <= 30fps
    throttleRef.current += delta;
    if (throttleRef.current < 1 / 30) return;
    const dt = throttleRef.current;
    throttleRef.current = 0;

    const tr = transitionRef.current;
    const st = stateRef.current;

    if (tr.elapsed < TRANSITION_SECONDS) {
      tr.elapsed = Math.min(TRANSITION_SECONDS, tr.elapsed + dt);
      const k = easeInOutCubic(tr.elapsed / TRANSITION_SECONDS);

      st.c1 = lerpColorOklab(tr.fromC1, tr.toC1, k);
      st.c2 = lerpColorOklab(tr.fromC2, tr.toC2, k);
      st.c3 = lerpColorOklab(tr.fromC3, tr.toC3, k);
      st.speed = lerpNumber(tr.fromSpeed, tr.toSpeed, k);
      st.strength = lerpNumber(tr.fromStrength, tr.toStrength, k);
      st.density = lerpNumber(tr.fromDensity, tr.toDensity, k);

      const u = st.shaderUniforms;
      if (u) {
        if (u.uC1r) u.uC1r.value = st.c1.r;
        if (u.uC1g) u.uC1g.value = st.c1.g;
        if (u.uC1b) u.uC1b.value = st.c1.b;
        if (u.uC2r) u.uC2r.value = st.c2.r;
        if (u.uC2g) u.uC2g.value = st.c2.g;
        if (u.uC2b) u.uC2b.value = st.c2.b;
        if (u.uC3r) u.uC3r.value = st.c3.r;
        if (u.uC3g) u.uC3g.value = st.c3.g;
        if (u.uC3b) u.uC3b.value = st.c3.b;
      }

      if (st.material?.userData) {
        const ud = st.material.userData as Record<string, { value?: number } | undefined>;
        if (ud.uNoiseStrength) ud.uNoiseStrength.value = st.strength;
        if (ud.uNoiseDensity) ud.uNoiseDensity.value = st.density;
        if (ud.uSpeed) ud.uSpeed.value = st.speed;
      }
    }
  });

  return null;
};

const BackgroundGradientImpl: React.FC<BackgroundGradientImplProps> = ({
  targetPalette,
  paused,
  onReady,
  onContextLost,
}) => {
  return (
    <ShaderGradientCanvas
      pixelDensity={1}
      fov={45}
      pointerEvents="none"
      lazyLoad={false}
      powerPreference="low-power"
      className="w-full h-full"
    >
      <ShaderGradient
        control="props"
        type="waterPlane"
        animate={paused ? 'off' : 'on'}
        uSpeed={INITIAL_BASE.uSpeed}
        uStrength={INITIAL_BASE.uStrength}
        uDensity={INITIAL_BASE.uDensity}
        uAmplitude={0}
        uFrequency={0}
        grain="on"
        color1={INITIAL_BASE.color1}
        color2={INITIAL_BASE.color2}
        color3={INITIAL_BASE.color3}
        cAzimuthAngle={targetPalette.cAzimuthAngle}
        cPolarAngle={targetPalette.cPolarAngle}
        cDistance={targetPalette.cDistance}
        brightness={targetPalette.brightness}
        lightType="env"
        envPreset="city"
        reflection={targetPalette.reflection}
        enableTransition={true}
        smoothTime={0.6}
      />
      <ShaderUniformDriver
        targetPalette={targetPalette}
        paused={paused}
        onReady={onReady}
        onContextLost={onContextLost}
      />
    </ShaderGradientCanvas>
  );
};

export default BackgroundGradientImpl;
