import test from 'node:test';
import assert from 'node:assert/strict';
import { createBackup, parseBackup } from '../src/utils/backup.ts';
import {
  MAX_BACKUP_TASKS,
  MAX_TASK_TEXT,
  normalizeTaskText,
  isQuotaError,
} from '../src/utils/limits.ts';

const settings = { darkMode: false, dailyResetTime: '08:00', lastResetDate: null, momentumDays: 2, lastActivityDate: '2026-11-20', treeStage: 1 };
const task = (overrides = {}) => ({
  id: 'a', text: 'Water the plants', priority: 'medium', energyTag: null, status: 'active',
  createdAt: '2026-11-28T10:00:00.000Z', completedAt: null, lifespan: 'none',
  expiresAt: null, carryForwardCount: 0, ...overrides,
});

test('task text is trimmed and capped so storage stays bounded', () => {
  assert.equal(normalizeTaskText('  hello  '), 'hello');
  assert.equal(normalizeTaskText(null), '');
  assert.equal(normalizeTaskText(42), '');

  const huge = 'x'.repeat(MAX_TASK_TEXT + 500);
  assert.equal(normalizeTaskText(huge).length, MAX_TASK_TEXT);

  // Pasted Windows line endings are normalised.
  assert.equal(normalizeTaskText('one\r\ntwo'), 'one\ntwo');
});

test('a backup with an oversized task is rejected', () => {
  const backup = createBackup([task({ text: 'x'.repeat(MAX_TASK_TEXT + 1) })], settings);
  assert.throws(() => parseBackup(JSON.stringify(backup)), /not a valid Peaceful Momentum backup/);
});

test('a backup with too many tasks is rejected before it can fill storage', () => {
  const many = Array.from({ length: MAX_BACKUP_TASKS + 1 }, (_, index) => task({ id: `t${index}` }));
  const backup = createBackup(many, settings);
  assert.throws(() => parseBackup(JSON.stringify(backup)), /not a valid Peaceful Momentum backup/);
});

test('a normal backup still round-trips', () => {
  const backup = createBackup([task()], settings);
  assert.equal(parseBackup(JSON.stringify(backup)).tasks.length, 1);
});

test('storage quota failures are recognised', () => {
  const quota = new Error('The quota has been exceeded.');
  quota.name = 'QuotaExceededError';
  assert.equal(isQuotaError(quota), true);
  assert.equal(isQuotaError(new Error('something else')), false);
  assert.equal(isQuotaError('not an error'), false);
});
