import test from 'node:test';
import assert from 'node:assert/strict';
import { moveTaskAside } from '../src/utils/taskUtils.ts';

test('removing and archiving never mark a task completed', () => {
  for (const status of ['forgotten', 'archived']) {
    for (const originalStatus of ['active', 'completed']) {
      const task = { id: '1', text: 'A task', status: originalStatus, completedAt: originalStatus === 'completed' ? '2026-11-28T10:00:00.000Z' : null };
      const result = moveTaskAside(task, status);
      assert.equal(result.status, status);
      assert.equal(result.completedAt, null);
      assert.equal(result.text, task.text);
      assert.equal(task.status, originalStatus);
    }
  }
});
