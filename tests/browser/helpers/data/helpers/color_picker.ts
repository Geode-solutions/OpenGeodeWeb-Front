import { type Locator, type Page, expect } from "@playwright/test";
import { moveMouseOutOfTheWay } from "#browser_helpers/app_interaction";
import { waitForActionSettled } from "#browser_helpers/wait_for_action_settled";

const MAX_PERCENTAGE = 100;
const SLIDER_BLUE = 0.7;

async function clickColorPickerCanvas(
  window: Page,
  container: Page | Locator = window,
): Promise<void> {
  await container.getByTestId("colorPicker").locator(".v-color-picker-canvas").first().click();
  await moveMouseOutOfTheWay(window);
  await waitForActionSettled(window);
}

async function clickColorPickerSlider(
  window: Page,
  container: Page | Locator | number = window,
  percentage: number = SLIDER_BLUE,
): Promise<void> {
  const targetContainer: Page | Locator = typeof container === "number" ? window : container;
  const targetPercentage: number = typeof container === "number" ? container : percentage;
  const rgbaSlider = targetContainer.getByTestId("colorPicker").locator(".v-slider").first();
  const rgbaBox = await rgbaSlider.boundingBox();
  if (!rgbaBox) {
    throw new Error("Could not get bounding box of the color slider");
  }
  await rgbaSlider.click({
    position: { x: rgbaBox.width * targetPercentage, y: rgbaBox.height / 2 },
  });
  await waitForActionSettled(window);
}

async function clickCopyColorBtn(window: Page, container: Page | Locator = window): Promise<void> {
  await container.getByTestId("copyColorBtn").click();
  await moveMouseOutOfTheWay(window);
  await waitForActionSettled(window);
}

async function setColorInputText(
  window: Page,
  text: string,
  container: Page | Locator = window,
): Promise<void> {
  const input = container.getByTestId("colorInput");
  await input.fill(text);
  await input.press("Enter");
  await waitForActionSettled(window);
  // The picker writes the color it took back in its own format, or the previous one if it refused the text
  await expect(input).toHaveValue(new RegExp(`^${text}(, 1)?$`, "u"));
}

async function pasteColorInputText(
  window: Page,
  container: Page | Locator = window,
): Promise<void> {
  const textToPaste = await window.evaluate(async () => {
    const clipboardText = await navigator.clipboard.readText();
    return clipboardText;
  });
  const input = container.getByTestId("colorInput");
  await input.focus();
  await input.evaluate((inputElement, data) => {
    const dataTransfer = new DataTransfer();
    dataTransfer.setData("text/plain", data);
    inputElement.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: dataTransfer, bubbles: true }),
    );
  }, textToPaste);
  await waitForActionSettled(window);
  const channels = textToPaste.match(/[\d.]+/gu) ?? [];
  await expect(input).toHaveValue(new RegExp(`^${channels.join(", ")}(, 1)?$`, "u"));
}

// Browser-side state kept from standInEyeDropper to clickEyeDropperBtn
declare global {
  var e2ePickScreenPixel: (() => void) | undefined;
}

// The native eye dropper waits for a click on a pixel of the screen, which a test cannot give it: a stand-in
// Returns the given "#rrggbb" color instead, once clickEyeDropperBtn picks. It also gives the API to the browsers that
// Lack it (Playwright Chromium headless shell): the color pickers mounted afterwards show their eye dropper button
async function standInEyeDropper(window: Page, sRGBHex: string): Promise<void> {
  await window.evaluate((pickedColor) => {
    class EyeDropperStandIn {
      private readonly result = { sRGBHex: pickedColor ?? "" };

      public async open(): Promise<{ sRGBHex: string }> {
        // oxlint-disable-next-line promise/avoid-new
        await new Promise<void>((resolve) => {
          globalThis.e2ePickScreenPixel = resolve;
        });
        return this.result;
      }
    }
    Object.defineProperty(globalThis, "EyeDropper", {
      configurable: true,
      writable: true,
      value: EyeDropperStandIn,
    });
  }, sRGBHex);
}

async function clickEyeDropperBtn(window: Page, container: Page | Locator = window): Promise<void> {
  await container.getByTestId("eyeDropperBtn").click();
  await moveMouseOutOfTheWay(window);
  // Releasing the mouse on the color picker applies its current color again: as with a real pick, the picked color comes
  // Once this is done, or the two requests may end in the wrong order
  await waitForActionSettled(window);
  await window.evaluate(() => {
    globalThis.e2ePickScreenPixel?.();
  });
  await waitForActionSettled(window);
}

export {
  clickColorPickerCanvas,
  clickColorPickerSlider,
  clickCopyColorBtn,
  setColorInputText,
  pasteColorInputText,
  clickEyeDropperBtn,
  standInEyeDropper,
  MAX_PERCENTAGE,
  SLIDER_BLUE,
};
