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
import { getDefaultSceneStyle, preferredTextColor } from "@ogw_front/utils/default_styles";
import {
  isAutomaticTextColor,
  isSameColor,
  readableTextColor,
} from "@ogw_front/utils/scene_text_color";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { consola } from "consola";
import { rgbOf } from "@ogw_front/utils/rgb";
import { sceneStyleDb } from "@ogw_internal/database/accessors";
import { useLightScene } from "@ogw_internal/stores/data_style/light/scene";
import { useRemoteDataStyleState } from "./state";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const text_style_schema = viewer_schemas.opengeodeweb_viewer.viewer.set_text_style;
const orientation_widget_schema = viewer_schemas.opengeodeweb_viewer.viewer.set_orientation_widget;

// oxlint-disable-next-line max-lines-per-function
export function useRemoteSceneStyle(viewerId: ViewerId): {
  applySceneRemoteBackgroundColor: (color: ColorRGBA) => Promise<void>;
  setSceneRemoteBackgroundColor: (color: ColorRGBA) => Promise<void>;
  setSceneRemoteTextColor: (color: ColorRGBA) => Promise<unknown>;
  setSceneRemoteFontFamily: (font_family: ViewerFontFamily) => Promise<unknown>;
  setSceneRemoteOrientationWidget: (marker: ViewerOrientationWidget) => Promise<unknown>;
  applySceneRemoteStyle: () => Promise<void>;
  importSceneRemoteStyle: (snapshot: ViewerStyle | undefined) => Promise<void>;
} {
  const viewerStore = useViewerStore();
  const lightScene = useLightScene(viewerId);
  const { sceneStyle } = useRemoteDataStyleState(viewerId);
  const sceneStyleTable = sceneStyleDb();
  const preference = useSceneStylePreference();

  async function saveSceneRemoteStyle(values: Partial<Omit<ViewerStyle, "id">>): Promise<void> {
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
      color: rgbOf(text.color),
      font_family: text.font_family,
      opacity: text.color.alpha,
    };
    const result = await viewerStore.request(
      { schema: text_style_schema, params },
      {
        response_function: async () => {
          await saveSceneRemoteStyle({ text });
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
            await saveSceneRemoteStyle({ orientation_widget: marker });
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
      await saveSceneRemoteStyle({ orientation_widget: marker });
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
    await lightScene.setSceneLightBackgroundColor(color);
    await saveSceneRemoteStyle({ background_color: color });
  }

  // Keeps the text readable on a new background, unless the user or the loaded project chose its color
  async function adaptTextColor(background: ColorRGBA): Promise<void> {
    const { text } = sceneStyle.value;
    const preferred = preferredTextColor();
    if (preference.value.text?.color || !isAutomaticTextColor(text.color, preferred)) {
      return;
    }
    const color = readableTextColor(background, preferred);
    if (!isSameColor(color, text.color)) {
      await requestTextStyle({ ...text, color });
    }
  }

  // For a change the user did not make in the scene menu: the next scenes keep their own background
  async function applySceneRemoteBackgroundColor(color: ColorRGBA): Promise<void> {
    // Sent together, not one after the other: quick changes reach the viewer in order
    await Promise.all([adaptTextColor(color), applyBackgroundColor(color)]);
  }

  async function setSceneRemoteBackgroundColor(color: ColorRGBA): Promise<void> {
    await applySceneRemoteBackgroundColor(color);
    keepAsPreference({ background_color: { ...color } });
  }

  async function setSceneRemoteTextColor(color: ColorRGBA): Promise<unknown> {
    const result = await requestTextStyle({ ...sceneStyle.value.text, color });
    keepAsPreference({ text: { color: { ...color } } });
    return result;
  }

  async function setSceneRemoteFontFamily(font_family: ViewerFontFamily): Promise<unknown> {
    const result = await requestTextStyle({ ...sceneStyle.value.text, font_family });
    keepAsPreference({ text: { font_family } });
    return result;
  }

  async function setSceneRemoteOrientationWidget(
    marker: ViewerOrientationWidget,
  ): Promise<unknown> {
    const result = await requestOrientationWidget(marker);
    keepAsPreference({ orientation_widget: marker });
    return result;
  }

  async function applySceneRemoteStyle(): Promise<void> {
    const { background_color, text, orientation_widget } = sceneStyle.value;
    await Promise.all([
      applyBackgroundColor(background_color),
      requestTextStyle(text),
      requestOrientationWidget(orientation_widget),
    ]);
  }

  async function importSceneRemoteStyle(snapshot: ViewerStyle | undefined): Promise<void> {
    const { background_color, text, orientation_widget } = snapshot ?? getDefaultSceneStyle();
    await saveSceneRemoteStyle({ background_color, text, orientation_widget });
  }

  return {
    applySceneRemoteBackgroundColor,
    setSceneRemoteBackgroundColor,
    setSceneRemoteTextColor,
    setSceneRemoteFontFamily,
    setSceneRemoteOrientationWidget,
    applySceneRemoteStyle,
    importSceneRemoteStyle,
  };
}
