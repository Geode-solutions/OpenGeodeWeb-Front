// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { INSIDE, POINT_ID, chosenArea, showPoint } from "@ogw_tests/unit/helpers/chosen_area";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { importWorkflow } from "@ogw_front/utils/import_workflow";
import { mockImportStores } from "@ogw_tests/unit/helpers/import_workflow";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStore } from "@ogw_front/stores/data";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

vi.setConfig({ testTimeout: 10_000 });

describe("import on the map of a chosen area", () => {
  setupActivePinia();

  test("keeps the camera of the app, and gives it to the viewer", async () => {
    mockImportStores().request.mockResolvedValueOnce({
      data: [{ id: POINT_ID, name: "point", viewer_object_type: "mesh" }],
    });
    setDataItems([]);
    useCrsStore().setChosenArea(chosenArea());
    const store = useHybridViewerStore("viewer_1");
    for (const dataId of Object.keys(store.hybridDb)) {
      Reflect.deleteProperty(store.hybridDb, dataId);
    }
    const resetCamera = vi.spyOn(store, "resetCamera").mockReturnValue();
    const syncRemoteCamera = vi.spyOn(store, "syncRemoteCamera").mockReturnValue();
    useDataStore().addItem = mockAs<ReturnType<typeof useDataStore>["addItem"]>(
      vi.fn<() => void>().mockImplementation(() => {
        showPoint(INSIDE);
      }),
    );

    await importWorkflow([{ filename: "point.og_pts3d", geode_object_type: "PointSet3D" }]);

    expect(resetCamera).not.toHaveBeenCalled();
    expect(syncRemoteCamera).toHaveBeenCalledWith();
  });
});
