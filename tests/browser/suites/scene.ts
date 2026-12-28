// Local imports
import {
  openSceneMenuItem,
  setSceneBackground,
  setSceneOrientationWidget,
  setSceneTextStyle,
} from "#browser_helpers/scene_interaction";
import {
  resetCamera,
  toggleCameraOrientation,
  toggleGridScale,
} from "#browser_helpers/camera_interaction";
import { closeAllMenus } from "#browser_helpers/app_interaction";
import { waitForActionSettled } from "#browser_helpers/wait_for_action_settled";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
const BREP_FILE = "test.og_brep";
const DARK_COLOR = "20, 20, 20";
const LIGHT_COLOR = "240, 240, 240";
const TEXT_COLOR = "255, 0, 0";

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader. The apps have
// Their own default scene colors: the suite does not restore them
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  // The grid scale shows the scene text
  test("load with the grid scale", async ({ window }) => {
    await loadTestDatas(window, [BREP_FILE]);
    await toggleGridScale(window);
    await resetCamera(window);
  });

  test("open the background menu", async ({ window }) => {
    await openSceneMenuItem(window, "sceneBackgroundMenu");
  });

  test("text turns light on a dark background", async ({ window }) => {
    await closeAllMenus(window);
    await setSceneBackground(window, DARK_COLOR);
  });

  test("text turns dark again on a light background", async ({ window }) => {
    await setSceneBackground(window, LIGHT_COLOR);
  });

  test("text color and font", async ({ window }) => {
    await setSceneTextStyle(window, TEXT_COLOR, "Times");
  });

  test("chosen text color kept on another background", async ({ window }) => {
    await setSceneBackground(window, DARK_COLOR);
  });

  test("compass", async ({ window }) => {
    await setSceneOrientationWidget(window, "Compass");
  });

  test("camera orientation with the compass", async ({ window }) => {
    // The panel reads N, E, S, W, Up and Down on a dial turned with the camera, like the scene compass
    await toggleCameraOrientation(window);
    await window.getByTestId("cameraOrientationYPlusButton").hover();
    await waitForActionSettled(window);
  });

  test("axes", async ({ window }) => {
    // The orientation panel holds a canvas (its cube) in the viewer: closed before the scene menu
    await toggleCameraOrientation(window);
    await setSceneOrientationWidget(window, "Axes");
  });
}

export { registerTests };
