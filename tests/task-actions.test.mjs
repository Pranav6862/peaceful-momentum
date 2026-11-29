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


// The next 200 characters after a marker, which is enough to cover one button's
// own onClick without reaching its neighbour.
const blockStartingAt = (source, marker) => {
  const at = source.indexOf(marker);
  assert.ok(at > -1, `marker not found: ${marker}`);
  return source.slice(at, at + 260);
};

test('removing a task deletes it outright instead of filing it away', async () => {
  const { readFile } = await import('node:fs/promises');
  const app = await readFile('src/App.tsx', 'utf8');
  const handler = /const handleDelete = \(id: string\) => \{[\s\S]*?\n  \};/.exec(app)[0];

  // Removing used to move the task to status 'forgotten', which the drawer
  // displays, so a deleted task looked archived rather than gone.
  assert.doesNotMatch(handler, /moveTaskAside/, 'delete must not file the task aside');
  assert.doesNotMatch(handler, /'forgotten'/, 'delete must not produce a forgotten task');
  assert.doesNotMatch(handler, /'archived'/, 'delete must not produce an archived task');
  assert.match(handler, /prev\.filter\(\(t\) => t\.id !== id\)/, 'delete must drop the task');
});

test('only expiry, archiving and the daily reset file a task away', async () => {
  const { readFile } = await import('node:fs/promises');
  const sources = {
    app: await readFile('src/App.tsx', 'utf8'),
    item: await readFile('src/components/TaskItem.tsx', 'utf8'),
  };

  // The drawer is reached by expiry, the archive button, and the reset choices.
  assert.match(sources.app, /isExpired\(t\) \? \{ \.\.\.t, status: 'forgotten' \}/, 'expiry sweep');
  assert.match(sources.app, /moveTaskAside\(t, 'archived'\)/, 'archive handler');
  assert.match(sources.app, /action === 'archive'/, 'daily reset archive');
  assert.match(sources.app, /action === 'letgo'/, 'daily reset let go');

  // The delete button must call the deleting handler, and the archive button
  // must call the archiving one, so a tap cannot cross over.
  const deleteButton = blockStartingAt(sources.item, 'aria-label="Delete task"');
  assert.match(deleteButton, /onClick=\{handleDelete\}/);
  const archiveButton = blockStartingAt(sources.item, 'aria-label="Archive task"');
  assert.match(archiveButton, /onClick=\{handleArchive\}/);

  // Its copy must not promise a drawer.
  assert.doesNotMatch(sources.item, /Remove to forgotten drawer/);
  assert.doesNotMatch(sources.item, /Remove task to forgotten drawer/);
});

test('the drawer describes what it actually holds', async () => {
  const { readFile } = await import('node:fs/promises');
  const drawer = await readFile('src/components/ForgottenDrawer.tsx', 'utf8');
  assert.match(drawer, /Expired or archived/, 'subtitle must match the real contents');
  assert.doesNotMatch(drawer, /Set aside here, not marked as completed/);
});
