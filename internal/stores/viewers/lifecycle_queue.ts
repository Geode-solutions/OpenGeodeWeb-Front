interface LifecycleQueue {
  enqueue: <Result>(task: () => Promise<Result>) => Promise<Result>;
  queued: <Args extends unknown[], Result>(
    action: (...args: Args) => Result | Promise<Result>,
  ) => (...args: Args) => Promise<Result>;
  queuedTogether: <Args extends unknown[], Result>(
    action: (...args: Args) => Promise<Result>,
  ) => (...args: Args) => Promise<Result>;
}

// A failed task only reaches its own caller: the next one starts anyway
async function settled(task: Promise<unknown>): Promise<void> {
  try {
    await task;
  } catch {
    // Reported to the caller of the task
  }
}

async function bothSettled(first: Promise<void>, second: Promise<void>): Promise<void> {
  await first;
  await second;
}

// The viewer lifecycle actions (create, close, import, reset, remove data) change the list of viewers across
// Several awaits: run concurrently they would check a state another one is about to change. The actions that only
// Read that list (add data) run together, between two of the others
function useLifecycleQueue(): LifecycleQueue {
  // The last action run alone, and every action started so far
  let lastAlone: Promise<void> = Promise.resolve();
  let tail: Promise<void> = lastAlone;

  // A task starts once the previous one has ended, whether it succeeded or not
  async function enqueue<Result>(task: () => Promise<Result>): Promise<Result> {
    const previous = tail;
    const running = (async (): Promise<Result> => {
      await previous;
      const result = await task();
      return result;
    })();
    lastAlone = settled(running);
    tail = lastAlone;
    const result = await running;
    return result;
  }

  // Waits for the last action run alone, not for the others of its kind; the next action run alone waits for it
  function queuedTogether<Args extends unknown[], Result>(
    action: (...args: Args) => Promise<Result>,
  ): (...args: Args) => Promise<Result> {
    return async (...args) => {
      const previous = lastAlone;
      const running = (async (): Promise<Result> => {
        await previous;
        const actionResult = await action(...args);
        return actionResult;
      })();
      tail = bothSettled(tail, settled(running));
      const result = await running;
      return result;
    };
  }

  // The action may change the state at once: queued, it still waits for the actions before it
  function queued<Args extends unknown[], Result>(
    action: (...args: Args) => Result | Promise<Result>,
  ): (...args: Args) => Promise<Result> {
    return async (...args) => {
      const result = await enqueue(async () => {
        const actionResult = await action(...args);
        return actionResult;
      });
      return result;
    };
  }

  return { enqueue, queued, queuedTogether };
}

export type { LifecycleQueue };
export { useLifecycleQueue };
