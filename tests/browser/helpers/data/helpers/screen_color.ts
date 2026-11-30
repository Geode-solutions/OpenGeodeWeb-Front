import type { Locator, Page } from "@playwright/test";
import { pickColorFromScreen } from "./color_picker";
import { setColoringStyle } from "./color";

// Picks the constant color of a menu from a pixel of the screen, with the color picker eye dropper
async function pickScreenColor(
  window: Page,
  menuTestId: string,
  sRGBHex: string,
  container: Page | Locator = window,
): Promise<void> {
  await setColoringStyle(window, menuTestId, "Constant", container);
  await pickColorFromScreen(window, sRGBHex, container);
}

export { pickScreenColor };
