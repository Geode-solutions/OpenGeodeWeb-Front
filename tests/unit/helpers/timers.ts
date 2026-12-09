// Node imports
import { setTimeout as wait } from "node:timers/promises";

// Third party imports
import { flushPromises } from "@vue/test-utils";

// Waits for a debounce, then for the promises it started
async function settle(delay: number): Promise<void> {
  await wait(delay);
  await flushPromises();
}

export { settle };
