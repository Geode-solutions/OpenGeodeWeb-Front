// Node imports

// Third party imports
import { expect } from "@playwright/test";

// Local imports
import {
  endCameraDrag,
  resetCamera,
  startShortCameraDrag,
} from "#browser_helpers/camera_interaction";
import { remoteImageOpacity } from "#browser_helpers/light_view";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
const inputFilename = "test.og_edc3d";
const dragDeltaX = 80;
// A light render takes seconds on a slow runner: the switch waits for one, the way back for the remote image
const switchTimeout = 30_000;

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader.
// While the camera moves, the light view shows instead of the image of the remote viewer, which comes back once
// The camera is sent to it
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  test("load", async ({ window }) => {
    await loadTestDatas(window, [inputFilename]);
    await resetCamera(window);
  });

  test("a drag shows the light view", async ({ window }) => {
    await startShortCameraDrag(window, dragDeltaX);

    await expect
      .poll(
        async () => {
          const opacity = await remoteImageOpacity(window);
          return opacity;
        },
        { timeout: switchTimeout },
      )
      .toBe("0");
  });

  test("releasing shows the remote view again", async ({ window }) => {
    await endCameraDrag(window);

    await expect
      .poll(
        async () => {
          const opacity = await remoteImageOpacity(window);
          return opacity;
        },
        { timeout: switchTimeout },
      )
      .toBe("1");
  });
}

export { registerTests };
