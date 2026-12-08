// Local imports
import {
  NO_VIEWER_MARKER,
  viewerOrientationMarker,
} from "@ogw_front/composables/orientation_overlay";
import {
  type SceneStylePreference,
  useSceneStylePreference,
} from "@ogw_front/composables/scene_style_preference";
import type { ViewerFontFamily, ViewerOrientationWidget, ViewerStyle } from "./types";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { consola } from "consola";
import { getDefaultSceneStyle } from "@ogw_front/utils/default_styles";
import { sceneStyleDb } from "@ogw_internal/database/accessors";
import { toViewerColor } from "@ogw_front/composables/viewer_reset";
import { useDataStyleState } from "./state";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const text_style_schema = viewer_schemas.opengeodeweb_viewer.viewer.set_text_style;
const orientation_widget_schema = viewer_schemas.opengeodeweb_viewer.viewer.set_orientation_widget;

// oxlint-disable-next-line max-lines-per-function
export function useSceneStyle(viewerId: ViewerId): {
  setSceneBackgroundColor: (color: ColorRGBA) => Promise<void>;
  setSceneTextColor: (color: ColorRGBA) => Promise<unknown>;
  setSceneFontFamily: (font_family: ViewerFontFamily) => Promise<unknown>;
  setSceneOrientationWidget: (marker: ViewerOrientationWidget) => Promise<unknown>;
  applySceneStyle: () => Promise<void>;
  importSceneStyle: (snapshot: ViewerStyle | undefined) => Promise<void>;
} {
  const viewerStore = useViewerStore();
  const hybridViewerStore = useHybridViewerStore(viewerId);
  const { sceneStyle } = useDataStyleState(viewerId);
  const sceneStyleTable = sceneStyleDb();
  const preference = useSceneStylePreference();

  async function saveSceneStyle(values: Partial<Omit<ViewerStyle, "id">>): Promise<void> {
    // Values may hold nested reactive proxies (e.g. an exported snapshot), which IndexedDB cannot clone
    // oxlint-disable unicorn/prefer-structured-clone, no-unsafe-type-assertion -- JSON round-trip of a known-shape style.
    const plainStyle = JSON.parse(
      JSON.stringify({ ...sceneStyle.value, ...values }),
    ) as ViewerStyle;
    // oxlint-enable unicorn/prefer-structured-clone, no-unsafe-type-assertion
    sceneStyle.value = plainStyle;
    await sceneStyleTable.put({ ...plainStyle, viewer_id: viewerId });
  }

  async function requestTextStyle(text: ViewerStyle["text"]): Promise<unknown> {
    // Update right away so a quick second change builds on this one instead of the saved state
    sceneStyle.value = { ...sceneStyle.value, text };
    const params = {
      viewer_id: viewerId,
      color: toViewerColor(text.color),
      font_family: text.font_family,
      opacity: text.color.alpha,
    };
    const result = await viewerStore.request(
      { schema: text_style_schema, params },
      {
        response_function: async () => {
          await saveSceneStyle({ text });
        },
      },
    );
    return result;
  }

  async function requestOrientationWidget(marker: ViewerOrientationWidget): Promise<unknown> {
    // With the front overlay, the viewer hides its marker while the scene style keeps the choice
    const viewerMarker = viewerOrientationMarker(marker);
    try {
      const result = await viewerStore.request(
        {
          schema: orientation_widget_schema,
          params: { viewer_id: viewerId, marker: viewerMarker },
        },
        {
          response_function: async () => {
            await saveSceneStyle({ orientation_widget: marker });
          },
        },
      );
      return result;
    } catch (error) {
      if (viewerMarker !== NO_VIEWER_MARKER) {
        throw error;
      }
      // A viewer without the "none" marker keeps its own: the overlay still follows the user's choice
      consola.warn("[OrientationOverlay] The viewer kept its orientation marker:", error);
      await saveSceneStyle({ orientation_widget: marker });
      return undefined;
    }
  }

  // A scene choice of the user starts the next scenes (user settings). Only the chosen value is kept:
  // The rest of the current style may come from a loaded project
  function keepAsPreference(choice: SceneStylePreference): void {
    const { text, ...values } = choice;
    const kept = { ...preference.value, ...values };
    if (text) {
      kept.text = { ...preference.value.text, ...text };
    }
    preference.value = kept;
  }

  async function applyBackgroundColor(color: ColorRGBA): Promise<void> {
    await hybridViewerStore.setBackgroundColor(toViewerColor(color));
    await saveSceneStyle({ background_color: color });
  }

  async function setSceneBackgroundColor(color: ColorRGBA): Promise<void> {
    await applyBackgroundColor(color);
    keepAsPreference({ background_color: { ...color } });
  }

  async function setSceneTextColor(color: ColorRGBA): Promise<unknown> {
    const result = await requestTextStyle({ ...sceneStyle.value.text, color });
    keepAsPreference({ text: { color: { ...color } } });
    return result;
  }

  async function setSceneFontFamily(font_family: ViewerFontFamily): Promise<unknown> {
    const result = await requestTextStyle({ ...sceneStyle.value.text, font_family });
    keepAsPreference({ text: { font_family } });
    return result;
  }

  async function setSceneOrientationWidget(marker: ViewerOrientationWidget): Promise<unknown> {
    const result = await requestOrientationWidget(marker);
    keepAsPreference({ orientation_widget: marker });
    return result;
  }

  async function applySceneStyle(): Promise<void> {
    const { background_color, text, orientation_widget } = sceneStyle.value;
    await Promise.all([
      applyBackgroundColor(background_color),
      requestTextStyle(text),
      requestOrientationWidget(orientation_widget),
    ]);
  }

  async function importSceneStyle(snapshot: ViewerStyle | undefined): Promise<void> {
    const { background_color, text, orientation_widget } = snapshot ?? getDefaultSceneStyle();
    await saveSceneStyle({ background_color, text, orientation_widget });
  }

  return {
    setSceneBackgroundColor,
    setSceneTextColor,
    setSceneFontFamily,
    setSceneOrientationWidget,
    applySceneStyle,
    importSceneStyle,
  };
}
