// Local imports
import {
  DATA_ID,
  type Request,
  fakeStores,
  fakeViewerStore,
  mockData,
  mockViewer,
  sentTo,
} from "@ogw_tests/unit/helpers/viewers";
// Third party imports
import { type Mock, beforeEach, describe, expect, test, vi } from "vitest";
import {
  resetOrientationMarkerVisibility,
  setOrientationMarkerVisibility,
  useOrientationMarkerVisible,
} from "@ogw_front/composables/orientation_overlay";
import { MAX_VIEWERS } from "@ogw_internal/stores/viewers/types";
import { setupActivePinia } from "@ogw_tests/utils";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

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

const { viewer } = viewer_schemas.opengeodeweb_viewer;
const VIEW_WIDTH = 800;
const VIEW_HEIGHT = 600;

describe("viewers lifecycle", () => {
  let request: Mock<Request> = vi.fn<Request>();

  beforeEach(async () => {
    setupActivePinia();
    fakeStores.clear();
    request = mockViewer();
    await useViewersStore().resetViewers();
  });

  test("a closing viewer is unlisted and disposed before it is deleted", async () => {
    const viewersStore = useViewersStore();
    await viewersStore.createViewer("duplicate", "viewer_1");
    const dispose = vi.fn<() => void>();
    fakeViewerStore("treeview", "viewer_2").$dispose = dispose;
    const sent: [string, string[], number][] = [];
    request.mockImplementation(async ({ schema }) => {
      sent.push([
        schema.$id,
        viewersStore.viewers.map((record) => record.id),
        dispose.mock.calls.length,
      ]);
      await Promise.resolve();
      return {};
    });

    await viewersStore.closeViewer("viewer_2");

    expect(sent).toStrictEqual([[viewer.delete_viewer.$id, ["viewer_1"], 1]]);
  });

  test("a viewer whose disposal fails is still deleted, and the failure is reported", async () => {
    const viewersStore = useViewersStore();
    await viewersStore.createViewer("duplicate", "viewer_1");
    fakeViewerStore("treeview", "viewer_2").$dispose = vi.fn<() => void>(() => {
      throw new Error("disposal failed");
    });

    await viewersStore.closeViewer("viewer_2");

    expect(sentTo(request, viewer.delete_viewer)).toStrictEqual(["viewer_2"]);
    expect(useFeedbackStore().feedbacks).toHaveLength(1);
  });

  test("closing every viewer forgets their orientation markers", async () => {
    resetOrientationMarkerVisibility("viewer_1");
    await setOrientationMarkerVisibility("viewer_1", false, vi.fn<() => Promise<void>>());

    expect(useOrientationMarkerVisible("viewer_1").value).toBe(false);

    await useViewersStore().closeEveryViewer();

    expect(useOrientationMarkerVisible("viewer_1").value).toBe(true);
  });

  test("viewerIdList follows the listed viewers", async () => {
    const viewersStore = useViewersStore();
    await viewersStore.createViewer("duplicate", "viewer_1");

    expect(viewersStore.viewerIdList).toStrictEqual(["viewer_1", "viewer_2"]);
  });

  test("closing every viewer forgets their sizes", async () => {
    const viewerStore = useViewerStore();
    viewerStore.set_view_size("viewer_1", VIEW_WIDTH, VIEW_HEIGHT);

    await useViewersStore().closeEveryViewer();

    expect(viewerStore.view_size_of("viewer_1")).toStrictEqual({ width: 0, height: 0 });
  });

  test("concurrent createViewer calls never exceed MAX_VIEWERS", async () => {
    const viewersStore = useViewersStore();

    const results = await Promise.allSettled(
      Array.from({ length: MAX_VIEWERS + 1 }, async () => {
        await viewersStore.createViewer("duplicate", "viewer_1");
      }),
    );

    expect(results.filter((result) => result.status === "rejected")).toHaveLength(2);
    expect(viewersStore.viewers).toHaveLength(MAX_VIEWERS);
  });

  test("createViewer failing midway leaves the viewers unchanged", async () => {
    const viewersStore = useViewersStore();
    mockData();
    await viewersStore.addData(DATA_ID);
    fakeViewerStore("dataStyle", "viewer_2").importStores = vi.fn<() => Promise<void>>(async () => {
      await Promise.resolve();
      throw new Error("copy failed");
    });

    await expect(viewersStore.createViewer("duplicate", "viewer_1")).rejects.toThrow("copy failed");

    expect(viewersStore.viewers.map((record) => record.id)).toStrictEqual(["viewer_1"]);
    expect(Object.keys(viewersStore.contents)).toStrictEqual(["viewer_1"]);
    expect(sentTo(request, viewer.delete_viewer)).toStrictEqual(["viewer_2"]);
  });
});
