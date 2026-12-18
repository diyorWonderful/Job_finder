import React, { Component, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { PerformanceMonitor, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import CameraRig from './CameraRig';
import World from './World';
import { startScrollState } from './scrollState';
import { ThemeFogAndMaterialSync, useSharedSceneMaterials } from './materials';
import { detectQualityTier, downgradeTier, type QualityTier } from './quality';
import { useMotionMode } from '../motion/MotionProvider';
import { subscribeViewportWatch } from '../utils/viewportWatch';
import { webglBudget } from '../utils/webgl';

interface Scene3DBackgroundProps {
  active: boolean;
  onActiveChange?: (mounted: boolean) => void;
  onReadyChange?: (ready: boolean) => void;
}

class Scene3DErrorBoundary extends Component<
  { children: React.ReactNode; onError: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

// VERIFY: Procedural Lightformer IBL built via THREE.PMREMGenerator to avoid drei@9.122 EnvironmentPortal WebGLCubeRenderTarget.dispose() crash with three@0.186
const LightformerEnv: React.FC = () => {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();

    // Cyan horizontal rect overhead
    const rectTopGeo = new THREE.PlaneGeometry(10, 2);
    const rectTopMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#6BE3FF').multiplyScalar(4), side: THREE.DoubleSide });
    const rectTop = new THREE.Mesh(rectTopGeo, rectTopMat);
    rectTop.position.set(0, 5, -5);
    rectTop.lookAt(0, 0, 0);
    envScene.add(rectTop);

    // Brand blue ring on the left
    const ringLeftGeo = new THREE.RingGeometry(1.4, 2.0, 32);
    const ringLeftMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#0A63FF').multiplyScalar(3), side: THREE.DoubleSide });
    const ringLeft = new THREE.Mesh(ringLeftGeo, ringLeftMat);
    ringLeft.position.set(-6, 0, 2);
    ringLeft.lookAt(0, 0, 0);
    envScene.add(ringLeft);

    // Crisp white vertical highlight strip on the right
    const rectRightGeo = new THREE.PlaneGeometry(3, 6);
    const rectRightMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFFFFF').multiplyScalar(2), side: THREE.DoubleSide });
    const rectRight = new THREE.Mesh(rectRightGeo, rectRightMat);
    rectRight.position.set(6, 2, 3);
    rectRight.lookAt(0, 0, 0);
    envScene.add(rectRight);

    const rt = pmrem.fromScene(envScene, 0.04);
    scene.environment = rt.texture;

    return () => {
      if (scene.environment === rt.texture) {
        scene.environment = null;
      }
      rt.dispose();
      pmrem.dispose();
      rectTopGeo.dispose();
      rectTopMat.dispose();
      ringLeftGeo.dispose();
      ringLeftMat.dispose();
      rectRightGeo.dispose();
      rectRightMat.dispose();
    };
  }, [gl, scene]);

  return null;
};

const SceneContent: React.FC<{
  tier: QualityTier;
  isSoftwareGl: boolean;
  parallax: boolean;
  onQuietStateChange: (quiet: boolean) => void;
  onInvalidateRegister: (fn: (() => void) | null) => void;
  onFirstFrame: () => void;
}> = ({
  tier,
  isSoftwareGl,
  parallax,
  onQuietStateChange,
  onInvalidateRegister,
  onFirstFrame,
}) => {
  const materials = useSharedSceneMaterials();
  const { invalidate } = useThree();
  const firstFrameRef = useRef(false);

  useEffect(() => {
    onInvalidateRegister(invalidate);
    if (!firstFrameRef.current) {
      firstFrameRef.current = true;
      onFirstFrame();
    }
    return () => {
      onInvalidateRegister(null);
    };
  }, [invalidate, onInvalidateRegister, onFirstFrame]);

  const sparkleCount = tier === 'high' ? 260 : tier === 'mid' ? 140 : 60;

  return (
    <>
      <ThemeFogAndMaterialSync materials={materials} enableFog={tier !== 'low'} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[4, 6, 5]} intensity={1.35} color="#FFFFFF" />

      <Suspense fallback={null}>
        <LightformerEnv />
        <World tier={tier} isSoftwareGl={isSoftwareGl} materials={materials} />

        <Sparkles
          count={sparkleCount}
          size={4}
          scale={[30, 16, 60]}
          position={[0, 0, -15]}
          speed={0.25}
          opacity={0.9}
          color="#6BE3FF"
          noise={0.5}
        />
      </Suspense>

      <CameraRig parallax={parallax} onQuietStateChange={onQuietStateChange} />
    </>
  );
};

