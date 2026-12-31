import type { Locator, Page } from "@playwright/test";
import { clickEyeDropperBtn, standInEyeDropper } from "./color_picker";
import { closeAllMenus } from "#browser_helpers/app_interaction";
import { expectStoredColor } from "./stored_color";
import { setColoringStyle } from "./color";

// Position of the channels in "#rrggbb"
const RED = 1;
const GREEN = 3;
const BLUE = 5;
const HEX_DIGITS = 2;
const HEX_BASE = 16;

// Picks the constant color of a menu from a pixel of the screen, with the color picker eye dropper
async function pickScreenColor(
  window: Page,
  menuTestId: string,
  sRGBHex: string,
  container: Page | Locator = window,
): Promise<void> {
  await standInEyeDropper(window, sRGBHex);
  // A color picker reads the eye dropper support when mounted: reopen the menu to mount it again
  await closeAllMenus(window);
  await setColoringStyle(window, menuTestId, "Constant", container);
  await clickEyeDropperBtn(window, container);
  const channels = [RED, GREEN, BLUE].map((start) =>
    Number.parseInt(sRGBHex.slice(start, start + HEX_DIGITS), HEX_BASE),
  );
  await expectStoredColor(window, menuTestId, channels.join(", "), container);
}

export { pickScreenColor };
