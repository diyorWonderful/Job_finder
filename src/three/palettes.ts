import type { AppRoute, Theme } from '../config';

export type SectionPaletteKey = 'hero' | 'earn' | 'board' | 'scanner' | 'safety' | 'finale';

export interface PalettePreset {
  key: SectionPaletteKey;
  color1: string;
  color2: string;
  color3: string;
  uSpeed: number;
  uStrength: number;
  uDensity: number;
  reflection: number;
  brightness: number;
  cAzimuthAngle: number;
  cPolarAngle: number;
  cDistance: number;
  calmStatic: boolean;
  cssBackground: string;
  tintCss: string;
  tintBorderCss: string;
  tintGlowCss: string;
}

export interface RgbColor {
  r: number; // 0..1
  g: number; // 0..1
  b: number; // 0..1
}

interface OklabColor {
  L: number;
  a: number;
  b: number;
}

export const DARK_PALETTES: Record<SectionPaletteKey, PalettePreset> = {
  hero: {
    key: 'hero',
    color1: '#0A63FF',
    color2: '#0238B4',
    color3: '#021A6E',
    uSpeed: 0.15,
    uStrength: 1.6,
    uDensity: 1.2,
    reflection: 0.1,
    brightness: 1.1,
    cAzimuthAngle: 170,
    cPolarAngle: 80,
    cDistance: 3.6,
    calmStatic: false,
    cssBackground:
      'radial-gradient(1200px 800px at 20% 10%, rgba(10, 99, 255, 0.35), transparent), linear-gradient(135deg, #0A63FF, #0238B4 55%, #021A6E)',
    tintCss: 'rgba(2, 26, 110, 0.68)',
    tintBorderCss: 'rgba(107, 227, 255, 0.28)',
    tintGlowCss: 'rgba(23, 190, 255, 0.22)',
  },
  earn: {
    key: 'earn',
    color1: '#17BEFF',
    color2: '#0A56F0',
    color3: '#022688',
    uSpeed: 0.16,
    uStrength: 1.45,
    uDensity: 1.25,
    reflection: 0.12,
    brightness: 1.12,
    cAzimuthAngle: 178,
    cPolarAngle: 76,
    cDistance: 3.4,
    calmStatic: false,
    cssBackground:
      'radial-gradient(1100px 760px at 78% 18%, rgba(23, 190, 255, 0.16), transparent), linear-gradient(140deg, #0A56F0 0%, #0238B4 52%, #021A6E 100%)',
    tintCss: 'rgba(3, 38, 128, 0.66)',
    tintBorderCss: 'rgba(23, 190, 255, 0.36)',
    tintGlowCss: 'rgba(107, 227, 255, 0.26)',
  },
  board: {
    key: 'board',
    color1: '#0745BD',
    color2: '#022A8E',
    color3: '#02155C',
    uSpeed: 0.11,
    uStrength: 1.1,
    uDensity: 1.05,
    reflection: 0.08,
    brightness: 0.98,
    cAzimuthAngle: 164,
    cPolarAngle: 84,
    cDistance: 3.8,
    calmStatic: false,
    cssBackground:
      'radial-gradient(1000px 720px at 22% 30%, rgba(10, 86, 240, 0.24), transparent), linear-gradient(160deg, #032682 0%, #021B6B 55%, #020F4A 100%)',
    tintCss: 'rgba(2, 22, 86, 0.72)',
    tintBorderCss: 'rgba(107, 227, 255, 0.22)',
    tintGlowCss: 'rgba(10, 99, 255, 0.16)',
  },
  scanner: {
    key: 'scanner',
    color1: '#0B52D6',
    color2: '#022D94',
    color3: '#02155A',
    uSpeed: 0.1,
    uStrength: 1.05,
    uDensity: 1.0,
    reflection: 0.08,
    brightness: 0.96,
    cAzimuthAngle: 175,
    cPolarAngle: 86,
    cDistance: 3.9,
    calmStatic: false,
    cssBackground:
      'radial-gradient(1000px 720px at 74% 32%, rgba(23, 190, 255, 0.09), transparent), linear-gradient(160deg, #03237B 0%, #021862 55%, #020F4A 100%)',
    tintCss: 'rgba(2, 20, 80, 0.74)',
    tintBorderCss: 'rgba(107, 227, 255, 0.2)',
    tintGlowCss: 'rgba(23, 190, 255, 0.14)',
  },
  safety: {
    key: 'safety',
    color1: '#05329B',
    color2: '#021E72',
    color3: '#020F4A',
    uSpeed: 0,
    uStrength: 0.8,
    uDensity: 1.0,
    reflection: 0.05,
    brightness: 0.92,
    cAzimuthAngle: 170,
    cPolarAngle: 82,
    cDistance: 3.8,
    calmStatic: true,
    cssBackground:
      'radial-gradient(1100px 780px at 30% 20%, rgba(10, 86, 240, 0.2), transparent), linear-gradient(165deg, #021A6E 0%, #021357 55%, #020F4A 100%)',
    tintCss: 'rgba(2, 18, 72, 0.78)',
    tintBorderCss: 'rgba(107, 227, 255, 0.2)',
    tintGlowCss: 'rgba(10, 86, 240, 0.12)',
  },
  finale: {
    key: 'finale',
    color1: '#17BEFF',
    color2: '#0A63FF',
    color3: '#02268B',
    uSpeed: 0.16,
    uStrength: 1.7,
    uDensity: 1.3,
    reflection: 0.14,
    brightness: 1.14,
    cAzimuthAngle: 162,
    cPolarAngle: 75,
    cDistance: 3.25,
    calmStatic: false,
    cssBackground:
      'radial-gradient(1200px 800px at 50% 80%, rgba(23, 190, 255, 0.34), transparent), linear-gradient(145deg, #0A63FF 0%, #0238B4 52%, #020F4A 100%)',
    tintCss: 'rgba(4, 34, 124, 0.72)',
    tintBorderCss: 'rgba(23, 190, 255, 0.38)',
    tintGlowCss: 'rgba(23, 190, 255, 0.28)',
  },
};

