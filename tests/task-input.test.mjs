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

test('the option panel stays open after adding a task', async () => {
  const input = await readFile('src/components/TaskInput.tsx', 'utf8');
  const submit = /const handleSubmit = \(e: React\.FormEvent\) => \{[\s\S]*?\n  \};/.exec(input)[0];

  // Collapsing on submit hid the categories for the next task.
  assert.doesNotMatch(submit, /setExpanded\(false\)/);
  // But categories must still return to their defaults for the next task.
  assert.match(submit, /setEnergyTag\(null\)/);
  assert.match(submit, /setPriority\('medium'\)/);
  assert.match(submit, /setLifespan\('none'\)/);
  assert.match(submit, /setText\(''\)/);
  // And the field is focused so typing the next task is immediate.
  assert.match(submit, /inputRef\.current\?\.focus/);
});

test('a task cannot be added with blank text', async () => {
  const input = await readFile('src/components/TaskInput.tsx', 'utf8');
  assert.match(input, /if \(!text\.trim\(\)\) return;/);
});
