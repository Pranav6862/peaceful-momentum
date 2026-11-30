import type { AppSettings, Task } from '../types';
import { MAX_BACKUP_TASKS, MAX_TASK_TEXT } from './limits.ts';

// The `app` marker stays "Petals": it is the value written into every
// backup file already exported, and changing it would reject them all.
export interface PetalsBackup {
  app: 'Petals';
  version: 1;
  exportedAt: string;
  tasks: Task[];
  settings: AppSettings;
}

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const oneOf = (value: unknown, choices: readonly string[]) =>
  typeof value === 'string' && choices.includes(value);
const nonNegativeInteger = (value: unknown) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const timestamp = (value: unknown) =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value.slice(0, 10);
const nullableTimestamp = (value: unknown) => value === null || timestamp(value);
const date = (value: unknown) => value === null || (
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
);

function validTask(value: unknown): value is Task {
  if (!record(value)) return false;
  return typeof value.id === 'string' && value.id.length > 0 &&
    typeof value.text === 'string' && value.text.trim().length > 0 &&
    value.text.length <= MAX_TASK_TEXT &&
    oneOf(value.priority, ['low', 'medium', 'high']) &&
    (value.energyTag === null || oneOf(value.energyTag, ['⚡ High Energy', '🌙 Low Energy', '🧠 Deep Focus', '⏱ Quick Task', '🎨 Creative', '📦 Admin'])) &&
    oneOf(value.status, ['active', 'completed', 'archived', 'forgotten']) &&
    timestamp(value.createdAt) && nullableTimestamp(value.completedAt) &&
    oneOf(value.lifespan, ['none', '1day', '3days', '1week', 'custom']) &&
    (value.customLifespanDays === undefined || (nonNegativeInteger(value.customLifespanDays) && (value.customLifespanDays as number) > 0)) &&
    (value.customLifespanMinutes === undefined || (nonNegativeInteger(value.customLifespanMinutes) && (value.customLifespanMinutes as number) > 0)) &&
    nullableTimestamp(value.expiresAt) && nonNegativeInteger(value.carryForwardCount) &&
    (value.notes === undefined || typeof value.notes === 'string');
}

function validSettings(value: unknown): value is AppSettings {
  if (!record(value)) return false;
  return typeof value.darkMode === 'boolean' &&
    (value.biggerText === undefined || typeof value.biggerText === 'boolean') &&
    (value.clickSounds === undefined || typeof value.clickSounds === 'boolean') &&
    (value.clickVolume === undefined || (nonNegativeInteger(value.clickVolume) && (value.clickVolume as number) <= 100)) &&
    typeof value.dailyResetTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value.dailyResetTime) &&
    date(value.lastResetDate) && date(value.lastActivityDate) &&
    nonNegativeInteger(value.momentumDays) && nonNegativeInteger(value.treeStage) && (value.treeStage as number) <= 3;
}

export function createBackup(tasks: Task[], settings: AppSettings): PetalsBackup {
  return { app: 'Petals', version: 1, exportedAt: new Date().toISOString(), tasks, settings };
}

export function parseBackup(text: string): PetalsBackup {
  const value: unknown = JSON.parse(text);
  if (!record(value) || value.app !== 'Petals' || value.version !== 1 ||
      !timestamp(value.exportedAt) || !Array.isArray(value.tasks) ||
      value.tasks.length > MAX_BACKUP_TASKS ||
      !value.tasks.every(validTask) || !validSettings(value.settings) ||
      new Set(value.tasks.map((task: Task) => task.id)).size !== value.tasks.length) {
    throw new Error('This is not a valid Peaceful Momentum backup.');
  }
  return value as unknown as PetalsBackup;
}

// Commit both values before updating the UI. If either write fails, put the old
// values back so a failed restore cannot silently leave a half-restored garden.
export function saveBackup(storage: Storage, backup: PetalsBackup): void {
  const entries = [
    ['petals-tasks', JSON.stringify(backup.tasks)],
    ['petals-settings', JSON.stringify(backup.settings)],
  ] as const;
  const old = entries.map(([key]) => storage.getItem(key));
  let written = 0;
  try {
    for (const [key, value] of entries) {
      storage.setItem(key, value);
      written++;
    }
  } catch (error) {
    try {
      for (let i = written - 1; i >= 0; i--) {
        if (old[i] === null) storage.removeItem(entries[i][0]);
        else storage.setItem(entries[i][0], old[i]!);
      }
    } catch {
      throw new Error('Restore could not finish and the previous data could not be fully recovered.');
    }
    throw error;
  }
}
