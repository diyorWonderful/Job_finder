import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { MeshTransmissionMaterial, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useMotionMode } from '../motion/MotionProvider';
import { useViewportWatch } from '../utils/viewportWatch';
import { webglBudget } from '../utils/webgl';

const LOGO_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const LOGO_FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 vUv;
  uniform sampler2D uMask;
  uniform float uMaskReady;
  uniform float uTime;
  uniform vec2 uPointer;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.04;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    if (uMaskReady < 0.5) {
      discard;
    }

    vec2 pDelta = vUv - uPointer;
    float dist = length(pDelta);
    float ripple = exp(-dist * 5.2) * 0.055;

    float n1 = fbm(vUv * 4.2 + vec2(uTime * 0.28, -uTime * 0.22));
    float n2 = fbm(vUv * 7.5 - vec2(uTime * 0.34, uTime * 0.26));
    vec2 warp = vec2(n1 - 0.5, n2 - 0.5) * 0.045 + normalize(pDelta + 0.0001) * ripple;

    vec4 maskSample = texture2D(uMask, clamp(vUv + warp, 0.0, 1.0));
    float alpha = smoothstep(0.24, 0.66, maskSample.a);
    if (alpha < 0.02) discard;

    float band = sin((vUv.x * 5.4 + vUv.y * 3.8 + n1 * 4.8 + uTime * 0.95) * 3.14159);
    float spec = pow(max(0.0, band * 0.5 + 0.5), 3.0);

    vec3 deepBlue = vec3(0.008, 0.102, 0.431);  // #021A6E
    vec3 electricBlue = vec3(0.039, 0.388, 1.0); // #0A63FF
    vec3 cyanLight = vec3(0.420, 0.890, 1.0);   // #6BE3FF
    vec3 chrome = vec3(0.95, 0.985, 1.0);

    vec3 col = mix(deepBlue, electricBlue, smoothstep(0.2, 0.72, n1));
    col = mix(col, cyanLight, smoothstep(0.42, 0.86, n2 + ripple * 4.0));
    col = mix(col, chrome, spec * 0.82);

    gl_FragColor = vec4(col, alpha);
  }
