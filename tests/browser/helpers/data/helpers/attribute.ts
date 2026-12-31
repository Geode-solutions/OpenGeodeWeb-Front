import { type Locator, type Page, expect } from "@playwright/test";
import {
  ensureFeatureVisible,
  ensureMenuOpen,
  moveMouseOutOfTheWay,
  remountMenuOptions,
} from "#browser_helpers/viewer_interaction";
import { getMenuContainer, resetMenuScroll } from "./attribute_menu";
import type { ViewerObjectType } from "@geode/opengeodeweb-microservice/data_types";
import { setFeatureColorMap } from "./attribute_colors";
import { waitForActionSettled } from "#browser_helpers/wait_for_action_settled";

// A string would also match the longer names: test_vertex2 for test_vertex
function exactText(text: string): RegExp {
  return new RegExp(String.raw`^\s*${text}\s*$`, "u");
}

// The attribute and item selects show the value of the style store, which changes once the viewer has applied it. The
// Coloring style one shows a local copy: only the screenshot tells that the style is applied
async function expectSelected(select: Locator, value: string): Promise<void> {
  await expect(select.locator(".v-select__selection-text")).toHaveText(value);
}

async function setFeatureItem(
  window: Page,
  menuTestId: string | Locator,
  item: number,
): Promise<void> {
  const container = getMenuContainer(window, menuTestId);
  const itemSelector = container.getByTestId("itemSelector").first();
  await itemSelector.waitFor({ state: "visible" });
  await itemSelector.click();
  await waitForActionSettled(window);

  const itemText = `Item ${item + 1}`;
  await window
    .locator(".v-overlay-container")
    .locator(".v-list-item")
    .filter({ hasText: exactText(itemText), visible: true })
    .first()
    .click();
  await waitForActionSettled(window);
  await expectSelected(itemSelector, itemText);
  await resetMenuScroll(window, 0);
  await moveMouseOutOfTheWay(window);
}

interface ApplyAttributeOptions {
  attributeType: string;
  attributeName: string;
  item?: number;
  colorMap?: string;
  min?: number | string;
  max?: number | string;
}

async function applyAttribute(
  window: Page,
  menuTestId: string | Locator,
  { attributeType, attributeName, item, colorMap, min, max }: ApplyAttributeOptions,
): Promise<void> {
  if (typeof menuTestId === "string") {
    await ensureMenuOpen(window, menuTestId);
    await ensureFeatureVisible(window, menuTestId);
  }

  const container = getMenuContainer(window, menuTestId);
  const coloringStyleSelector = container.getByTestId("coloringStyleSelector").first();
  await coloringStyleSelector.click();
  await waitForActionSettled(window);

  await window
    .locator(".v-overlay-container")
    .locator(".v-list-item")
    .filter({ hasText: attributeType, visible: true })
    .first()
    .click();
  await waitForActionSettled(window);
  await expectSelected(coloringStyleSelector, attributeType);

  const attributeSelector = container.getByTestId("attributeSelector").first();
  await attributeSelector.waitFor({ state: "visible" });
  await attributeSelector.click();
  await waitForActionSettled(window);

  await window
    .locator(".v-overlay-container")
    .locator(".v-list-item")
    .filter({ hasText: exactText(attributeName), visible: true })
    .first()
    .click();
  await waitForActionSettled(window);
  await expectSelected(attributeSelector, attributeName);

  if (item !== undefined) {
    await setFeatureItem(window, menuTestId, item);
  }

  if (colorMap !== undefined && colorMap !== "") {
    await setFeatureColorMap(window, menuTestId, colorMap);
  }

  if (min !== undefined) {
    const input = container.getByTestId("attributeMinInput").first().locator("input");
    await input.fill(min.toString());
    await input.press("Enter");
    await waitForActionSettled(window);
  }
  if (max !== undefined) {
    const input = container.getByTestId("attributeMaxInput").first().locator("input");
    await input.fill(max.toString());
    await input.press("Enter");
    await waitForActionSettled(window);
  }
  await resetMenuScroll(window, 0);
  await waitForActionSettled(window);
  await moveMouseOutOfTheWay(window);
}

interface FeatureAttributeOptions {
  item?: number;
  colorMap?: string;
  min?: number | string;
  max?: number | string;
}

async function setFeatureAttribute(
  window: Page,
  viewerObjectType: ViewerObjectType,
  feature: string,
  attributeType: string,
  attributeName: string,
  options: FeatureAttributeOptions = {},
): Promise<void> {
  let menuTestId = `${viewerObjectType}${feature}Menu`;
  if (viewerObjectType === "model") {
    menuTestId = "modelStyleMenu";
  }
  await applyAttribute(window, menuTestId, { attributeType, attributeName, ...options });
}

async function setFeatureTimeStep(
  window: Page,
  menuTestId: string | Locator,
  timeStep: number,
): Promise<void> {
  if (typeof menuTestId === "string") {
    await ensureMenuOpen(window, menuTestId);
  }
  const container = getMenuContainer(window, menuTestId);
  const sliderThumb = container.getByTestId("timeStepSlider").first().getByRole("slider");
  await sliderThumb.waitFor({ state: "visible" });
  await sliderThumb.focus();
  await sliderThumb.press("Home");
  for (let step = 0; step < timeStep; step += 1) {
    // oxlint-disable-next-line no-await-in-loop -- each key press moves the slider by one step
    await sliderThumb.press("ArrowRight");
  }
  await waitForActionSettled(window);
  await expect(sliderThumb).toHaveAttribute("aria-valuenow", String(timeStep));
  // Keyboard focus keeps the thumb label visible: release it before the screenshot
  await sliderThumb.blur();
  await resetMenuScroll(window, 0);
  await moveMouseOutOfTheWay(window);
  await waitForActionSettled(window);
}

// SetFeatureTimeStep reads the slider it has just moved, and its menu stays open in the demo videos
async function expectStoredTimeStep(
  window: Page,
  menuTestId: string,
  timeStep: number,
): Promise<void> {
  await remountMenuOptions(window, menuTestId);
  await expect(
    window.getByTestId(menuTestId).getByTestId("timeStepSlider").first().getByRole("slider"),
  ).toHaveAttribute("aria-valuenow", String(timeStep));
}

export { resetMenuScroll } from "./attribute_menu";
export { setFeatureColorMap, setFeatureNoDataColor, setQuickColorMap } from "./attribute_colors";
export {
  applyAttribute,
  expectStoredTimeStep,
  setFeatureAttribute,
  setFeatureItem,
  setFeatureTimeStep,
};
