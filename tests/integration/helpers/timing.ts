// Node imports
import { setTimeout } from "node:timers/promises";

// Lets the viewer process a style request before the next assertion
async function sleep(milliseconds: number): Promise<void> {
  await setTimeout(milliseconds);
}

export { sleep };
