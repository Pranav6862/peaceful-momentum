import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('choosing a category does not pull focus back to the text field', async () => {
  const input = await readFile('src/components/TaskInput.tsx', 'utf8');

  // Regression: a helper refocused the input after every pill click, which
  // made the panel appear to reset and dismissed the controls on touch.
  assert.doesNotMatch(input, /returnToInputAfterMouse/);
  assert.doesNotMatch(input, /pointerChoice/);
  assert.doesNotMatch(input, /rememberPointer/);

  // The pill handlers must only set state.
  assert.match(input, /onClick=\{\(\) => \{ setPriority\(p\); \}\}/);
  assert.match(input, /setEnergyTag\(energyTag === tag \? null : tag\)/);
  assert.match(input, /setLifespan\(ls\.value\)/);
});

test('the panel collapses on add but reopens for the next task', async () => {
  const input = await readFile('src/components/TaskInput.tsx', 'utf8');
  const submit = /const handleSubmit = \(e: React\.FormEvent\) => \{[\s\S]*?\n  \};/.exec(input)[0];

  // Collapsing is fine, as long as the panel can come back.
  assert.match(submit, /setExpanded\(false\)/);
  // Categories reset so every task starts from the same defaults.
  assert.match(submit, /setEnergyTag\(null\)/);
  assert.match(submit, /setPriority\('medium'\)/);
  assert.match(submit, /setLifespan\('none'\)/);
  assert.match(submit, /setText\(''\)/);

  // The real bug: after Enter the field keeps focus, so onFocus never fires
  // again and the panel stayed shut. Typing must reopen it too.
  const onChange = /onChange=\{\(e\) => \{[\s\S]*?\}\}/.exec(input)[0];
  assert.match(onChange, /setExpanded\(true\)/);
  assert.match(onChange, /setText\(e\.target\.value\)/);
});

test('a task cannot be added with blank text', async () => {
  const input = await readFile('src/components/TaskInput.tsx', 'utf8');
  assert.match(input, /if \(!text\.trim\(\)\) return;/);
});
