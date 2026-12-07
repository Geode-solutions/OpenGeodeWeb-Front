import type { SceneFontFamily, SceneOrientationWidget, SceneStyle } from "./types";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import {
  NO_VIEWER_MARKER,
  viewerOrientationMarker,
} from "@ogw_front/composables/orientation_overlay";
import {
  type SceneStylePreference,
  useSceneStylePreference,
} from "@ogw_front/composables/scene_style_preference";
import { consola } from "consola";
import { getDefaultSceneStyle } from "@ogw_front/utils/default_styles";
import { sceneStyleDb } from "@ogw_internal/database/accessors";
import { toViewerColor } from "@ogw_front/composables/viewer_reset";
import { useLightScene } from "@ogw_internal/stores/data_style/light/scene";
import { useRemoteDataStyleState } from "./state";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const text_style_schema = viewer_schemas.opengeodeweb_viewer.viewer.set_text_style;
const orientation_widget_schema = viewer_schemas.opengeodeweb_viewer.viewer.set_orientation_widget;

// oxlint-disable-next-line max-lines-per-function
export function useRemoteSceneStyle(): {
  setSceneRemoteBackgroundColor: (color: ColorRGBA) => Promise<void>;
  setSceneRemoteTextColor: (color: ColorRGBA) => Promise<unknown>;
  setSceneRemoteFontFamily: (font_family: SceneFontFamily) => Promise<unknown>;
  setSceneRemoteOrientationWidget: (marker: SceneOrientationWidget) => Promise<unknown>;
  applySceneRemoteStyle: () => Promise<void>;
  importSceneRemoteStyle: (snapshot: SceneStyle | undefined) => Promise<void>;
} {
  const viewerStore = useViewerStore();
  const lightScene = useLightScene();
  const { sceneStyle } = useRemoteDataStyleState();
  const sceneStyleTable = sceneStyleDb();
  const preference = useSceneStylePreference();

  async function saveSceneRemoteStyle(values: Partial<Omit<SceneStyle, "id">>): Promise<void> {
    // Values may hold nested reactive proxies (e.g. an exported snapshot), which IndexedDB cannot clone
    // oxlint-disable-next-line unicorn/prefer-structured-clone, no-unsafe-type-assertion -- JSON round-trip of a known-shape style.
    const plainStyle = JSON.parse(JSON.stringify({ ...sceneStyle.value, ...values })) as SceneStyle;
    sceneStyle.value = plainStyle;
    await sceneStyleTable.put(plainStyle);
  }

  async function requestTextStyle(text: SceneStyle["text"]): Promise<unknown> {
    // Update right away so a quick second change builds on this one instead of the saved state
    sceneStyle.value = { ...sceneStyle.value, text };
    const params = {
      color: toViewerColor(text.color),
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

  async function requestOrientationWidget(marker: SceneOrientationWidget): Promise<unknown> {
    // With the front overlay, the viewer hides its marker while the scene style keeps the choice
    const viewerMarker = viewerOrientationMarker(marker);
    try {
      const result = await viewerStore.request(
        { schema: orientation_widget_schema, params: { marker: viewerMarker } },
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

  async function setSceneRemoteBackgroundColor(color: ColorRGBA): Promise<void> {
    await applyBackgroundColor(color);
    keepAsPreference({ background_color: { ...color } });
  }

  async function setSceneRemoteTextColor(color: ColorRGBA): Promise<unknown> {
    const result = await requestTextStyle({ ...sceneStyle.value.text, color });
    keepAsPreference({ text: { color: { ...color } } });
    return result;
  }

  async function setSceneRemoteFontFamily(font_family: SceneFontFamily): Promise<unknown> {
    const result = await requestTextStyle({ ...sceneStyle.value.text, font_family });
    keepAsPreference({ text: { font_family } });
    return result;
  }

  async function setSceneRemoteOrientationWidget(marker: SceneOrientationWidget): Promise<unknown> {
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

  async function importSceneRemoteStyle(snapshot: SceneStyle | undefined): Promise<void> {
    const { background_color, text, orientation_widget } = snapshot ?? getDefaultSceneStyle();
    await saveSceneRemoteStyle({ background_color, text, orientation_widget });
  }

  return {
    setSceneRemoteBackgroundColor,
    setSceneRemoteTextColor,
    setSceneRemoteFontFamily,
    setSceneRemoteOrientationWidget,
    applySceneRemoteStyle,
    importSceneRemoteStyle,
  };
}
