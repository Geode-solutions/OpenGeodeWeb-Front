// Local imports
import {
  addViewer,
  closeViewer,
  focusScene,
  getSceneViews,
  rotateSceneCamera,
  unlinkScene,
} from "#browser_helpers/scenes";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";
// Third party imports
import { expect } from "@playwright/test";
import { moveMouseOutOfTheWay } from "#browser_helpers/app_interaction";
import { resetCamera } from "#browser_helpers/camera_interaction";

// Constants
const brepFilename = "test.og_brep";
const ROTATION_PIXELS = 150;
const FIRST_SCENE = 0;
const SECOND_SCENE = 1;

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader.
// The screenshot of each test shows the viewers side by side: the linked ones turn together
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  test("load", async ({ window }) => {
    await loadTestDatas(window, [brepFilename]);
    await resetCamera(window);
    await expect(getSceneViews(window)).toHaveCount(1);
  });

  test("a duplicated viewer shows the same data", async ({ window }) => {
    await addViewer(window, "duplicate");
    await expect(getSceneViews(window)).toHaveCount(2);
  });

  test("closing a viewer leaves the other one", async ({ window }) => {
    await closeViewer(window, SECOND_SCENE);
    await expect(getSceneViews(window)).toHaveCount(1);
  });

  test("a viewer duplicated and linked shows the same data", async ({ window }) => {
    await focusScene(window, FIRST_SCENE);
    await addViewer(window, "duplicate_linked");
    await expect(getSceneViews(window)).toHaveCount(2);
    await expect(window.getByTestId("viewerLink")).toHaveCount(2);
  });

  test("turning a viewer turns the viewers linked to it", async ({ window }) => {
    await rotateSceneCamera(window, FIRST_SCENE, ROTATION_PIXELS);
  });

  test("an unlinked viewer keeps its view", async ({ window }) => {
    await unlinkScene(window, SECOND_SCENE);
    await expect(window.getByTestId("viewerLink")).toHaveCount(0);
    await rotateSceneCamera(window, FIRST_SCENE, -ROTATION_PIXELS);
    await moveMouseOutOfTheWay(window);
  });
}

export { registerTests };
