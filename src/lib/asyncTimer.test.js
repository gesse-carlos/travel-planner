import { expect, it } from 'vitest';
import { setTimeoutAsync } from './asyncTimer.js';

it('AC-CLOUD-04: async timeout returns its timer handle and catches callback failures', async () => {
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

  expect(timer).toBe(42);
  expect(scheduled[0].delay).toBe(250);
  scheduled[0].callback();
  await new Promise((resolve) => setImmediate(resolve));
  expect(errors).toHaveLength(1);
  expect(errors[0].message).toBe('sync failure');
});
