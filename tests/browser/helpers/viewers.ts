// Third party imports
import { type Locator, type Page, expect } from "@playwright/test";

// Local imports
import { commitPointerPosition } from "./camera_interaction";
import { moveMouseOutOfTheWay } from "./app_interaction";
import { waitForActionSettled } from "./wait_for_action_settled";

const ROTATE_DRAG_STEPS = 20;
// The new viewers are duplicated one after the other: two of them take over 10 seconds on a slow runner.
// Two of these waits follow each other in setViewersLayout: both must fit in the time limit of a test
const VIEWERS_READY_TIMEOUT_MS = 15_000;

// The viewers in the order they are shown
function getViewerViews(window: Page): Locator {
  return window.getByTestId("viewerView");
}

function getViewerView(window: Page, index: number): Locator {
  return getViewerViews(window).nth(index);
}

// Each viewer shows a loader until it shows its data, styles and camera at its own size
async function waitForViewersReady(window: Page): Promise<void> {
  await waitForActionSettled(window);
  await expect(window.getByTestId("viewerPreparing")).toHaveCount(0, {
    timeout: VIEWERS_READY_TIMEOUT_MS,
  });
}

// The layout switcher sets the number of viewers: the new ones duplicate the first viewer
async function setViewersLayout(window: Page, count: number): Promise<void> {
  await window.getByTestId("viewersLayoutCurrent").click();
  await window.getByTestId(`viewersLayout_${count}`).click();
  await moveMouseOutOfTheWay(window);
  // A viewer is listed once the server has created it: until then, no loader shows that it is still to come
  await expect(getViewerViews(window)).toHaveCount(count, { timeout: VIEWERS_READY_TIMEOUT_MS });
  await waitForViewersReady(window);
}

async function closeViewer(window: Page, index: number): Promise<void> {
  await getViewerView(window, index).getByTestId("viewerClose").click();
  await moveMouseOutOfTheWay(window);
  await waitForViewersReady(window);
}

// The switch syncs the cameras of every viewer, or gives each one its own camera back
async function toggleEverySync(window: Page): Promise<void> {
  await window.getByTestId("viewersSyncSwitch").click();
  await moveMouseOutOfTheWay(window);
  await waitForActionSettled(window);
}

// A bridge between two neighbouring viewers syncs or unsyncs their cameras
function getSyncBridges(window: Page): Locator {
  return window.getByTestId("viewerSyncBridge");
}

async function toggleSyncBridge(window: Page, index: number): Promise<void> {
  await getSyncBridges(window).nth(index).click();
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
    throw new Error(`Could not get bounding box of the view of viewer ${index}.`);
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
  closeViewer,
  getSyncBridges,
  getViewerView,
  getViewerViews,
  rotateViewerCamera,
  setViewersLayout,
  toggleEverySync,
  toggleSyncBridge,
  waitForViewersReady,
};
