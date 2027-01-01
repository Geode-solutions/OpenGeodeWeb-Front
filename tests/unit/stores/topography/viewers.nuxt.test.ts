// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import {
  VIEWER,
  createTopographyMocks,
  refuseViewers,
} from "@ogw_tests/unit/helpers/topography_mocks";
import { WAIT, setupTopography, showTopography } from "@ogw_tests/unit/helpers/topography_store";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTopographyStore } from "@ogw_front/stores/topography";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

const HALF = 0.5;
const OTHER = { id: "viewer_2", name: "Viewer 2", view_id: "view_2" };

function openOther(): void {
  const viewersStore = useViewersStore();
  viewersStore.viewers = [...viewersStore.viewers, OTHER];
}

function closeOther(): void {
  const viewersStore = useViewersStore();
  viewersStore.viewers = viewersStore.viewers.filter(({ id }) => id !== OTHER.id);
}

describe("topography in the viewers opened and closed meanwhile", () => {
  let mocks = createTopographyMocks();

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupTopography(mocks);
  });

  // The eye was just turned on: each viewer asked to draw the surface waits for the test
  async function startDrawing(): Promise<{
    drawn: PromiseWithResolvers<unknown>;
    shown: Promise<void>;
  }> {
    const drawn = Promise.withResolvers<unknown>();
    // The viewer does not know the closed ones
    const viewersStore = useViewersStore();
    refuseViewers(
      mocks,
      "add_to_viewer",
      (viewerId) => viewersStore.viewerIdList.every((id) => id !== viewerId),
      drawn.promise,
    );
    const shown = useTopographyStore().setShown(true);
    await vi.waitFor(() => {
      expect(mocks.viewerRequest).toHaveBeenCalledWith("add_to_viewer", {
        viewer_id: VIEWER,
        id: "surface-1",
      });
    }, WAIT);
    return { drawn, shown };
  }

  test("a viewer opened while the surface is drawn gets it too, once", async () => {
    const { drawn, shown } = await startDrawing();
    openOther();
    await flushPromises();
    drawn.resolve({});
    await shown;
    await flushPromises();
    const served = mocks.viewerRequest.mock.calls
      .filter(([name]) => name === "add_to_viewer")
      .filter(([, { id }]) => id === "surface-1")
      .map(([, { viewer_id }]) => viewer_id);

    expect(served).toStrictEqual([VIEWER, OTHER.id]);
  });

  test("a viewer closed while the surface is drawn does not hide it in the others", async () => {
    openOther();
    const { drawn, shown } = await startDrawing();
    closeOther();
    drawn.resolve({});
    await shown;

    expect(useTopographyStore()).toMatchObject({ shown: true, layerId: "surface-1" });
    expect(mocks.deleteRequest).not.toHaveBeenCalled();
  });

  test("a viewer that fails does not keep the others from being rendered", async () => {
    openOther();
    const topographyStore = await showTopography();
    refuseViewers(mocks, "opacity", (viewerId) => viewerId === OTHER.id);
    const render = vi.spyOn(useHybridViewerStore(VIEWER), "remoteRender").mockClear();
    await topographyStore.setOpacity(HALF);

    expect(mocks.viewerRequest).toHaveBeenCalledWith("opacity", {
      viewer_id: VIEWER,
      id: "surface-1",
      opacity: HALF,
    });
    expect(render).toHaveBeenCalledWith();
  });

  test("a viewer that refuses the surface is asked once", async () => {
    openOther();
    refuseViewers(mocks, "add_to_viewer", (viewerId) => viewerId === OTHER.id);
    await showTopography();
    await flushPromises();
    const asked = mocks.viewerRequest.mock.calls
      .filter(([name]) => name === "add_to_viewer")
      .filter(([, { viewer_id }]) => viewer_id === OTHER.id);

    expect(useTopographyStore().layerId).toBe("surface-1");
    expect(asked).toHaveLength(1);
  });

  test("when no viewer can draw it, the eye goes off", async () => {
    refuseViewers(mocks, "add_to_viewer", () => true);
    const topographyStore = await showTopography();

    expect(topographyStore).toMatchObject({ shown: false, layerId: undefined });
    expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith({ id: "surface-1" });
  });
});
