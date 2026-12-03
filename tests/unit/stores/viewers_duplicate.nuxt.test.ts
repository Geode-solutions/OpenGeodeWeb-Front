// Local imports
import { fakeStores, fakeViewerStore, mockViewer } from "@ogw_tests/unit/stores/viewers_helpers";
// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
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

describe("viewers duplication", () => {
  beforeEach(async () => {
    setupActivePinia();
    fakeStores.clear();
    mockViewer();
    await useViewersStore().resetViewers();
  });

  test("a duplicated viewer holds the tools of its source before it is shown", async () => {
    const filters = { gridScale: true };
    fakeViewerStore("hybridViewer", "viewer_1").exportStores = (): object => ({
      zScale: 1,
      camera_options: {},
      filters,
    });

    await useViewersStore().createViewer("duplicate", "viewer_1");

    expect(fakeViewerStore("hybridViewer", "viewer_2").importFilters).toHaveBeenCalledWith(filters);
  });
});
