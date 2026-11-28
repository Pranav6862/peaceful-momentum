import test from 'node:test';
import assert from 'node:assert/strict';
import { createBackup, parseBackup, saveBackup } from '../src/utils/backup.ts';

const settings = { darkMode: false, dailyResetTime: '08:00', lastResetDate: null, momentumDays: 2, lastActivityDate: '2026-11-20', treeStage: 1 };
const task = { id: 'one', text: 'A gentle task', priority: 'medium', energyTag: null, status: 'active', createdAt: '2026-11-20T10:00:00.000Z', completedAt: null, lifespan: 'none', expiresAt: null, carryForwardCount: 0 };

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, value); }
  removeItem(key) { this.values.delete(key); }
}

test('backup round trip preserves tasks, forgotten tasks and settings', () => {
  const tasks = [task, { ...task, id: 'two', status: 'forgotten', notes: 'remember' }];
  const backup = parseBackup(JSON.stringify(createBackup(tasks, settings)));
  assert.deepEqual(backup.tasks, tasks);
  assert.deepEqual(backup.settings, settings);
  const storage = new MemoryStorage();
  saveBackup(storage, backup);
  assert.deepEqual(JSON.parse(storage.getItem('petals-tasks')), tasks);
  assert.deepEqual(JSON.parse(storage.getItem('petals-settings')), settings);
});

test('invalid, malformed, future and duplicate backups are rejected', () => {
  const backup = createBackup([task], settings);
  for (const value of ['not json', '{}', JSON.stringify({ ...backup, version: 2 }),
    JSON.stringify({ ...backup, tasks: [task, task] }),
    JSON.stringify({ ...backup, tasks: [{ ...task, createdAt: 'not a date' }] }),
    JSON.stringify({ ...backup, settings: { ...settings, dailyResetTime: '99:99' } })]) {
    assert.throws(() => parseBackup(value));
  }
});

test('a failed second write restores the previous data', () => {
  const storage = new MemoryStorage();
  storage.setItem('petals-tasks', 'old tasks');
  storage.setItem('petals-settings', 'old settings');
  const originalSet = storage.setItem.bind(storage);
  let fail = true;
  storage.setItem = (key, value) => {
    if (key === 'petals-settings' && fail) { fail = false; throw new Error('quota'); }
    originalSet(key, value);
  };
  assert.throws(() => saveBackup(storage, createBackup([task], settings)));
  assert.equal(storage.getItem('petals-tasks'), 'old tasks');
  assert.equal(storage.getItem('petals-settings'), 'old settings');
});

test('bigger text preference survives backup and validates its type', () => {
  const withPreference = { ...settings, biggerText: true };
  const backup = createBackup([task], withPreference);
  assert.equal(parseBackup(JSON.stringify(backup)).settings.biggerText, true);
  assert.throws(() => parseBackup(JSON.stringify({ ...backup, settings: { ...withPreference, biggerText: 'yes' } })));
});
