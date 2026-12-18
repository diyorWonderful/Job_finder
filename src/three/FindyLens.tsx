import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Environment,
  Float,
  Lightformer,
  MeshTransmissionMaterial,
  PerformanceMonitor,
  RoundedBox,
  Sparkles,
} from '@react-three/drei';
import { useMotionMode } from '../motion/MotionProvider';
import { useI18n } from '../i18n';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { FindyLensPoster } from './FindyLensPoster';

export interface DiveStateRef {
  progress: number;
}

interface FindyLensProps {
  diveRef: React.MutableRefObject<DiveStateRef>;
  onPerformanceDegrade?: () => void;
}

function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function makeCardTexture(badge: string, title: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 280;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#031964';
    ctx.beginPath();
    ctx.roundRect(8, 8, 496, 264, 34);
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = '700 26px Manrope, sans-serif';
    ctx.fillText(badge, 36, 68);

    ctx.fillStyle = '#F4F8FF';
    ctx.font = '700 34px Manrope, sans-serif';
    ctx.fillText(title, 36, 134);

    ctx.fillStyle = '#8EB2EB';
    ctx.font = '500 22px Manrope, sans-serif';
    ctx.fillText('JobFinder · Telegram Mini App', 36, 214);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeBoardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#02114F';
    ctx.fillRect(0, 0, 960, 640);
    ctx.strokeStyle = 'rgba(23, 190, 255, 0.4)';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, 936, 616);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 36px Manrope, sans-serif';
    ctx.fillText('Доска запросов · JobFinder', 48, 84);

    const cards = [
      ['ДЕМО · ДИЗАЙН', 'Баннер для кофейни', '#17BEFF'],
      ['ДЕМО · ПЕРЕВОД', 'Меню RU → UZ', '#22D3A0'],
      ['ДЕМО · PYTHON', 'Учебный парсер', '#6BE3FF'],
      ['ДЕМО · ВЁРСТКА', 'Ревью адаптива', '#17BEFF'],
    ] as const;

    cards.forEach(([tag, title, color], i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 48 + col * 444;
      const y = 136 + row * 224;
      ctx.fillStyle = 'rgba(10, 86, 240, 0.22)';
      ctx.beginPath();
      ctx.roundRect(x, y, 420, 196, 24);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.font = '700 20px Manrope, sans-serif';
      ctx.fillText(tag, x + 28, y + 54);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 30px Manrope, sans-serif';
      ctx.fillText(title, x + 28, y + 114);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  // Attempt to swap in the crisp SVG board asset if browser supports SVG->Image->Texture
  const img = new Image();
  img.onload = () => {
    if (ctx) {
      ctx.clearRect(0, 0, 960, 640);
      ctx.drawImage(img, 0, 0, 960, 640);
      tex.needsUpdate = true;
    }
  };
  img.src = '/brand/hero-requests-board.svg';

  return tex;
}

const SceneContent: React.FC<{
  diveRef: React.MutableRefObject<DiveStateRef>;
  isSoftwareGl: boolean;
  exampleBadge: string;
}> = ({ diveRef, isSoftwareGl, exampleBadge }) => {
  const { camera, pointer } = useThree();
  const rigRef = useRef<THREE.Group>(null);
  const lensGroupRef = useRef<THREE.Group>(null);
  const briefcaseRef = useRef<THREE.Group>(null);
  const cardLeftRef = useRef<THREE.Mesh>(null);
  const cardRightRef = useRef<THREE.Mesh>(null);
  const cardTopRef = useRef<THREE.Mesh>(null);
  const boardRef = useRef<THREE.Mesh>(null);

  const cardTextures = useMemo(() => {
    return [
      makeCardTexture(exampleBadge, 'Баннер кофейни', '#17BEFF'),
      makeCardTexture(exampleBadge, 'Перевод RU → UZ', '#22D3A0'),
      makeCardTexture(exampleBadge, 'Python-проект', '#6BE3FF'),
    ];
  }, [exampleBadge]);

  const boardTexture = useMemo(() => makeBoardTexture(), []);

  useEffect(() => {
    return () => {
      cardTextures.forEach((t) => t.dispose());
      boardTexture.dispose();
    };
  }, [cardTextures, boardTexture]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const p = diveRef.current.progress; // 0..1

    // Camera Dive: z 6 -> 1.2 between 0.35 and 0.75
    const diveT = THREE.MathUtils.clamp((p - 0.35) / 0.4, 0, 1);
    const targetZ = THREE.MathUtils.lerp(6.0, 1.2, diveT);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 7, dt);

    const targetCamX = pointer.x * 0.42 * (1 - diveT * 0.85);
    const targetCamY = pointer.y * 0.28 * (1 - diveT * 0.85);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 5, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 5, dt);
    camera.lookAt(0, 0, 0);

    // 0 -> 0.35: Lens moves to center & scales up to 1.6x
    const preT = THREE.MathUtils.clamp(p / 0.35, 0, 1);
    if (lensGroupRef.current) {
      const targetScale = THREE.MathUtils.lerp(1.0, 1.62, preT);
      const s = THREE.MathUtils.damp(lensGroupRef.current.scale.x, targetScale, 6, dt);
      lensGroupRef.current.scale.setScalar(s);

      const targetRotY = pointer.x * 0.22 * (1 - preT * 0.7) + Math.sin(state.clock.elapsedTime * 0.6) * 0.05;
      const targetRotX = -pointer.y * 0.16 * (1 - preT * 0.7);
      lensGroupRef.current.rotation.y = THREE.MathUtils.damp(lensGroupRef.current.rotation.y, targetRotY, 5, dt);
      lensGroupRef.current.rotation.x = THREE.MathUtils.damp(lensGroupRef.current.rotation.x, targetRotX, 5, dt);
    }

    if (briefcaseRef.current) {
      briefcaseRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.9) * 0.18;
      const caseOpacityScale = THREE.MathUtils.lerp(1, 0.2, diveT);
      briefcaseRef.current.scale.setScalar(THREE.MathUtils.damp(briefcaseRef.current.scale.x, caseOpacityScale, 6, dt));
    }

    // Floating cards scatter outward on scroll
    if (cardLeftRef.current) {
      cardLeftRef.current.position.x = THREE.MathUtils.damp(cardLeftRef.current.position.x, -2.55 - preT * 2.4, 6, dt);
    }
    if (cardRightRef.current) {
      cardRightRef.current.position.x = THREE.MathUtils.damp(cardRightRef.current.position.x, 2.55 + preT * 2.4, 6, dt);
    }
    if (cardTopRef.current) {
      cardTopRef.current.position.y = THREE.MathUtils.damp(cardTopRef.current.position.y, 1.9 + preT * 2.0, 6, dt);
    }

    // Requests Board reveals inside the lens as dive progresses
    if (boardRef.current) {
      const mat = boardRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, THREE.MathUtils.smoothstep(p, 0.25, 0.65), 6, dt);
      const bScale = THREE.MathUtils.lerp(0.7, 1.18, diveT);
      boardRef.current.scale.setScalar(THREE.MathUtils.damp(boardRef.current.scale.x, bScale, 6, dt));
    }
  });

  return (
    <group ref={rigRef}>
      <ambientLight intensity={0.45} />
      <directionalLight position={[4, 5, 6]} intensity={1.8} color="#FFEBD6" />
      <hemisphereLight args={['#6BE3FF', '#020F4A', 1.1]} />

      <Environment resolution={128}>
        <Lightformer form="ring" intensity={2.2} color="#6BE3FF" position={[0, 3, 4]} scale={5} />
        <Lightformer form="rect" intensity={1.5} color="#0A63FF" position={[-4, -2, 3]} scale={[6, 2, 1]} />
        <Lightformer form="rect" intensity={1.8} color="#FFFFFF" position={[4, 2, 2]} scale={[3, 6, 1]} />
      </Environment>

      {/* Main Lens & Handle Composite Group */}
      <group ref={lensGroupRef} position={[0, 0.05, 0]}>
        {/* Outer Metal Bezel */}
        <mesh>
          <torusGeometry args={[1.42, 0.13, 28, 72]} />
          <meshStandardMaterial color="#0A56F0" metalness={0.85} roughness={0.22} />
        </mesh>
        {/* Inner Cyan Accent Ring */}
        <mesh position={[0, 0, 0.06]}>
          <torusGeometry args={[1.31, 0.03, 16, 64]} />
          <meshStandardMaterial color="#6BE3FF" metalness={0.65} roughness={0.18} emissive="#17BEFF" emissiveIntensity={0.45} />
        </mesh>

        {/* Optical Glass Lens */}
        <mesh>
          <cylinderGeometry args={[1.3, 1.3, 0.12, 64]} />
          {isSoftwareGl ? (
            <meshPhysicalMaterial
              color="#6BE3FF"
              transparent
              opacity={0.28}
              roughness={0.12}
              metalness={0.05}
              clearcoat={1}
            />
          ) : (
            <MeshTransmissionMaterial
              backside
              samples={4}
              resolution={256}
              thickness={0.45}
              roughness={0.08}
              ior={1.45}
              chromaticAberration={0.045}
              anisotropy={0.1}
              color="#d8f4ff"
              attenuationColor="#17BEFF"
              attenuationDistance={2.2}
            />
          )}
        </mesh>

        {/* Magnifying Glass Handle */}
        <group position={[1.38, -1.38, 0]} rotation={[0, 0, Math.PI / 4]}>
          <mesh position={[0, 0.36, 0]}>
            <cylinderGeometry args={[0.14, 0.16, 0.24, 24]} />
            <meshStandardMaterial color="#6BE3FF" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[0, -0.35, 0]}>
            <cylinderGeometry args={[0.13, 0.16, 1.24, 28]} />
            <meshStandardMaterial color="#021A6E" metalness={0.55} roughness={0.35} />
          </mesh>
          <mesh position={[0, -1.0, 0]}>
            <sphereGeometry args={[0.16, 24, 16]} />
            <meshStandardMaterial color="#17BEFF" metalness={0.75} roughness={0.2} />
          </mesh>
        </group>

        {/* Briefcase inside Lens (RoundedBox + arched handle + clasp) */}
        <group ref={briefcaseRef} position={[0, -0.08, -0.45]}>
          <RoundedBox args={[0.92, 0.62, 0.32]} radius={0.09} smoothness={4}>
            <meshStandardMaterial color="#F4F8FF" roughness={0.32} metalness={0.18} />
          </RoundedBox>
          {/* Clasp */}
          <RoundedBox args={[0.2, 0.14, 0.36]} radius={0.03} smoothness={2} position={[0, 0.04, 0.02]}>
            <meshStandardMaterial color="#17BEFF" roughness={0.2} metalness={0.7} emissive="#17BEFF" emissiveIntensity={0.25} />
          </RoundedBox>
          {/* Briefcase Arch Handle */}
          <mesh position={[0, 0.33, 0]}>
            <torusGeometry args={[0.19, 0.045, 16, 32, Math.PI]} />
            <meshStandardMaterial color="#0A56F0" roughness={0.25} metalness={0.75} />
          </mesh>
        </group>
      </group>

      {/* Requests Board plane revealed during the Dive */}
      <mesh ref={boardRef} position={[0, 0, -1.65]}>
        <planeGeometry args={[3.4, 2.26]} />
        <meshBasicMaterial map={boardTexture} transparent opacity={0} />
      </mesh>

      {/* Floating Glass Task Cards ("Пример") */}
      <Float speed={1.6} rotationIntensity={0.18} floatIntensity={0.35}>
        <mesh ref={cardLeftRef} position={[-2.55, 0.55, -0.4]} rotation={[0, 0.25, -0.06]}>
          <planeGeometry args={[1.55, 0.85]} />
          <meshStandardMaterial map={cardTextures[0]} transparent opacity={0.94} roughness={0.25} metalness={0.1} />
        </mesh>
      </Float>

      <Float speed={1.8} rotationIntensity={0.18} floatIntensity={0.35}>
        <mesh ref={cardRightRef} position={[2.55, -0.25, -0.3]} rotation={[0, -0.25, 0.06]}>
          <planeGeometry args={[1.55, 0.85]} />
          <meshStandardMaterial map={cardTextures[1]} transparent opacity={0.94} roughness={0.25} metalness={0.1} />
        </mesh>
      </Float>

      <Float speed={1.5} rotationIntensity={0.15} floatIntensity={0.3}>
        <mesh ref={cardTopRef} position={[0.2, 1.9, -0.9]} rotation={[0.1, -0.08, 0.03]}>
          <planeGeometry args={[1.45, 0.8]} />
          <meshStandardMaterial map={cardTextures[2]} transparent opacity={0.9} roughness={0.25} metalness={0.1} />
        </mesh>
      </Float>

      {/* ~220 Cyan Sparkles */}
      <Sparkles count={220} scale={8} size={2.2} speed={0.35} opacity={0.75} color="#17BEFF" />
    </group>
  );
};

