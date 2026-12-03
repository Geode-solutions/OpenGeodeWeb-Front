// Local imports
import { fakeStores, mockViewer } from "@ogw_tests/unit/stores/viewers_helpers";
// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { MAX_VIEWERS } from "@ogw_internal/stores/viewers/types";
import { isDirectlyLinked } from "@ogw_internal/stores/viewers/links";
import { setupActivePinia } from "@ogw_tests/utils";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("@ogw_front/stores/data_style") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/stores/viewers_helpers");
  return {
    useDataStyleStore: (viewerId: string): Record<string, unknown> =>
      helpers.fakeViewerStore("dataStyle", viewerId),
  };
});
vi.mock(import("@ogw_front/stores/hybrid_viewer") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/stores/viewers_helpers");
  return {
    useHybridViewerStore: (viewerId: string): Record<string, unknown> =>
      helpers.fakeViewerStore("hybridViewer", viewerId),
  };
});
vi.mock(import("@ogw_front/stores/treeview") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/stores/viewers_helpers");
  return {
    useTreeviewStore: (viewerId: string): Record<string, unknown> =>
      helpers.fakeViewerStore("treeview", viewerId),
  };
});

describe("viewers sync", () => {
  beforeEach(async () => {
    setupActivePinia();
    fakeStores.clear();
    mockViewer();
    await useViewersStore().resetViewers();
  });

  test("cutting one bridge keeps the other links of its viewers", async () => {
    const viewersStore = useViewersStore();
    await viewersStore.setViewerCount(MAX_VIEWERS);
    await viewersStore.syncEveryCamera(true);

    await viewersStore.toggleSync("viewer_2", "viewer_4");

    expect(isDirectlyLinked(viewersStore.links, "viewer_2", "viewer_4")).toBe(false);
    expect(isDirectlyLinked(viewersStore.links, "viewer_3", "viewer_4")).toBe(true);
    expect(viewersStore.everyViewerSynced).toBe(true);
  });

  test("cutting the four bridges of four synced viewers unsyncs them all", async () => {
    const viewersStore = useViewersStore();
    await viewersStore.setViewerCount(MAX_VIEWERS);
    await viewersStore.syncEveryCamera(true);

    await viewersStore.toggleSync("viewer_1", "viewer_2");
    await viewersStore.toggleSync("viewer_3", "viewer_4");
    await viewersStore.toggleSync("viewer_1", "viewer_3");
    await viewersStore.toggleSync("viewer_2", "viewer_4");

    expect(viewersStore.links).toStrictEqual([]);
  });
});
