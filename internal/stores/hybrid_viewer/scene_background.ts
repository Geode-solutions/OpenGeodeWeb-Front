import { requireRenderWindow, useHybridViewerCore } from "./core";
import viewer_schemas, {
  type ViewerSetBackgroundColorParams,
} from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";
import { RGB_MAX } from "./constants";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { vtkGenericRenderWindow as VtkGenericRenderWindow } from "./vtk_types";
import { getDefaultSceneStyle } from "@ogw_front/utils/default_styles";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { newInstance as vtkGenericRenderWindow } from "@kitware/vtk.js/Rendering/Misc/GenericRenderWindow";

// The local renderer shows while the camera moves: it starts on the scene background the viewer gets after a reset
function localBackgroundColor(): [number, number, number] {
  const { red, green, blue } = getDefaultSceneStyle().background_color;
  return [red / RGB_MAX, green / RGB_MAX, blue / RGB_MAX];
}

// The render window drawing the viewer locally while its camera moves
function createLocalRenderWindow(): VtkGenericRenderWindow {
  return vtkGenericRenderWindow({
    background: localBackgroundColor(),
    listenWindowResize: false,
  });
}

async function setBackgroundColor(
  viewerId: ViewerId,
  color: ViewerSetBackgroundColorParams["color"],
): Promise<void> {
  const { genericRenderWindow, remoteRender } = useHybridViewerCore(viewerId);
  const renderer = requireRenderWindow(genericRenderWindow).getRenderer();
  renderer.setBackground([color.red / RGB_MAX, color.green / RGB_MAX, color.blue / RGB_MAX]);
  const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
  renderWindow.render();
  const viewerStore = useViewerStore();
  const schema = viewer_schemas.opengeodeweb_viewer.viewer.set_background_color;
  const params = {
    viewer_id: viewerId,
    color,
  };
  await viewerStore.request({
    schema,
    params,
  });
  await remoteRender();
}

export { createLocalRenderWindow, localBackgroundColor, setBackgroundColor };
