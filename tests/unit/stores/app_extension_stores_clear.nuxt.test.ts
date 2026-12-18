import { beforeEach, describe, expect, test, vi } from "vitest";
import { consola } from "consola";

import { FOO_VERSION, notesStore } from "@ogw_tests/unit/helpers/extension_stores";
import { markLoaded } from "@ogw_tests/unit/helpers/loaded_extensions";
import { setupActivePinia } from "@ogw_tests/utils";
import { useAppStore } from "@ogw_front/stores/app";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

vi.setConfig({ testTimeout: 10_000 });

describe("app store extension stores clear", () => {
  beforeEach(() => {
    setupActivePinia();
    vi.spyOn(consola, "error").mockReturnValue(undefined);
  });

  test("clears every extension store, a disabled extension too", async () => {
    const appStore = useAppStore();
    const live = notesStore();
    const disabled = notesStore();
    markLoaded("foo");
    markLoaded("bar");
    appStore.registerExtensionStore("foo", FOO_VERSION, live);
    appStore.registerExtensionStore("bar", "1.0.0", disabled);
    appStore.setExtensionEnabled("bar", false);

    await appStore.clearExtensionStores();

    expect(live.clear).toHaveBeenCalledExactlyOnceWith();
    expect(disabled.clear).toHaveBeenCalledExactlyOnceWith();
  });

  test("keeps clearing when a store cannot be cleared, and reports it", async () => {
    const appStore = useAppStore();
    const addError = vi.spyOn(useFeedbackStore(), "add_error");
    const throwing = { ...notesStore(), $id: "throwing" };
    const rejecting = { ...notesStore(), $id: "rejecting" };
    const healthy = notesStore();
    throwing.clear.mockImplementation(() => {
      throw new Error("sync");
    });
    rejecting.clear.mockRejectedValue(new Error("async"));
    for (const store of [throwing, rejecting, healthy]) {
      appStore.registerExtensionStore("foo", FOO_VERSION, store);
    }

    await expect(appStore.clearExtensionStores()).resolves.toBeUndefined();

    expect(healthy.clear).toHaveBeenCalledExactlyOnceWith();
    expect(addError).toHaveBeenCalledTimes(2);
    expect(addError).toHaveBeenCalledWith(
      0,
      "",
      "Project reset",
      '"throwing" could not be cleared',
    );
    expect(addError).toHaveBeenCalledWith(
      0,
      "",
      "Project reset",
      '"rejecting" could not be cleared',
    );
  });
});
