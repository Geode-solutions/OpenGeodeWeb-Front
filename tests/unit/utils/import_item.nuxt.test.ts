// Local imports
import {
  DATA_ID,
  DATA_ITEM,
  fakeStores,
  mockData,
  mockViewer,
  sentTo,
} from "@ogw_tests/unit/stores/viewers_helpers";
// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { importItem } from "@ogw_front/utils/import_item";
import { setupActivePinia } from "@ogw_tests/utils";
import { useViewersStore } from "@ogw_front/stores/viewers";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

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

const { viewer } = viewer_schemas.opengeodeweb_viewer;

describe("import item", () => {
  beforeEach(() => {
    setupActivePinia();
    fakeStores.clear();
  });

  test("importItem adds the data to the given viewer only", async () => {
    const request = mockViewer();
    mockData();
    const viewersStore = useViewersStore();
    await viewersStore.resetViewers();
    await viewersStore.createViewer("duplicate", "viewer_1");

    await importItem({ ...DATA_ITEM }, "viewer_2");

    expect(viewersStore.contents).toStrictEqual({ viewer_1: [], viewer_2: [DATA_ID] });
    expect(sentTo(request, viewer.add_to_viewer)).toStrictEqual(["viewer_2"]);
  });
});
