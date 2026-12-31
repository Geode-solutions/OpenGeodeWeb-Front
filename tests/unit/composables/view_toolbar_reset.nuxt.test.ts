import { type MockInstance, beforeEach, describe, expect, test, vi } from "vitest";
import { chosenArea } from "@ogw_tests/unit/helpers/chosen_area";
import { mount } from "@ogw_tests/unit/helpers/composable_mount";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { setupActivePinia } from "@ogw_tests/utils";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewToolbarOptions } from "@ogw_front/composables/view_toolbar_options";
import { useViewToolbarTools } from "@ogw_front/composables/view_toolbar_tools";

vi.setConfig({ testTimeout: 10_000 });

const VIEWER_ID = "viewer_1";

type ResetCamera = ReturnType<typeof useHybridViewerStore>["resetCamera"];

describe("reset camera button", () => {
  let resetCamera: MockInstance<ResetCamera> = vi.fn<ResetCamera>();

  beforeEach(() => {
    setupActivePinia();
    setDataItems([]);
    resetCamera = vi.spyOn(useHybridViewerStore(VIEWER_ID), "resetCamera").mockReturnValue();
  });

  test("leaves what to frame to the viewer, a chosen area included", () => {
    useCrsStore().setChosenArea(chosenArea());
    const { result, stop } = mount(() =>
      useViewToolbarOptions(VIEWER_ID, useViewToolbarTools(VIEWER_ID)),
    );
    result.value.find(({ testId }) => testId === "resetCameraButton")?.action?.();
    stop();

    expect(resetCamera).toHaveBeenCalledExactlyOnceWith();
  });
});
