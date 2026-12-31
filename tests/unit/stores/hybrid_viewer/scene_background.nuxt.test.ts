// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { mockViewer, sentRequests } from "@ogw_tests/unit/helpers/image_style";
import { setupActivePinia } from "@ogw_tests/utils";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

vi.setConfig({ testTimeout: 10_000 });

const { render, set_background_color } = viewer_schemas.opengeodeweb_viewer.viewer;
const ORANGE = { red: 255, green: 136, blue: 0 };

describe("scene background", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  test("reaches the viewer before its local render window is open", async () => {
    const request = mockViewer();
    const hybridViewerStore = useHybridViewerStore("viewer_1");

    await hybridViewerStore.setBackgroundColor(ORANGE);

    expect(sentRequests(request)).toStrictEqual([
      { schema: set_background_color, params: { viewer_id: "viewer_1", color: ORANGE } },
      { schema: render, params: { viewer_id: "viewer_1" } },
    ]);
  });
});
