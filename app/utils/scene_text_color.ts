import { OPAQUE_WHITE, toUnitRgb } from "@ogw_front/utils/rgb";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";

const OPAQUE_BLACK: ColorRGBA = { red: 0, green: 0, blue: 0, alpha: 1 };

// Contrast and relative luminance of WCAG 2: https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
const MIN_CONTRAST = 4.5;
const CONTRAST_OFFSET = 0.05;
const LUMINANCE_WEIGHTS = { red: 0.2126, green: 0.7152, blue: 0.0722 } as const;
const LINEAR_THRESHOLD = 0.04045;
const LINEAR_SLOPE = 12.92;
const GAMMA_OFFSET = 0.055;
const GAMMA = 2.4;

function linearChannel(channel: number): number {
  return channel <= LINEAR_THRESHOLD
    ? channel / LINEAR_SLOPE
    : ((channel + GAMMA_OFFSET) / (1 + GAMMA_OFFSET)) ** GAMMA;
}

function luminance(color: ColorRGBA): number {
  const [red, green, blue] = toUnitRgb(color);
  return (
    LUMINANCE_WEIGHTS.red * linearChannel(red) +
    LUMINANCE_WEIGHTS.green * linearChannel(green) +
    LUMINANCE_WEIGHTS.blue * linearChannel(blue)
  );
}

function contrast(first: ColorRGBA, second: ColorRGBA): number {
  const firstLuminance = luminance(first) + CONTRAST_OFFSET;
  const secondLuminance = luminance(second) + CONTRAST_OFFSET;
  return Math.max(firstLuminance, secondLuminance) / Math.min(firstLuminance, secondLuminance);
}

// The preferred color while it is readable on the background, else black or white, whichever reads best
function readableTextColor(background: ColorRGBA, preferred: ColorRGBA): ColorRGBA {
  if (contrast(background, preferred) >= MIN_CONTRAST) {
    return { ...preferred };
  }
  if (contrast(background, OPAQUE_BLACK) >= contrast(background, OPAQUE_WHITE)) {
    return { ...OPAQUE_BLACK };
  }
  return { ...OPAQUE_WHITE };
}

function isSameColor(first: ColorRGBA, second: ColorRGBA): boolean {
  return (
    first.red === second.red &&
    first.green === second.green &&
    first.blue === second.blue &&
    first.alpha === second.alpha
  );
}

// Whether readableTextColor can give this color. Any other one was chosen: it must not be replaced
function isAutomaticTextColor(color: ColorRGBA, preferred: ColorRGBA): boolean {
  return [preferred, OPAQUE_BLACK, OPAQUE_WHITE].some((automatic) => isSameColor(color, automatic));
}

export { isAutomaticTextColor, isSameColor, readableTextColor };
