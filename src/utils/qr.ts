import qrcode from 'qrcode-generator';

export interface QrMatrixSvg {
  size: number;
  pathData: string;
}

/**
 * Generates an inline SVG path representing a scannable QR matrix locally with zero network calls.
 */
export function buildQrSvgPath(value: string): QrMatrixSvg | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  try {
    const qr = qrcode(0, 'M');
    qr.addData(trimmed);
    qr.make();

    const count = qr.getModuleCount();
    const parts: string[] = [];

    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          parts.push(`M${c} ${r}h1v1h-1z`);
        }
      }
    }

    return {
      size: count,
      pathData: parts.join(''),
    };
  } catch {
    return null;
  }
}
