// Third party imports
import type { Locator, Page } from "@playwright/test";

// Local imports
import { commitPointerPosition } from "./camera_interaction";
import { moveMouseOutOfTheWay } from "./app_interaction";
import { waitForActionSettled } from "./wait_for_action_settled";

type ViewerCreationMode = "duplicate" | "duplicate_linked";

const ROTATE_DRAG_STEPS = 20;

// The viewers in the order they are shown
function getSceneViews(window: Page): Locator {
  return window.getByTestId("sceneView");
}

function getSceneView(window: Page, index: number): Locator {
  return getSceneViews(window).nth(index);
}

// A press in a viewer makes it the last used one, where the imports go
// The press is dispatched: a click would land on the viewer or one of its overlays
async function focusScene(window: Page, index: number): Promise<void> {
  await getSceneView(window, index).evaluate((element) => {
    element.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  });
}

// The plus menu of a viewer duplicates that viewer
async function addViewer(window: Page, mode: ViewerCreationMode, index = 0): Promise<void> {
  await getSceneView(window, index).getByTestId("sceneAdd").click();
  await window.getByTestId(`sceneAdd_${mode}`).click();
  await moveMouseOutOfTheWay(window);
  await waitForActionSettled(window);
}

async function closeViewer(window: Page, index: number): Promise<void> {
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

// Turns the camera of one viewer by dragging in its own viewer
// The drag starts between the tree view and the toolbar overlays, which cover part of the canvas
async function rotateSceneCamera(window: Page, index: number, deltaX: number): Promise<void> {
  const sceneView = getSceneView(window, index);
  const canvas = sceneView.getByTestId("hybridViewer").locator("canvas");
  const box = await canvas.boundingBox();
  if (!box) {
    throw new Error(`Could not get bounding box of the viewer of viewer ${index}.`);
  }
  const treeViewBox = await sceneView.locator(".treeview-container").first().boundingBox();
  const toolbarBox = await sceneView.locator(".view-toolbar").first().boundingBox();
  const freeLeft = treeViewBox ? treeViewBox.x + treeViewBox.width : box.x;
  const freeRight = toolbarBox ? toolbarBox.x : box.x + box.width;
  const startX = (freeLeft + freeRight) / 2;
  const startY = box.y + box.height / 2;
  const endX = startX + deltaX;
  await window.mouse.move(startX, startY);
  await window.mouse.down();
  await window.mouse.move(endX, startY, { steps: ROTATE_DRAG_STEPS });
  await commitPointerPosition(canvas, endX, startY);
  await window.mouse.up();
  await moveMouseOutOfTheWay(window);
  await waitForActionSettled(window);
}

export {
  addViewer,
  closeViewer,
  focusScene,
  getSceneView,
  getSceneViews,
  rotateSceneCamera,
  unlinkScene,
};
export type { ViewerCreationMode };
