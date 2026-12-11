// Only ever fires now that tests are .ts; asks every bare `vi.fn()` mock to carry an explicit call-signature type parameter, which the ofetch module mock below cannot name without importing the module it replaces.
// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { $fetch } from "ofetch";

// Local imports
import {
  type LoadedModule,
  type RunResponse,
  descriptor,
  loadedModule,
  markLoaded,
} from "@ogw_tests/unit/helpers/loaded_extensions";
import { importExtensionFile, registerRunningExtensions } from "@ogw_front/utils/extension";
import { EXTENSION_LOAD_TIMEOUT_MS } from "@ogw_front/utils/extension_load";
import { Status } from "@ogw_front/utils/status";
import { appMode } from "@ogw_shared/app_mode";
import { createBackend } from "@ogw_front/utils/backend_lifecycle";
import { setupActivePinia } from "@ogw_tests/utils";
import { useAppStore } from "@ogw_front/stores/app";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useInfraStore } from "@ogw_front/stores/infra";

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("ofetch"), () => ({
  $fetch: Object.assign(vi.fn(), {
    raw: vi.fn(),
    native: vi.fn(),
    create: vi.fn(),
  }),
}));

const mockLockRequest = vi.fn<
  (name: string, handler: (lock: { name: string }) => unknown) => Promise<unknown>
>(async (name: string, handler: (lock: { name: string }) => unknown) => await handler({ name }));

// A Proxy keeps navigator's other getters bound to the real instance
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

const CALL_COUNT_ONCE = 1;
const INSTALL_ERROR = "Cannot read properties of undefined (reading 'registerDataManagerTab')";

// The run route is the only app request answered with content: every request gets `run`
function mockAppRequests(run: RunResponse | Error): void {
  const appStore = useAppStore();
  vi.mocked(appStore.createProjectFolder).mockResolvedValue(undefined);
  if (run instanceof Error) {
    vi.mocked(appStore.request).mockRejectedValue(run);
  } else {
    vi.mocked(appStore.request).mockResolvedValue(run);
  }
}

function failedFeedbacks(): string[] {
  return useFeedbackStore()
    .feedbacks.map((feedback) => feedback.description ?? "")
    .filter((description) => description.includes("failed to load"));
}

