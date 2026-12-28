// Third party imports
import { afterEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  SCENE_DEFAULT_BACKGROUND_COLOR,
  SCENE_DEFAULT_ORIENTATION_WIDGET,
  SCENE_DEFAULT_TEXT_COLOR,
} from "@ogw_front/utils/default_styles/constants";
import { getDefaultSceneStyle, setSceneColors } from "@ogw_front/utils/default_styles";
import { OPAQUE_WHITE } from "@ogw_front/utils/rgb";
import { USER_SCENE_STYLE } from "@ogw_tests/unit/helpers/scene_style";
import { defaultBackgroundBrightness } from "@ogw_internal/stores/hybrid_viewer/brightness";
import { useSceneStylePreference } from "@ogw_front/composables/scene_style_preference";

vi.setConfig({ testTimeout: 10_000 });

const BRAND_BACKGROUND = { red: 160, green: 180, blue: 187, alpha: 1 };
const BRAND_TEXT = { red: 31, green: 46, blue: 51, alpha: 1 };
const DARK_BACKGROUND = { red: 20, green: 20, blue: 20, alpha: 1 };
// Mean of the red, green and blue channels of each background, from 0 to 1
const OGW_BACKGROUND_BRIGHTNESS = 0.706;
const BRAND_BACKGROUND_BRIGHTNESS = 0.689;
const USER_BACKGROUND_BRIGHTNESS = 0.078;

describe("default scene style", () => {
  afterEach(() => {
    setSceneColors({});
    useSceneStylePreference().value = {};
  });

  test("uses the OpenGeodeWeb colors when the app sets none", () => {
    const style = getDefaultSceneStyle();

    expect(style.background_color).toStrictEqual(SCENE_DEFAULT_BACKGROUND_COLOR);
    expect(style.text.color).toStrictEqual(SCENE_DEFAULT_TEXT_COLOR);
  });

  test("uses the app scene colors", () => {
    setSceneColors({ background: BRAND_BACKGROUND, text: BRAND_TEXT });
    const style = getDefaultSceneStyle();

    expect(style.background_color).toStrictEqual(BRAND_BACKGROUND);
    expect(style.text.color).toStrictEqual(BRAND_TEXT);
  });

  test("copies the colors, so a style change does not alter the defaults", () => {
    setSceneColors({ background: BRAND_BACKGROUND });
    getDefaultSceneStyle().background_color.red = 0;

    expect(getDefaultSceneStyle().background_color).toStrictEqual(BRAND_BACKGROUND);
  });

  test("gives the brightness of the app background until a viewer image is sampled", () => {
    expect(defaultBackgroundBrightness()).toBeCloseTo(OGW_BACKGROUND_BRIGHTNESS);

    setSceneColors({ background: BRAND_BACKGROUND });

    expect(defaultBackgroundBrightness()).toBeCloseTo(BRAND_BACKGROUND_BRIGHTNESS);
  });

  test("uses the scene style the user chose, over the app scene colors", () => {
    setSceneColors({ background: BRAND_BACKGROUND, text: BRAND_TEXT });
    useSceneStylePreference().value = USER_SCENE_STYLE;

    expect(getDefaultSceneStyle()).toStrictEqual({
      id: "scene",
      ...USER_SCENE_STYLE,
    });
  });

  test("takes from the app scene colors each value the user did not choose", () => {
    setSceneColors({ background: BRAND_BACKGROUND, text: BRAND_TEXT });
    useSceneStylePreference().value = { text: { font_family: "times" } };

    expect(getDefaultSceneStyle()).toStrictEqual({
      id: "scene",
      background_color: BRAND_BACKGROUND,
      text: { color: BRAND_TEXT, font_family: "times" },
      orientation_widget: SCENE_DEFAULT_ORIENTATION_WIDGET,
    });
  });

  test("copies the user scene style, so a style change does not alter it", () => {
    useSceneStylePreference().value = USER_SCENE_STYLE;
    getDefaultSceneStyle().background_color.red = 0;
    getDefaultSceneStyle().text.font_family = "times";

    expect(useSceneStylePreference().value).toStrictEqual(USER_SCENE_STYLE);
  });

  test("gives the brightness of the user background", () => {
    useSceneStylePreference().value = USER_SCENE_STYLE;

    expect(defaultBackgroundBrightness()).toBeCloseTo(USER_BACKGROUND_BRIGHTNESS);
  });

  test("gives a light text to a dark background when the user chose no text color", () => {
    setSceneColors({ background: BRAND_BACKGROUND, text: BRAND_TEXT });
    useSceneStylePreference().value = { background_color: DARK_BACKGROUND };

    expect(getDefaultSceneStyle().text.color).toStrictEqual(OPAQUE_WHITE);
  });
});
