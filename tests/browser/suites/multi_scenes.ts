// Third party imports
import { expect } from "@playwright/test";

// Local imports
import {
  addScene,
  closeScene,
  focusScene,
  getSceneViews,
  rotateSceneCamera,
  unlinkScene,
} from "#browser_helpers/scenes";
import { moveMouseOutOfTheWay } from "#browser_helpers/app_interaction";
import { resetCamera } from "#browser_helpers/camera_interaction";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
const brepFilename = "test.og_brep";
const ROTATION_PIXELS = 150;
const FIRST_SCENE = 0;
const SECOND_SCENE = 1;

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader.
// The screenshot of each test shows the scenes side by side: the linked ones turn together
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  test("load", async ({ window }) => {
    await loadTestDatas(window, [brepFilename]);
    await resetCamera(window);
    await expect(getSceneViews(window)).toHaveCount(1);
  });

  test("a duplicated scene shows the same data", async ({ window }) => {
    await addScene(window, "duplicate");
    await expect(getSceneViews(window)).toHaveCount(2);
  });

  test("closing a scene leaves the other one", async ({ window }) => {
    await closeScene(window, SECOND_SCENE);
    await expect(getSceneViews(window)).toHaveCount(1);
  });

  test("a scene duplicated and linked shows the same data", async ({ window }) => {
    await focusScene(window, FIRST_SCENE);
    await addScene(window, "duplicate_linked");
    await expect(getSceneViews(window)).toHaveCount(2);
    await expect(window.getByTestId("sceneLink")).toHaveCount(2);
  });

  test("turning a scene turns the scenes linked to it", async ({ window }) => {
    await rotateSceneCamera(window, FIRST_SCENE, ROTATION_PIXELS);
  });

  test("an unlinked scene keeps its view", async ({ window }) => {
    await unlinkScene(window, SECOND_SCENE);
    await expect(window.getByTestId("sceneLink")).toHaveCount(0);
    await rotateSceneCamera(window, FIRST_SCENE, -ROTATION_PIXELS);
    await moveMouseOutOfTheWay(window);
  });
}

export { registerTests };
