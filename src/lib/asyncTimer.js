export const setTimeoutAsync = (callback, delay, onError, timerHost = globalThis) =>
  timerHost.setTimeout(() => {
    Promise.resolve().then(callback).catch(onError);
  }, delay);