describe("backend lifecycle with failing extensions", () => {
  beforeEach(() => {
    setupActivePinia();
    useInfraStore().app_mode = appMode.BROWSER;
    vi.mocked($fetch).mockResolvedValue({});
    // Node's URL rejects the environment's Blob: the blob URL is only handed to the mocked loader
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:extension");
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("an install that throws does not block the backend creation", async () => {
    mockAppRequests({
      extensionsArray: [descriptor("broken")],
      failedExtensions: [],
    });
    const appStore = useAppStore();
    vi.mocked(appStore.loadExtension).mockRejectedValue(new TypeError(INSTALL_ERROR));

    await createBackend();

    expect(useInfraStore().status).toBe(Status.CREATED);
    expect(appStore.getFailedExtensions()).toStrictEqual([
      { id: "broken", message: INSTALL_ERROR },
    ]);
    expect(failedFeedbacks()).toStrictEqual(["Extension broken failed to load and was disabled"]);
  });

  test("an install that never resolves does not block the backend creation", async () => {
    vi.useFakeTimers();
    mockAppRequests({
      extensionsArray: [descriptor("stuck")],
      failedExtensions: [],
    });
    const appStore = useAppStore();
    vi.mocked(appStore.loadExtension).mockReturnValue(
      Promise.withResolvers<LoadedModule>().promise,
    );

    const creation = createBackend();
    await vi.advanceTimersByTimeAsync(EXTENSION_LOAD_TIMEOUT_MS);
    await creation;

    expect(useInfraStore().status).toBe(Status.CREATED);
    expect(appStore.getFailedExtensions().map(({ id }) => id)).toStrictEqual(["stuck"]);
    expect(failedFeedbacks()).toStrictEqual(["Extension stuck failed to load and was disabled"]);
  });

  test("an extension that loads after its timeout is accepted", async () => {
    vi.useFakeTimers();
    mockAppRequests({
      extensionsArray: [descriptor("slow")],
      failedExtensions: [],
    });
    const appStore = useAppStore();
    const { promise: lateLoad, resolve } = Promise.withResolvers<LoadedModule>();
    vi.mocked(appStore.loadExtension).mockReturnValue(lateLoad);

    const registration = registerRunningExtensions();
    await vi.advanceTimersByTimeAsync(EXTENSION_LOAD_TIMEOUT_MS);

    await expect(registration).resolves.toStrictEqual([]);

    resolve(loadedModule("slow"));
    await vi.waitFor(() => {
      expect(
        vi.mocked(appStore.registerStore).mock.calls.map(([store]) => store.$id),
      ).toStrictEqual(["slow"]);
    });

    expect(appStore.unloadExtension).not.toHaveBeenCalled();
    expect(appStore.getFailedExtensions()).toStrictEqual([]);
  });

  test("an extension that fails after its timeout keeps its failure", async () => {
    vi.useFakeTimers();
    mockAppRequests({
      extensionsArray: [descriptor("slow")],
      failedExtensions: [],
    });
    const appStore = useAppStore();
    const { promise: lateLoad, reject } = Promise.withResolvers<LoadedModule>();
    vi.mocked(appStore.loadExtension).mockReturnValue(lateLoad);

    const registration = registerRunningExtensions();
    await vi.advanceTimersByTimeAsync(EXTENSION_LOAD_TIMEOUT_MS);
    await registration;
    reject(new TypeError(INSTALL_ERROR));
    await vi.waitFor(() => {
      expect(appStore.getFailedExtensions()).toStrictEqual([
        { id: "slow", message: INSTALL_ERROR },
      ]);
    });

    expect(appStore.unloadExtension).not.toHaveBeenCalled();
  });

  test("the failures reported by the server are recorded", async () => {
    mockAppRequests({
      extensionsArray: [descriptor("good")],
      failedExtensions: [{ id: "bad", message: "metadata.json is missing" }],
    });
    const appStore = useAppStore();
    vi.mocked(appStore.loadExtension).mockResolvedValue(loadedModule("good"));

    const registered = await registerRunningExtensions();

    expect(registered.map(({ name }) => name)).toStrictEqual(["good"]);
    expect(appStore.getFailedExtensions()).toStrictEqual([
      { id: "bad", message: "metadata.json is missing" },
    ]);
    expect(failedFeedbacks()).toStrictEqual(["Extension bad failed to load and was disabled"]);
  });

  test("a failed run request resolves to no extension", async () => {
    mockAppRequests(new Error("unreachable"));

    await expect(registerRunningExtensions()).resolves.toStrictEqual([]);
    expect(useFeedbackStore().feedbacks).toHaveLength(1);
  });

  test("an already loaded extension is skipped silently on a new import", async () => {
    mockAppRequests({
      extensionsArray: [descriptor("good"), descriptor("new")],
      failedExtensions: [],
    });
    const appStore = useAppStore();
    markLoaded("good");
    vi.mocked(appStore.upload).mockResolvedValue({});
    vi.mocked(appStore.loadExtension).mockResolvedValue(loadedModule("new"));

    const registered = await importExtensionFile(new File([""], "new.vext"));

    expect(registered.map(({ name }) => name)).toStrictEqual(["new"]);
    expect(appStore.loadExtension).toHaveBeenCalledTimes(CALL_COUNT_ONCE);
    expect(appStore.getFailedExtensions()).toStrictEqual([]);
    expect(useFeedbackStore().feedbacks).toStrictEqual([]);
  });

  test("a server failure of an already loaded extension is ignored on a new import", async () => {
    mockAppRequests({
      extensionsArray: [descriptor("new")],
      failedExtensions: [{ id: "good", message: "backend executable is in use" }],
    });
    const appStore = useAppStore();
    markLoaded("good");
    vi.mocked(appStore.upload).mockResolvedValue({});
    vi.mocked(appStore.loadExtension).mockResolvedValue(loadedModule("new"));

    const registered = await importExtensionFile(new File([""], "new.vext"));

    expect(registered.map(({ name }) => name)).toStrictEqual(["new"]);
    expect(appStore.getFailedExtensions()).toStrictEqual([]);
    expect(useFeedbackStore().feedbacks).toStrictEqual([]);
  });
});
