// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { parseHexColor } from "@ogw_front/utils/color_picker";

vi.setConfig({ testTimeout: 10_000 });

describe("eye dropper hex color", () => {
  test("reads the eye dropper #rrggbb color as an opaque color", () => {
    expect(parseHexColor("#ff8000")).toStrictEqual({ red: 255, green: 128, blue: 0, alpha: 1 });
  });

  test("accepts uppercase hex digits", () => {
    expect(parseHexColor("#1A2B3C")).toStrictEqual({ red: 26, green: 43, blue: 60, alpha: 1 });
  });

  test.each(["", "#fff", "ff8000", "#ff800", "#ff80000", "#gg0000", "rgb(1, 2, 3)"])(
    "rejects %j",
    (hex) => {
      expect(parseHexColor(hex)).toBeUndefined();
    },
  );
});
