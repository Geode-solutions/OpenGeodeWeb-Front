import { type Page, expect } from "@playwright/test";
import { setDatasetSelected, setSwitchChecked } from "./target_datasets";
import { waitForActionSettled } from "./wait_for_action_settled";

const OPACITY_SLIDER_STEP = 0.05;

async function toggleClippingPlanes(window: Page): Promise<void> {
  await window.getByTestId("clippingPlanesButton").click();
  await waitForActionSettled(window);
}

// Sets the state instead of toggling it, so that a retried test ends in the same state
async function setClippingPlanesOpen(window: Page, open: boolean): Promise<void> {
  const panelContent = window.getByTestId("targetAllVisibleSwitch");
  if ((await panelContent.isVisible()) === open) {
    return;
  }
  await toggleClippingPlanes(window);
  await panelContent.waitFor({ state: open ? "visible" : "hidden" });
}

async function invertPlaneNormal(window: Page, planeIndex = 0): Promise<void> {
  await window.getByTestId("invertNormalButton").nth(planeIndex).click();
  await waitForActionSettled(window);
}

async function setPlaneOrigin(window: Page, planeIndex: number, origin: number[]): Promise<void> {
  const card = window.getByTestId("planeCard").nth(planeIndex);
  for (const [axis, value] of origin.entries()) {
    const input = card.getByTestId("planeOriginInput").nth(axis).locator("input");
    // oxlint-disable no-await-in-loop
    await input.fill(value.toString());
    await input.press("Enter");
  }
  await waitForActionSettled(window);
}

async function expectFirstPlaneOrigin(window: Page, [x, y, z]: readonly number[]): Promise<void> {
  const inputs = window
    .getByTestId("planeCard")
    .first()
    .getByTestId("planeOriginInput")
    .locator("input");

  await expect(inputs.nth(0)).toHaveValue(String(x));
  await expect(inputs.nth(1)).toHaveValue(String(y));
  await expect(inputs.nth(2)).toHaveValue(String(z));
}

async function setPlaneNormal(window: Page, planeIndex: number, normal: number[]): Promise<void> {
  const card = window.getByTestId("planeCard").nth(planeIndex);
  for (const [axis, value] of normal.entries()) {
    const input = card.getByTestId("planeNormalInput").nth(axis).locator("input");
    await input.fill(value.toString());
    await input.press("Enter");
    // oxlint-enable no-await-in-loop
  }
  await waitForActionSettled(window);
}

async function setPlaneOpacity(window: Page, planeIndex: number, opacity: number): Promise<void> {
  const card = window.getByTestId("planeCard").nth(planeIndex);
  await card.getByTestId("planeOpacitySlider").getByRole("slider").focus();
  await window.keyboard.press("Home");
  for (let step = 0; step < Math.round(opacity / OPACITY_SLIDER_STEP); step += 1) {
    // oxlint-disable-next-line no-await-in-loop
    await window.keyboard.press("ArrowRight");
  }
  await waitForActionSettled(window);
}

async function addClippingPlane(window: Page): Promise<void> {
  await window.getByTestId("addPlaneButton").click();
  await waitForActionSettled(window);
}

async function removeClippingPlanes(window: Page): Promise<void> {
  await window.getByTestId("removeClippingPlanesButton").click();
  await waitForActionSettled(window);
}

async function resetClippingPlanes(window: Page): Promise<void> {
  await window.getByTestId("resetClippingPlanesButton").click();
  await waitForActionSettled(window);
}

async function setTargetAllVisible(window: Page, targetAllVisible: boolean): Promise<void> {
  await setSwitchChecked(window, "targetAllVisibleSwitch", targetAllVisible);
}

async function setClippingDatasetSelected(
  window: Page,
  datasetName: string,
  selected: boolean,
): Promise<void> {
  await setDatasetSelected(window, {
    selectTestId: "selectedDatasetsSelect",
    optionTestId: "selectedDatasetsOption",
    datasetName,
    selected,
  });
}

async function setSliceEnabled(window: Page, enabled: boolean): Promise<void> {
  await window.getByTestId("sliceSwitch").getByRole("checkbox").setChecked(enabled);
  await waitForActionSettled(window);
}

async function addSlice(window: Page): Promise<void> {
  await window.getByTestId("addSliceButton").click();
  await waitForActionSettled(window);
}

async function setSliceAxis(window: Page, axis: "XY" | "YZ" | "XZ", sliceIndex = 0): Promise<void> {
  const card = window.getByTestId("sliceCard").nth(sliceIndex);
  await card.getByTestId("sliceAxisToggle").getByRole("button", { name: axis }).click();
  await waitForActionSettled(window);
}

async function setSliceIndex(window: Page, index: number, sliceIndex = 0): Promise<void> {
  const card = window.getByTestId("sliceCard").nth(sliceIndex);
  await card.getByTestId("sliceIndexSlider").getByRole("slider").focus();
  await window.keyboard.press("Home");
  for (let step = 0; step < index; step += 1) {
    // oxlint-disable-next-line no-await-in-loop
    await window.keyboard.press("ArrowRight");
  }
  await waitForActionSettled(window);
}

export {
  expectFirstPlaneOrigin,
  toggleClippingPlanes,
  setClippingPlanesOpen,
  invertPlaneNormal,
  setPlaneOrigin,
  setPlaneNormal,
  setPlaneOpacity,
  addClippingPlane,
  removeClippingPlanes,
  resetClippingPlanes,
  setTargetAllVisible,
  setClippingDatasetSelected,
  setSliceEnabled,
  addSlice,
  setSliceAxis,
  setSliceIndex,
};
