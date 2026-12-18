import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MeshTransmissionMaterial, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { STOP_CFG } from './stops';
import { setGroupVisibleState, worldState } from './CameraRig';
import { scrollState } from './scrollState';
import { computeLensLayout } from './lensLayout';
import {
  createRoundedCardGeometry,
  createShieldGeometry,
  type SharedSceneMaterials,
} from './materials';
import { subscribeViewportWatch } from '../utils/viewportWatch';
import type { QualityTier } from './quality';

interface WorldProps {
  tier: QualityTier;
  isSoftwareGl: boolean;
  materials: SharedSceneMaterials;
}

const MAX_TILT_Y = THREE.MathUtils.degToRad(12); // ±12 deg
const MAX_TILT_X = THREE.MathUtils.degToRad(6);  // ±6 deg
const MAX_CASE_SWAY_Y = THREE.MathUtils.degToRad(15); // ±15 deg

function computeVisibilityFactor(cameraZ: number, stationZ: number, fadeStart = 12, fadeEnd = 18): number {
  const dist = Math.abs(cameraZ - stationZ);
  return 1 - THREE.MathUtils.smoothstep(dist, fadeStart, fadeEnd);
}

const HeroLensStation: React.FC<{
  tier: QualityTier;
  isSoftwareGl: boolean;
  materials: SharedSceneMaterials;
}> = ({ tier, isSoftwareGl, materials }) => {
  const { camera, pointer, size } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const briefcaseRef = useRef<THREE.Group>(null);
  const textRightRef = useRef<number>(740);
  const useTransmission = tier === 'high' && !isSoftwareGl;

  const stationZ = STOP_CFG.hero.z - 6; // 0

  // Dedicated dimmed material set for narrow/zoomed (< 900px) screens (~0.48 opacity, never leaks to other stations)
  const narrowMaterials = useMemo(() => {
    const dimBlue = materials.primaryBlueMetal.clone();
    dimBlue.transparent = true;
    dimBlue.opacity = 0.48;

    const dimNavy = materials.deepNavyMetal.clone();
    dimNavy.transparent = true;
    dimNavy.opacity = 0.48;

    const dimGlow = materials.glowRim.clone();
    dimGlow.transparent = true;
    dimGlow.opacity = 0.46;

    const dimGlass = materials.cheapGlass.clone();
    dimGlass.transparent = true;
    dimGlass.opacity = 0.16;

    const dimCase = materials.brightCase.clone();
    dimCase.transparent = true;
    dimCase.opacity = 0.52;

    return { dimBlue, dimNavy, dimGlow, dimGlass, dimCase };
  }, [materials]);

  useEffect(() => {
    return () => {
      Object.values(narrowMaterials).forEach((m) => m.dispose());
    };
  }, [narrowMaterials]);

  useEffect(() => {
    const measureTextCol = () => {
      const col = document.querySelector<HTMLElement>('[data-hero-text-col="true"]');
      if (col) {
        textRightRef.current = col.getBoundingClientRect().right;
      } else {
        textRightRef.current = window.innerWidth >= 1024 ? window.innerWidth * 0.56 : window.innerWidth * 0.88;
      }
    };

    measureTextCol();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measureTextCol) : null;
    const col = document.querySelector<HTMLElement>('[data-hero-text-col="true"]');
    if (col && ro) ro.observe(col);
    ro?.observe(document.body);
    window.addEventListener('resize', measureTextCol, { passive: true });
    const unsub = subscribeViewportWatch(measureTextCol);

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measureTextCol);
      unsub();
    };
  }, []);

  const layout = computeLensLayout(
    {
      cameraZ: STOP_CFG.hero.z,
      fovDeg: (camera as THREE.PerspectiveCamera).fov || 40,
      aspect: size.width / Math.max(1, size.height),
    },
    stationZ,
    textRightRef.current,
    size.width,
    typeof window !== 'undefined' ? window.visualViewport?.scale ?? 1 : 1
  );

  const isNarrow = layout.narrow || tier === 'low';
  const activeBlueMat = isNarrow ? narrowMaterials.dimBlue : materials.primaryBlueMetal;
  const activeNavyMat = isNarrow ? narrowMaterials.dimNavy : materials.deepNavyMetal;
  const activeGlowMat = isNarrow ? narrowMaterials.dimGlow : materials.glowRim;
  const activeGlassMat = isNarrow ? narrowMaterials.dimGlass : materials.cheapGlass;
  const activeCaseMat = isNarrow ? narrowMaterials.dimCase : materials.brightCase;

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const speed = worldState.mood;
    const t = state.clock.elapsedTime;
    const persp = camera as THREE.PerspectiveCamera;

    const liveLayout = computeLensLayout(
      {
        cameraZ: camera.position.z,
        fovDeg: persp.fov || 40,
        aspect: persp.aspect || size.width / Math.max(1, size.height),
      },
      stationZ,
      textRightRef.current,
      typeof window !== 'undefined' ? window.innerWidth : size.width,
      typeof window !== 'undefined' ? window.visualViewport?.scale ?? 1 : 1
    );

    const f = computeVisibilityFactor(camera.position.z, stationZ, 7.5, 11.5);
    const visible = f > 0.01;
    setGroupVisibleState('HeroLens', visible);

    if (groupRef.current) {
      groupRef.current.visible = visible;
      groupRef.current.scale.setScalar(Math.max(0.0001, liveLayout.scale * f));
      groupRef.current.position.x = THREE.MathUtils.damp(groupRef.current.position.x, liveLayout.x, 6, dt);
      groupRef.current.position.y = THREE.MathUtils.damp(
        groupRef.current.position.y,
        liveLayout.y + Math.sin(t * 0.7) * 0.04 * speed,
        5,
        dt
      );

      // Strict orientation facing camera (+Z), tilt smoothly clamped to ±12 deg Y and ±6 deg X (no tilt on narrow/touch)
      const allowTilt = !liveLayout.narrow && tier !== 'low';
      const targetRotY = allowTilt
        ? THREE.MathUtils.clamp(pointer.x * MAX_TILT_Y, -MAX_TILT_Y, MAX_TILT_Y)
        : 0;
      const targetRotX = allowTilt
        ? THREE.MathUtils.clamp(-pointer.y * MAX_TILT_X, -MAX_TILT_X, MAX_TILT_X)
        : 0;

      groupRef.current.rotation.y = THREE.MathUtils.damp(groupRef.current.rotation.y, targetRotY, 4.5, dt);
      groupRef.current.rotation.x = THREE.MathUtils.damp(groupRef.current.rotation.x, targetRotX, 4.5, dt);
      groupRef.current.rotation.z = 0;
    }

    if (briefcaseRef.current) {
      // Upright briefcase facing camera with gentle sway ±15° around Y and ±0.05 vertical float
      briefcaseRef.current.rotation.y = Math.sin(t * 0.85) * MAX_CASE_SWAY_Y * speed;
      briefcaseRef.current.rotation.x = 0;
      briefcaseRef.current.rotation.z = 0;
      briefcaseRef.current.position.y = -0.02 + Math.sin(t * 1.1) * 0.05 * speed;
    }
  });

  return (
    <group
      ref={groupRef}
      name="HeroLens"
      position={[layout.x, layout.y, stationZ]}
      scale={layout.scale}
    >
      {/* Outer metallic bezel facing +Z */}
      <mesh material={activeBlueMat}>
        <torusGeometry args={[1.42, 0.12, 24, 64]} />
      </mesh>
      {/* Inner cyan glow ring */}
      <mesh position={[0, 0, 0.055]} material={activeGlowMat}>
        <torusGeometry args={[1.3, 0.032, 14, 56]} />
      </mesh>

      {/* Optical glass disc rotated Math.PI / 2 on X so cylinder cap faces camera (+Z), NEVER edge-on */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.28, 1.28, 0.09, 56]} />
        {useTransmission && !isNarrow ? (
          <MeshTransmissionMaterial
            backside
            samples={6}
            resolution={512}
            thickness={0.45}
            roughness={0.08}
            ior={1.45}
            chromaticAberration={0.04}
            anisotropy={0.1}
            color="#d8f4ff"
            attenuationColor="#17BEFF"
            attenuationDistance={2.2}
          />
        ) : (
          <primitive object={activeGlassMat} attach="material" />
        )}
      </mesh>

      {/* Angled handle composite */}
      <group position={[1.18, -1.18, 0]} rotation={[0, 0, Math.PI / 4]}>
        <mesh position={[0, 0.28, 0]} material={activeGlowMat}>
          <cylinderGeometry args={[0.12, 0.14, 0.18, 20]} />
        </mesh>
        <mesh position={[0, -0.26, 0]} material={activeNavyMat}>
          <cylinderGeometry args={[0.11, 0.14, 0.88, 24]} />
        </mesh>
        <mesh position={[0, -0.74, 0]} material={activeBlueMat}>
          <sphereGeometry args={[0.14, 20, 14]} />
        </mesh>
      </group>

      {/* Upright composite briefcase centered at ~54% of inner diameter (1.38 / 2.56) facing camera */}
      <group ref={briefcaseRef} position={[0, -0.02, 0.14]}>
        {/* Main rounded case body */}
        <RoundedBox args={[1.38, 0.9, 0.32]} radius={0.11} smoothness={4}>
          <primitive object={activeCaseMat} attach="material" />
        </RoundedBox>
        {/* Top flap seam bar */}
        <RoundedBox
          args={[1.41, 0.28, 0.35]}
          radius={0.075}
          smoothness={3}
          position={[0, 0.26, 0.015]}
        >
          <primitive object={activeBlueMat} attach="material" />
        </RoundedBox>
        {/* Top arch handle */}
        <mesh position={[0, 0.45, 0]} material={activeBlueMat}>
          <torusGeometry args={[0.22, 0.052, 14, 28, Math.PI]} />
        </mesh>
        {/* Center front cyan lock clasp */}
        <RoundedBox
          args={[0.22, 0.16, 0.08]}
          radius={0.03}
          smoothness={2}
          position={[0, 0.08, 0.18]}
        >
          <primitive object={activeGlowMat} attach="material" />
        </RoundedBox>
      </group>
    </group>
  );
};

