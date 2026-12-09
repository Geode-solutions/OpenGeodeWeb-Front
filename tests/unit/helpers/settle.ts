// Node imports
import { setTimeout as wait } from "node:timers/promises";

// Third party imports
import { flushPromises } from "@vue/test-utils";

// Waits out a debounce of the given duration, then the promises it started
async function settle(milliseconds: number): Promise<void> {
  await wait(milliseconds);
  await flushPromises();
}

export { settle };
