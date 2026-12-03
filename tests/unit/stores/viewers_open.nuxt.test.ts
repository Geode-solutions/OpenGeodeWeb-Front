// Local imports
import {
  type Request,
  fakeStores,
  fakeViewerStore,
  mockViewer,
  sentTo,
} from "@ogw_tests/unit/stores/viewers_helpers";
// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { setSceneColors } from "@ogw_front/utils/default_styles";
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
const BRAND_BACKGROUND = { red: 160, green: 180, blue: 187, alpha: 1 };

// A viewer that outlives the front: it keeps its viewers and refuses to create one twice
function mockLastingViewer(createdViewers: Set<string>): void {
  const viewerStore = useViewerStore();
  viewerStore.request = mockAs<typeof viewerStore.request>(
    vi.fn<Request>(async ({ schema, params }) => {
      await Promise.resolve();
      const viewerId = String(params.viewer_id);
      if (schema.$id === viewer.reset_viewers.$id) {
        createdViewers.clear();
      } else if (schema.$id === viewer.create_viewer.$id) {
        if (createdViewers.has(viewerId)) {
          throw new Error(`Viewer ${viewerId} already exists`);
        }
        createdViewers.add(viewerId);
      }
      return { view_id: `view_${viewerId.replace("viewer_", "")}` };
    }),
  );
}

describe("viewers in the viewer", () => {
  beforeEach(() => {
    setupActivePinia();
    fakeStores.clear();
  });

  afterEach(() => {
    setSceneColors({});
  });

  test("a new viewer gets the app colors", async () => {
    const request = mockViewer();
    setSceneColors({ background: BRAND_BACKGROUND });

    await useViewersStore().resetViewers();

    expect(sentTo(request, viewer.set_background_color)).toStrictEqual(["viewer_1"]);
  });

  // A view still shown when the viewer drops it would ask for renders of a viewer the viewer no longer knows
  test("the viewers are closed before the viewer resets them", async () => {
    const request = mockViewer();
    const viewersStore = useViewersStore();
    await viewersStore.resetViewers();
    const dispose = vi.fn<() => void>();
    fakeViewerStore("hybridViewer", "viewer_1").$dispose = dispose;

    await viewersStore.resetViewers();
    const sentIds = request.mock.calls.map(([sent]) => sent.schema.$id);
    const resetOrders = request.mock.invocationCallOrder.filter(
      (_order, index) => sentIds[index] === viewer.reset_viewers.$id,
    );

    expect(dispose.mock.invocationCallOrder[0]).toBeLessThan(Math.max(...resetOrders));
  });

  test("connecting twice to the same viewer ends with viewer_1 alone", async () => {
    const createdViewers = new Set<string>();
    mockLastingViewer(createdViewers);
    await useViewersStore().resetViewers();
    await useViewersStore().createViewer("duplicate", "viewer_1");

    // The page reloads: a new front connects to the same viewer
    setupActivePinia();
    mockLastingViewer(createdViewers);
    await useViewersStore().resetViewers();

    expect(useViewersStore().viewers.map((record) => record.id)).toStrictEqual(["viewer_1"]);
    expect([...createdViewers]).toStrictEqual(["viewer_1"]);
  });
});
