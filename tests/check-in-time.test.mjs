import test from 'node:test';
import assert from 'node:assert/strict';
import { clampTimePart, readCheckInTime, writeCheckInTime } from '../src/utils/checkInTime.ts';

test('check-in time preserves every minute, including midnight and noon', () => {
  for (let h = 0; h < 24; h++) for (let m = 0; m < 60; m++) {
    const stored = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    const parts = readCheckInTime(stored);
    assert.equal(writeCheckInTime(parts.hour, parts.minute, parts.period), stored);
  }
  assert.equal(writeCheckInTime(12, 0, 'AM'), '00:00');
  assert.equal(writeCheckInTime(12, 0, 'PM'), '12:00');
});

test('typed check-in values clamp to valid bounds and empty fields keep their value', () => {
  assert.equal(clampTimePart('99', 0, 59, 30), 59);
  assert.equal(clampTimePart('99', 1, 12, 8), 12);
  assert.equal(clampTimePart('0', 1, 12, 8), 1);
  assert.equal(clampTimePart('00', 0, 59, 30), 0);
  assert.equal(clampTimePart('', 1, 12, 8), 8);
  assert.equal(clampTimePart('07', 0, 59, 30), 7);
});
