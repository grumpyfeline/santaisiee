export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LIMITS = {
  displayNameMax: 80,
  namaMax: 100,
  venueMax: 120,
  emailMax: 120,
  locationMax: 80,
  issueMax: 120,
  notesMax: 400,
};

export function sanitizeBoundedString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function clampInteger(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}
