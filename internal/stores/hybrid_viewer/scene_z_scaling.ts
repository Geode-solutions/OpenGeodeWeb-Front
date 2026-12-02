import type {
  CameraOptions,
  vtkActor as VtkActorInstance,
  vtkGenericRenderWindow as VtkGenericRenderWindow,
  vtkCamera,
} from "./vtk_types";
import type { Ratio, ZScale } from "@ogw_front/types/geometry";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { getCameraOptions } from "./camera_animation";
import { loadViewersStore } from "@ogw_internal/stores/viewers/load_store";
import { useHybridViewerCore } from "./core";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// The actors are stretched along z around the origin: translate the camera along z so the point it looks at stays under it, keeping the user's view instead of jumping back to the whole scene.
function followZScaling(camera: vtkCamera, ratio: Ratio): void {
  const [focalX, focalY, focalZ] = camera.getFocalPoint();
  const [positionX, positionY, positionZ] = camera.getPosition();
  const offset = focalZ * (ratio - 1);
  camera.setFocalPoint(focalX, focalY, focalZ + offset);
  camera.setPosition(positionX, positionY, positionZ + offset);
}

// Stretches the local actors along z, the camera following the point it looks at
function stretchLocalViewer(
  renderWindow: VtkGenericRenderWindow,
  z_scale: ZScale,
  ratio: Ratio,
): CameraOptions {
  const renderer = renderWindow.getRenderer();
  // oxlint-disable-next-line no-unsafe-type-assertion -- renderer.getActors() is typed as vtkProp[] in vtk.js, but this scene only ever adds vtkActor instances.
  for (const actor of renderer.getActors() as VtkActorInstance[]) {
    const scale = actor.getScale();
    actor.setScale(scale[0] ?? 1, scale[1] ?? 1, z_scale);
  }
  const camera = renderer.getActiveCamera();
  followZScaling(camera, ratio);
  renderer.resetCameraClippingRange();
  renderWindow.getRenderWindow().render();
  return getCameraOptions(camera);
}

// Stretches the local actors, then the viewer ones, keeping the camera on the point it looks at.
// The linked viewers follow, and do not propagate back.
async function applyZScaling(
  viewerId: ViewerId,
  z_scale: ZScale,
  ratio: Ratio,
  propagate: boolean,
): Promise<void> {
  const { genericRenderWindow, remoteRender } = useHybridViewerCore(viewerId);
  // A viewer not shown yet keeps its z-scaling: its actors take it when they are added
  let camera_options: CameraOptions | undefined = undefined;
  if (genericRenderWindow.value) {
    camera_options = stretchLocalViewer(genericRenderWindow.value, z_scale, ratio);
  }
  const viewerStore = useViewerStore();
  await viewerStore.request({
    schema: viewer_schemas.opengeodeweb_viewer.viewer.set_z_scaling,
    params: {
      viewer_id: viewerId,
      z_scale,
    },
  });
  if (camera_options) {
    await viewerStore.request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.update_camera,
      params: {
        viewer_id: viewerId,
        camera_options,
      },
    });
  }
  await remoteRender();
  if (propagate) {
    const viewersStore = await loadViewersStore();
    await viewersStore.propagateCamera(viewerId);
  }
}

export { applyZScaling, followZScaling };
