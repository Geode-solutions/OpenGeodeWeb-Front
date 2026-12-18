// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  type LoadedModule,
  descriptor,
  loadedModule,
} from "@ogw_tests/unit/helpers/loaded_extensions";
import { EXTENSION_LOAD_TIMEOUT_MS } from "@ogw_front/utils/extension_load";
import { registerRunningExtensions } from "@ogw_front/utils/extension";
import { setupActivePinia } from "@ogw_tests/utils";
import { useAppStore } from "@ogw_front/stores/app";

vi.setConfig({ testTimeout: 10_000 });

const KILL_SCHEMA_ID = "api/local/extensions/kill";
const INSTALL_ERROR = "Cannot read properties of undefined (reading 'registerDataManagerTab')";

// Every app request, the run route included, is answered with the given extensions
function mockRunRoute(id: string): void {
  vi.mocked(useAppStore().request).mockResolvedValue({
    extensionsArray: [descriptor(id)],
    failedExtensions: [],
  });
}

describe("app store failed extensions", () => {
  beforeEach(() => {
    setupActivePinia();
    // Node's URL rejects the environment's Blob: the blob URL is only handed to the mocked loader
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:extension");
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("a failed extension is removed through the kill route", async () => {
    const appStore = useAppStore();
    vi.mocked(appStore.request).mockResolvedValue({});
    appStore.addFailedExtension("bad", "metadata.json is missing");

    await appStore.removeFailedExtension("bad");

    const killed = vi
      .mocked(appStore.request)
      .mock.calls.filter(([{ schema }]) => schema.$id === KILL_SCHEMA_ID)
      .map(([{ params }]) => params);

    expect(killed).toMatchObject([{ extensionId: "bad" }]);
    expect(appStore.getFailedExtensions()).toStrictEqual([]);
  });

  test("an extension removed by the user before its late load is unloaded", async () => {
    vi.useFakeTimers();
    mockRunRoute("slow");
    const appStore = useAppStore();
    const { promise: lateLoad, resolve } = Promise.withResolvers<LoadedModule>();
    vi.mocked(appStore.loadExtension).mockReturnValue(lateLoad);

    const registration = registerRunningExtensions();
    await vi.advanceTimersByTimeAsync(EXTENSION_LOAD_TIMEOUT_MS);
    await registration;
    await appStore.removeFailedExtension("slow");
    resolve(loadedModule("slow"));
    await vi.waitFor(() => {
      expect(appStore.unloadExtension).toHaveBeenCalledWith("slow");
    });

    expect(appStore.getFailedExtensions()).toStrictEqual([]);
  });

  test("an extension still loading is left to that load by the next import", async () => {
    mockRunRoute("slow");
    const appStore = useAppStore();
    vi.mocked(appStore.isExtensionLoading).mockReturnValue(true);

    const registered = await registerRunningExtensions();

    expect(registered).toStrictEqual([]);
    expect(appStore.loadExtension).not.toHaveBeenCalled();
    expect(appStore.getFailedExtensions()).toStrictEqual([]);
  });

  test("a server failure of an extension still loading is left to that load", async () => {
    vi.mocked(useAppStore().request).mockResolvedValue({
      extensionsArray: [],
      failedExtensions: [{ id: "slow", message: "executable busy" }],
    });
    const appStore = useAppStore();
    vi.mocked(appStore.isExtensionLoading).mockReturnValue(true);

    await registerRunningExtensions();

    expect(appStore.getFailedExtensions()).toStrictEqual([]);
  });

  test("a reinstalled extension that had failed is no longer listed as failed", async () => {
    mockRunRoute("fixed");
    const appStore = useAppStore();
    appStore.addFailedExtension("fixed", INSTALL_ERROR);
    vi.mocked(appStore.loadExtension).mockResolvedValue(loadedModule("fixed"));

    const registered = await registerRunningExtensions();

    expect(registered.map(({ id }) => id)).toStrictEqual(["fixed"]);
    expect(appStore.getFailedExtensions()).toStrictEqual([]);
  });
});
