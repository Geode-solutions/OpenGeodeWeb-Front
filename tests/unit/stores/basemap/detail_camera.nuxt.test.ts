// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  createBasemapDetailMocks,
  setupBasemapDetail,
} from "@ogw_tests/unit/helpers/basemap_detail_setup";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

vi.setConfig({ testTimeout: 10_000 });

// The camera rests before a detail is built
const REST_DELAY = 250;

describe("detail of the basemap in a viewer without a camera yet", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  test("nothing is asked, and nothing fails", async () => {
    const mocks = createBasemapDetailMocks();
    const logged = vi.spyOn(console, "error").mockReturnValue(undefined);
    const { detail } = await setupBasemapDetail(mocks);
    const camera = useHybridViewerStore("viewer_1").camera_options;
    for (const key of Object.keys(camera)) {
      Reflect.deleteProperty(camera, key);
    }
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(detail.detailId).toBeUndefined();
    expect(mocks.backRequest).not.toHaveBeenCalled();
    expect(logged).not.toHaveBeenCalled();
  });
});
