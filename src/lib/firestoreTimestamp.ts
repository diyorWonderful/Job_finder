export interface TimestampLike {
  toDate: () => Date;
}

export interface SerializedTimestamp {
  seconds: number;
  nanoseconds?: number;
}

function isTimestampLike(value: unknown): value is TimestampLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as TimestampLike).toDate === 'function'
  );
}

function isSerializedTimestamp(value: unknown): value is SerializedTimestamp {
  return (
    typeof value === 'object' &&
    value !== null &&
    'seconds' in value &&
    typeof (value as SerializedTimestamp).seconds === 'number'
  );
}

/**
 * Single conversion helper: Firestore Timestamp / serialized timestamp / Date / string / number -> Date | null.
 */
export function toDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (isTimestampLike(value)) {
    const d = value.toDate();
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (isSerializedTimestamp(value)) {
    const ms = value.seconds * 1000 + Math.floor((value.nanoseconds ?? 0) / 1_000_000);
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'number' || typeof value === 'string') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

/**
 * Single conversion helper: Firestore Timestamp / Date / string / number -> ISO string | null.
 */
export function toIsoString(value: unknown): string | null {
  const d = toDate(value);
  return d ? d.toISOString() : null;
}

/**
 * Converts optional ISO string input into Date | null for writing Firestore Timestamp fields.
 */
export function isoToDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}
