export type QualityTier = 'high' | 'mid' | 'low';

export interface QualityProbeInput {
  cores?: number;
  memory?: number;
  coarsePointer?: boolean;
  viewportWidth?: number;
  mobileUa?: boolean;
  saveData?: boolean;
}

export function readQualityProbeInput(): QualityProbeInput {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      cores: 8,
      memory: 8,
      coarsePointer: false,
      viewportWidth: 1440,
      mobileUa: false,
      saveData: false,
    };
  }

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };

  return {
    cores: nav.hardwareConcurrency ?? 8,
    memory: nav.deviceMemory ?? 8,
    coarsePointer:
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(pointer: coarse)').matches
        : false,
    viewportWidth: window.visualViewport?.width ?? window.innerWidth,
    mobileUa: /Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent || ''),
    saveData: Boolean(nav.connection?.saveData),
  };
}

export function detectQualityTier(input: QualityProbeInput = readQualityProbeInput()): QualityTier {
  const cores = input.cores ?? 8;
  const memory = input.memory ?? 8;
  const coarsePointer = Boolean(input.coarsePointer);
  const viewportWidth = input.viewportWidth ?? 1440;
  const mobileUa = Boolean(input.mobileUa);
  const saveData = Boolean(input.saveData);

  // Mobile phones (360-430px), coarse touch devices, save-data, or constrained hardware -> low
  if (
    saveData ||
    coarsePointer ||
    mobileUa ||
    viewportWidth < 768 ||
    cores <= 2 ||
    memory <= 2
  ) {
    return 'low';
  }

  if (cores <= 4 || memory <= 4) {
    return 'mid';
  }

  return 'high';
}

export function downgradeTier(tier: QualityTier): QualityTier {
  if (tier === 'high') return 'mid';
  return 'low';
}
