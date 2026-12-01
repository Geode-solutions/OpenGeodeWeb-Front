import type { ColorRGB, ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { SceneId } from "@ogw_internal/stores/scenes/types";
import type { ViewerRequest } from "@ogw_front/stores/viewer_helpers/request";
// Third party imports
import { consola } from "consola";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { getDefaultSceneStyle, getSceneColors } from "@ogw_front/utils/default_styles";
import {
  hideViewerMarker,
  resetOrientationMarkerVisibility,
} from "@ogw_front/composables/orientation_overlay";

// The scene colors of the viewer have no alpha (the text one takes it as its opacity)
function toViewerColor({ red, green, blue }: ColorRGBA): ColorRGB {
  return { red, green, blue };
}

// A reset viewer draws its own scene colors: give it the app's (`ogwFront.sceneColors`), which the default
// Scene style shows
async function applyAppSceneColors(request: ViewerRequest, sceneId: SceneId): Promise<void> {
  const sceneColors = getSceneColors();
  const { background_color, text } = getDefaultSceneStyle();
  if (sceneColors.background) {
    await request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.set_background_color,
      params: { scene_id: sceneId, color: toViewerColor(background_color) },
    });
  }
  if (sceneColors.text) {
    await request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.set_text_style,
      params: {
        scene_id: sceneId,
        color: toViewerColor(text.color),
        font_family: text.font_family,
        opacity: text.color.alpha,
      },
    });
  }
}

// To call on each new or reset viewer scene, which draws the viewer's own colors and marker. Neither step fails
// The scene: the viewer stays usable with its own colors, and the marker is hidden either way
async function afterViewerReset(request: ViewerRequest, sceneId: SceneId): Promise<void> {
  resetOrientationMarkerVisibility(sceneId);
  try {
    await applyAppSceneColors(request, sceneId);
  } catch (error) {
    consola.warn("[SceneColors] The viewer kept its own scene colors:", error);
  }
  await hideViewerMarker(sceneId, request);
}

export { afterViewerReset, toViewerColor };