const EarnPathStation: React.FC<{
  tier: QualityTier;
  materials: SharedSceneMaterials;
}> = ({ tier, materials }) => {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const nodesRef = useRef<(THREE.Mesh | null)[]>([]);
  const stationZ = STOP_CFG.earn.z - 6; // -8

  const { tubeGeo, rimGeo, points } = useMemo(() => {
    const pts = [
      new THREE.Vector3(-3.2, -1.5, 2.2),
      new THREE.Vector3(-1.4, -0.35, 0.9),
      new THREE.Vector3(0.4, 0.55, -0.2),
      new THREE.Vector3(2.1, -0.4, -1.5),
      new THREE.Vector3(3.3, 1.05, -2.6),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    return {
      tubeGeo: new THREE.TubeGeometry(curve, tier === 'low' ? 36 : 64, 0.11, 14, false),
      rimGeo: new THREE.TubeGeometry(curve, tier === 'low' ? 36 : 64, 0.035, 10, false),
      points: pts,
    };
  }, [tier]);

  useEffect(() => {
    return () => {
      tubeGeo.dispose();
      rimGeo.dispose();
    };
  }, [tubeGeo, rimGeo]);

  const visiblePoints = tier === 'low' ? [points[0], points[2], points[4]] : points;

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const speed = worldState.mood;
    const t = state.clock.elapsedTime;
    const f = computeVisibilityFactor(camera.position.z, stationZ, 12, 18);
    const visible = f > 0.01;
    setGroupVisibleState('EarnPath', visible);

    if (groupRef.current) {
      groupRef.current.visible = visible;
      groupRef.current.scale.setScalar(Math.max(0.0001, f));
      groupRef.current.position.y = Math.sin(t * 0.45) * 0.14 * speed;
      groupRef.current.rotation.z = THREE.MathUtils.damp(
        groupRef.current.rotation.z,
        Math.sin(t * 0.3) * 0.04 * speed,
        3,
        dt
      );
    }
    if (visible) {
      nodesRef.current.forEach((mesh, idx) => {
        if (!mesh) return;
        const pulse = 1 + Math.sin(t * 1.4 + idx * 0.9) * 0.12 * speed;
        mesh.scale.setScalar(pulse);
      });
    }
  });

  return (
    <group ref={groupRef} name="EarnPath" position={[0, 0, stationZ]}>
      <mesh geometry={tubeGeo} material={materials.cheapGlass} />
      <mesh geometry={rimGeo} material={materials.tubeCore} />
      {visiblePoints.map((pt, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            nodesRef.current[idx] = el;
          }}
          position={[pt.x, pt.y, pt.z]}
          material={materials.glowRim}
        >
          <sphereGeometry args={[tier === 'low' ? 0.18 : 0.21, 18, 14]} />
        </mesh>
      ))}
    </group>
  );
};