export const LIGHT_PALETTES: Record<SectionPaletteKey, PalettePreset> = {
  hero: {
    key: 'hero',
    color1: '#DCEBFF',
    color2: '#C7E0FF',
    color3: '#EEF4FF',
    uSpeed: 0.14,
    uStrength: 1.35,
    uDensity: 1.15,
    reflection: 0.08,
    brightness: 1.2,
    cAzimuthAngle: 170,
    cPolarAngle: 80,
    cDistance: 3.6,
    calmStatic: false,
    cssBackground:
      'radial-gradient(1100px 760px at 20% 10%, rgba(23, 190, 255, 0.22), transparent), linear-gradient(135deg, #EEF4FF 0%, #DFECFF 55%, #CEE2FF 100%)',
    tintCss: 'rgba(241, 247, 255, 0.78)',
    tintBorderCss: 'rgba(10, 86, 240, 0.24)',
    tintGlowCss: 'rgba(10, 99, 255, 0.16)',
  },
  earn: {
    key: 'earn',
    color1: '#CBEAFF',
    color2: '#DFEEFF',
    color3: '#EEF5FF',
    uSpeed: 0.15,
    uStrength: 1.3,
    uDensity: 1.2,
    reflection: 0.09,
    brightness: 1.2,
    cAzimuthAngle: 178,
    cPolarAngle: 76,
    cDistance: 3.4,
    calmStatic: false,
    cssBackground:
      'radial-gradient(1100px 760px at 78% 18%, rgba(23, 190, 255, 0.14), transparent), linear-gradient(140deg, #EAF4FF 0%, #D9ECFF 55%, #C9E2FF 100%)',
    tintCss: 'rgba(232, 245, 255, 0.8)',
    tintBorderCss: 'rgba(23, 190, 255, 0.34)',
    tintGlowCss: 'rgba(23, 190, 255, 0.2)',
  },
  board: {
    key: 'board',
    color1: '#E5EFFF',
    color2: '#DAE8FF',
    color3: '#EEF4FF',
    uSpeed: 0.1,
    uStrength: 0.95,
    uDensity: 1.05,
    reflection: 0.06,
    brightness: 1.15,
    cAzimuthAngle: 164,
    cPolarAngle: 84,
    cDistance: 3.8,
    calmStatic: false,
    cssBackground:
      'radial-gradient(1000px 720px at 22% 30%, rgba(10, 99, 255, 0.11), transparent), linear-gradient(160deg, #EEF4FF 0%, #E7F0FF 55%, #DCE9FF 100%)',
    tintCss: 'rgba(244, 248, 255, 0.82)',
    tintBorderCss: 'rgba(10, 86, 240, 0.2)',
    tintGlowCss: 'rgba(10, 86, 240, 0.12)',
  },
  scanner: {
    key: 'scanner',
    color1: '#E3EEFF',
    color2: '#D8E7FF',
    color3: '#EDF4FF',
    uSpeed: 0.1,
    uStrength: 0.95,
    uDensity: 1.0,
    reflection: 0.06,
    brightness: 1.15,
    cAzimuthAngle: 175,
    cPolarAngle: 86,
    cDistance: 3.9,
    calmStatic: false,
    cssBackground:
      'radial-gradient(1000px 720px at 74% 32%, rgba(23, 190, 255, 0.07), transparent), linear-gradient(160deg, #EEF4FF 0%, #E4EEFF 55%, #DAE8FF 100%)',
    tintCss: 'rgba(244, 248, 255, 0.82)',
    tintBorderCss: 'rgba(10, 86, 240, 0.2)',
    tintGlowCss: 'rgba(23, 190, 255, 0.12)',
  },
  safety: {
    key: 'safety',
    color1: '#E9F1FF',
    color2: '#DFEBFD',
    color3: '#EEF4FF',
    uSpeed: 0,
    uStrength: 0.7,
    uDensity: 1.0,
    reflection: 0.04,
    brightness: 1.12,
    cAzimuthAngle: 170,
    cPolarAngle: 82,
    cDistance: 3.8,
    calmStatic: true,
    cssBackground:
      'radial-gradient(1000px 760px at 30% 20%, rgba(10, 86, 240, 0.08), transparent), linear-gradient(165deg, #EEF4FF 0%, #E6EFFC 55%, #DDE8FA 100%)',
    tintCss: 'rgba(246, 249, 255, 0.86)',
    tintBorderCss: 'rgba(2, 56, 180, 0.18)',
    tintGlowCss: 'rgba(10, 86, 240, 0.1)',
  },
  finale: {
    key: 'finale',
    color1: '#C5E4FF',
    color2: '#D7E9FF',
    color3: '#ECF4FF',
    uSpeed: 0.15,
    uStrength: 1.4,
    uDensity: 1.2,
    reflection: 0.1,
    brightness: 1.2,
    cAzimuthAngle: 162,
    cPolarAngle: 75,
    cDistance: 3.25,
    calmStatic: false,
    cssBackground:
      'radial-gradient(1200px 800px at 50% 80%, rgba(23, 190, 255, 0.28), transparent), linear-gradient(145deg, #E2EEFF 0%, #CFE4FF 52%, #C0DBFF 100%)',
    tintCss: 'rgba(232, 243, 255, 0.8)',
    tintBorderCss: 'rgba(10, 99, 255, 0.3)',
    tintGlowCss: 'rgba(23, 190, 255, 0.24)',
  },
};

