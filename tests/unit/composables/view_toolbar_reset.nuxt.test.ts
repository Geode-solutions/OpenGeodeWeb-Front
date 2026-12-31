import { BOUNDS, chosenArea } from "@ogw_tests/unit/helpers/chosen_area";
import { type MockInstance, beforeEach, describe, expect, test, vi } from "vitest";
import { entryWithBounds } from "@ogw_tests/unit/helpers/hybrid_parts";
import { focusCameraOnMap } from "@ogw_internal/stores/hybrid_viewer/camera_map";
import { mount } from "@ogw_tests/unit/helpers/composable_mount";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { setupActivePinia } from "@ogw_tests/utils";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewToolbarOptions } from "@ogw_front/composables/view_toolbar_options";
import { useViewToolbarTools } from "@ogw_front/composables/view_toolbar_tools";

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("@ogw_internal/stores/hybrid_viewer/camera_map"), () => ({
  focusCameraOnMap: vi.fn<typeof focusCameraOnMap>(),
}));

const VIEWER_ID = "viewer_1";

type HybridViewerStore = ReturnType<typeof useHybridViewerStore>;

function clickReset(): void {
  const { result, stop } = mount(() =>
    useViewToolbarOptions(VIEWER_ID, useViewToolbarTools(VIEWER_ID)),
  );
  result.value.find(({ testId }) => testId === "resetCameraButton")?.action?.();
  stop();
}

describe("reset camera button", () => {
  let resetCamera: MockInstance<HybridViewerStore["resetCamera"]> = vi.fn<() => void>();

  beforeEach(() => {
    setupActivePinia();
    setDataItems([]);
    resetCamera = vi.spyOn(useHybridViewerStore(VIEWER_ID), "resetCamera").mockReturnValue();
    vi.mocked(focusCameraOnMap).mockClear();
  });

  test("frames the chosen area while the scene only has its map", () => {
    useCrsStore().setChosenArea(chosenArea());
    clickReset();

    expect(focusCameraOnMap).toHaveBeenCalledExactlyOnceWith(VIEWER_ID, BOUNDS);
    expect(resetCamera).not.toHaveBeenCalled();
  });

  test("frames the data of the viewer, even with a chosen area", () => {
    useCrsStore().setChosenArea(chosenArea());
    useHybridViewerStore(VIEWER_ID).hybridDb.local = entryWithBounds([0, 1, 0, 1, 0, 1]);
    clickReset();

    expect(resetCamera).toHaveBeenCalledExactlyOnceWith();
    expect(focusCameraOnMap).not.toHaveBeenCalled();
  });
});
