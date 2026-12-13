export const DEFAULT_RECORD_LIMIT = 100;
export const MAX_RECORD_LIMIT = 1000;

export function parseRecordLimit(value: string): number | null {
  if (!/^[0-9]+$/.test(value)) return null;
  const limit = Number(value);
  return Number.isSafeInteger(limit) && limit >= 1 && limit <= MAX_RECORD_LIMIT ? limit : null;
}
