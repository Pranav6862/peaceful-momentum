import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('no native browser dialogs remain in the app', async () => {
  const files = ['src/App.tsx', 'src/components/ForgottenDrawer.tsx', 'src/components/SettingsPanel.tsx'];
  for (const file of files) {
    const source = await readFile(file, 'utf8');
    // window.confirm/alert/prompt block the tab and cannot be styled.
    assert.doesNotMatch(source, /window\.(confirm|alert|prompt)\s*\(/, `${file} still uses a native dialog`);
  }
});

test('the confirmation dialog is accessible and safe by default', async () => {
  const dialog = await readFile('src/components/ConfirmDialog.tsx', 'utf8');

  // Announced as a modal dialog with a label and description.
  assert.match(dialog, /role="dialog"/);
  assert.match(dialog, /aria-modal="true"/);
  assert.match(dialog, /aria-labelledby="confirm-title"/);
  assert.match(dialog, /aria-describedby="confirm-description"/);
  // Escape cancels, and focus starts on the safe (cancel) button.
  assert.match(dialog, /event\.key === 'Escape'/);
  assert.match(dialog, /cancelRef\.current\?\.focus/);
  // Clicking the backdrop must cancel, never confirm.
  assert.match(dialog, /onClick=\{onCancel\}/);
  // Focus is trapped while open.
  assert.match(dialog, /event\.key !== 'Tab'/);
});

test('clearing the drawer removes archived tasks too, but nothing active', async () => {
  const app = await readFile('src/App.tsx', 'utf8');
  const handler = /const handleDeleteAllForgotten = \(\) => \{[\s\S]*?\};/.exec(app)[0];

  // The drawer lists forgotten AND archived tasks, so both must be removed.
  assert.match(handler, /t\.status !== 'forgotten'/);
  assert.match(handler, /t\.status !== 'archived'/);
  // Never filter by active/completed: that would delete real work.
  assert.doesNotMatch(handler, /status !== 'active'/);
  assert.doesNotMatch(handler, /status !== 'completed'/);
});

test('the drawer asks before deleting anything', async () => {
  const drawer = await readFile('src/components/ForgottenDrawer.tsx', 'utf8');

  // Delete is a two-step action: open the dialog, then confirm.
  assert.match(drawer, /setPendingDelete\(task\.id\)/);
  assert.match(drawer, /setPendingDelete\('all'\)/);
  assert.match(drawer, /onConfirm=\{/);
  // Destructive styling is used so the action reads as irreversible.
  assert.match(drawer, /destructive/);
  // The count and wording adapt to one task versus many.
  assert.match(drawer, /tasks\.length === 1 \? 'task' : 'tasks'/);
});
