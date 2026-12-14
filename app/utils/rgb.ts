import type { ColorRGB, ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";

// Channels of a ColorRGB run from 0 to RGB_MAX
const RGB_MAX = 255;

const WHITE: ColorRGB = { red: RGB_MAX, green: RGB_MAX, blue: RGB_MAX };
const OPAQUE_WHITE: ColorRGBA = { ...WHITE, alpha: 1 };

// The color without its alpha
function rgbOf({ red, green, blue }: ColorRGBA): ColorRGB {
  return { red, green, blue };
}

// VTK keeps colors in [0, 1]
function toUnitRgb({ red, green, blue }: ColorRGB): [number, number, number] {
  return [red / RGB_MAX, green / RGB_MAX, blue / RGB_MAX];
}

function fromUnitRgb([red = 0, green = 0, blue = 0]: readonly number[]): ColorRGB {
  return {
    red: Math.round(red * RGB_MAX),
    green: Math.round(green * RGB_MAX),
    blue: Math.round(blue * RGB_MAX),
  };
}

export { OPAQUE_WHITE, RGB_MAX, WHITE, fromUnitRgb, rgbOf, toUnitRgb };