export const SECTION_TO_PALETTE: Record<string, SectionPaletteKey> = {
  hero: 'hero',
  roadmap: 'earn',
  checklist: 'earn',
  board: 'board',
  scanner: 'scanner',
  safety: 'safety',
  stages: 'board',
  roles: 'scanner',
  academy: 'earn',
  faq: 'scanner',
  'site-footer': 'finale',
};

export function isCalmRoute(route: AppRoute): boolean {
  return route === '/rules' || route === '/safety' || route === '/privacy' || route === '/support';
}

export function getPaletteForSection(sectionId: string, theme: Theme): PalettePreset {
  const key = SECTION_TO_PALETTE[sectionId] ?? 'hero';
  return theme === 'dark' ? DARK_PALETTES[key] : LIGHT_PALETTES[key];
}

export function getPaletteByKey(key: SectionPaletteKey, theme: Theme): PalettePreset {
  return theme === 'dark' ? DARK_PALETTES[key] : LIGHT_PALETTES[key];
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function hexToRgb(hex: string): RgbColor {
  const clean = hex.trim().replace('#', '');
  const expanded =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) {
    return { r: 0.04, g: 0.39, b: 1 };
  }
  const num = parseInt(expanded, 16);
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  const cl = clamp01(c);
  return cl <= 0.0031308 ? 12.92 * cl : 1.055 * Math.pow(cl, 1 / 2.4) - 0.055;
}

export function rgbToOklab(rgb: RgbColor): OklabColor {
  const r = srgbToLinear(rgb.r);
  const g = srgbToLinear(rgb.g);
  const b = srgbToLinear(rgb.b);

  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

export function oklabToRgb(lab: OklabColor): RgbColor {
  const l_ = lab.L + 0.3963377774 * lab.a + 0.2158037573 * lab.b;
  const m_ = lab.L - 0.1055613458 * lab.a - 0.0638541728 * lab.b;
  const s_ = lab.L - 0.0894841775 * lab.a - 1.291485548 * lab.b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  return {
    r: linearToSrgb(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: linearToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: linearToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  };
}

export function lerpColorOklab(from: RgbColor, to: RgbColor, t: number): RgbColor {
  const k = clamp01(t);
  if (k <= 0) return from;
  if (k >= 1) return to;
  const labA = rgbToOklab(from);
  const labB = rgbToOklab(to);
  return oklabToRgb({
    L: labA.L + (labB.L - labA.L) * k,
    a: labA.a + (labB.a - labA.a) * k,
    b: labA.b + (labB.b - labA.b) * k,
  });
}

export function lerpNumber(from: number, to: number, t: number): number {
  const k = clamp01(t);
  return from + (to - from) * k;
}
