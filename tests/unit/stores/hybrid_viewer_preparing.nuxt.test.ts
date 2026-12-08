// Third party imports
import { afterEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  PREPARING_TIMEOUT_MS,
  useHybridViewerPreparing,
} from "@ogw_internal/stores/hybrid_viewer/preparing";
import { Status } from "@ogw_front/utils/status";
import { disposeViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { mockViewer } from "@ogw_tests/unit/stores/viewers_helpers";
import { useViewerStore } from "@ogw_front/stores/viewer";

const WIDTH = 800;
const HEIGHT = 600;

describe("hybrid viewer preparing", () => {
  afterEach(() => {
    vi.useRealTimers();
    disposeViewerScope("viewer_1");
  });

  test("hides the view until the image rendered after the task comes", async () => {
    useViewerStore().status = Status.CONNECTED;
    mockViewer();
    const preparing = useHybridViewerPreparing("viewer_1");

    await preparing.prepareWhile(async () => {
      await Promise.resolve();

      expect(preparing.is_preparing.value).toBe(true);
    });

    expect(preparing.is_preparing.value).toBe(true);

    preparing.imageReceived(WIDTH, HEIGHT);

    expect(preparing.is_preparing.value).toBe(false);
  });

  test("an image of the old size does not show the view again", () => {
    const preparing = useHybridViewerPreparing("viewer_1");

    preparing.prepareUntilResized();
    preparing.imageReceived(WIDTH, HEIGHT);

    expect(preparing.is_preparing.value).toBe(true);

    preparing.resizing(WIDTH / 2, HEIGHT);
    // Rendered before the resize, at the old size
    preparing.imageReceived(WIDTH, HEIGHT);

    expect(preparing.is_preparing.value).toBe(true);

    preparing.imageReceived(WIDTH / 2, HEIGHT);

    expect(preparing.is_preparing.value).toBe(false);
  });

  test("shows the view anyway when no image comes", () => {
    vi.useFakeTimers();
    const preparing = useHybridViewerPreparing("viewer_1");

    preparing.prepareUntilResized();
    vi.advanceTimersByTime(PREPARING_TIMEOUT_MS);

    expect(preparing.is_preparing.value).toBe(false);
  });
});
