// Local imports
import {
  DATA_ID,
  fakeStores,
  fakeViewerStore,
  mockData,
  mockViewer,
} from "@ogw_tests/unit/helpers/viewers";
// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";
import { setupActivePinia } from "@ogw_tests/utils";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("@ogw_front/stores/data_style") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/helpers/viewers");
  return helpers.fakeViewerStoreModule("DataStyle", "dataStyle");
});
vi.mock(import("@ogw_front/stores/hybrid_viewer") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/helpers/viewers");
  return helpers.fakeViewerStoreModule("HybridViewer", "hybridViewer");
});
vi.mock(import("@ogw_front/stores/treeview") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/helpers/viewers");
  return helpers.fakeViewerStoreModule("Treeview", "treeview");
});

describe("viewers data removal", () => {
  beforeEach(async () => {
    setupActivePinia();
    fakeStores.clear();
    mockViewer();
    mockData();
    await useViewersStore().resetViewers();
  });

  test("a removed data leaves every viewer that shows it", async () => {
    const viewersStore = useViewersStore();
    await viewersStore.addData(DATA_ID);
    await viewersStore.createViewer("duplicate", "viewer_1");

    await viewersStore.removeData(DATA_ID);

    expect(viewersStore.contents).toStrictEqual({ viewer_1: [], viewer_2: [] });

    for (const viewerId of ["viewer_1", "viewer_2"]) {
      expect(fakeViewerStore("hybridViewer", viewerId).removeItem).toHaveBeenCalledWith(DATA_ID);
      expect(fakeViewerStore("treeview", viewerId).removeItem).toHaveBeenCalledWith(DATA_ID);
      expect(fakeViewerStore("treeview", viewerId).closeView).toHaveBeenCalledWith(DATA_ID);
      expect(fakeViewerStore("dataStyle", viewerId).removeDataStyle).toHaveBeenCalledWith(DATA_ID);
    }
  });

  test("a data removed while it is being added is not listed afterwards", async () => {
    const viewersStore = useViewersStore();

    const adding = viewersStore.addData(DATA_ID);
    await viewersStore.removeData(DATA_ID);
    await adding;

    expect(viewersStore.contents).toStrictEqual({ viewer_1: [] });
  });

  test("a data one viewer failed to add leaves them all, the slower ones included", async () => {
    const viewersStore = useViewersStore();
    await viewersStore.createViewer("duplicate", "viewer_1");
    const slow = Promise.withResolvers<unknown>();
    fakeViewerStore("dataStyle", "viewer_1").addDataStyle = vi
      .fn<() => Promise<void>>()
      .mockRejectedValue(new Error("Refused"));
    fakeViewerStore("dataStyle", "viewer_2").addDataStyle = vi
      .fn<() => Promise<unknown>>()
      .mockReturnValue(slow.promise);

    const both = Promise.allSettled([
      viewersStore.addData(DATA_ID),
      viewersStore.removeData(DATA_ID),
    ]);
    await flushPromises();
    slow.resolve({});
    const [adding] = await both;

    expect(adding).toStrictEqual({ status: "rejected", reason: new Error("Refused") });
    expect(viewersStore.contents).toStrictEqual({ viewer_1: [], viewer_2: [] });

    // The one that failed may have listed it already
    for (const viewerId of ["viewer_1", "viewer_2"]) {
      expect(fakeViewerStore("treeview", viewerId).removeItem).toHaveBeenCalledWith(DATA_ID);
    }
  });
});
