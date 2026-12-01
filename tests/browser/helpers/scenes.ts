// Third party imports
import type { Locator, Page } from "@playwright/test";

// Local imports
import { moveMouseOutOfTheWay } from "./app_interaction";
import { waitForActionSettled } from "./wait_for_action_settled";

type SceneCreationMode = "empty" | "duplicate" | "duplicate_linked";

const ROTATE_DRAG_STEPS = 20;

// The scenes in the order they are shown
function getSceneViews(window: Page): Locator {
  return window.getByTestId("sceneView");
}

function getSceneView(window: Page, index: number): Locator {
  return getSceneViews(window).nth(index);
}

// A click in a scene makes it the one the plus menu duplicates
async function focusScene(window: Page, index: number): Promise<void> {
  await getSceneView(window, index).getByTestId("sceneTitleBar").click();
  await moveMouseOutOfTheWay(window);
}

async function addScene(window: Page, mode: SceneCreationMode): Promise<void> {
  await window.getByTestId("sceneAdd").click();
  await window.getByTestId(`sceneAdd_${mode}`).click();
  await moveMouseOutOfTheWay(window);
  await waitForActionSettled(window);
}

async function closeScene(window: Page, index: number): Promise<void> {
  await getSceneView(window, index).getByTestId("sceneClose").click();
  await moveMouseOutOfTheWay(window);
  await waitForActionSettled(window);
}

async function unlinkScene(window: Page, index: number): Promise<void> {
  await getSceneView(window, index).getByTestId("sceneMenu").click();
  await window.getByTestId("sceneUnlink").click();
  await moveMouseOutOfTheWay(window);
  await waitForActionSettled(window);
}

// Turns the camera of one scene by dragging in its own viewer
async function rotateSceneCamera(window: Page, index: number, deltaX: number): Promise<void> {
  const canvas = getSceneView(window, index).getByTestId("hybridViewer").locator("canvas");
  const box = await canvas.boundingBox();
  if (!box) {
    throw new Error(`Could not get bounding box of the viewer of scene ${index}.`);
  }
  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;
  await window.mouse.move(startX, startY);
  await window.mouse.down();
  await window.mouse.move(startX + deltaX, startY, { steps: ROTATE_DRAG_STEPS });
  await window.mouse.up();
  await moveMouseOutOfTheWay(window);
  await waitForActionSettled(window);
}

export {
  addScene,
  closeScene,
  focusScene,
  getSceneView,
  getSceneViews,
  rotateSceneCamera,
  unlinkScene,
};
export type { SceneCreationMode };
