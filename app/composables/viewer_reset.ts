// Local imports
import { getDefaultSceneStyle, getSceneColors } from "@ogw_front/utils/default_styles";
import {
  hideViewerMarker,
  isOrientationOverlayEnabled,
  resetOrientationMarkerVisibility,
} from "@ogw_front/composables/orientation_overlay";
import { SCENE_DEFAULT_TEXT_COLOR } from "@ogw_front/utils/default_styles/constants";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { ViewerRequest } from "@ogw_front/stores/viewer_helpers/request";
import { getHighlightColors } from "@ogw_front/utils/highlight_colors";
import { isSameColor } from "@ogw_front/utils/scene_text_color";
import { rgbOf } from "@ogw_front/utils/rgb";
// Third party imports
import { consola } from "consola";
import { useSceneStylePreference } from "@ogw_front/composables/scene_style_preference";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// A new or reset viewer draws its own scene: give it the default scene style, which the scene style store shows.
// It is the style the user chose (user settings), else the app's colors (`ogwFront.sceneColors`)
async function applyDefaultSceneStyle(request: ViewerRequest, viewerId: ViewerId): Promise<void> {
  const sceneColors = getSceneColors();
  const preference = useSceneStylePreference().value;
  const { background_color, text, orientation_widget } = getDefaultSceneStyle();
  if (preference.background_color ?? sceneColors.background) {
    await request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.set_background_color,
      params: { viewer_id: viewerId, color: rgbOf(background_color) },
    });
  }
  // The text color may also differ from the viewer's own to stay readable on the background
  const isViewerTextColor = isSameColor(text.color, SCENE_DEFAULT_TEXT_COLOR);
  if (preference.text !== undefined || sceneColors.text !== undefined || !isViewerTextColor) {
    await request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.set_text_style,
      params: {
        viewer_id: viewerId,
        color: rgbOf(text.color),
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

// The highlight colors are shared by every viewer, and reset_viewers brings back the viewer's own: give it the
// App's (`ogwFront.highlightColors`), if any, once the viewers are reset. It does not fail the reset: the viewer
// Stays usable with its own colors
async function afterViewersReset(request: ViewerRequest): Promise<void> {
  const highlightColors = getHighlightColors();
  if (!highlightColors) {
    return;
  }
  try {
    await request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.set_highlight_colors,
      params: highlightColors,
    });
  } catch (error) {
    consola.warn("[HighlightColors] The viewer kept its own highlight colors:", error);
  }
}

export { afterViewerReset, afterViewersReset };
