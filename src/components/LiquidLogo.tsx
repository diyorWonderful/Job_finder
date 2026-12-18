import React, { useEffect, useRef, useState } from 'react';
import { useMotionMode } from '../motion/MotionProvider';
import { ErrorBoundary } from './ErrorBoundary';
import { webglBudget } from '../utils/webgl';

interface LiquidLogoProps {
  size?: number;
  className?: string;
  interactive?: boolean;
  spreadMode?: boolean;
  label?: string;
}

const VERTEX_SHADER = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    v_uv.y = 1.0 - v_uv.y;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 v_uv;
  uniform sampler2D u_mask;
  uniform float u_time;
  uniform vec2 u_pointer;
  uniform float u_spread;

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
      p *= 2.03;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 pDelta = (v_uv - u_pointer);
    float dist = length(pDelta);
    float ripple = exp(-dist * 5.0) * 0.045;

    float n1 = fbm(v_uv * 4.5 + vec2(u_time * 0.35, -u_time * 0.25));
    float n2 = fbm(v_uv * 8.0 - vec2(u_time * 0.4, u_time * 0.3));
    vec2 warp = vec2(n1 - 0.5, n2 - 0.5) * (0.045 + u_spread * 0.14) + normalize(pDelta + 0.0001) * ripple;

    vec4 maskSample = texture2D(u_mask, clamp(v_uv + warp, 0.0, 1.0));
    float alpha = smoothstep(0.25, 0.65, maskSample.a);
    if (alpha < 0.02) discard;

    // Metallic liquid stripes in JobFinder palette
    float band = sin((v_uv.x * 6.0 + v_uv.y * 4.0 + n1 * 5.2 + u_time * 1.1) * 3.14159);
    float spec = pow(max(0.0, band * 0.5 + 0.5), 3.0);

    vec3 deepBlue = vec3(0.008, 0.102, 0.431); // #021A6E
    vec3 electricBlue = vec3(0.039, 0.337, 0.941); // #0A56F0
    vec3 cyan = vec3(0.090, 0.745, 1.0); // #17BEFF
    vec3 chrome = vec3(0.95, 0.98, 1.0);

    vec3 col = mix(deepBlue, electricBlue, smoothstep(0.2, 0.75, n1));
    col = mix(col, cyan, smoothstep(0.42, 0.88, n2 + ripple * 4.0));
    col = mix(col, chrome, spec * 0.85);

    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

const LiquidLogoInner: React.FC<LiquidLogoProps> = ({
  size = 140,
  className = '',
  interactive = true,
  spreadMode = false,
  label = 'JobFinder',
}) => {
  const { isFull, isSafeMode, hasWebGL } = useMotionMode();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);
  const [inView, setInView] = useState(true);
  const pointerRef = useRef({ x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? false),
      { rootMargin: '80px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!isFull || isSafeMode || !hasWebGL || fallback || !inView) return;
    if (!webglBudget.acquire('liquid-logo')) {
      setFallback(true);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) {
      webglBudget.release('liquid-logo');
      return;
    }

    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true });
    if (!gl) {
      webglBudget.release('liquid-logo');
      setFallback(true);
      return;
    }

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      setFallback(true);
      return;
    }

    const prog = gl.createProgram();
    if (!prog) {
      setFallback(true);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setFallback(true);
      return;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(prog, 'a_pos');
    const uMask = gl.getUniformLocation(prog, 'u_mask');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uPointer = gl.getUniformLocation(prog, 'u_pointer');
    const uSpread = gl.getUniformLocation(prog, 'u_spread');

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // 1x1 transparent placeholder while SVG loads
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));

    let textureReady = false;
    const img = new Image();
    img.onload = () => {
      const off = document.createElement('canvas');
      off.width = 256;
      off.height = 256;
      const octx = off.getContext('2d');
      if (octx) {
        octx.clearRect(0, 0, 256, 256);
        octx.drawImage(img, 0, 0, 256, 256);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off);
        textureReady = true;
      }
    };
    img.onerror = () => setFallback(true);
    img.src = '/brand/logo-mark-mask.svg';

    let rafId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      if (document.hidden) {
        rafId = window.requestAnimationFrame(draw);
        return;
      }
      const p = pointerRef.current;
      p.x += (p.tx - p.x) * 0.12;
      p.y += (p.ty - p.y) * 0.12;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      if (textureReady) {
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(uMask, 0);
        const elapsed = (now - start) / 1000;
        gl.uniform1f(uTime, elapsed);
        gl.uniform2f(uPointer, p.x, p.y);
        gl.uniform1f(uSpread, spreadMode ? Math.min(1, elapsed / 0.4) : 0.0);

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      webglBudget.release('liquid-logo');
    };
  }, [isFull, isSafeMode, hasWebGL, fallback, inView, spreadMode]);

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current.tx = (e.clientX - rect.left) / Math.max(1, rect.width);
    pointerRef.current.ty = (e.clientY - rect.top) / Math.max(1, rect.height);
  };

  if (!isFull || isSafeMode || !hasWebGL || fallback) {
    return (
      <div
        ref={wrapRef}
        className={`relative inline-flex items-center justify-center overflow-hidden rounded-[28px] ${className}`}
        style={{ width: size, height: size }}
        data-testid="liquid-logo-fallback"
      >
        <img
          src="/brand/logo-square.svg"
          alt={label}
          className="w-full h-full object-contain"
          referrerPolicy="no-referrer"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/20 to-transparent opacity-60"
        />
      </div>
    );
  }

  return (
    <div
      ref={wrapRef}
      onPointerMove={onPointerMove}
      onPointerLeave={() => {
        pointerRef.current.tx = 0.5;
        pointerRef.current.ty = 0.5;
      }}
      className={`relative inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      data-testid="liquid-logo-webgl"
    >
      <canvas
        ref={canvasRef}
        width={Math.min(512, size * 2)}
        height={Math.min(512, size * 2)}
        className="w-full h-full"
        aria-label={label}
      />
    </div>
  );
};

export const LiquidLogo: React.FC<LiquidLogoProps> = (props) => {
  const { size = 140, className = '', label = 'JobFinder' } = props;
  return (
    <ErrorBoundary
      fallback={
        <div
          className={`relative inline-flex items-center justify-center overflow-hidden rounded-[28px] ${className}`}
          style={{ width: size, height: size }}
          data-testid="liquid-logo-fallback"
        >
          <img
            src="/brand/logo-square.svg"
            alt={label}
            className="w-full h-full object-contain"
            referrerPolicy="no-referrer"
          />
        </div>
      }
    >
      <LiquidLogoInner {...props} />
    </ErrorBoundary>
  );
};
