import type { ColorRGB, ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";

// Local imports
import { getDefaultSceneStyle, getSceneColors } from "@ogw_front/utils/default_styles";
import {
  hideViewerMarker,
  isOrientationOverlayEnabled,
  resetOrientationMarkerVisibility,
} from "@ogw_front/composables/orientation_overlay";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { ViewerRequest } from "@ogw_front/stores/viewer_helpers/request";
// Third party imports
import { consola } from "consola";
import { useSceneStylePreference } from "@ogw_front/composables/scene_style_preference";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// The scene colors of the viewer have no alpha (the text one takes it as its opacity)
function toViewerColor({ red, green, blue }: ColorRGBA): ColorRGB {
  return { red, green, blue };
}

// A new or reset viewer draws its own scene: give it the default scene style, which the scene style store shows.
// It is the style the user chose (user settings), else the app's colors (`ogwFront.sceneColors`)
async function applyDefaultSceneStyle(request: ViewerRequest, viewerId: ViewerId): Promise<void> {
  const sceneColors = getSceneColors();
  const preference = useSceneStylePreference().value;
  const { background_color, text, orientation_widget } = getDefaultSceneStyle();
  if (preference.background_color ?? sceneColors.background) {
    await request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.set_background_color,
      params: { viewer_id: viewerId, color: toViewerColor(background_color) },
    });
  }
  if (preference.text ?? sceneColors.text) {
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
  // With the overlay, the front draws the marker: the viewer one is hidden afterwards
  if (preference.orientation_widget && !isOrientationOverlayEnabled()) {
    await request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.set_orientation_widget,
      params: { viewer_id: viewerId, marker: orientation_widget },
    });
  }
}

// To call on each new or reset viewer, which draws the viewer's own colors and marker. Neither step fails
// The viewer: the viewer stays usable with its own colors, and the marker is hidden either way
async function afterViewerReset(request: ViewerRequest, viewerId: ViewerId): Promise<void> {
  resetOrientationMarkerVisibility(viewerId);
  try {
    await applyDefaultSceneStyle(request, viewerId);
  } catch (error) {
    consola.warn("[SceneStyle] The viewer kept its own scene style:", error);
  }
  await hideViewerMarker(viewerId, request);
}

export { afterViewerReset, toViewerColor };
