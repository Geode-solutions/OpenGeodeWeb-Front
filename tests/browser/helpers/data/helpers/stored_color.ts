import { type Locator, type Page, expect } from "@playwright/test";
import {
  ensureFeatureVisible,
  ensureMenuOpen,
  remountMenuOptions,
} from "#browser_helpers/viewer_interaction";
import { MAX_PERCENTAGE } from "./color_picker";
import { moveMouseOutOfTheWay } from "#browser_helpers/app_interaction";
import { waitForActionSettled } from "#browser_helpers/wait_for_action_settled";

const OPACITY_TOLERANCE = 0.015;

function colorChannels(text: string): string[] {
  return text.match(/[\d.]+/gu) ?? [];
}

// The picker shows what it has just been given, whether or not the style store took it: mounted again, it shows the color
// Of the store
async function expectStoredColor(
  window: Page,
  menuTestId: string,
  colorText: string,
  container: Page | Locator = window,
): Promise<void> {
  await remountMenuOptions(window, menuTestId);
  await expect(container.getByTestId("colorInput").filter({ visible: true })).toHaveValue(
    new RegExp(`^${colorChannels(colorText).join(", ")}(, 1)?$`, "u"),
  );
}

async function setOpacity(window: Page, menuTestId: string, percent: number): Promise<void> {
  await ensureMenuOpen(window, menuTestId);
  await ensureFeatureVisible(window, menuTestId);
  const menu = window.getByTestId(menuTestId);
  const alphaSlider = menu
    .getByTestId("colorPicker")
    .locator(".v-color-picker-preview__alpha, .v-color-picker__alpha")
    .first();
  // Narrower than the slider, which leaves room for its thumb
  const track = alphaSlider.locator(".v-slider__container").first();
  const box = await track.boundingBox();
  if (!box) {
    throw new Error("Could not get bounding box of the opacity slider");
  }
  await track.click({
    force: true,
    position: { x: (box.width * percent) / MAX_PERCENTAGE, y: box.height / 2 },
  });
  await moveMouseOutOfTheWay(window);
  await waitForActionSettled(window);
  await remountMenuOptions(window, menuTestId);
  const colorInput = menu.getByTestId("colorInput").filter({ visible: true });
  async function differenceWithStoredOpacity(): Promise<number> {
    const alpha = colorChannels(await colorInput.inputValue()).at(-1);
    return Math.abs(Number(alpha) - percent / MAX_PERCENTAGE);
  }
  // The click falls on a whole pixel
  await expect.poll(differenceWithStoredOpacity).toBeLessThanOrEqual(OPACITY_TOLERANCE);
}

export { expectStoredColor, setOpacity };
