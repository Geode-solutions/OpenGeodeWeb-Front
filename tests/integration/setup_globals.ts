// oxlint-disable vitest/require-top-level-describe, vitest/require-mock-type-parameters

// Node.js imports
import { WebSocket } from "ws";

// Third party imports
import { afterAll, beforeAll, vi } from "vitest";

// Run before every integration test file: the files share their worker's modules (isolate: false)
const mockLockRequest = vi
  .fn()
  .mockImplementation(async (name: string, task: (lock: { name: string }) => Promise<unknown>) => {
    const result = await task({ name });
    return result;
  });

Object.defineProperty(navigator, "locks", {
  value: { request: mockLockRequest },
  configurable: true,
});
vi.stubGlobal("navigator", navigator);

beforeAll(() => {
  // oxlint-disable-next-line no-unsafe-type-assertion -- Node's "ws" WebSocket is used as a browser WebSocket polyfill in tests.
  globalThis.WebSocket = WebSocket as unknown as typeof globalThis.WebSocket;
});

afterAll(() => {
  Reflect.deleteProperty(globalThis, "WebSocket");
});
