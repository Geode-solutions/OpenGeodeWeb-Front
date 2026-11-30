import type { Ratio, ZScale } from "@ogw_front/types/geometry";
import type { vtkActor as VtkActorInstance, vtkCamera } from "./vtk_types";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import { getCameraOptions } from "./camera_animation";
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

// Stretches the local actors, then the viewer ones, keeping the camera on the point it looks at
async function applyZScaling(z_scale: ZScale, ratio: Ratio): Promise<void> {
  const { genericRenderWindow, remoteRender } = useHybridViewerCore();
  const renderer = requireRenderWindow(genericRenderWindow).getRenderer();
  // oxlint-disable-next-line no-unsafe-type-assertion -- renderer.getActors() is typed as vtkProp[] in vtk.js, but this scene only ever adds vtkActor instances.
  for (const actor of renderer.getActors() as VtkActorInstance[]) {
    const scale = actor.getScale();
    actor.setScale(scale[0] ?? 1, scale[1] ?? 1, z_scale);
  }
  const camera = renderer.getActiveCamera();
  followZScaling(camera, ratio);
  renderer.resetCameraClippingRange();
  const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
  renderWindow.render();
  const viewerStore = useViewerStore();
  await viewerStore.request({
    schema: viewer_schemas.opengeodeweb_viewer.viewer.set_z_scaling,
    params: {
      z_scale,
    },
  });
  await viewerStore.request({
    schema: viewer_schemas.opengeodeweb_viewer.viewer.update_camera,
    params: {
      camera_options: getCameraOptions(camera),
    },
  });
  await remoteRender();
}

export { applyZScaling, followZScaling };
