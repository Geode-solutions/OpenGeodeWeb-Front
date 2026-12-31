// Third party imports
import { vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";
import { newInstance as vtkActor } from "@kitware/vtk.js/Rendering/Core/Actor";
import { newInstance as vtkCubeSource } from "@kitware/vtk.js/Filters/Sources/CubeSource";
import { newInstance as vtkMapper } from "@kitware/vtk.js/Rendering/Core/Mapper";

// Local imports
import { BOUNDS, INSIDE, chosenArea, showPoint } from "./chosen_area";
import type { Vector3 } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import { getCameraOptions } from "@ogw_internal/stores/hybrid_viewer/camera_animation";
import { mockAs } from "@ogw_tests/utils";
import { setDataItems } from "./data_items";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStore } from "@ogw_front/stores/data";
import { useFakeRenderWindow } from "./hybrid_scene";
import { useHybridDb } from "@ogw_internal/stores/hybrid_viewer/hybrid_db";
import { useViewerStore } from "@ogw_front/stores/viewer";

const HALF = 0.5;
const CENTER_X = (BOUNDS.x_min + BOUNDS.x_max) * HALF;
const CENTER_Y = (BOUNDS.y_min + BOUNDS.y_max) * HALF;
const AREA_HEIGHT = 250_000;
// Looks at the whole area, which is 75 km wide
const AREA_FOCAL_POINT: Vector3 = [CENTER_X, CENTER_Y, 0];
const AREA_POSITION: Vector3 = [CENTER_X, CENTER_Y, AREA_HEIGHT];
// Small on the area
const DATA_SIZE = 2000;

type Renderer = ReturnType<typeof useFakeRenderWindow>;
type Camera = ReturnType<typeof getCameraOptions>;

// The first data of the project lands in the area, once stored
function landInArea(renderer: Renderer): void {
  const source = vtkCubeSource({
    center: [INSIDE.x, INSIDE.y, 0],
    xLength: DATA_SIZE,
    yLength: DATA_SIZE,
    zLength: 0,
  });
  const mapper = vtkMapper();
  mapper.setInputConnection(source.getOutputPort());
  const actor = vtkActor();
  actor.setMapper(mapper);
  renderer.addActor(actor);
  showPoint(INSIDE);
}

// An empty scene looking at the whole chosen area; returns the camera of the app
function setupAreaScene(): () => Camera {
  setDataItems([]);
  useCrsStore().setChosenArea(chosenArea());
  const hybridDb = useHybridDb("viewer_1");
  for (const dataId of Object.keys(hybridDb)) {
    Reflect.deleteProperty(hybridDb, dataId);
  }
  const renderer = useFakeRenderWindow();
  const camera = renderer.getActiveCamera();
  camera.setFocalPoint(...AREA_FOCAL_POINT);
  camera.setPosition(...AREA_POSITION);
  const dataStore = useDataStore();
  dataStore.addItem = mockAs<typeof dataStore.addItem>(
    vi.fn<() => void>().mockImplementation(() => {
      landInArea(renderer);
    }),
  );
  return () => getCameraOptions(camera);
}

// The last camera the viewer received
function remoteCamera(): unknown {
  const { update_camera } = viewer_schemas.opengeodeweb_viewer.viewer;
  return vi
    .mocked(useViewerStore().request)
    .mock.calls.map(([request]) =>
      mockAs<{ schema: unknown; params: { camera_options: unknown } }>(request),
    )
    .findLast(({ schema }) => schema === update_camera)?.params.camera_options;
}

export { AREA_FOCAL_POINT, AREA_POSITION, remoteCamera, setupAreaScene };
