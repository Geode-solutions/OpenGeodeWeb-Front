// Third party imports
import type { Locator, Page } from "@playwright/test";

// Local imports
import { commitPointerPosition } from "./camera_interaction";
import { moveMouseOutOfTheWay } from "./app_interaction";
import { waitForActionSettled } from "./wait_for_action_settled";

type ViewerCreationMode = "duplicate" | "duplicate_linked";

const ROTATE_DRAG_STEPS = 20;

// The viewers in the order they are shown
function getViewerViews(window: Page): Locator {
  return window.getByTestId("viewerView");
}

function getViewerView(window: Page, index: number): Locator {
  return getViewerViews(window).nth(index);
}

// A press in a viewer makes it the last used one, where the imports go
// The press is dispatched: a click would land on the viewer or one of its overlays
async function focusViewer(window: Page, index: number): Promise<void> {
  await getViewerView(window, index).evaluate((element) => {
    element.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  });
}

// The plus menu of a viewer duplicates that viewer
async function addViewer(window: Page, mode: ViewerCreationMode, index = 0): Promise<void> {
  await getViewerView(window, index).getByTestId("viewerAdd").click();
  await window.getByTestId(`viewerAdd_${mode}`).click();
  await moveMouseOutOfTheWay(window);
  await waitForActionSettled(window);
}

async function closeViewer(window: Page, index: number): Promise<void> {
  await getViewerView(window, index).getByTestId("viewerClose").click();
  await moveMouseOutOfTheWay(window);
  await waitForActionSettled(window);
}

async function unlinkViewer(window: Page, index: number): Promise<void> {
  await getViewerView(window, index).getByTestId("viewerMenu").click();
  await window.getByTestId("viewerUnlink").click();
  await moveMouseOutOfTheWay(window);
  await waitForActionSettled(window);
}

// Turns the camera of one viewer by dragging in its own viewer
// The drag starts between the tree view and the toolbar overlays, which cover part of the canvas
async function rotateViewerCamera(window: Page, index: number, deltaX: number): Promise<void> {
  const viewerView = getViewerView(window, index);
  const canvas = viewerView.getByTestId("hybridViewer").locator("canvas");
  const box = await canvas.boundingBox();
  if (!box) {
    throw new Error(`Could not get bounding box of the viewer of viewer ${index}.`);
  }
  const treeViewBox = await viewerView.locator(".treeview-container").first().boundingBox();
  const toolbarBox = await viewerView.locator(".view-toolbar").first().boundingBox();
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
  focusViewer,
  getViewerView,
  getViewerViews,
  rotateViewerCamera,
  unlinkViewer,
};
export type { ViewerCreationMode };
