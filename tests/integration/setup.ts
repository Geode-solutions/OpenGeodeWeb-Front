// oxlint-disable vitest/require-top-level-describe, vitest/require-mock-type-parameters

// Node.js imports
import { WebSocket } from "ws";

// Third party imports
import { afterAll, beforeAll, expect, inject, vi } from "vitest";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import { consola } from "consola";

// Local imports
import { Status } from "@ogw_front/utils/status";
import { appMode } from "@ogw_shared/app_mode";
import { importFile } from "@ogw_front/utils/import_workflow";
import { setupActivePinia } from "@ogw_tests/utils";
import { useBackStore } from "@ogw_front/stores/back";
import { useInfraStore } from "@ogw_front/stores/infra";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const beforeAllTimeout = 40_000;

// The back and viewer started for this worker by global_setup.ts
function useIntegrationMicroservices(): void {
  const microservices = inject("integrationMicroservices")[Number(process.env.VITEST_POOL_ID) - 1];
  if (!microservices) {
    throw new Error(`No microservices started for worker ${process.env.VITEST_POOL_ID}`);
  }
  useInfraStore().app_mode = appMode.BROWSER;
  useBackStore().default_local_port = String(microservices.backPort);
  useViewerStore().default_local_port = String(microservices.viewerPort);
}

async function setupIntegrationTests(
  file_name: string,
  geode_object: GeodeObjectType,
): Promise<{ id: string }> {
  setupActivePinia();
  useIntegrationMicroservices();
  const viewerStore = useViewerStore();
  await viewerStore.ws_connect();
  const [id] = await importFile(file_name, geode_object);
  if (id === undefined) {
    throw new Error(`No object imported from ${file_name}`);
  }

  expect(viewerStore.status).toBe(Status.CONNECTED);

  consola.debug("end of setupIntegrationTests", { id });
  return { id };
}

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

export { beforeAllTimeout, setupIntegrationTests, useIntegrationMicroservices };