export const Scene3DBackground: React.FC<Scene3DBackgroundProps> = ({
  active,
  onActiveChange,
  onReadyChange,
}) => {
  const { isFull, isSafeMode, hasWebGL, isSoftwareGl, isTouch, triggerAutoLiteFallback } =
    useMotionMode();

  const [tier, setTier] = useState<QualityTier>(() => detectQualityTier());
  const [tabVisible, setTabVisible] = useState<boolean>(() =>
    typeof document !== 'undefined' ? !document.hidden : true
  );
  const [quietStationary, setQuietStationary] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [hoverCapable, setHoverCapable] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(hover: hover)').matches
      : true
  );

  const invalidateRef = useRef<(() => void) | null>(null);
  const cleanupCanvasRef = useRef<(() => void) | null>(null);

  const canMount = active && isFull && !isSafeMode && hasWebGL && !failed && !timedOut;

  // Keep viewport/device tier updated without re-mounting unnecessarily
  useEffect(() => {
    const syncTier = () => {
      const detected = detectQualityTier();
      setTier((prev) => (detected === 'low' ? 'low' : prev === 'low' ? detected : prev));
      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        setHoverCapable(window.matchMedia('(hover: hover)').matches);
      }
    };
    const unsub = subscribeViewportWatch(syncTier);
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      unsub();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  // Publish quality tier attribute independently so dynamic downgrades never unmount Canvas
  useEffect(() => {
    if (!canMount) {
      document.documentElement.removeAttribute('data-3d-tier');
      return;
    }
    document.documentElement.setAttribute('data-3d-tier', tier);
  }, [canMount, tier]);

  // Expose mount lifecycle & inform AppShell so FooterLogoCanvas enforces <= 2 contexts
  useEffect(() => {
    if (!canMount) {
      setSceneReady(false);
      onReadyChange?.(false);
      onActiveChange?.(false);
      return;
    }

    onActiveChange?.(true);

    const stopScroll = startScrollState();
    return () => {
      stopScroll();
      cleanupCanvasRef.current?.();
      cleanupCanvasRef.current = null;
      webglBudget.release('bg-3d');
      onReadyChange?.(false);
      onActiveChange?.(false);
    };
  }, [canMount, onActiveChange, onReadyChange]);

  // 4-second readiness watchdog so failed/stalled WebGL never degrades UX
  useEffect(() => {
    if (!canMount || sceneReady) return;
    const timer = window.setTimeout(() => {
      setTimedOut(true);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [canMount, sceneReady]);

  // When stationary in quiet #safety section, throttle invalidations to once per 250ms
  useEffect(() => {
    if (!canMount || !tabVisible || !quietStationary) return;
    const id = window.setInterval(() => {
      invalidateRef.current?.();
    }, 250);
    return () => window.clearInterval(id);
  }, [canMount, tabVisible, quietStationary]);

  const handleFailure = useCallback(() => {
    setFailed(true);
    setSceneReady(false);
    triggerAutoLiteFallback();
  }, [triggerAutoLiteFallback]);

  const handleDowngrade = useCallback(() => {
    setTier((prev) => downgradeTier(prev));
  }, []);

  const handleFirstFrame = useCallback(() => {
    setSceneReady(true);
    onReadyChange?.(true);
  }, [onReadyChange]);

  if (!canMount) return null;

  const frameloopMode: 'always' | 'demand' | 'never' = !tabVisible
    ? 'never'
    : quietStationary
      ? 'demand'
      : 'always';

  const enableParallax = tier !== 'low' && !isTouch && hoverCapable;

  return (
    <Scene3DErrorBoundary onError={handleFailure}>
      <div
        aria-hidden="true"
        data-testid="scene-3d-background"
        data-3d-ready={sceneReady ? 'true' : 'false'}
        data-3d-tier={tier}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: -1,
          pointerEvents: 'none',
          opacity: sceneReady ? 1 : 0,
          transition: 'opacity 450ms ease-out',
        }}
      >
        <Canvas
          dpr={tier === 'low' ? 1 : [1, 1.5]}
          frameloop={frameloopMode}
          camera={{ position: [0, 0, 6], fov: 40, near: 0.1, far: 80 }}
          gl={{
            alpha: true,
            antialias: tier === 'high',
            powerPreference: 'high-performance',
          }}
          eventSource={document.body}
          eventPrefix="client"
          onCreated={({ gl, scene }) => {
            webglBudget.acquire('bg-3d');
            gl.setClearColor(0x000000, 0);
            scene.background = null;

            const canvas = gl.domElement;
            const onLost = (e: Event) => {
              e.preventDefault();
              handleFailure();
            };
            const onRestored = () => {
              setFailed(false);
            };
            canvas.addEventListener('webglcontextlost', onLost, false);
            canvas.addEventListener('webglcontextrestored', onRestored, false);

            cleanupCanvasRef.current = () => {
              canvas.removeEventListener('webglcontextlost', onLost, false);
              canvas.removeEventListener('webglcontextrestored', onRestored, false);
              webglBudget.release('bg-3d');
            };
          }}
        >
          <PerformanceMonitor onDecline={handleDowngrade} />
          <SceneContent
            tier={tier}
            isSoftwareGl={isSoftwareGl}
            parallax={enableParallax}
            onQuietStateChange={setQuietStationary}
            onInvalidateRegister={(fn) => {
              invalidateRef.current = fn;
            }}
            onFirstFrame={handleFirstFrame}
          />
        </Canvas>
      </div>
    </Scene3DErrorBoundary>
  );
};

export default Scene3DBackground;
