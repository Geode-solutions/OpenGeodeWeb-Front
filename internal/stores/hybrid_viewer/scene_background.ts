import { fromUnitRgb, toUnitRgb } from "@ogw_front/utils/rgb";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import viewer_schemas, {
  type ViewerSetBackgroundColorParams,
} from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";
import type { ColorRGB } from "@geode/opengeodeweb-viewer/schema_types";
import { getDefaultSceneStyle } from "@ogw_front/utils/default_styles";
import { useViewerStore } from "@ogw_front/stores/viewer";

// The local renderer shows while the camera moves: it starts on the scene background the viewer gets after a reset
function localBackgroundColor(): [number, number, number] {
  return toUnitRgb(getDefaultSceneStyle().background_color);
}

async function setBackgroundColor(color: ViewerSetBackgroundColorParams["color"]): Promise<void> {
  const { genericRenderWindow, remoteRender } = useHybridViewerCore();
  const renderer = requireRenderWindow(genericRenderWindow).getRenderer();
  renderer.setBackground(toUnitRgb(color));
  const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
  renderWindow.render();
  const viewerStore = useViewerStore();
  const schema = viewer_schemas.opengeodeweb_viewer.viewer.set_background_color;
  const params = {
    color,
  };
  await viewerStore.request({
    schema,
    params,
  });
  await remoteRender();
}

// The background the light view draws, undefined before the viewer is set up
function backgroundColor(): ColorRGB | undefined {
  const { genericRenderWindow } = useHybridViewerCore();
  const background = genericRenderWindow.value?.getRenderer().getBackground();
  return background && fromUnitRgb(background);
}

export { backgroundColor, localBackgroundColor, setBackgroundColor };
