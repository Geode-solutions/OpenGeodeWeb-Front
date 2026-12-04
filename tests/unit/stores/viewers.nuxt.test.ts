// Local imports
import {
  DATA_ID,
  type Request,
  fakeStores,
  fakeViewerStore,
  mockData,
  mockViewer,
  sentTo,
} from "@ogw_tests/unit/stores/viewers_helpers";
// Third party imports
import { type Mock, beforeEach, describe, expect, test, vi } from "vitest";
import { toRaw, watch } from "vue";
import { MAX_VIEWERS } from "@ogw_internal/stores/viewers/types";
import { setupActivePinia } from "@ogw_tests/utils";
import { treeviewConfigDb } from "@ogw_internal/database/accessors";
import { useViewerStore } from "@ogw_front/stores/viewer";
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
const TREEVIEW_CONFIG = {
  opened_views: [],
  panelWidth: 0,
  additionalPanelWidth: 0,
  selectionIds: [],
  rowHeights: [],
};

describe("viewers store", () => {
  let request: Mock<Request> = vi.fn<Request>();

  beforeEach(async () => {
    setupActivePinia();
    fakeStores.clear();
    request = mockViewer();
    await useViewersStore().resetViewers();
  });

  test("createViewer duplicate copies content without link", async () => {
    const viewersStore = useViewersStore();
    mockData();
    await viewersStore.addData(DATA_ID);

    await viewersStore.createViewer("duplicate", "viewer_1");

    expect(viewersStore.contents.viewer_2).toStrictEqual([DATA_ID]);
    expect(sentTo(request, viewer.add_to_viewer)).toStrictEqual(["viewer_1", "viewer_2"]);
    expect(fakeViewerStore("dataStyle", "viewer_2").applyAllStylesFromState).toHaveBeenCalledWith();
    expect(viewersStore.links).toStrictEqual([]);
  });

  test("a duplicated viewer holds the camera of its source before it is shown", async () => {
    const viewersStore = useViewersStore();
    const camera_options = { position: [1, 2, 3] };
    fakeViewerStore("hybridViewer", "viewer_1").exportStores = (): object => ({
      zScale: 2,
      camera_options,
    });
    let shownWith: unknown = undefined;
    watch(
      () => viewersStore.viewers.length,
      () => {
        shownWith = structuredClone(
          toRaw(fakeViewerStore("hybridViewer", "viewer_2").camera_options),
        );
      },
      { flush: "sync" },
    );

    await viewersStore.createViewer("duplicate", "viewer_1");

    expect(shownWith).toStrictEqual(camera_options);
    expect(fakeViewerStore("hybridViewer", "viewer_2").zScale).toBe(2);
  });

  test("createViewer duplicate_linked links the camera", async () => {
    const viewersStore = useViewersStore();

    await viewersStore.createViewer("duplicate_linked", "viewer_1");

    expect(viewersStore.links).toStrictEqual([
      {
        id: "link_2",
        viewerIds: ["viewer_1", "viewer_2"],
      },
    ]);
  });

  test("createViewer refuses beyond MAX_VIEWERS", async () => {
    const viewersStore = useViewersStore();
    await viewersStore.createViewer("duplicate", "viewer_1");
    await viewersStore.createViewer("duplicate", "viewer_1");
    await viewersStore.createViewer("duplicate", "viewer_1");

    expect(viewersStore.viewers).toHaveLength(MAX_VIEWERS);

    await expect(viewersStore.createViewer("duplicate", "viewer_1")).rejects.toThrow("at most");
    expect(viewersStore.viewers).toHaveLength(MAX_VIEWERS);
  });

  test("addData adds the data to every viewer, linked or not", async () => {
    const viewersStore = useViewersStore();
    mockData();
    await viewersStore.createViewer("duplicate_linked", "viewer_1");
    await viewersStore.createViewer("duplicate", "viewer_1");
    // A filter sent before the viewer holds the data would name a data unknown to the viewer
    fakeViewerStore("hybridViewer", "viewer_1").addItem = (): void => {
      expect(viewersStore.contents.viewer_1).toStrictEqual([]);
    };

    await viewersStore.addData(DATA_ID);

    expect(viewersStore.contents).toStrictEqual({
      viewer_1: [DATA_ID],
      viewer_2: [DATA_ID],
      viewer_3: [DATA_ID],
    });
    expect(sentTo(request, viewer.add_to_viewer)).toStrictEqual([
      "viewer_1",
      "viewer_2",
      "viewer_3",
    ]);
  });

  test("closeViewer keeps the remaining link", async () => {
    const viewersStore = useViewersStore();
    await viewersStore.createViewer("duplicate_linked", "viewer_1");
    await viewersStore.createViewer("duplicate_linked", "viewer_2");

    await viewersStore.closeViewer("viewer_3");

    expect(viewersStore.viewers.map((record) => record.id)).toStrictEqual(["viewer_1", "viewer_2"]);
    expect(viewersStore.links).toStrictEqual([
      {
        id: "link_2",
        viewerIds: ["viewer_1", "viewer_2"],
      },
    ]);
    expect(sentTo(request, viewer.delete_viewer)).toStrictEqual(["viewer_3"]);
    expect(fakeViewerStore("treeview", "viewer_3").$dispose).toHaveBeenCalledWith();
  });

  test("closeViewer deletes the rows of the viewer only", async () => {
    const viewersStore = useViewersStore();
    await viewersStore.createViewer("duplicate", "viewer_1");
    await treeviewConfigDb().put({ ...TREEVIEW_CONFIG, viewer_id: "viewer_1" });
    await treeviewConfigDb().put({ ...TREEVIEW_CONFIG, viewer_id: "viewer_2" });

    await viewersStore.closeViewer("viewer_2");

    expect(fakeViewerStore("dataStyle", "viewer_2").clear).toHaveBeenCalledWith();
    await expect(treeviewConfigDb().get("viewer_2")).resolves.toBeUndefined();
    await expect(treeviewConfigDb().get("viewer_1")).resolves.toBeDefined();
  });

  test("closeViewer drops a link of one", async () => {
    const viewersStore = useViewersStore();
    const { deleteItem } = mockData();
    await viewersStore.addData(DATA_ID);
    await viewersStore.createViewer("duplicate_linked", "viewer_1");

    await viewersStore.closeViewer("viewer_2");

    expect(viewersStore.links).toStrictEqual([]);
    expect(viewersStore.contents).toStrictEqual({ viewer_1: [DATA_ID] });
    expect(deleteItem).not.toHaveBeenCalled();
  });

  test("a closing viewer leaves its links before it is deleted", async () => {
    const viewersStore = useViewersStore();
    await viewersStore.createViewer("duplicate_linked", "viewer_1");
    const linksWhenSent: [string, unknown][] = [];
    request.mockImplementation(async (sent) => {
      linksWhenSent.push([sent.schema.$id, structuredClone(toRaw(viewersStore.links))]);
      await Promise.resolve();
      return {};
    });

    await viewersStore.closeViewer("viewer_1");

    const linksWhenDeleted = linksWhenSent.filter(([id]) => id === viewer.delete_viewer.$id);

    expect(linksWhenDeleted).toStrictEqual([[viewer.delete_viewer.$id, []]]);
  });

  test("a closing viewer is unlisted and disposed before it is deleted", async () => {
    const viewersStore = useViewersStore();
    await viewersStore.createViewer("duplicate", "viewer_1");
    const stateWhenDeleted: [string[], boolean][] = [];
    request.mockImplementation(async (sent) => {
      if (sent.schema.$id === viewer.delete_viewer.$id) {
        stateWhenDeleted.push([
          viewersStore.viewers.map((record) => record.id),
          vi.mocked(fakeViewerStore("treeview", "viewer_2").$dispose as () => void).mock.calls
            .length > 0,
        ]);
      }
      await Promise.resolve();
      return {};
    });

    await viewersStore.closeViewer("viewer_2");

    expect(stateWhenDeleted).toStrictEqual([[["viewer_1"], true]]);
  });

  test("unknown viewer ids are rejected", async () => {
    const viewersStore = useViewersStore();
    await viewersStore.createViewer("duplicate", "viewer_1");
    fakeStores.clear();

    await expect(viewersStore.createViewer("duplicate", "viewer_9")).rejects.toThrow(
      "Unknown viewer",
    );
    await expect(viewersStore.closeViewer("viewer_9")).rejects.toThrow("Unknown viewer");
    expect(viewersStore.viewers).toHaveLength(2);
    expect(fakeStores.size).toBe(0);
  });

  test("a new viewer takes the lowest free name", async () => {
    const viewersStore = useViewersStore();
    await viewersStore.createViewer("duplicate", "viewer_1");
    await viewersStore.closeViewer("viewer_2");

    const viewerId = await viewersStore.createViewer("duplicate", "viewer_1");

    expect(viewerId).toBe("viewer_3");
    expect(viewersStore.viewers.map((record) => record.name)).toStrictEqual([
      "Viewer 1",
      "Viewer 2",
    ]);
  });

  test("closing every viewer forgets their sizes", async () => {
    const viewersStore = useViewersStore();
    const viewerStore = useViewerStore();
    viewerStore.set_view_size("viewer_1", 800, 600);

    await viewersStore.closeEveryViewer();

    expect(viewerStore.view_size_of("viewer_1")).toStrictEqual({ width: 0, height: 0 });
  });

  test("closeViewer refuses the last viewer", async () => {
    const viewersStore = useViewersStore();

    await expect(viewersStore.closeViewer("viewer_1")).rejects.toThrow("last viewer");
    expect(viewersStore.viewers).toHaveLength(1);
  });
});
