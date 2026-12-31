import { type Locator, type Page, expect } from "@playwright/test";
import {
  clickColorPickerCanvas,
  clickColorPickerSlider,
  clickCopyColorBtn,
  pasteColorInputText,
  setColorInputText,
} from "./color_picker";
import { ensureFeatureVisible, ensureMenuOpen } from "#browser_helpers/viewer_interaction";
import { expectStoredColor, setOpacity } from "./stored_color";
import { moveMouseOutOfTheWay } from "#browser_helpers/app_interaction";
import { waitForActionSettled } from "#browser_helpers/wait_for_action_settled";

async function setColoringStyle(
  window: Page,
  menuTestId: string,
  coloringStyle: string,
  container: Page | Locator = window,
): Promise<void> {
  await ensureMenuOpen(window, menuTestId);
  await ensureFeatureVisible(window, menuTestId);

  await container.getByTestId("coloringStyleSelector").first().click();
  await waitForActionSettled(window);

  const listItem = window
    .locator(".v-overlay-container")
    .locator(".v-list-item")
    .filter({ hasText: coloringStyle, visible: true })
    .first();
  await listItem.waitFor({ state: "visible", timeout: 15_000 });
  await listItem.click();
  await moveMouseOutOfTheWay(window);
  await waitForActionSettled(window);
  await expect(
    container.getByTestId("coloringStyleSelector").first().locator(".v-select__selection-text"),
  ).toHaveText(coloringStyle);
}

async function setColor(
  window: Page,
  menuTestId: string,
  container: Page | Locator = window,
): Promise<void> {
  await setColoringStyle(window, menuTestId, "Constant", container);
  await clickColorPickerCanvas(window, container);
}

async function setColorWithSlider(
  window: Page,
  menuTestId: string,
  container: Page | Locator = window,
): Promise<void> {
  await setColoringStyle(window, menuTestId, "Constant", container);
  await clickColorPickerSlider(window, container);
  await clickColorPickerCanvas(window, container);
}

const COLOR_CANVAS_OFFSET = 5;

async function setColorBlack(
  window: Page,
  menuTestId: string,
  container: Page | Locator = window,
): Promise<void> {
  await setColoringStyle(window, menuTestId, "Constant", container);
  const canvas = container.getByTestId("colorPicker").locator(".v-color-picker-canvas").first();
  const box = await canvas.boundingBox();
  if (!box) {
    throw new Error("Could not get bounding box of the color canvas");
  }
  await canvas.click({
    position: { x: COLOR_CANVAS_OFFSET, y: box.height - COLOR_CANVAS_OFFSET },
  });
  await waitForActionSettled(window);
}

async function copyColor(
  window: Page,
  menuTestId: string,
  container: Page | Locator = window,
): Promise<void> {
  await setColoringStyle(window, menuTestId, "Constant", container);
  await clickCopyColorBtn(window, container);
}

async function setColorInput(
  window: Page,
  menuTestId: string,
  colorText: string,
  container: Page | Locator = window,
): Promise<void> {
  await setColoringStyle(window, menuTestId, "Constant", container);
  await setColorInputText(window, colorText, container);
  await expectStoredColor(window, menuTestId, colorText, container);
}

async function pasteColorInput(
  window: Page,
  menuTestId: string,
  container: Page | Locator = window,
): Promise<void> {
  await setColoringStyle(window, menuTestId, "Constant", container);
  const pastedText = await pasteColorInputText(window, container);
  await expectStoredColor(window, menuTestId, pastedText, container);
}

async function setFeatureColorBlack(
  window: Page,
  viewerObjectType: string,
  feature: string,
  container: Page | Locator = window,
): Promise<void> {
  await setColorBlack(window, `${viewerObjectType}${feature}Menu`, container);
}

async function setFeatureColor(
  window: Page,
  viewerObjectType: string,
  feature: string,
  container: Page | Locator = window,
): Promise<void> {
  await setColor(window, `${viewerObjectType}${feature}Menu`, container);
}

async function setFeatureCopyColor(
  window: Page,
  viewerObjectType: string,
  feature: string,
  container: Page | Locator = window,
): Promise<void> {
  await copyColor(window, `${viewerObjectType}${feature}Menu`, container);
}

async function setFeatureColorInput(
  window: Page,
  viewerObjectType: string,
  feature: string,
  colorText: string,
  container: Page | Locator = window,
): Promise<void> {
  await setColorInput(window, `${viewerObjectType}${feature}Menu`, colorText, container);
}

async function setFeaturePasteColorInput(
  window: Page,
  viewerObjectType: string,
  feature: string,
  container: Page | Locator = window,
): Promise<void> {
  await pasteColorInput(window, `${viewerObjectType}${feature}Menu`, container);
}

async function setFeatureColoringStyle(
  window: Page,
  viewerObjectType: string,
  feature: string,
  coloringStyle: string,
  container: Page | Locator = window,
): Promise<void> {
  await setColoringStyle(window, `${viewerObjectType}${feature}Menu`, coloringStyle, container);
}

async function setFeatureOpacity(
  window: Page,
  viewerObjectType: string,
  feature: string,
  percent: number,
): Promise<void> {
  await setOpacity(window, `${viewerObjectType}${feature}Menu`, percent);
}

export {
  copyColor,
  setColor,
  setColorBlack,
  setColorInput,
  setColorWithSlider,
  setColoringStyle,
  pasteColorInput,
  setFeatureColor,
  setFeatureColorBlack,
  setFeatureColorInput,
  setFeatureColoringStyle,
  setFeatureCopyColor,
  setFeatureOpacity,
  setFeaturePasteColorInput,
};