interface CardTransform {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
  phase: number;
}

const BOARD_CARD_TRANSFORMS: CardTransform[] = [
  { x: -3.2, y: 1.35, z: 1.6, rx: 0.1, ry: 0.28, rz: -0.05, scale: 1.0, phase: 0.2 },
  { x: 3.15, y: 1.1, z: 1.2, rx: -0.08, ry: -0.3, rz: 0.06, scale: 0.96, phase: 1.1 },
  { x: -3.6, y: -0.45, z: 0.7, rx: 0.05, ry: 0.35, rz: 0.04, scale: 0.92, phase: 2.0 },
  { x: 3.45, y: -0.7, z: 0.3, rx: 0.06, ry: -0.28, rz: -0.04, scale: 1.02, phase: 2.8 },
  { x: -2.8, y: 1.8, z: -0.5, rx: -0.1, ry: 0.22, rz: 0.03, scale: 0.88, phase: 3.4 },
  { x: 2.9, y: -1.6, z: -0.8, rx: 0.09, ry: -0.24, rz: -0.07, scale: 0.94, phase: 4.1 },
  { x: -3.4, y: -1.55, z: -1.3, rx: -0.05, ry: 0.32, rz: 0.05, scale: 0.9, phase: 4.8 },
  { x: 3.3, y: 1.65, z: -1.6, rx: 0.12, ry: -0.26, rz: -0.05, scale: 0.86, phase: 5.3 },
  { x: -2.55, y: 0.45, z: -2.1, rx: 0.04, ry: 0.24, rz: -0.03, scale: 0.84, phase: 0.7 },
  { x: 2.7, y: 0.2, z: -2.5, rx: -0.06, ry: -0.22, rz: 0.04, scale: 0.88, phase: 1.9 },
  { x: -3.1, y: -0.8, z: -2.9, rx: 0.08, ry: 0.28, rz: 0.02, scale: 0.82, phase: 3.1 },
  { x: 3.1, y: -1.1, z: -3.2, rx: -0.07, ry: -0.25, rz: -0.04, scale: 0.85, phase: 4.4 },
];

