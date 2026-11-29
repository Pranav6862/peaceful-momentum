import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile('src/components/TaskInput.tsx', 'utf8');

test('a toggle button opens and closes the category rows', async () => {
  assert.match(source, /const togglePanel = \(\) => \{/, 'needs a toggle handler');
  assert.match(source, /onClick=\{togglePanel\}/, 'the toggle must be wired up');
  assert.match(source, /aria-expanded=\{expanded\}/, 'the toggle must expose its state');
  assert.match(source, /aria-controls="task-options"/, 'the toggle must name what it controls');
  assert.match(source, /id="task-options"/, 'the panel needs the referenced id');
});

test('collapsing on purpose survives typing', async () => {
  // After the user hides the rows, typing must not immediately reopen them.
  const onChange = /onChange=\{\(e\) => \{[\s\S]*?\n          \}\}/.exec(source)[0];
  assert.match(onChange, /!keepClosed/, 'typing must respect a deliberate collapse');

  const onFocus = /onFocus=\{\(\) => \{[^}]*\}\}/.exec(source)[0];
  assert.match(onFocus, /!keepClosed/, 'focus must respect a deliberate collapse');

  // Opening by hand clears the preference again.
  const openPanel = /const openPanel = \(\) => \{[\s\S]*?\};/.exec(source)[0];
  assert.match(openPanel, /setKeepClosed\(false\)/);
});

test('adding a task resets the collapse preference', async () => {
  const submit = /const handleSubmit = \(e: React\.FormEvent\) => \{[\s\S]*?\n  \};/.exec(source)[0];
  assert.match(submit, /setKeepClosed\(false\)/, 'the next task should start with a clean panel');
});

test('hiding the options keeps the typed text', async () => {
  // The old Cancel button cleared the input, which lost half-typed tasks.
  const hide = /<button[^>]*onClick=\{\(\) => \{ setExpanded\(false\); setKeepClosed\(true\); \}\}/.exec(source);
  assert.ok(hide, 'the hide control must not clear the text');
  assert.doesNotMatch(source, /setExpanded\(false\); setText\(''\); \}/);
});

test('the panel still opens when you start typing a task', async () => {
  const onChange = /onChange=\{\(e\) => \{[\s\S]*?\n          \}\}/.exec(source)[0];
  assert.match(onChange, /setExpanded\(true\)/, 'typing still opens the rows by default');
});
