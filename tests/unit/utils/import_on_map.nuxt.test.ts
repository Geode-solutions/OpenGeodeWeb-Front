// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  AREA_FOCAL_POINT,
  AREA_POSITION,
  remoteCamera,
  setupAreaScene,
} from "@ogw_tests/unit/helpers/area_scene";
import { INSIDE, POINT_ID, chosenArea } from "@ogw_tests/unit/helpers/chosen_area";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import type { MapStyle } from "@ogw_front/utils/basemap_tree";
import type { NewDataItem } from "@ogw_front/stores/data";
import { importItem } from "@ogw_front/utils/import_item";
import { importWorkflow } from "@ogw_front/utils/import_workflow";
import { mockImportStores } from "@ogw_tests/unit/helpers/import_workflow";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useCrsStore } from "@ogw_front/stores/crs";

vi.setConfig({ testTimeout: 10_000 });

// The height the small data is seen from at most, far below the camera of the area
const NEAR = 10_000;

describe("first data on the map of a chosen area", () => {
  let localCamera = mockAs<ReturnType<typeof setupAreaScene>>(undefined);

  beforeEach(() => {
    setupActivePinia();
    mockImportStores().request.mockResolvedValueOnce({
      data: [{ id: POINT_ID, name: "point", viewer_object_type: "mesh" }],
    });
    localCamera = setupAreaScene();
  });

  test.each<{ map: string; maps: MapStyle[] }>([
    { map: "shown", maps: ["satellite"] },
    { map: "hidden", maps: [] },
  ])("an imported file is framed in the app and the viewer, the map $map", async ({ maps }) => {
    await useBasemapStore().setMaps(maps);
    await importWorkflow([{ filename: "point.og_pts3d", geode_object_type: "PointSet3D" }]);
    const camera = localCamera();

    expect(camera.focal_point).toStrictEqual([INSIDE.x, INSIDE.y, 0]);
    expect(camera.position.at(-1)).toBeLessThan(NEAR);
    expect(remoteCamera()).toStrictEqual(camera);
    // The map stays the one of the area
    expect(useCrsStore().mapArea).toStrictEqual(chosenArea());
  });

  test("a created object keeps the camera of the app, and gives it to the viewer", async () => {
    await importItem(
      mockAs<NewDataItem>({
        data_id: POINT_ID,
        name: "point",
        geode_object_type: "PointSet3D",
        viewer_object_type: "mesh",
      }),
    );
    const camera = localCamera();

    expect(camera).toMatchObject({ focal_point: AREA_FOCAL_POINT, position: AREA_POSITION });
    expect(remoteCamera()).toStrictEqual(camera);
  });
});
