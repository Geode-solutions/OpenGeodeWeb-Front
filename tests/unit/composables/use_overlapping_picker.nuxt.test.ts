import { beforeEach, describe, expect, test, vi } from "vitest";
import { mockAs, runInViewer, setupActivePinia } from "@ogw_tests/utils";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { useOverlappingPicker } from "@ogw_front/composables/use_overlapping_picker";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useViewerStore } from "@ogw_front/stores/viewer";

vi.setConfig({ testTimeout: 10_000 });

const PICK = {
  x: 1,
  y: 2,
  containerWidth: 100,
  containerHeight: 100,
  containerRect: { left: 0, top: 0 },
};

describe("overlapping picker", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  test("never asks the viewer to pick images", async () => {
    const meshId = crypto.randomUUID();
    const modelId = crypto.randomUUID();
    const image2dId = crypto.randomUUID();
    const image3dId = crypto.randomUUID();
    setDataItems([
      {
        data_id: meshId,
        viewer_object_type: "mesh",
        geode_object_type: "PointSet3D",
        is_viewable: true,
      },
      {
        data_id: image2dId,
        viewer_object_type: "image",
        geode_object_type: "RasterImage2D",
        is_viewable: true,
      },
      {
        data_id: modelId,
        viewer_object_type: "model",
        geode_object_type: "BRep",
        is_viewable: true,
      },
      {
        data_id: image3dId,
        viewer_object_type: "image",
        geode_object_type: "RasterImage3D",
        is_viewable: true,
      },
    ]);
    const dataStyleState = useRemoteDataStyleState("viewer_1");
    await Promise.all(
      [meshId, modelId, image2dId, image3dId].map(async (id) => {
        await dataStyleState.mutateStyle(id, { visibility: true });
      }),
    );
    const viewerStore = useViewerStore();
    const request = vi
      .fn<(request: { params: { ids: string[] } }) => Promise<unknown>>()
      .mockResolvedValue({ array_ids: [], block_id: 0 });
    viewerStore.request = mockAs<typeof viewerStore.request>(request);

    const result = await runInViewer(() => useOverlappingPicker()).get_block_id(PICK);

    expect(result).toStrictEqual({ id: undefined, block_id: undefined });

    const ids = request.mock.calls.flatMap(([sent]) => sent.params.ids);

    expect(ids.toSorted()).toStrictEqual([meshId, modelId].toSorted());
  });
});
