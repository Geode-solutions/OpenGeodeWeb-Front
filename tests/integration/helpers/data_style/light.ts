// The light view has no alpha in its colors and draws attributes in their no-data color
import type { ColorRGB, ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";

function lightRgb(color: ColorRGBA): ColorRGB;
function lightRgb(color: ColorRGBA | undefined): ColorRGB | undefined;
function lightRgb(color: ColorRGBA | undefined): ColorRGB | undefined {
  if (!color) {
    return undefined;
  }
  const { red, green, blue } = color;
  return { red, green, blue };
}

const NO_DATA_RGB = lightRgb(DEFAULT_NO_DATA_COLOR);

export { NO_DATA_RGB, lightRgb };
