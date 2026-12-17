// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { newInstance } from "@kitware/vtk.js/IO/Core/ImageStream/ViewStream";

// Local imports
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import type { ViewStreamLike } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import { disposeViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { useHybridViewerCore } from "@ogw_internal/stores/hybrid_viewer/core";

describe("hybrid viewer view stream", () => {
  beforeEach(() => {
    disposeViewerScope("viewer_1");
    setupActivePinia();
  });

  test("an image decoded after its viewer is closed is dropped", () => {
    const initialValues: object = { unregisterViewStream: vi.fn<() => void>() };
    const viewStream = mockAs<ViewStreamLike>(newInstance(initialValues));
    const [image] = viewStream.get("imageDecodingPool").imageDecodingPool;
    useHybridViewerCore("viewer_1").viewStream.value = viewStream;

    disposeViewerScope("viewer_1");

    expect(image?.onload).toBeNull();
  });
});