const BoardCardsStation: React.FC<{
  tier: QualityTier;
  materials: SharedSceneMaterials;
}> = ({ tier, materials }) => {
  const { camera } = useThree();
  const stationGroupRef = useRef<THREE.Group>(null);
  const cardRefs = useRef<(THREE.Group | null)[]>([]);
  const stationZ = STOP_CFG.board.z - 6; // -16
  const cardCount = tier === 'high' ? 12 : tier === 'mid' ? 8 : 3;

  const { cardGeo, edgeGeo } = useMemo(() => {
    const cg = createRoundedCardGeometry(1.16, 0.72, 0.1);
    const eg = new THREE.EdgesGeometry(cg, 24);
    return { cardGeo: cg, edgeGeo: eg };
  }, []);

  useEffect(() => {
    return () => {
      cardGeo.dispose();
      edgeGeo.dispose();
    };
  }, [cardGeo, edgeGeo]);

  const cards = BOARD_CARD_TRANSFORMS.slice(0, cardCount);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const speed = worldState.mood;
    const t = state.clock.elapsedTime;
    const f = computeVisibilityFactor(camera.position.z, stationZ, 12, 18);
    const visible = f > 0.01;
    setGroupVisibleState('BoardCards', visible);

    if (stationGroupRef.current) {
      stationGroupRef.current.visible = visible;
      stationGroupRef.current.scale.setScalar(Math.max(0.0001, f));
    }

    if (visible) {
      cardRefs.current.forEach((grp, idx) => {
        if (!grp || !cards[idx]) return;
        const cfg = cards[idx];
        grp.position.y = cfg.y + Math.sin(t * 0.75 + cfg.phase) * 0.18 * speed;
        grp.rotation.y = THREE.MathUtils.damp(
          grp.rotation.y,
          cfg.ry + Math.cos(t * 0.5 + cfg.phase) * 0.1 * speed,
          3,
          dt
        );
      });
    }
  });

  return (
    <group ref={stationGroupRef} name="BoardCards" position={[0, 0, stationZ]}>
      {cards.map((cfg, idx) => (
        <group
          key={idx}
          ref={(el) => {
            cardRefs.current[idx] = el;
          }}
          position={[cfg.x, cfg.y, cfg.z]}
          rotation={[cfg.rx, cfg.ry, cfg.rz]}
          scale={cfg.scale}
        >
          <mesh geometry={cardGeo} material={materials.cardGlass} />
          <lineSegments geometry={edgeGeo} material={materials.glowRim} />
        </group>
      ))}
    </group>
  );
};

