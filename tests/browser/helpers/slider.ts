// Third party imports
import { type Locator, type Page, expect } from "@playwright/test";

// Local imports
import { waitForActionSettled } from "./wait_for_action_settled";

const VALUE_ATTRIBUTE = "aria-valuenow";

// Moves a slider of step 1 with the keyboard: Vuetify ignores the events sent to the hidden input of the slider
async function setSliderValue(window: Page, slider: Locator, value: number): Promise<void> {
  const thumb = slider.getByRole("slider");
  await thumb.waitFor({ state: "visible" });
  let current = Number(await thumb.getAttribute(VALUE_ATTRIBUTE));
  const key = value > current ? "ArrowRight" : "ArrowLeft";
  const direction = Math.sign(value - current);
  while (current !== value) {
    current += direction;
    // oxlint-disable-next-line no-await-in-loop -- each key press moves the slider by one step
    await thumb.press(key);
    // The value comes back through the style store: the next key press starts from it
    // oxlint-disable-next-line no-await-in-loop
    await expect(thumb).toHaveAttribute(VALUE_ATTRIBUTE, String(current));
  }
  await waitForActionSettled(window);
  await expect(thumb).toHaveAttribute(VALUE_ATTRIBUTE, String(value));
  // Keyboard focus keeps the thumb highlighted: release it before the screenshot
  await thumb.blur();
}

export { setSliderValue };
