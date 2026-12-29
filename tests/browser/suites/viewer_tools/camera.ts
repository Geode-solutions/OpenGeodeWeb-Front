// The camera and screenshot tools

// Third party imports
import { expect } from "@playwright/test";

// Local imports
import {
  activateZoomToBox,
  closeCameraManager,
  drawZoomBox,
  resetCamera,
  restoreCameraPosition,
  rotateCamera,
  saveCameraPosition,
  selectCameraOrientation,
  setZScaling,
  toggleCameraManager,
  toggleCameraOrientation,
  toggleCenterOnClick,
} from "#browser_helpers/camera_interaction";
import {
  closeAllMenus,
  closeFeedbackSnackbar,
  moveMouseOutOfTheWay,
} from "#browser_helpers/app_interaction";
import {
  getHybridViewerCanvas,
  getHybridViewerCanvasBoundingBox,
} from "#browser_helpers/viewer_interaction";
import { expandMainObjectTree } from "#browser_helpers/object_trees/main_object_tree";
import { setContrastedBackground } from "#browser_helpers/scene_interaction";
import { waitForActionSettled } from "#browser_helpers/wait_for_action_settled";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
const brepFilename = "test.og_brep";
const rgd3dFilename = "grid.og_rgd3d";
const ZSCALE_VALUE = 6.6;
const ROTATE_DRAG_EDGE_MARGIN = 2;
const ROTATE_DRAG_Y_RATIO = 0.85;
const ZOOM_BOX_DELTA_X = -150;
const ZOOM_BOX_DELTA_Y = -100;
const CENTER_X_RATIO = 0.6;
const CENTER_Y_RATIO = 0.4;

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  test("load", async ({ window }) => {
    await loadTestDatas(window, [brepFilename]);
    await loadTestDatas(window, [rgd3dFilename]);
    await expandMainObjectTree(window);
    await resetCamera(window);
    await setContrastedBackground(window);
  });

  test("rotate camera 180 degrees", async ({ window }) => {
    const hybridViewerCanvas = getHybridViewerCanvas(window);
    const box = await getHybridViewerCanvasBoundingBox(hybridViewerCanvas);
    /* Keep the whole drag inside the window: off-screen mouse events are
     * delivered differently on each OS, which changes the final angle. */
    await rotateCamera(window, 2 * ROTATE_DRAG_EDGE_MARGIN - box.width, 0, {
      x: box.x + box.width - ROTATE_DRAG_EDGE_MARGIN,
      y: box.y + box.height * ROTATE_DRAG_Y_RATIO,
    });
    await moveMouseOutOfTheWay(window);
  });

  test("center on click", async ({ window }) => {
    await toggleCenterOnClick(window);
    const hybridViewerCanvas = getHybridViewerCanvas(window);
    const box = await getHybridViewerCanvasBoundingBox(hybridViewerCanvas);
    await hybridViewerCanvas.click({
      position: { x: box.width * CENTER_X_RATIO, y: box.height * CENTER_Y_RATIO },
    });
  });

  test("z scaling value 6.6", async ({ window }) => {
    await setZScaling(window, ZSCALE_VALUE);
    await resetCamera(window);
  });

  test("save camera position", async ({ window }) => {
    await toggleCameraManager(window);
    await saveCameraPosition(window, "angle 1");
  });

  test("only one tool panel open at a time", async ({ window }) => {
    await closeCameraManager(window);
    await toggleCameraManager(window);
    const closeCameraManagerButton = window.getByTestId("closeCameraManagerButton");
    const screenshotButton = window.getByTestId("screenshotButton");
    const screenshotActionButton = window.getByTestId("screenshotActionButton");

    await expect(closeCameraManagerButton).toBeVisible();

    await screenshotButton.click();
    await waitForActionSettled(window);

    await expect(closeCameraManagerButton).not.toBeVisible();
    await expect(screenshotActionButton).toBeVisible();

    await moveMouseOutOfTheWay(window);
  });

  test("camera orientation", async ({ window }) => {
    const screenshotButton = window.getByTestId("screenshotButton");
    await screenshotButton.click();
    await waitForActionSettled(window);
    const screenshotActionButton = window.getByTestId("screenshotActionButton");

    await expect(screenshotActionButton).not.toBeVisible();

    await toggleCameraOrientation(window);
    await selectCameraOrientation(window, "X+");
  });

  test("z scaling value 1", async ({ window }) => {
    await setZScaling(window, 1);
    await resetCamera(window);
  });

  test("restore camera position", async ({ window }) => {
    await window.keyboard.press("Escape");
    await toggleCameraManager(window);
    await restoreCameraPosition(window, "angle 1");
  });

  test("screenshot file without background", async ({ window }) => {
    await closeCameraManager(window);
    // Close any open menus from previous test
    await closeAllMenus(window);
    await closeAllMenus(window);
    await window.getByTestId("screenshotButton").click();
    await window.getByTestId("screenshotFileNameInput").locator("input").fill("screenshot 1");
    await window.getByTestId("screenshotIncludeBackgroundSwitch").getByRole("checkbox").uncheck();
    await window.getByTestId("screenshotActionButton").click();
    await waitForActionSettled(window);
    await closeFeedbackSnackbar(window);
    await moveMouseOutOfTheWay(window);
  });

  test("screenshot clipboard with background", async ({ window }) => {
    await window.getByTestId("screenshotButton").click();
    await window.getByTestId("screenshotClipboardButton").click();
    await window.getByTestId("screenshotIncludeBackgroundSwitch").getByRole("checkbox").check();
    await window.getByTestId("screenshotActionButton").click();
    await waitForActionSettled(window);
    await closeFeedbackSnackbar(window);
    await moveMouseOutOfTheWay(window);
  });

  test("screenshot custom pixel size", async ({ window }) => {
    const RATIO_TOLERANCE_PX = 2;
    const SIZE_FACTOR = 2;
    await window.getByTestId("screenshotButton").click();
    await window.getByTestId("screenshotFileButton").click();
    const widthInput = window.getByTestId("screenshotWidthInput").locator("input");
    const heightInput = window.getByTestId("screenshotHeightInput").locator("input");
    await window.getByTestId("screenshotFileNameInput").locator("input").fill("screenshot size");

    await expect(widthInput).not.toHaveValue("");

    const width = Number(await widthInput.inputValue());
    const height = Number(await heightInput.inputValue());

    expect(width).toBeGreaterThan(0);
    expect(height).toBeGreaterThan(0);

    const newWidth = width * SIZE_FACTOR;
    await widthInput.fill(String(newWidth));
    await widthInput.blur();
    // Height follows the width to keep the viewer aspect ratio
    const expectedHeight = Math.round((newWidth * height) / width);

    await expect
      .poll(async () => Math.abs(Number(await heightInput.inputValue()) - expectedHeight))
      .toBeLessThanOrEqual(RATIO_TOLERANCE_PX);
    await expect(widthInput).toHaveValue(String(newWidth));

    // With Include UI, the size is the tab size and cannot be edited
    const includeUi = window.getByTestId("screenshotIncludeUiSwitch").getByRole("checkbox");
    await includeUi.check();

    await expect(widthInput).toHaveAttribute("readonly");
    await expect(heightInput).toHaveAttribute("readonly");

    await includeUi.uncheck();

    await expect(widthInput).not.toHaveAttribute("readonly");
    await expect(widthInput).toHaveValue(String(newWidth));

    await window.getByTestId("screenshotActionButton").click();
    await waitForActionSettled(window);

    // The download event is not reliable in the Electron window: check the success feedback instead
    await expect(
      window.getByTestId("feedbackSnackbar").getByText("Screenshot downloaded"),
    ).toBeVisible();

    await closeFeedbackSnackbar(window);
    await moveMouseOutOfTheWay(window);
  });

  test("zoom to box", async ({ window }) => {
    await resetCamera(window);
    await activateZoomToBox(window);
    await drawZoomBox(window, ZOOM_BOX_DELTA_X, ZOOM_BOX_DELTA_Y);
  });
}

export { registerTests };
