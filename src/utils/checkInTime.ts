/** Convert a stored 24-hour time to the parts displayed in Settings. */
export function readCheckInTime(value: string): { hour: number; minute: number; period: 'AM' | 'PM' } {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  const hours = match ? Number(match[1]) : 8;
  return { hour: hours % 12 || 12, minute: match ? Number(match[2]) : 0, period: hours >= 12 ? 'PM' : 'AM' };
}

/** Keep the existing HH:mm storage format used by reminders and backups. */
export function writeCheckInTime(hour: number, minute: number, period: 'AM' | 'PM'): string {
  const hours = (hour % 12) + (period === 'PM' ? 12 : 0);
  return `${String(hours).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/** Clamp a typed value on commit; an empty field keeps the saved value. */
export function clampTimePart(draft: string, min: number, max: number, previous: number): number {
  if (!/^\d+$/.test(draft)) return previous;
  return Math.max(min, Math.min(max, Number(draft)));
}