export const FindyLens: React.FC<FindyLensProps> = ({ diveRef, onPerformanceDegrade }) => {
  const { isFull, hasWebGL } = useMotionMode();
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [isSoftwareGl] = useState(() => detectSoftwareGl());

  useEffect(() => {
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setInView(entries[0]?.isIntersecting ?? false);
      },
      { rootMargin: '240px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (!isFull || !hasWebGL) {
    return <FindyLensPoster />;
  }

  return (
    <div
      ref={containerRef}
      data-testid="findy-lens-canvas-wrap"
      className="relative w-full h-full min-h-[340px]"
    >
      <ErrorBoundary fallback={<FindyLensPoster />}>
        {inView ? (
          <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [0, 0, 6], fov: 42 }}
            frameloop={inView && tabVisible ? 'always' : 'never'}
            gl={{ antialias: !isSoftwareGl, alpha: true, powerPreference: 'high-performance' }}
            style={{ width: '100%', height: '100%' }}
          >
            <PerformanceMonitor
              onDecline={() => {
                onPerformanceDegrade?.();
              }}
            />
            <SceneContent
              diveRef={diveRef}
              isSoftwareGl={isSoftwareGl}
              exampleBadge={t.hero.exampleBadge}
            />
          </Canvas>
        ) : (
          <FindyLensPoster />
        )}
      </ErrorBoundary>
    </div>
  );
};
