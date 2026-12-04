// Only ever fires now that tests are .ts; asks every bare `vi.fn()` mock to carry an explicit call-signature type parameter. Real value for a handful of mocks, but for the many plain mock objects across this test suite it would mean guessing a signature that's already implied by how the mock is used (risking a type that quietly doesn't match, which defeats the point) rather than deriving it from each real function - left off rather than doing that at scale.
// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import {
  $fetch,
  type FetchOptions,
  type FetchRequest,
  type FetchResponse,
  type ResolvedFetchOptions,
} from "ofetch";
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { Status } from "@ogw_front/utils/status";
import { appMode } from "@ogw_shared/app_mode";
import { createBackend } from "@ogw_front/utils/backend_lifecycle";
import { setupActivePinia } from "@ogw_tests/utils";
import { useBackStore } from "@ogw_front/stores/back";
import { useInfraStore } from "@ogw_front/stores/infra";
import { useViewerStore } from "@ogw_front/stores/viewer";

vi.mock(import("ofetch"), () => ({
  $fetch: Object.assign(vi.fn(), {
    raw: vi.fn(),
    native: vi.fn(),
    create: vi.fn(),
  }),
}));

// Mock navigator.locks API
const mockLockRequest = vi
  .fn()
  .mockImplementation(
    async (name: string, handler: (lock: { name: string }) => unknown) => await handler({ name }),
  );

// A Proxy is used instead of `{ ...navigator }` so navigator's other getters keep their original `this` (cloning a `Navigator` class instance would lose access to its private fields).
vi.stubGlobal(
  "navigator",
  new Proxy(navigator, {
    get(target, property, _receiver): unknown {
      if (property === "locks") {
        return { request: mockLockRequest };
      }
      return Reflect.get(target, property, target) as unknown;
    },
  }),
);

// Resolves a mocked `$fetch` call's `onResponse` hook with a successful response.
// Kept outside the test bodies so no branching logic lives inside `test()` blocks.
async function respondWithSuccess(
  options: FetchOptions | undefined,
  request: FetchRequest,
  data: object,
): Promise<void> {
  const onResponse = options?.onResponse;
  if (typeof onResponse !== "function") {
    return;
  }
  const response: FetchResponse<typeof data> = Object.assign(
    new Response(undefined, { status: 200 }),
    { _data: data },
  );
  const resolvedOptions: ResolvedFetchOptions = { headers: new Headers() };
  await onResponse({ request, options: resolvedOptions, response });
}

const TOKEN = "token";
const SPAWNING_ROUTES = [
  "api/local/app/run_back",
  "api/local/app/run_viewer",
  "api/local/extensions/run",
];
// What the app server answers to each request of a local launch
const LOCAL_RESPONSES: Record<string, object> = {
  "api/local/app/project_folder_path": { projectFolderPath: "/project" },
  "api/microservice/app/set_app_base_url": {},
  "api/local/app/run_back": { port: 5001 },
  "api/local/app/run_viewer": { port: 1234 },
  "api/local/extensions/run": { extensionsArray: [] },
};

function routeOf(request: FetchRequest): string {
  return typeof request === "string" ? request : request.url;
}

// Answers every request of a local launch, and registers the back and viewer launches with a
// No-op connect so the test stops at the requests the launch sends.
function setupLocalLaunch(): void {
  const infraStore = useInfraStore();
  const backStore = useBackStore();
  const viewerStore = useViewerStore();
  infraStore.app_mode = appMode.BROWSER;
  infraStore.register_microservice({ $id: "back", launch: backStore.launch, connect: vi.fn() });
  infraStore.register_microservice({
    $id: "viewer",
    launch: viewerStore.launch,
    connect: vi.fn(),
  });
  vi.mocked($fetch).mockImplementation(async (request, options) => {
    const data = LOCAL_RESPONSES[routeOf(request)] ?? {};
    await respondWithSuccess(options, request, data);
    return data;
  });
}

function headersSentTo(route: string): unknown {
  const call = vi.mocked($fetch).mock.calls.find(([request]) => routeOf(request) === route);
  return call?.[1]?.headers;
}

describe("backend lifecycle", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  describe("create the backend", () => {
    test("with end-point", async () => {
      const infraStore = useInfraStore();
      const backStore = useBackStore();
      const viewerStore = useViewerStore();

      infraStore.app_mode = appMode.CLOUD;
      const url = "test.com";
      vi.mocked($fetch).mockImplementation(async (_route, options) => {
        const data = { url };
        await respondWithSuccess(options, _route, data);
        return data;
      });

      await createBackend("token");

      expect(infraStore.status).toBe(Status.CREATED);
      expect(infraStore.domain_name).toBe(url);

      expect(backStore.status).toBe(Status.NOT_CONNECTED);
      expect(viewerStore.status).toBe(Status.NOT_CONNECTED);
    });

    test("cloud start failure resets status", async () => {
      const infraStore = useInfraStore();

      infraStore.app_mode = appMode.CLOUD;
      vi.mocked($fetch).mockRejectedValue(new Error("unreachable"));

      await expect(createBackend("token")).rejects.toThrow("unreachable");
      expect(infraStore.status).toBe(Status.NOT_CREATED);
    });
  });

  describe("launch the local microservices", () => {
    beforeEach(() => {
      vi.mocked($fetch).mockReset();
      setupLocalLaunch();
    });

    test("sends the token to every request that spawns a process", async () => {
      await createBackend(TOKEN);

      expect(useInfraStore().status).toBe(Status.CREATED);
      expect(SPAWNING_ROUTES.map((route) => headersSentTo(route))).toStrictEqual(
        SPAWNING_ROUTES.map(() => ({ Authorization: `Bearer ${TOKEN}` })),
      );
    });

    test("sends no token without an authenticated user", async () => {
      await createBackend();

      expect(useInfraStore().status).toBe(Status.CREATED);
      expect(SPAWNING_ROUTES.map((route) => headersSentTo(route))).toStrictEqual(
        SPAWNING_ROUTES.map(() => ({})),
      );
    });
  });
});
