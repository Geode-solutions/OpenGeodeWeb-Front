// Third party imports
import { describe, expect, test, vi } from "vitest";
import { effectScope, nextTick } from "vue";

// Local imports
import {
  sceneStylePreferenceSchema,
  useSceneStylePreference,
} from "@ogw_front/composables/scene_style_preference";

vi.setConfig({ testTimeout: 10_000 });

const STYLE = {
  background_color: { red: 10, green: 20, blue: 30, alpha: 1 },
  text: {
    color: { red: 250, green: 240, blue: 230, alpha: 0.5 },
    font_family: "courier",
  },
  orientation_widget: "compass",
};

describe("scene style preference", () => {
  test("is still saved once the viewer that first read it is closed", async () => {
    const viewerScope = effectScope(true);
    viewerScope.run(() => useSceneStylePreference());
    viewerScope.stop();

    useSceneStylePreference().value = { orientation_widget: "compass" };
    await nextTick();

    expect(localStorage.getItem("ogw-sceneStyle")).toBe('{"orientation_widget":"compass"}');

    useSceneStylePreference().value = {};
  });

  test("accepts a scene style, a part of it, or none", () => {
    expect(sceneStylePreferenceSchema.safeParse(STYLE).success).toBe(true);
    expect(sceneStylePreferenceSchema.safeParse({ orientation_widget: "axes" }).success).toBe(true);
    expect(sceneStylePreferenceSchema.safeParse({}).success).toBe(true);
    expect(sceneStylePreferenceSchema.safeParse({ text: { font_family: "times" } }).success).toBe(
      true,
    );
  });

  test("drops the scene id and unknown fields", () => {
    expect(sceneStylePreferenceSchema.parse({ id: "scene", extra: 1, ...STYLE })).toStrictEqual(
      STYLE,
    );
  });

  test.each([
    ["an unknown font", { ...STYLE, text: { ...STYLE.text, font_family: "comic" } }],
    ["an unknown orientation widget", { ...STYLE, orientation_widget: "globe" }],
    [
      "a color out of range",
      { ...STYLE, background_color: { red: 300, green: 0, blue: 0, alpha: 1 } },
    ],
    ["no scene style", "dark"],
  ])("rejects %s", (_name, value) => {
    expect(sceneStylePreferenceSchema.safeParse(value).success).toBe(false);
  });
});
