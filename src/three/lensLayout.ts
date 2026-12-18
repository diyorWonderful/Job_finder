export interface LensCameraInput {
  cameraZ: number;
  fovDeg: number;
  aspect: number;
}

export interface LensLayoutResult {
  x: number;
  y: number;
  diameter: number;
  scale: number;
  narrow: boolean;
  visW: number;
  visH: number;
}

// Total bounding diameter of HeroLens composite (ring outer diam 3.08 + angled handle clearance)
export const HERO_LENS_MODEL_SPAN = 3.56;

/**
 * Computes world-space placement and scale for HeroLens from visible camera frustum
 * and hero left-column right edge (px), guaranteeing >= 4% right margin inside viewport.
 */
export function computeLensLayout(
  camera: LensCameraInput,
  stationZ: number,
  textRightPx: number,
  viewportWidthPx: number,
  effectiveScale = 1
): LensLayoutResult {
  const safeViewportW = Math.max(1, viewportWidthPx);
  const safeAspect = Number.isFinite(camera.aspect) && camera.aspect > 0 ? camera.aspect : 16 / 9;
  const safeFov = Number.isFinite(camera.fovDeg) && camera.fovDeg > 0 ? camera.fovDeg : 40;

  const d = Math.max(0.5, Math.abs(camera.cameraZ - stationZ));
  const visH = 2 * d * Math.tan(((safeFov * Math.PI) / 180) / 2);
  const visW = visH * safeAspect;
  const pxToWorld = visW / safeViewportW;

  const freeLeft = (textRightPx + 24) * pxToWorld - visW / 2;
  const freeRight = visW / 2 - 0.04 * visW;
  const availableWidth = freeRight - freeLeft;

  const isNarrowOrZoomed =
    safeViewportW < 900 || effectiveScale >= 1.45 || availableWidth < visW * 0.24;

  if (isNarrowOrZoomed) {
    const diameter = Math.max(0.75, Math.min(visW * 0.52, visH * 0.44));
    const rightEdge = visW / 2 - 0.05 * visW;
    return {
      x: rightEdge - diameter / 2,
      y: 0.14 * visH,
      diameter,
      scale: diameter / HERO_LENS_MODEL_SPAN,
      narrow: true,
      visW,
      visH,
    };
  }

  const diameter = Math.max(0.85, Math.min(availableWidth, visH * 0.66, visW * 0.46));
  return {
    x: freeRight - diameter / 2,
    y: 0.02 * visH,
    diameter,
    scale: diameter / HERO_LENS_MODEL_SPAN,
    narrow: false,
    visW,
    visH,
  };
}
