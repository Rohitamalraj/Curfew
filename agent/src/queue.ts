// Serial queues for transactions. The agent loop, relayer, arb bot and judge panel share keys (broadcaster, agent
// meta-tx nonces on Robinhood Chain; the owner key on Sepolia), so their transactions must not interleave.
function makeSerial() {
  let tail: Promise<unknown> = Promise.resolve();
  return <T>(fn: () => Promise<T>): Promise<T> => {
    const run = tail.then(fn, fn);
    tail = run.catch(() => {});
    return run;
  };
}
export const rhSerial = makeSerial();
export const sepSerial = makeSerial();
