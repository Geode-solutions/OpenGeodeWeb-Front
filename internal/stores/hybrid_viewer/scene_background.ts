import { fromUnitRgb, toUnitRgb } from "@ogw_front/utils/rgb";
import viewer_schemas, {
  type ViewerSetBackgroundColorParams,
} from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";
import type { ColorRGB } from "@geode/opengeodeweb-viewer/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { vtkGenericRenderWindow as VtkGenericRenderWindow } from "./vtk_types";
import { getDefaultSceneStyle } from "@ogw_front/utils/default_styles";
import { useHybridViewerCore } from "./core";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { newInstance as vtkGenericRenderWindow } from "@kitware/vtk.js/Rendering/Misc/GenericRenderWindow";

// The local renderer shows while the camera moves: it starts on the scene background the viewer gets after a reset
function localBackgroundColor(): [number, number, number] {
  return toUnitRgb(getDefaultSceneStyle().background_color);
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
  // The local render window may not be open yet, unlike the viewer
  const localRenderWindow = genericRenderWindow.value;
  if (localRenderWindow) {
    localRenderWindow.getRenderer().setBackground(toUnitRgb(color));
    localRenderWindow.getRenderWindow().render();
  }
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

// The background the light view draws, undefined before the viewer is set up
function backgroundColor(viewerId: ViewerId): ColorRGB | undefined {
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
  const background = genericRenderWindow.value?.getRenderer().getBackground();
  return background && fromUnitRgb(background);
}

export { backgroundColor, createLocalRenderWindow, localBackgroundColor, setBackgroundColor };
