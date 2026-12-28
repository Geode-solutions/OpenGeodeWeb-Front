// Third party imports
import type { Page } from "@playwright/test";

// Local imports
import { closeAllMenus } from "./app_interaction";
import { sceneContextMenu } from "./viewer_canvas";
import { setColorInputText } from "./data/helpers/color_picker";
import { waitForActionSettled } from "./wait_for_action_settled";

async function openSceneMenuItem(window: Page, menuTestId: string): Promise<void> {
  await sceneContextMenu(window);
  await window.getByTestId(menuTestId).click();
  await waitForActionSettled(window);
}

// Colors are "red, green, blue"
async function setSceneBackground(window: Page, color: string): Promise<void> {
  await openSceneMenuItem(window, "sceneBackgroundMenu");
  await setColorInputText(window, color);
  await closeAllMenus(window);
}

async function setSceneTextStyle(window: Page, color: string, font: string): Promise<void> {
  await openSceneMenuItem(window, "sceneTextMenu");
  await setColorInputText(window, color);
  await window.getByTestId("sceneFontFamilySelect").click();
  await window.getByRole("option", { name: font }).click();
  await waitForActionSettled(window);
  await closeAllMenus(window);
}

async function setSceneOrientationWidget(window: Page, widget: "Axes" | "Compass"): Promise<void> {
  await openSceneMenuItem(window, "sceneOrientationWidgetMenu");
  await window.getByTestId(`sceneOrientationWidget${widget}`).click();
  await waitForActionSettled(window);
  await closeAllMenus(window);
}

export { openSceneMenuItem, setSceneBackground, setSceneOrientationWidget, setSceneTextStyle };
