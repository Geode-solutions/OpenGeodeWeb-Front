// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { consola } from "consola";

// Local imports
import {
  clearInstallRecords,
  context,
  extensionModuleUrl,
  fakeHost,
  installRecord,
  markLoaded,
  recordModuleCalls,
  recordUnloadCalls,
} from "@ogw_tests/unit/helpers/loaded_extensions";
import { setupActivePinia } from "@ogw_tests/utils";
import { useAppStore } from "@ogw_front/stores/app";

const API_VERSION = "1.0.0";
const ONCE = 1;

vi.setConfig({ testTimeout: 10_000 });

const logInfo = vi.spyOn(consola, "info");
const logWarn = vi.spyOn(consola, "warn");
const logError = vi.spyOn(consola, "error");

describe("app store extension host", () => {
  beforeEach(() => {
    setupActivePinia();
    clearInstallRecords();
    for (const log of [logInfo, logWarn, logError]) {
      log.mockReset();
      log.mockReturnValue(undefined);
    }
  });

  test("installs an extension built for this API version", async () => {
    const { host, runtime } = fakeHost(API_VERSION);
    const appStore = useAppStore();
    appStore.setExtensionHost(host);
    const url = extensionModuleUrl({ id: "good", apiVersion: API_VERSION });

    await appStore.loadExtension(url, context("good"), "/backend/good");

    expect(installRecord("good")).toStrictEqual({ api: runtime.api, backendPath: "/backend/good" });
    expect(appStore.getLoadedExtensions().map(({ id }) => id)).toStrictEqual(["good"]);
    expect(runtime.dispose).not.toHaveBeenCalled();
  });

  test("asks the host for the runtime of the extension context", async () => {
    const { host, createRuntime } = fakeHost(API_VERSION);
    const appStore = useAppStore();
    appStore.setExtensionHost(host);
    const url = extensionModuleUrl({ id: "good", apiVersion: API_VERSION });

    await appStore.loadExtension(url, context("good"));

    expect(createRuntime).toHaveBeenCalledExactlyOnceWith(context("good"));
  });

  test.each(["1.0.1", "1.1.0", "2.0.0"])("refuses the API version %s", async (apiVersion) => {
    const { host, runtime } = fakeHost(API_VERSION);
    const calls = recordModuleCalls(runtime);
    const appStore = useAppStore();
    appStore.setExtensionHost(host);
    const url = extensionModuleUrl({ id: "old", apiVersion });

    await expect(appStore.loadExtension(url, context("old"))).rejects.toThrow(
      `built for API ${apiVersion}, this app provides ${API_VERSION}`,
    );

    expect(calls).toStrictEqual(["dispose"]);
    expect(installRecord("old")).toBeUndefined();
    expect(appStore.getLoadedExtensions()).toStrictEqual([]);
  });

  test("refuses an extension without an API version", async () => {
    const { host, runtime } = fakeHost(API_VERSION);
    const appStore = useAppStore();
    appStore.setExtensionHost(host);
    const url = extensionModuleUrl({ id: "legacy" });

    await expect(appStore.loadExtension(url, context("legacy"))).rejects.toThrow(
      `declares no API version, this app provides ${API_VERSION}`,
    );

    expect(runtime.dispose).toHaveBeenCalledTimes(ONCE);
    expect(appStore.getLoadedExtensions()).toStrictEqual([]);
  });

  test("refuses a module whose id is not the one that was run", async () => {
    const { host, runtime } = fakeHost(API_VERSION);
    const calls = recordModuleCalls(runtime);
    const appStore = useAppStore();
    appStore.setExtensionHost(host);
    const url = extensionModuleUrl({ id: "b", apiVersion: API_VERSION });

    await expect(appStore.loadExtension(url, context("a"))).rejects.toThrow(
      'Extension "a" declares the id "b"',
    );

    expect(calls).toStrictEqual(["dispose"]);
    expect(installRecord("b")).toBeUndefined();
  });

  test("uninstalls then disposes an extension whose install fails", async () => {
    const { host, runtime } = fakeHost(API_VERSION);
    const calls = recordModuleCalls(runtime);
    const appStore = useAppStore();
    appStore.setExtensionHost(host);
    const url = extensionModuleUrl({ id: "broken", apiVersion: API_VERSION }, "install failed");

    await expect(appStore.loadExtension(url, context("broken"))).rejects.toThrow("install failed");

    expect(calls).toStrictEqual(["uninstall", "dispose"]);
    expect(appStore.getLoadedExtensions()).toStrictEqual([]);
  });

  test("keeps the load error when the disposal fails too", async () => {
    const { host, runtime } = fakeHost(API_VERSION);
    runtime.dispose.mockRejectedValue(new Error("dispose failed"));
    const appStore = useAppStore();
    appStore.setExtensionHost(host);
    const url = extensionModuleUrl({ id: "broken", apiVersion: API_VERSION }, "install failed");

    await expect(appStore.loadExtension(url, context("broken"))).rejects.toThrow("install failed");

    expect(logError).toHaveBeenCalledWith(
      expect.stringContaining("dispose"),
      expect.objectContaining({ message: "dispose failed" }),
    );
  });

  test("refuses an extension that is already loaded without creating a runtime", async () => {
    const { host, createRuntime } = fakeHost(API_VERSION);
    const appStore = useAppStore();
    appStore.setExtensionHost(host);
    markLoaded("good");
    const url = extensionModuleUrl({ id: "good", apiVersion: API_VERSION });

    await expect(appStore.loadExtension(url, context("good"))).rejects.toThrow(
      'Extension "good" is already loaded',
    );

    expect(createRuntime).not.toHaveBeenCalled();
  });

  test("refuses an extension that is still loading", async () => {
    const { host, createRuntime } = fakeHost(API_VERSION);
    const appStore = useAppStore();
    appStore.setExtensionHost(host);
    const url = extensionModuleUrl({ id: "good", apiVersion: API_VERSION });

    const firstLoad = appStore.loadExtension(url, context("good"));

    expect(appStore.isExtensionLoading("good")).toBe(true);
    await expect(appStore.loadExtension(url, context("good"))).rejects.toThrow(
      'Extension "good" is already loaded',
    );

    await firstLoad;

    expect(createRuntime).toHaveBeenCalledTimes(ONCE);
    expect(appStore.isExtensionLoading("good")).toBe(false);
    expect(appStore.getLoadedExtensions().map(({ id }) => id)).toStrictEqual(["good"]);
  });

  test("loads an extension again once its failed load is over", async () => {
    const { host } = fakeHost(API_VERSION);
    const appStore = useAppStore();
    appStore.setExtensionHost(host);
    const broken = extensionModuleUrl({ id: "retry", apiVersion: API_VERSION }, "install failed");
    const fixed = extensionModuleUrl({ id: "retry", apiVersion: API_VERSION });

    await expect(appStore.loadExtension(broken, context("retry"))).rejects.toThrow(
      "install failed",
    );

    await appStore.loadExtension(fixed, context("retry"));

    expect(appStore.getLoadedExtensions().map(({ id }) => id)).toStrictEqual(["retry"]);
  });

  test("rejects when no host was set", async () => {
    const appStore = useAppStore();
    const url = extensionModuleUrl({ id: "good", apiVersion: API_VERSION });

    await expect(appStore.loadExtension(url, context("good"))).rejects.toThrow(
      "Extension host not initialized",
    );
  });

  describe("unloading", () => {
    test("uninstalls then disposes then kills", async () => {
      const { runtime } = fakeHost(API_VERSION);
      const appStore = useAppStore();
      const calls = recordUnloadCalls(runtime);
      markLoaded("good", runtime, () => {
        calls.push("uninstall");
      });

      await appStore.unloadExtension("good");

      expect(calls).toStrictEqual(["uninstall", "dispose", "kill"]);
      expect(appStore.getExtension("good")).toBeUndefined();
    });

    test("still disposes and kills when uninstall throws", async () => {
      const { runtime } = fakeHost(API_VERSION);
      const appStore = useAppStore();
      const calls = recordUnloadCalls(runtime);
      markLoaded("good", runtime, () => {
        throw new Error("uninstall failed");
      });

      await expect(appStore.unloadExtension("good")).resolves.toBe(true);

      expect(calls).toStrictEqual(["dispose", "kill"]);
      expect(logError).toHaveBeenCalledWith(
        expect.stringContaining("failed to uninstall"),
        expect.objectContaining({ message: "uninstall failed" }),
      );
      expect(appStore.getExtension("good")).toBeUndefined();
    });

    test("still kills and forgets the extension when dispose throws", async () => {
      const { runtime } = fakeHost(API_VERSION);
      const appStore = useAppStore();
      const calls = recordUnloadCalls(runtime);
      runtime.dispose.mockRejectedValue(new Error("dispose failed"));
      markLoaded("good", runtime);

      await expect(appStore.unloadExtension("good")).resolves.toBe(true);

      expect(calls).toStrictEqual(["kill"]);
      expect(logError).toHaveBeenCalledWith(
        expect.stringContaining("dispose"),
        expect.objectContaining({ message: "dispose failed" }),
      );
      expect(appStore.getExtension("good")).toBeUndefined();
    });
  });
});
