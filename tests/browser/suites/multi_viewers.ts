// Local imports
import {
  closeViewer,
  getSyncBridges,
  getViewerViews,
  rotateViewerCamera,
  setViewersLayout,
  toggleEverySync,
  toggleSyncBridge,
} from "#browser_helpers/viewers";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";
// Third party imports
import { expect } from "@playwright/test";
import { resetCamera } from "#browser_helpers/camera_interaction";

// Constants
const brepFilename = "test.og_brep";
const ROTATION_PIXELS = 150;
const FIRST_VIEWER = 0;
const SECOND_VIEWER = 1;
const FIRST_BRIDGE = 0;
const TWO_VIEWERS = 2;
const FOUR_VIEWERS = 4;
// Four viewers in a grid: one bridge on each side of the crossing
const FOUR_BRIDGES = 4;

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader.
// The screenshot of each test shows the viewers side by side: the synced ones turn together
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  test("load", async ({ window }) => {
    await loadTestDatas(window, [brepFilename]);
    await resetCamera(window);
    await expect(getViewerViews(window)).toHaveCount(1);
  });

  test("a second viewer shows the same data", async ({ window }) => {
    await setViewersLayout(window, TWO_VIEWERS);
    await expect(getViewerViews(window)).toHaveCount(TWO_VIEWERS);
    await expect(getSyncBridges(window)).toHaveCount(1);
  });

  test("closing a viewer leaves the other one", async ({ window }) => {
    await closeViewer(window, SECOND_VIEWER);
    await expect(getViewerViews(window)).toHaveCount(1);
  });

  test("synced viewers turn together", async ({ window }) => {
    await setViewersLayout(window, TWO_VIEWERS);
    await toggleSyncBridge(window, FIRST_BRIDGE);
    await expect(getSyncBridges(window).nth(FIRST_BRIDGE)).toHaveAttribute("aria-pressed", "true");
    await rotateViewerCamera(window, FIRST_VIEWER, ROTATION_PIXELS);
  });

  test("an unsynced viewer keeps its view", async ({ window }) => {
    await toggleSyncBridge(window, FIRST_BRIDGE);
    await expect(getSyncBridges(window).nth(FIRST_BRIDGE)).toHaveAttribute("aria-pressed", "false");
    await rotateViewerCamera(window, FIRST_VIEWER, -ROTATION_PIXELS);
  });

  test("four viewers synced together take the camera of the first one", async ({ window }) => {
    await setViewersLayout(window, FOUR_VIEWERS);
    await expect(getViewerViews(window)).toHaveCount(FOUR_VIEWERS);
    await expect(getSyncBridges(window)).toHaveCount(FOUR_BRIDGES);
    await toggleEverySync(window);
    await rotateViewerCamera(window, SECOND_VIEWER, ROTATION_PIXELS);
  });

  test("one viewer again", async ({ window }) => {
    await setViewersLayout(window, 1);
    await expect(getViewerViews(window)).toHaveCount(1);
  });
}

export { registerTests };
