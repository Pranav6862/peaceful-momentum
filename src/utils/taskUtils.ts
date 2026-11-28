import type { Task, TaskLifespan } from '../types';
import { differenceInDays, differenceInHours, parseISO, format } from 'date-fns';

export function getExpiresAt(lifespan: TaskLifespan, customDays?: number, customMinutes?: number): string | null {
  if (lifespan === 'none') return null;
  const minutes = lifespan === '1day' ? 1440 : lifespan === '3days' ? 4320 :
    lifespan === '1week' ? 10080 : lifespan === 'custom' ? (customMinutes ?? (customDays ? customDays * 1440 : 0)) : 0;
  if (!Number.isSafeInteger(minutes) || minutes <= 0) return null;
  const expiry = Date.now() + minutes * 60_000;
  // Four-digit years keep timestamps compatible with Petals backups.
  if (!Number.isSafeInteger(expiry) || expiry > Date.parse('9999-12-31T23:59:59.999Z')) return null;
  return new Date(expiry).toISOString();
}

// Rounded up to whole minutes so a task never appears expired prematurely.
export function formatTimeRemaining(expiresAt: string, now: number): string | null {
  const remaining = Date.parse(expiresAt) - now;
  if (!Number.isFinite(remaining)) return null;
  if (remaining <= 0) return 'Moving to the drawer';
  if (remaining < 60_000) return 'Set aside in under a minute';
  const minutes = Math.ceil(remaining / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  if (days) return `Set aside in about ${days}d${hours ? ` ${hours}h` : ''}`;
  if (hours) return `Set aside in about ${hours}h${mins ? ` ${mins}m` : ''}`;
  return `Set aside in about ${mins}m`;
}

export function getTaskAge(task: Task): number {
  return differenceInDays(new Date(), parseISO(task.createdAt));
}

export function getTaskAgeHours(task: Task): number {
  return differenceInHours(new Date(), parseISO(task.createdAt));
}

export function getAgingOpacity(task: Task): number {
  const ageDays = getTaskAge(task);
  if (ageDays <= 1) return 1;
  if (ageDays >= 7) return 0.55;
  return Math.max(0.55, 1 - (ageDays - 1) * 0.075);
}

export function getAgingTint(task: Task): number {
  // Returns 0-1 for how much paper-yellow tint to apply
  const ageDays = getTaskAge(task);
  if (ageDays <= 1) return 0;
  if (ageDays >= 7) return 1;
  return Math.min(1, (ageDays - 1) / 6);
}

export function isExpired(task: Task): boolean {
  if (!task.expiresAt) return false;
  return new Date() > parseISO(task.expiresAt);
}

export function formatRelativeDate(isoString: string): string {
  const date = parseISO(isoString);
  const days = differenceInDays(new Date(), date);
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  return format(date, 'MMM d');
}

export function getTodayString(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function shouldTriggerReset(
  resetTime: string,
  lastResetDate: string | null
): boolean {
  const today = getTodayString();
  if (lastResetDate === today) return false;

  const [hours, minutes] = resetTime.split(':').map(Number);
  const now = new Date();
  const resetMoment = new Date();
  resetMoment.setHours(hours, minutes, 0, 0);

  return now >= resetMoment;
}

export function getPriorityColor(priority: Task['priority']): string {
  switch (priority) {
    case 'high': return '#e07070';
    case 'medium': return '#e0a870';
    case 'low': return '#70a8e0';
  }
}

export function getEnergyTagShort(tag: string): string {
  return tag.split(' ')[0];
}

// Removing a task is reversible via the drawer and is never a completion.
export function moveTaskAside(task: Task, status: 'forgotten' | 'archived'): Task {
  return { ...task, status, completedAt: null };
}
