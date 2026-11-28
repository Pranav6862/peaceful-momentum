import test from 'node:test';
import assert from 'node:assert/strict';
import { readCheckInTime, writeCheckInTime } from '../src/utils/checkInTime.ts';

test('check-in time preserves every minute, including midnight and noon', () => {
  for (let h = 0; h < 24; h++) for (let m = 0; m < 60; m++) {
    const stored = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    const parts = readCheckInTime(stored);
    assert.equal(writeCheckInTime(parts.hour, parts.minute, parts.period), stored);
  }
  assert.equal(writeCheckInTime(12, 0, 'AM'), '00:00');
  assert.equal(writeCheckInTime(12, 0, 'PM'), '12:00');
});
