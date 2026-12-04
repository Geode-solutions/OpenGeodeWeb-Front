// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { disposeViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { mockAs } from "@ogw_tests/utils";
import { trackLocalCamera } from "@ogw_internal/stores/hybrid_viewer/camera_follow";
import type { vtkCamera } from "@ogw_internal/stores/hybrid_viewer/vtk_types";

vi.setConfig({ testTimeout: 10_000 });

const VIEW_ANGLE = 30;
const NEAR = 0.1;
const FAR = 10;
const CLIPPING_RANGE = [NEAR, FAR];

// A camera that only counts its subscriptions
function fakeCamera(unsubscribe: () => void): vtkCamera {
  return mockAs<vtkCamera>({
    getPosition: (): number[] => [0, 0, 1],
    getFocalPoint: (): number[] => [0, 0, 0],
    getViewUp: (): number[] => [0, 1, 0],
    getViewAngle: (): number => VIEW_ANGLE,
    getClippingRange: (): number[] => CLIPPING_RANGE,
    getDistance: (): number => 1,
    onModified: () => ({ unsubscribe }),
  });
}

describe("local camera tracking", () => {
  test("a closed viewer stops tracking its local camera", () => {
    const unsubscribe = vi.fn<() => void>();
    trackLocalCamera("viewer_1", fakeCamera(unsubscribe));

    disposeViewerScope("viewer_1");

    expect(unsubscribe).toHaveBeenCalledWith();
  });

  test("a new local camera replaces the tracked one", () => {
    const first = vi.fn<() => void>();
    trackLocalCamera("viewer_1", fakeCamera(first));

    trackLocalCamera("viewer_1", fakeCamera(vi.fn<() => void>()));

    expect(first).toHaveBeenCalledWith();

    disposeViewerScope("viewer_1");
  });
});
