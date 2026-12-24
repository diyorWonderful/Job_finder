import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, PerformanceMonitor, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useMotionMode } from '../../motion/MotionProvider';
import { detectQualityTier, downgradeTier, type QualityTier } from '../../three/quality';
import { useTheme } from '../../utils/theme';
import { webglBudget } from '../../utils/webgl';
import { jobsHoverBridge } from './jobsHoverBridge';

export interface JobsSceneProps {
  variant: 'catalog' | 'detail';
}

class JobsSceneErrorBoundary extends Component<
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

/**
 * Procedural Lightformer IBL built directly via THREE.PMREMGenerator.
 * Avoids drei@9.122 <Environment> dispose issue on three@0.186 and loads zero external HDRs.
 */
const ProceduralLightformerEnv: React.FC = () => {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();

    const topGeo = new THREE.PlaneGeometry(10, 2);
    const topMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#6BE3FF').multiplyScalar(3.6),
      side: THREE.DoubleSide,
    });
    const top = new THREE.Mesh(topGeo, topMat);
    top.position.set(0, 5, -5);
    top.lookAt(0, 0, 0);
    envScene.add(top);

    const ringGeo = new THREE.RingGeometry(1.4, 2.0, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#0A63FF').multiplyScalar(2.8),
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(-6, 0, 2);
    ring.lookAt(0, 0, 0);
    envScene.add(ring);

    const rightGeo = new THREE.PlaneGeometry(3, 6);
    const rightMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#FFFFFF').multiplyScalar(1.8),
      side: THREE.DoubleSide,
    });
    const right = new THREE.Mesh(rightGeo, rightMat);
    right.position.set(6, 2, 3);
    right.lookAt(0, 0, 0);
    envScene.add(right);

    const rt = pmrem.fromScene(envScene, 0.04);
    scene.environment = rt.texture;

    return () => {
      if (scene.environment === rt.texture) scene.environment = null;
      rt.dispose();
      pmrem.dispose();
      topGeo.dispose();
      topMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      rightGeo.dispose();
      rightMat.dispose();
    };
  }, [gl, scene]);

  return null;
};

interface CardSpec {
  pos: [number, number, number];
  rot: [number, number, number];
  scale: number;
  speed: number;
}

const CARD_LAYOUT: CardSpec[] = [
  { pos: [1.6, 1.5, -1.8], rot: [-0.08, -0.28, 0.05], scale: 0.96, speed: 1.0 },
  { pos: [3.9, 0.3, -2.5], rot: [0.06, -0.4, -0.04], scale: 1.05, speed: 1.25 },
  { pos: [2.4, -1.35, -2.2], rot: [0.1, -0.22, 0.03], scale: 0.9, speed: 1.1 },
  { pos: [4.8, 1.9, -4.4], rot: [-0.05, -0.35, -0.02], scale: 1.15, speed: 0.9 },
  { pos: [0.9, 2.5, -5.0], rot: [0.08, -0.15, 0.04], scale: 0.85, speed: 1.3 },
  { pos: [5.4, -1.6, -4.8], rot: [-0.04, -0.45, 0.02], scale: 1.1, speed: 1.05 },
  { pos: [3.2, 2.6, -6.4], rot: [0.04, -0.25, -0.05], scale: 1.22, speed: 0.95 },
  { pos: [1.1, -2.4, -5.6], rot: [-0.06, -0.18, 0.02], scale: 0.92, speed: 1.2 },
  { pos: [6.0, 0.6, -6.8], rot: [0.02, -0.5, 0.03], scale: 1.18, speed: 0.85 },
  { pos: [-1.4, 2.2, -7.2], rot: [0.05, 0.16, -0.03], scale: 0.95, speed: 1.15 },
  { pos: [-2.2, -2.0, -7.5], rot: [-0.06, 0.22, 0.04], scale: 1.0, speed: 1.0 },
  { pos: [4.2, -2.7, -7.4], rot: [0.07, -0.32, -0.02], scale: 1.08, speed: 1.28 },
];