`;

interface LiquidLogoPlaneProps {
  pointerRef: React.MutableRefObject<{ x: number; y: number; tx: number; ty: number }>;
  isSoftwareGl: boolean;
  onReady: () => void;
  onLost: () => void;
}

const FooterSceneContent: React.FC<LiquidLogoPlaneProps> = ({
  pointerRef,
  isSoftwareGl,
  onReady,
  onLost,
}) => {
  const { gl } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const torusRef = useRef<THREE.Mesh>(null);
  const maskReadyRef = useRef(0);
  const readyEmittedRef = useRef(false);

  const maskTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  }, []);

  const shaderMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: LOGO_VERTEX_SHADER,
      fragmentShader: LOGO_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uMask: { value: maskTexture },
        uMaskReady: { value: 0 },
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      },
    });
  }, [maskTexture]);

  useEffect(() => {
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (!active) return;
      const canvas = maskTexture.image as HTMLCanvasElement;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        maskTexture.needsUpdate = true;
        maskReadyRef.current = 1;
        shaderMaterial.uniforms.uMaskReady.value = 1;
      }
    };
    img.onerror = () => {
      if (active) onLost();
    };
    img.src = '/brand/logo-mark-mask.svg';

    return () => {
      active = false;
      maskTexture.dispose();
      shaderMaterial.dispose();
    };
  }, [maskTexture, shaderMaterial, onLost]);

  useEffect(() => {
    webglBudget.acquire('footer-logo');
    const canvas = gl.domElement;

    const handleLost = (ev: Event) => {
      ev.preventDefault();
      onLost();
    };
    const handleRestored = () => {
      readyEmittedRef.current = false;
    };

    canvas.addEventListener('webglcontextlost', handleLost, false);
    canvas.addEventListener('webglcontextrestored', handleRestored, false);

    return () => {
      canvas.removeEventListener('webglcontextlost', handleLost, false);
      canvas.removeEventListener('webglcontextrestored', handleRestored, false);
      webglBudget.release('footer-logo');
    };
  }, [gl, onLost]);

  useFrame((state, delta) => {
    if (!readyEmittedRef.current && maskReadyRef.current > 0.5) {
      readyEmittedRef.current = true;
      onReady();
    }

    const p = pointerRef.current;
    p.x += (p.tx - p.x) * Math.min(1, delta * 8);
    p.y += (p.ty - p.y) * Math.min(1, delta * 8);

    shaderMaterial.uniforms.uTime.value = state.clock.getElapsedTime();
    (shaderMaterial.uniforms.uPointer.value as THREE.Vector2).set(p.x, p.y);

    if (groupRef.current) {
      const targetRx = (0.5 - p.y) * 0.24;
      const targetRy = (p.x - 0.5) * 0.28;
      groupRef.current.rotation.x += (targetRx - groupRef.current.rotation.x) * Math.min(1, delta * 5);
      groupRef.current.rotation.y += (targetRy - groupRef.current.rotation.y) * Math.min(1, delta * 5);
    }

    if (torusRef.current) {
      torusRef.current.rotation.z = Math.sin(state.clock.getElapsedTime() * 0.4) * 0.08;
    }
  });

  return (
    <>
      <ambientLight intensity={1.1} color="#DCEBFF" />
      <directionalLight position={[3, 4, 5]} intensity={2.2} color="#FFFFFF" />
      <directionalLight position={[-3, -2, 3]} intensity={1.3} color="#17BEFF" />

      <group ref={groupRef}>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[2.15, 2.15]} />
          <primitive object={shaderMaterial} attach="material" />
        </mesh>

        {/* Glass Torus Rim around Logo */}
        <mesh ref={torusRef}>
          <torusGeometry args={[1.22, 0.075, 24, 64]} />
          {isSoftwareGl ? (
            <meshPhysicalMaterial
              color="#6BE3FF"
              metalness={0.12}
              roughness={0.08}
              clearcoat={1}
              clearcoatRoughness={0.06}
              transparent
              opacity={0.44}
            />
          ) : (
            <MeshTransmissionMaterial
              samples={4}
              resolution={128}
              thickness={0.35}
              roughness={0.08}
              chromaticAberration={0.06}
              ior={1.45}
              color="#BAEFFF"
              transparent
              opacity={0.92}
            />
          )}
        </mesh>
      </group>

      <Sparkles
        count={80}
        scale={[3.1, 3.1, 1.4]}
        size={2.2}
        speed={0.35}
        opacity={0.78}
        color="#6BE3FF"
      />
    </>
  );
};

interface FooterLogoCanvasImplProps {
  paused: boolean;
  label: string;
  onReady: () => void;
  onLost: () => void;
}

const FooterLogoCanvasImpl: React.FC<FooterLogoCanvasImplProps> = ({
  paused,
  label,
  onReady,
  onLost,
}) => {
  const { isSoftwareGl } = useMotionMode();
  const viewport = useViewportWatch();
  const pointerRef = useRef({ x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 });
  const [hovered, setHovered] = useState(false);

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current.tx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    pointerRef.current.ty = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / Math.max(1, rect.height)));
  };

  return (
    <div
      onPointerMove={onPointerMove}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => {
        setHovered(false);
        pointerRef.current.tx = 0.5;
        pointerRef.current.ty = 0.5;
      }}
      data-hovered={hovered ? 'true' : 'false'}
      data-testid="footer-logo-r3f"
      aria-label={label}
      className="w-full h-full relative"
    >
      <Canvas
        dpr={viewport.effectiveDpr}
        frameloop={paused ? 'never' : 'always'}
        camera={{ position: [0, 0, 3.6], fov: 40 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        className="w-full h-full block"
      >
        <FooterSceneContent
          pointerRef={pointerRef}
          isSoftwareGl={isSoftwareGl}
          onReady={onReady}
          onLost={onLost}
        />
      </Canvas>
    </div>
  );
};

export default FooterLogoCanvasImpl;
