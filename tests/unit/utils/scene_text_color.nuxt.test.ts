// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { isAutomaticTextColor, readableTextColor } from "@ogw_front/utils/scene_text_color";
import { OPAQUE_WHITE } from "@ogw_front/utils/rgb";

vi.setConfig({ testTimeout: 10_000 });

const OPAQUE_BLACK = { red: 0, green: 0, blue: 0, alpha: 1 };
const BRAND_TEXT = { red: 31, green: 46, blue: 51, alpha: 1 };
const BRAND_BACKGROUND = { red: 160, green: 180, blue: 187, alpha: 1 };
const DARK_BACKGROUND = { red: 20, green: 20, blue: 20, alpha: 1 };
// Black reads well on it, the brand text does not
const MIDDLE_GRAY = { red: 125, green: 125, blue: 125, alpha: 1 };
const PURE_BLUE = { red: 0, green: 0, blue: 255, alpha: 1 };
const PURE_GREEN = { red: 0, green: 255, blue: 0, alpha: 1 };

describe("scene text color", () => {
  test.each([
    {
      name: "the preferred color while it is readable",
      background: BRAND_BACKGROUND,
      expected: BRAND_TEXT,
    },
    { name: "white on a dark background", background: DARK_BACKGROUND, expected: OPAQUE_WHITE },
    { name: "black on a middle gray", background: MIDDLE_GRAY, expected: OPAQUE_BLACK },
    {
      name: "white on blue, which the eye sees dark",
      background: PURE_BLUE,
      expected: OPAQUE_WHITE,
    },
    {
      name: "the preferred color on green, which the eye sees light",
      background: PURE_GREEN,
      expected: BRAND_TEXT,
    },
  ])("is $name", ({ background, expected }) => {
    expect(readableTextColor(background, BRAND_TEXT)).toStrictEqual(expected);
  });

  test.each([BRAND_TEXT, OPAQUE_BLACK, OPAQUE_WHITE])("recognizes an automatic color", (color) => {
    expect(isAutomaticTextColor({ ...color }, BRAND_TEXT)).toBe(true);
  });

  test.each([PURE_BLUE, { ...OPAQUE_WHITE, alpha: 0.5 }])("recognizes a chosen color", (color) => {
    expect(isAutomaticTextColor(color, BRAND_TEXT)).toBe(false);
  });
});