const ScannerRingsStation: React.FC<{
  tier: QualityTier;
  materials: SharedSceneMaterials;
}> = ({ tier, materials }) => {
  const { camera } = useThree();
  const sweepRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const stationZ = STOP_CFG.scanner.z - 6; // -22
  const isLow = tier === 'low';
  const baseScale = isLow ? 0.72 : 1;

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const speed = worldState.mood;
    const f = computeVisibilityFactor(camera.position.z, stationZ, 7, 10.5);
    const visible = f > 0.01;
    setGroupVisibleState('ScannerRings', visible);

    if (groupRef.current) {
      groupRef.current.visible = visible;
      groupRef.current.scale.setScalar(Math.max(0.0001, baseScale * f));
      groupRef.current.rotation.y = -0.25 + Math.sin(state.clock.elapsedTime * 0.35) * 0.08 * speed;
    }
    if (visible && sweepRef.current) {
      sweepRef.current.rotation.z -= dt * 0.85 * speed;
    }
  });

  return (
    <group
      ref={groupRef}
      name="ScannerRings"
      position={[isLow ? 0.5 : 2.35, 0.15, stationZ]}
      rotation={[0.2, -0.25, 0]}
      scale={baseScale}
    >
      <mesh material={materials.glowRim}>
        <torusGeometry args={[1.65, 0.025, 12, 64]} />
      </mesh>
      <mesh material={materials.primaryBlueMetal}>
        <torusGeometry args={[1.18, 0.032, 12, 56]} />
      </mesh>
      {!isLow && (
        <mesh material={materials.cheapGlass}>
          <torusGeometry args={[0.72, 0.04, 12, 48]} />
        </mesh>
      )}
      <mesh ref={sweepRef} position={[0, 0, 0.02]} material={materials.radarSweep}>
        <ringGeometry args={[0.22, 1.62, 32, 1, 0, Math.PI * 0.42]} />
      </mesh>
    </group>
  );
};

