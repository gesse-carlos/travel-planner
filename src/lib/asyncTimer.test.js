import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeoutAsync } from './asyncTimer.js';

test('async timeout returns its timer handle and catches callback failures', async () => {
  const scheduled = [];
  const timerHost = {
    setTimeout(callback, delay) {
      scheduled.push({ callback, delay });
      return 42;
    },
  };
  const errors = [];

  const timer = setTimeoutAsync(async () => {
    throw new Error('sync failure');
  }, 250, (error) => errors.push(error), timerHost);

  assert.equal(timer, 42);
  assert.equal(scheduled[0].delay, 250);
  scheduled[0].callback();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(errors.length, 1);
  assert.equal(errors[0].message, 'sync failure');
});
