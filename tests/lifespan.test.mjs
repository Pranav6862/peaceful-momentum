import test from 'node:test';
import assert from 'node:assert/strict';
import { getExpiresAt } from '../src/utils/taskUtils.ts';
import { createBackup, parseBackup } from '../src/utils/backup.ts';

test('custom minutes, hours and unrestricted days resolve to the right expiry', () => {
  const original = Date.now; Date.now = () => Date.parse('2026-01-01T00:00:00Z');
  try {
    assert.equal(getExpiresAt('custom', undefined, 5), '2026-01-01T00:05:00.000Z');
    assert.equal(getExpiresAt('custom', undefined, 120), '2026-01-01T02:00:00.000Z');
    assert.equal(getExpiresAt('custom', 45), '2026-02-15T00:00:00.000Z');
    assert.equal(getExpiresAt('custom', undefined, Number.MAX_SAFE_INTEGER), null);
    assert.equal(getExpiresAt('custom', undefined, 0), null);
  } finally { Date.now = original; }
});

test('backups preserve minute-based and older custom-day tasks', () => {
  const base = { id: '1', text: 'test', priority: 'low', energyTag: null, status: 'active', createdAt: '2026-01-01T00:00:00.000Z', completedAt: null, lifespan: 'custom', expiresAt: '2026-01-01T00:30:00.000Z', carryForwardCount: 0 };
  const tasks = [{ ...base, customLifespanMinutes: 30 }, { ...base, id: '2', customLifespanDays: 60 }];
  const settings = { darkMode: false, dailyResetTime: '08:00', lastResetDate: null, lastActivityDate: null, momentumDays: 0, treeStage: 0 };
  assert.deepEqual(parseBackup(JSON.stringify(createBackup(tasks, settings))).tasks, tasks);
});

test('remaining time is clear and never says expired before the deadline', async () => {
  const { formatTimeRemaining } = await import('../src/utils/taskUtils.ts');
  const start = Date.parse('2026-01-01T00:00:00Z');
  const deadline = new Date(start + (25 * 60 + 1) * 60_000).toISOString();
  assert.equal(formatTimeRemaining(deadline, start), 'Set aside in about 1d 1h');
  assert.equal(formatTimeRemaining(deadline, start + 24 * 60 * 60_000), 'Set aside in about 1h 1m');
  assert.equal(formatTimeRemaining(deadline, Date.parse(deadline) - 30_000), 'Set aside in under a minute');
  assert.equal(formatTimeRemaining(deadline, Date.parse(deadline)), 'Moving to the drawer');
  assert.equal(formatTimeRemaining('invalid', start), null);
});
