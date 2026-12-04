interface LifecycleQueue {
  enqueue: <Result>(task: () => Promise<Result>) => Promise<Result>;
  queued: <Args extends unknown[], Result>(
    action: (...args: Args) => Result | Promise<Result>,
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

// The viewer lifecycle actions (create, close, import, reset, add data) change the list of viewers across
// Several awaits: run concurrently they would check a state another one is about to change
function useLifecycleQueue(): LifecycleQueue {
  let tail: Promise<void> = Promise.resolve();

  // A task starts once the previous one has ended, whether it succeeded or not
  async function enqueue<Result>(task: () => Promise<Result>): Promise<Result> {
    const previous = tail;
    const running = (async (): Promise<Result> => {
      await previous;
      const result = await task();
      return result;
    })();
    tail = settled(running);
    const result = await running;
    return result;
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

  return { enqueue, queued };
}

export type { LifecycleQueue };
export { useLifecycleQueue };
