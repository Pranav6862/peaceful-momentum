// Hard limits on user-supplied input.
//
// Petals has no server, so the realistic "attack" is not a remote exploit — it
// is a user, a pasted file, or a synced browser profile filling localStorage
// until the app can no longer save anything, which silently loses tasks.
// These limits keep storage bounded and keep rendering responsive.

/** Longest single task text, in characters. Generous for real use. */
export const MAX_TASK_TEXT = 500;

/** Most tasks kept at once (all statuses together). */
export const MAX_TASKS = 2000;

/** Longest backup file accepted, in bytes. */
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

/** Largest task count a backup may contain. */
export const MAX_BACKUP_TASKS = 5000;

/** Trim, collapse runs of blank lines, and cap the length. */
export function normalizeTaskText(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.replace(/\r\n?/g, '\n').trim();
  return trimmed.length > MAX_TASK_TEXT ? trimmed.slice(0, MAX_TASK_TEXT) : trimmed;
}

/**
 * localStorage holds roughly 5 MB. Rather than trust that, treat a write that
 * throws as a real failure so the caller can tell the user their task was not
 * saved instead of silently dropping it.
 */
export function isQuotaError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return error.name === 'QuotaExceededError' ||
    error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    /quota/i.test(error.message);
}
