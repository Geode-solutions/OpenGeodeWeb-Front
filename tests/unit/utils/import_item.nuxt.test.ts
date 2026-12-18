// Local imports
import {
  DATA_ID,
  DATA_ITEM,
  fakeStores,
  mockData,
  mockViewer,
  sentTo,
} from "@ogw_tests/unit/helpers/viewers";
// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { importItem, importOnce } from "@ogw_front/utils/import_item";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";
import { useViewersStore } from "@ogw_front/stores/viewers";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("@ogw_front/stores/data_style") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/helpers/viewers");
  return {
    useDataStyleStore: (viewerId: string): Record<string, unknown> =>
      helpers.fakeViewerStore("dataStyle", viewerId),
  };
});
vi.mock(import("@ogw_front/stores/hybrid_viewer") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/helpers/viewers");
  return {
    useHybridViewerStore: (viewerId: string): Record<string, unknown> =>
      helpers.fakeViewerStore("hybridViewer", viewerId),
  };
});
vi.mock(import("@ogw_front/stores/treeview") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/helpers/viewers");
  return {
    useTreeviewStore: (viewerId: string): Record<string, unknown> =>
      helpers.fakeViewerStore("treeview", viewerId),
  };
});

const ONCE = 1;
const TWICE = 2;

const { viewer } = viewer_schemas.opengeodeweb_viewer;

describe("import item", () => {
  beforeEach(() => {
    setupActivePinia();
    fakeStores.clear();
  });

  test("importItem adds the data to every viewer", async () => {
    const request = mockViewer();
    mockData();
    const viewersStore = useViewersStore();
    await viewersStore.resetViewers();
    await viewersStore.createViewer("duplicate", "viewer_1");

    await importItem({ ...DATA_ITEM });

    expect(viewersStore.contents).toStrictEqual({ viewer_1: [DATA_ID], viewer_2: [DATA_ID] });
    expect(sentTo(request, viewer.add_to_viewer)).toStrictEqual(["viewer_1", "viewer_2"]);
  });

  test("importOnce imports a data asked twice at the same time once", async () => {
    mockViewer();
    mockData();
    const dataStore = useDataStore();
    vi.mocked(dataStore.item).mockRejectedValueOnce(new Error("Item not found"));

    const ids = await Promise.all([importOnce({ ...DATA_ITEM }), importOnce({ ...DATA_ITEM })]);

    expect(ids).toStrictEqual([DATA_ID, DATA_ID]);
    expect(dataStore.addItem).toHaveBeenCalledTimes(ONCE);
    expect(useViewersStore().newDataIds).toStrictEqual(new Set([DATA_ID]));
  });

  test("several data imported at once by importOnce are new together", async () => {
    mockViewer();
    mockData();
    vi.mocked(useDataStore().item).mockRejectedValue(new Error("Item not found"));

    await Promise.all(
      ["a", "b"].map(async (dataId) => {
        await importOnce({ ...DATA_ITEM, data_id: dataId });
      }),
    );

    expect(useViewersStore().newDataIds).toStrictEqual(new Set(["a", "b"]));
  });

  test("importOnce does not import a stored data again", async () => {
    mockViewer();
    mockData();

    useViewersStore().markAsNew(DATA_ID);

    await expect(importOnce({ ...DATA_ITEM })).resolves.toBe(DATA_ID);
    // Asked again by the back event of its creation, the data is still new
    expect(useViewersStore().newDataIds).toStrictEqual(new Set([DATA_ID]));
    expect(useDataStore().addItem).not.toHaveBeenCalled();
  });

  test("importOnce imports a data whose storage failed when asked again", async () => {
    mockViewer();
    mockData();
    const dataStore = useDataStore();
    vi.mocked(dataStore.item)
      .mockRejectedValueOnce(new Error("Item not found"))
      .mockRejectedValueOnce(new Error("Item not found"));
    vi.mocked(dataStore.addItem).mockRejectedValueOnce(new Error("Storage error"));

    await expect(importOnce({ ...DATA_ITEM })).rejects.toThrow("Storage error");
    await expect(importOnce({ ...DATA_ITEM })).resolves.toBe(DATA_ID);
    expect(dataStore.addItem).toHaveBeenCalledTimes(TWICE);
  });
});
