export interface WebGLCapabilities {
  supported: boolean;
  softwareRenderer: boolean;
}

let cachedCaps: WebGLCapabilities | null = null;

export function detectWebGL(): WebGLCapabilities {
  if (cachedCaps) return cachedCaps;
  if (typeof document === 'undefined') {
    return { supported: false, softwareRenderer: false };
  }

  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) as WebGLRenderingContext | null);

    if (!gl) {
      cachedCaps = { supported: false, softwareRenderer: false };
      return cachedCaps;
    }

    let softwareRenderer = false;
    try {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const renderer = ext
        ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '')
        : String(gl.getParameter(gl.RENDERER) || '');
      softwareRenderer = /swiftshader|llvmpipe|softpipe|microsoft basic render/i.test(renderer);
    } catch {
      softwareRenderer = false;
    }

    // Immediately release probe context so it never counts against active WebGL budget
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedCaps = { supported: true, softwareRenderer };
    return cachedCaps;
  } catch {
    cachedCaps = { supported: false, softwareRenderer: false };
    return cachedCaps;
  }
}

export function resetWebGLCapabilitiesCacheForTests(): void {
  cachedCaps = null;
}

/**
 * Pure registry enforcing a strict ceiling on simultaneous live WebGL contexts.
 */
export class WebGLBudgetTracker {
  private readonly active = new Set<string>();
  private readonly maxContexts: number;

  constructor(maxContexts = 2) {
    this.maxContexts = maxContexts;
    this.syncDevGlobal();
  }

  private syncDevGlobal(): void {
    if (typeof window !== 'undefined' && import.meta.env?.DEV) {
      (window as unknown as { __jfWebglCount?: number }).__jfWebglCount = this.active.size;
    }
  }

  acquire(id: string): boolean {
    if (this.active.has(id)) return true;
    if (this.active.size >= this.maxContexts) return false;
    this.active.add(id);
    this.syncDevGlobal();
    return true;
  }

  release(id: string): void {
    this.active.delete(id);
    this.syncDevGlobal();
  }

  has(id: string): boolean {
    return this.active.has(id);
  }

  count(): number {
    return this.active.size;
  }

  hasRoom(): boolean {
    return this.active.size < this.maxContexts;
  }

  list(): string[] {
    return Array.from(this.active);
  }
}

export const webglBudget = new WebGLBudgetTracker(2);
