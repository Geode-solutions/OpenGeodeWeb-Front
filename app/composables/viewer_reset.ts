import type { ColorRGB, ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";

// Local imports
import { getDefaultSceneStyle, getSceneColors } from "@ogw_front/utils/default_styles";
import {
  hideViewerMarker,
  resetOrientationMarkerVisibility,
} from "@ogw_front/composables/orientation_overlay";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { ViewerRequest } from "@ogw_front/stores/viewer_helpers/request";
// Third party imports
import { consola } from "consola";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// The scene colors of the viewer have no alpha (the text one takes it as its opacity)
function toViewerColor({ red, green, blue }: ColorRGBA): ColorRGB {
  return { red, green, blue };
}

// A reset viewer draws its own scene colors: give it the app's (`ogwFront.sceneColors`), which the default
// Scene style shows
async function applyAppSceneColors(request: ViewerRequest, viewerId: ViewerId): Promise<void> {
  const sceneColors = getSceneColors();
  const { background_color, text } = getDefaultSceneStyle();
  if (sceneColors.background) {
    await request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.set_background_color,
      params: { viewer_id: viewerId, color: toViewerColor(background_color) },
    });
  }
  if (sceneColors.text) {
    await request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.set_text_style,
      params: {
        viewer_id: viewerId,
        color: toViewerColor(text.color),
        font_family: text.font_family,
        opacity: text.color.alpha,
      },
    });
  }
}

// To call on each new or reset viewer viewer, which draws the viewer's own colors and marker. Neither step fails
// The viewer: the viewer stays usable with its own colors, and the marker is hidden either way
async function afterViewerReset(request: ViewerRequest, viewerId: ViewerId): Promise<void> {
  resetOrientationMarkerVisibility(viewerId);
  try {
    await applyAppSceneColors(request, viewerId);
  } catch (error) {
    consola.warn("[SceneColors] The viewer kept its own scene colors:", error);
  }
  await hideViewerMarker(viewerId, request);
}

export { afterViewerReset, toViewerColor };
