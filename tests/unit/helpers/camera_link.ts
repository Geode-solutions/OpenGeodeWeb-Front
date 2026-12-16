// Third party imports
import { vi } from "vitest";
import { newInstance as vtkCamera } from "@kitware/vtk.js/Rendering/Core/Camera";

// Local imports
import type { CameraOptions, Vector3 } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import { mockViewer } from "@ogw_tests/unit/helpers/viewers";
import { useHybridViewerCore } from "@ogw_internal/stores/hybrid_viewer/core";
import { useViewersStore } from "@ogw_front/stores/viewers";

const LINKED_X = 20;
const LINKED_Y = 30;
const LINKED_Z = 80;
const LINKED_POSITION: Vector3 = [LINKED_X, LINKED_Y, LINKED_Z];
const DISTANCE = 100;
const VIEW_ANGLE = 30;
const FAR_CLIPPING = 200;
const CAMERA_OPTIONS: CameraOptions = {
  focal_point: [0, 0, 0],
  view_up: [0, 1, 0],
  position: LINKED_POSITION,
  view_angle: VIEW_ANGLE,
  clipping_range: [1, FAR_CLIPPING],
  distance: DISTANCE,
};
const LINKED_VIEWERS = ["viewer_1", "viewer_2", "viewer_3"];

// A viewer drawing with a real vtk.js camera
function createdViewer(viewerId: string): ReturnType<typeof vtkCamera> {
  const camera = vtkCamera();
  const renderer = {
    getActiveCamera: (): typeof camera => camera,
    getActors: (): never[] => [],
    resetCameraClippingRange: vi.fn<() => void>(),
  };
  const renderWindow = {
    setContainer: vi.fn<() => void>(),
    getContainer: (): undefined => undefined,
    getApiSpecificRenderWindow: (): unknown => ({
      setUseBackgroundImage: vi.fn<() => void>(),
      getReferenceByName: (): undefined => undefined,
    }),
    getRenderer: (): typeof renderer => renderer,
    getRenderWindow: (): { render: () => void } => ({ render: vi.fn<() => void>() }),
    getInteractor: (): { disable: () => void; delete: () => void } => ({
      disable: vi.fn<() => void>(),
      delete: vi.fn<() => void>(),
    }),
    delete: vi.fn<() => void>(),
  };
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  useHybridViewerCore(viewerId).genericRenderWindow.value = renderWindow as never;
  return camera;
}

// Viewer 1 and viewer 2 are linked, viewer 3 is not
async function linkViewers(): Promise<void> {
  // The project import opens its viewers in the viewer
  mockViewer();
  await useViewersStore().importStores({
    viewers: LINKED_VIEWERS.map((id) => ({
      id,
      name: id,
      view_id: `view_${id.replace("viewer_", "")}`,
    })),
    links: [{ id: "link_2", viewerIds: ["viewer_1", "viewer_2"] }],
    counter: LINKED_VIEWERS.length,
  });
}

export { CAMERA_OPTIONS, LINKED_POSITION, LINKED_VIEWERS, createdViewer, linkViewers };