const FieldCards: React.FC<{ count: number; isDark: boolean; loupePosRef: React.MutableRefObject<THREE.Vector3> }> = ({
  count,
  isDark,
  loupePosRef,
}) => {
  const shared = useMemo(() => {
    const geo = new THREE.BoxGeometry(1.55, 0.98, 0.05);
    const edges = new THREE.EdgesGeometry(geo);
    const mat = new THREE.MeshPhysicalMaterial({
      color: isDark ? '#6BE3FF' : '#0A63FF',
      emissive: '#17BEFF',
      emissiveIntensity: 0.06,
      transparent: true,
      opacity: isDark ? 0.2 : 0.14,
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 1,
      envMapIntensity: 1.1,
    });
    const edgeMat = new THREE.LineBasicMaterial({
      color: isDark ? '#6BE3FF' : '#0A63FF',
      transparent: true,
      opacity: isDark ? 0.55 : 0.4,
    });
    return { geo, edges, mat, edgeMat };
  }, [isDark]);

  // Per-card cloned materials only for active highlight pulse without recreating geometry
  const cardMats = useMemo(
    () => CARD_LAYOUT.slice(0, count).map(() => shared.mat.clone()),
    [count, shared.mat]
  );

  const meshRefs = useRef<(THREE.Mesh | null)[]>([]);

  useEffect(() => {
    return () => {
      shared.geo.dispose();
      shared.edges.dispose();
      shared.mat.dispose();
      shared.edgeMat.dispose();
      cardMats.forEach((m) => m.dispose());
    };
  }, [shared, cardMats]);

  const tempWorld = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const hoveredIdx = jobsHoverBridge.hoveredIndex;
    const lerpK = Math.min(1, delta * 5);

    for (let i = 0; i < count; i += 1) {
      const mat = cardMats[i];
      const mesh = meshRefs.current[i];
      if (!mat || !mesh) continue;

      mesh.getWorldPosition(tempWorld);
      const distToLoupe = tempWorld.distanceTo(loupePosRef.current);
      const loupeGlow = Math.max(0, 1 - distToLoupe / 3.0);
      const hoverBoost = hoveredIdx !== null && hoveredIdx % count === i ? 0.65 : 0;

      const targetEmissive = 0.05 + loupeGlow * 0.42 + hoverBoost;
      const targetOpacity = (isDark ? 0.18 : 0.12) + loupeGlow * 0.18 + hoverBoost * 0.2;

      mat.emissiveIntensity += (targetEmissive - mat.emissiveIntensity) * lerpK;
      mat.opacity += (targetOpacity - mat.opacity) * lerpK;
    }
  });

  return (
    <>
      {CARD_LAYOUT.slice(0, count).map((spec, idx) => (
        <Float
          key={idx}
          speed={spec.speed}
          floatIntensity={0.45}
          rotationIntensity={0.14}
        >
          <mesh
            ref={(el) => {
              meshRefs.current[idx] = el;
            }}
            geometry={shared.geo}
            material={cardMats[idx]}
            position={spec.pos}
            rotation={spec.rot}
            scale={spec.scale}
          >
            <lineSegments geometry={shared.edges} material={shared.edgeMat} />
          </mesh>
        </Float>
      ))}
    </>
  );
};

const ScanningLoupe: React.FC<{ loupePosRef: React.MutableRefObject<THREE.Vector3>; isDark: boolean }> = ({
  loupePosRef,
  isDark,
}) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g) return;
    const t = clock.elapsedTime * 0.26;
    const x = 2.7 + Math.sin(t) * 1.9;
    const y = Math.cos(t * 0.72) * 1.25;
    const z = -1.6 + Math.sin(t * 0.45) * 0.6;
    g.position.set(x, y, z);
    g.rotation.z = Math.sin(t * 0.85) * 0.16;
    g.rotation.y = -0.24 + Math.cos(t * 0.5) * 0.1;
    loupePosRef.current.set(x, y, z);
  });

  return (
    <group ref={groupRef} position={[2.7, 0.2, -1.6]}>
      <mesh>
        <torusGeometry args={[0.72, 0.075, 20, 72]} />
        <meshStandardMaterial
          color={isDark ? '#EBF6FF' : '#021A6E'}
          metalness={0.82}
          roughness={0.22}
        />
      </mesh>
      <mesh position={[0.64, -0.78, 0]} rotation={[0, 0, Math.PI / 4]}>
        <capsuleGeometry args={[0.07, 0.78, 8, 14]} />
        <meshStandardMaterial
          color={isDark ? '#6BE3FF' : '#0A63FF'}
          metalness={0.65}
          roughness={0.25}
        />
      </mesh>
      <pointLight color="#6BE3FF" intensity={6} distance={4.5} decay={2} />
    </group>
  );
};

