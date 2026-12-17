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

const OTHER_DATA_ID = "b";

describe("viewers data addition", () => {
  beforeEach(async () => {
    setupActivePinia();
    fakeStores.clear();
    mockViewer();
    mockData();
    await useViewersStore().resetViewers();
  });

  test("several data are added at the same time, each one once", async () => {
    const viewersStore = useViewersStore();
    const firstLoaded = Promise.withResolvers<undefined>();
    const loads = new Map([[DATA_ID, firstLoaded.promise]]);
    const added: string[] = [];
    fakeViewerStore("dataStyle", "viewer_1").addDataStyle = async (
      dataId: string,
    ): Promise<void> => {
      added.push(dataId);
      await loads.get(dataId);
    };

    const first = viewersStore.addData(DATA_ID);
    const again = viewersStore.addData(DATA_ID);
    await viewersStore.addData(OTHER_DATA_ID);
    const creating = viewersStore.createViewer("duplicate", "viewer_1");
    await Promise.resolve();

    // The second data did not wait for the first one; the new viewer waits for both
    expect(added).toStrictEqual([DATA_ID, OTHER_DATA_ID]);
    expect(viewersStore.contents).toStrictEqual({ viewer_1: [OTHER_DATA_ID] });

    firstLoaded.resolve(undefined);
    await Promise.all([first, again, creating]);

    expect(viewersStore.contents).toStrictEqual({
      viewer_1: [OTHER_DATA_ID, DATA_ID],
      viewer_2: [OTHER_DATA_ID, DATA_ID],
    });
  });
});
