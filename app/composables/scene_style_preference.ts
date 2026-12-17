import {
  VIEWER_FONT_FAMILIES,
  VIEWER_ORIENTATION_WIDGETS,
  type ViewerFontFamily,
  type ViewerOrientationWidget,
} from "@ogw_internal/stores/data_style/remote/types";
import { defineUserSetting, useUserSetting } from "@ogw_front/composables/user_setting";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { Ref } from "vue";
import { z } from "zod";

const MAX_CHANNEL = 255;

// The scene style values the user chose in the scene menu, and only those. Empty until a first choice:
// The app's default gives each missing value
interface SceneStylePreference {
  background_color?: ColorRGBA;
  text?: {
    color?: ColorRGBA;
    font_family?: ViewerFontFamily;
  };
  orientation_widget?: ViewerOrientationWidget;
}

const colorSchema = z.object({
  red: z.number().int().min(0).max(MAX_CHANNEL),
  green: z.number().int().min(0).max(MAX_CHANNEL),
  blue: z.number().int().min(0).max(MAX_CHANNEL),
  alpha: z.number().min(0).max(1),
}) satisfies z.ZodType<ColorRGBA>;

const sceneStylePreferenceSchema = z.object({
  background_color: colorSchema.optional(),
  text: z
    .object({
      color: colorSchema.optional(),
      font_family: z.enum(VIEWER_FONT_FAMILIES).optional(),
    })
    .optional(),
  orientation_widget: z.enum(VIEWER_ORIENTATION_WIDGETS).optional(),
}) satisfies z.ZodType<SceneStylePreference>;

const sceneStyleSetting = defineUserSetting<SceneStylePreference>({
  key: "sceneStyle",
  schema: sceneStylePreferenceSchema,
  fallback: {},
});

let preference: Ref<SceneStylePreference> | undefined = undefined;

// The starting scene style of a new or reset scene, kept across launches (user settings).
// A loaded project still shows its own scene style
function useSceneStylePreference(): Ref<SceneStylePreference> {
  // Detached: closing the viewer that first read it must not stop the saving
  preference ??= effectScope(true).run(() => useUserSetting(sceneStyleSetting));
  if (preference === undefined) {
    throw new Error("The scene style preference is missing");
  }
  return preference;
}

export type { SceneStylePreference };
export { sceneStylePreferenceSchema, useSceneStylePreference };
