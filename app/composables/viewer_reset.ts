import type { ColorRGB, ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { ViewerRequest } from "@ogw_front/stores/viewer_helpers/request";
// Third party imports
import { consola } from "consola";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { getDefaultSceneStyle, getSceneColors } from "@ogw_front/utils/default_styles";
import {
  hideViewerMarker,
  isOrientationOverlayEnabled,
  resetOrientationMarkerVisibility,
} from "@ogw_front/composables/orientation_overlay";
import { getHighlightColors } from "@ogw_front/utils/highlight_colors";
import { useSceneStylePreference } from "@ogw_front/composables/scene_style_preference";

// The scene colors of the viewer have no alpha (the text one takes it as its opacity)
function toViewerColor({ red, green, blue }: ColorRGBA): ColorRGB {
  return { red, green, blue };
}

// A reset viewer draws its own scene: give it the default scene style, which the scene style store shows.
// It is the style the user chose (user settings), else the app's colors (`ogwFront.sceneColors`)
async function applyDefaultSceneStyle(request: ViewerRequest): Promise<void> {
  const sceneColors = getSceneColors();
  const preference = useSceneStylePreference().value;
  const { background_color, text, orientation_widget } = getDefaultSceneStyle();
  if (preference.background_color ?? sceneColors.background) {
    await request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.set_background_color,
      params: { color: toViewerColor(background_color) },
    });
  }
  if (preference.text ?? sceneColors.text) {
    await request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.set_text_style,
      params: {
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
      params: { marker: orientation_widget },
    });
  }
}

// A reset viewer highlights with its own colors: give it the app's (`ogwFront.highlightColors`), if any
async function applyAppHighlightColors(request: ViewerRequest): Promise<void> {
  const highlightColors = getHighlightColors();
  if (highlightColors) {
    await request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.set_highlight_colors,
      params: highlightColors,
    });
  }
}

// To call after each viewer reset (reset_visualization), which brings back the viewer's own scene. Neither
// Step fails the reset: the viewer stays usable with its own colors, and the marker is hidden either way
async function afterViewerReset(request: ViewerRequest): Promise<void> {
  resetOrientationMarkerVisibility();
  try {
    await applyDefaultSceneStyle(request);
  } catch (error) {
    consola.warn("[SceneStyle] The viewer kept its own scene style:", error);
  }
  try {
    await applyAppHighlightColors(request);
  } catch (error) {
    consola.warn("[HighlightColors] The viewer kept its own highlight colors:", error);
  }
  await hideViewerMarker(request);
}

export { afterViewerReset, toViewerColor };
