// The light view (the vtk.js scene drawn while the camera moves) lies under the image the remote viewer sends.
// Hiding that image shows the light view as it is, without moving the camera

// Third party imports
import { type Locator, type Page, expect } from "@playwright/test";

// Local imports
import { waitForActionSettled } from "./wait_for_action_settled";

// Tests whose end screenshot of the remote view gets a light view twin
const LIGHT_TAG = "@light";
// The default of the browser mode, one second, is too short on a loaded machine
const OPACITY_TIMEOUT = 10_000;

function remoteImage(window: Page): Locator {
  // The image vtk.js puts next to its canvas; the viewer UI has images of its own
  return window.getByTestId("hybridViewer").locator("canvas ~ img");
}

async function remoteImageOpacity(window: Page): Promise<string> {
  const opacity = await remoteImage(window).evaluate(
    (image: HTMLImageElement) => getComputedStyle(image).opacity,
  );
  return opacity;
}

// The image fades out in 0.1 s: the transition is dropped while it is hidden
async function showLightView(window: Page): Promise<void> {
  await remoteImage(window).evaluate((image: HTMLImageElement) => {
    image.dataset.remoteTransition = image.style.transition;
    image.dataset.remoteOpacity = image.style.opacity;
    image.style.transition = "none";
    image.style.opacity = "0";
  });
  await waitForActionSettled(window);
}

async function showRemoteView(window: Page): Promise<void> {
  await remoteImage(window).evaluate((image: HTMLImageElement) => {
    image.style.opacity = image.dataset.remoteOpacity ?? "";
    image.style.transition = image.dataset.remoteTransition ?? "";
    delete image.dataset.remoteOpacity;
    delete image.dataset.remoteTransition;
  });
  await expect
    .poll(
      async () => {
        const opacity = await remoteImageOpacity(window);
        return opacity;
      },
      { timeout: OPACITY_TIMEOUT },
    )
    .toBe("1");
}

export { LIGHT_TAG, remoteImageOpacity, showLightView, showRemoteView };