const SafetyShieldStation: React.FC<{
  tier: QualityTier;
  materials: SharedSceneMaterials;
}> = ({ tier, materials }) => {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const stationZ = STOP_CFG.safety.z - 6; // -26
  const isLow = tier === 'low';
  const baseScale = isLow ? 0.72 : 1.04;

  const { shieldGeo, rimGeo } = useMemo(() => {
    const sg = createShieldGeometry();
    const eg = new THREE.EdgesGeometry(sg, 28);
    return { shieldGeo: sg, rimGeo: eg };
  }, []);

  useEffect(() => {
    return () => {
      shieldGeo.dispose();
      rimGeo.dispose();
    };
  }, [shieldGeo, rimGeo]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const speed = worldState.mood;
    const t = state.clock.elapsedTime;
    const f = computeVisibilityFactor(camera.position.z, stationZ, 6.5, 10);
    const visible = f > 0.01;
    setGroupVisibleState('SafetyShield', visible);

    if (groupRef.current) {
      groupRef.current.visible = visible;
      groupRef.current.scale.setScalar(Math.max(0.0001, baseScale * f));
      groupRef.current.rotation.y = THREE.MathUtils.damp(
        groupRef.current.rotation.y,
        -0.18 + Math.sin(t * 0.35) * 0.05 * speed,
        2,
        dt
      );
      groupRef.current.position.y = 0.1 + Math.sin(t * 0.4) * 0.04 * speed;
    }
  });

  return (
    <group
      ref={groupRef}
      name="SafetyShield"
      position={[isLow ? 0 : 2.35, 0.1, stationZ]}
      rotation={[0.04, -0.18, 0]}
      scale={baseScale}
    >
      <mesh geometry={shieldGeo} material={materials.shieldGlass} />
      <lineSegments geometry={rimGeo} material={materials.glowRim} />
    </group>
  );
};

const FinaleLensStation: React.FC<{
  tier: QualityTier;
  materials: SharedSceneMaterials;
}> = ({ tier, materials }) => {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const stationZ = STOP_CFG.finale.z - 6; // -32
  const isLow = tier === 'low';
  const baseScale = isLow ? 0.55 : 0.72;

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const speed = worldState.mood;
    const t = state.clock.elapsedTime;
    // Tight window (5.2..6.3) + finale scroll progress (>= 0.89) so FinaleLens never shows over Academy or Practice Tracks
    const f =
      scrollState.p >= 0.89
        ? computeVisibilityFactor(camera.position.z, stationZ, 5.2, 6.3)
        : 0;
    const visible = f > 0.01;
    setGroupVisibleState('FinaleLens', visible);

    if (groupRef.current) {
      groupRef.current.visible = visible;
      groupRef.current.scale.setScalar(Math.max(0.0001, baseScale * f));
      groupRef.current.rotation.y = THREE.MathUtils.damp(
        groupRef.current.rotation.y,
        THREE.MathUtils.clamp(0.14 + Math.sin(t * 0.5) * 0.08 * speed, -MAX_TILT_Y, MAX_TILT_Y),
        3,
        dt
      );
      groupRef.current.position.y = 0.15 + Math.cos(t * 0.65) * 0.08 * speed;
    }
  });

  return (
    <group
      ref={groupRef}
      name="FinaleLens"
      position={[isLow ? 0 : -1.9, 0.15, stationZ]}
      scale={baseScale}
    >
      <mesh material={materials.primaryBlueMetal}>
        <torusGeometry args={[1.35, 0.11, 20, 56]} />
      </mesh>
      <mesh position={[0, 0, 0.05]} material={materials.glowRim}>
        <torusGeometry args={[1.24, 0.03, 12, 48]} />
      </mesh>
      {/* Rotate cylinder disc Math.PI/2 so it lies flat facing camera (+Z) */}
      <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.cheapGlass}>
        <cylinderGeometry args={[1.22, 1.22, 0.09, 44]} />
      </mesh>
      {!isLow && (
        <group position={[1.15, -1.15, 0]} rotation={[0, 0, Math.PI / 4]}>
          <mesh position={[0, -0.25, 0]} material={materials.deepNavyMetal}>
            <cylinderGeometry args={[0.11, 0.14, 0.9, 20]} />
          </mesh>
        </group>
      )}
    </group>
  );
};

export default function World({ tier, isSoftwareGl, materials }: WorldProps) {
  useEffect(() => {
    return () => {
      worldState.visibleGroups.clear();
    };
  }, []);

  return (
    <group name="jobfinder-world">
      <HeroLensStation tier={tier} isSoftwareGl={isSoftwareGl} materials={materials} />
      <EarnPathStation tier={tier} materials={materials} />
      <BoardCardsStation tier={tier} materials={materials} />
      <ScannerRingsStation tier={tier} materials={materials} />
      <SafetyShieldStation tier={tier} materials={materials} />
      <FinaleLensStation tier={tier} materials={materials} />
    </group>
  );
}
