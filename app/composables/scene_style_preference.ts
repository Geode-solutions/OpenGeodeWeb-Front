import { defineUserSetting, useUserSetting } from "@ogw_front/composables/user_setting";
import type { Ref } from "vue";
import type { SceneStyle } from "@ogw_internal/stores/data_style/types";
import { z } from "zod";

const MAX_CHANNEL = 255;

// The scene style the user last chose in the scene menu, without its id. Empty until a first choice:
// The app's default gives each missing value
type SceneStylePreference = Partial<Omit<SceneStyle, "id">>;

const colorSchema = z.object({
  red: z.number().int().min(0).max(MAX_CHANNEL),
  green: z.number().int().min(0).max(MAX_CHANNEL),
  blue: z.number().int().min(0).max(MAX_CHANNEL),
  alpha: z.number().min(0).max(1),
});

const sceneStylePreferenceSchema = z.object({
  background_color: colorSchema.optional(),
  text: z
    .object({
      color: colorSchema,
      font_family: z.enum(["arial", "courier", "times"]),
    })
    .optional(),
  orientation_widget: z.enum(["axes", "compass"]).optional(),
});

const sceneStyleSetting = defineUserSetting<SceneStylePreference>({
  key: "sceneStyle",
  schema: sceneStylePreferenceSchema,
  fallback: {},
});

let preference: Ref<SceneStylePreference> | undefined = undefined;

// The starting scene style of a new or reset scene, kept across launches (user settings).
// A loaded project still shows its own scene style
function useSceneStylePreference(): Ref<SceneStylePreference> {
  preference ??= useUserSetting(sceneStyleSetting);
  return preference;
}

export type { SceneStylePreference };
export { sceneStylePreferenceSchema, useSceneStylePreference };
