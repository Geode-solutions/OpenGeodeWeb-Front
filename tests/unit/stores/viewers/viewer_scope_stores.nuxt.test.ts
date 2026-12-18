import { beforeEach, describe, expect, test, vi } from "vitest";
import {
  defineViewerStore,
  disposeViewerStoresOf,
  viewerStoreOwner,
} from "@ogw_internal/stores/viewers/viewer_scope";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import type { Migration } from "@ogw_front/utils/project_file/types";
import type { RegisterableStore } from "@ogw_front/stores/app_helpers/registry";
import { getActivePinia } from "pinia";
import { useAppStore } from "@ogw_front/stores/app";

vi.setConfig({ testTimeout: 10_000 });

function setupCounter(): { count: Ref<number> } {
  return { count: ref(0) };
}

describe("per-viewer stores", () => {
  const counters = defineViewerStore("counter", setupCounter);

  beforeEach(() => {
    setupActivePinia();
  });

  test("a viewer has its own store", () => {
    counters.use("viewer_1").count = 3;

    expect(counters.use("viewer_1")).toBe(counters.use("viewer_1"));
    expect(counters.use("viewer_2").count).toBe(0);
  });

  test("disposing forgets the state and the registration of the store", () => {
    const store = counters.use("viewer_1");
    store.count = 3;
    // The plugin registering the stores is not installed by the test pinia
    useAppStore().registerStore(mockAs<RegisterableStore>(store));

    expect(useAppStore().stores.map((registered) => registered.$id)).toContain("counter-viewer_1");

    counters.dispose("viewer_1");

    expect(useAppStore().stores.map((registered) => registered.$id)).not.toContain(
      "counter-viewer_1",
    );
    expect(getActivePinia()?.state.value).not.toHaveProperty("counter-viewer_1");
    expect(counters.use("viewer_1").count).toBe(0);
  });

  test("a store saved in projects declares the version of its state, for any viewer", () => {
    const versioned = { snapshotVersion: 2, migrations: { 1: vi.fn<Migration>() } };
    const savedCounters = defineViewerStore("savedCounter", setupCounter, versioned);

    expect(savedCounters.use("viewer_1")).toMatchObject(versioned);
    expect(viewerStoreOwner("savedCounter-viewer_7")).toBe(versioned);
    expect(viewerStoreOwner("savedCounter")).toBeUndefined();
    expect(viewerStoreOwner("counter-viewer_1")).toBeUndefined();
  });

  test("disposing a viewer that never used the store creates nothing", () => {
    counters.dispose("viewer_3");

    expect(getActivePinia()?.state.value).not.toHaveProperty("counter-viewer_3");
  });

  test("disposeViewerStoresOf disposes every store defined of the viewer", () => {
    counters.use("viewer_1").count = 3;

    disposeViewerStoresOf("viewer_1");

    expect(getActivePinia()?.state.value).not.toHaveProperty("counter-viewer_1");
  });
});