const CameraParallax: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!enabled) {
      pointerRef.current = { x: 0, y: 0 };
      return;
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pointerRef.current.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerRef.current.y = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [enabled]);

  useFrame(({ camera }, delta) => {
    const k = Math.min(1, delta * 2.5);
    const tx = enabled ? pointerRef.current.x * 0.45 : 0;
    const ty = enabled ? -pointerRef.current.y * 0.25 : 0;
    camera.position.x += (tx - camera.position.x) * k;
    camera.position.y += (ty - camera.position.y) * k;
    camera.lookAt(0.7, 0, -2.5);
  });

  return null;
};

export const JobsScene: React.FC<JobsSceneProps> = ({ variant }) => {
  const { isFull, isSafeMode, hasWebGL, isSoftwareGl, isTouch } = useMotionMode();
  const { theme } = useTheme();
  const isDark = theme !== 'light';

  const [tier, setTier] = useState<QualityTier>(() => detectQualityTier());
  const [visible, setVisible] = useState<boolean>(() =>
    typeof document !== 'undefined' ? !document.hidden : true
  );
  const [failed, setFailed] = useState(false);
  const [dpr, setDpr] = useState<number>(() => (detectQualityTier() === 'low' ? 1 : 1.5));

  const loupePosRef = useRef(new THREE.Vector3(2.7, 0.2, -1.6));
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const onVis = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      cleanupRef.current?.();
      cleanupRef.current = null;
      webglBudget.release('jobs-3d');
    };
  }, []);

  const handleFailure = useCallback(() => {
    setFailed(true);
    webglBudget.release('jobs-3d');
  }, []);

  const handleDecline = useCallback(() => {
    setDpr(1);
    setTier((prev) => downgradeTier(prev));
  }, []);

  const canMount = isFull && !isSafeMode && hasWebGL && !isSoftwareGl && !failed;
  if (!canMount) return null;

  const isCatalog = variant === 'catalog';
  const cardCount = tier === 'high' ? 12 : tier === 'mid' ? 8 : 5;
  const sparkleCount = isCatalog
    ? tier === 'high'
      ? 140
      : tier === 'mid'
        ? 80
        : 36
    : 40;

  return (
    <JobsSceneErrorBoundary onError={handleFailure}>
      <div
        aria-hidden="true"
        data-testid="jobs-3d-scene"
        data-3d-tier={tier}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: -1,
          pointerEvents: 'none',
        }}
      >
        <Canvas
          dpr={[1, dpr]}
          frameloop={visible ? 'always' : 'never'}
          camera={{ position: [0, 0, 6], fov: 42, near: 0.1, far: 40 }}
          gl={{
            alpha: true,
            antialias: tier === 'high',
            powerPreference: 'low-power',
          }}
          onCreated={({ gl, scene }) => {
            webglBudget.acquire('jobs-3d');
            gl.setClearColor(0x000000, 0);
            scene.background = null;

            const canvas = gl.domElement;
            const onLost = (e: Event) => {
              e.preventDefault();
              handleFailure();
            };
            canvas.addEventListener('webglcontextlost', onLost, false);

            cleanupRef.current = () => {
              canvas.removeEventListener('webglcontextlost', onLost, false);
              webglBudget.release('jobs-3d');
              try {
                gl.getContext().getExtension('WEBGL_lose_context')?.loseContext();
              } catch {
                // ignore if already lost
              }
            };
          }}
        >
          <PerformanceMonitor onDecline={handleDecline} />
          <fog attach="fog" args={[isDark ? '#020F4A' : '#E0EEFF', 7, 20]} />
          <ambientLight intensity={isDark ? 0.45 : 0.65} />
          <directionalLight position={[4, 6, 5]} intensity={1.1} color="#FFFFFF" />

          {isCatalog && <ProceduralLightformerEnv />}
          {isCatalog && (
            <FieldCards
              count={cardCount}
              isDark={isDark}
              loupePosRef={loupePosRef}
            />
          )}
          {isCatalog && tier !== 'low' && (
            <ScanningLoupe loupePosRef={loupePosRef} isDark={isDark} />
          )}

          <Sparkles
            count={sparkleCount}
            size={isCatalog ? 3 : 2.2}
            scale={[14, 8, 10]}
            position={[1, 0, -2]}
            speed={isCatalog ? 0.24 : 0.14}
            color={isDark ? '#6BE3FF' : '#0A63FF'}
            opacity={isDark ? 0.85 : 0.5}
          />

          <CameraParallax enabled={isCatalog && tier !== 'low' && !isTouch} />
        </Canvas>
      </div>
    </JobsSceneErrorBoundary>
  );
};

export default JobsScene;
