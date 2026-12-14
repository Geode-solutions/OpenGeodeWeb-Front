// The light view twin of the end screenshot of a suite test tagged @light (see ../helpers/light_view.ts)

// Third party imports
import { type Locator, page as vitestPage } from "vitest/browser";
import type { Page as PlaywrightPage } from "@playwright/test";
import { expect } from "vitest";

// Local imports
import { LIGHT_TAG, showLightView, showRemoteView } from "@ogw_tests/browser/helpers/light_view";
import { APP_TEST_ID } from "@ogw_tests/browser/utils/app";
import type { SuiteTestDetails } from "@ogw_tests/browser/helpers/suite_runtime";

interface ScreenshotOptions {
  mask: Locator[];
}

// A capture taken after the end screenshot, named after it
type AfterCapture = (
  window: PlaywrightPage,
  screenshotName: string,
  screenshotOptions: ScreenshotOptions,
) => Promise<void>;

async function captureLightView(
  window: PlaywrightPage,
  screenshotName: string,
  screenshotOptions: ScreenshotOptions,
): Promise<void> {
  await showLightView(window);

  await expect
    .element(vitestPage.getByTestId(APP_TEST_ID))
    .toMatchScreenshot(`${screenshotName}-light`, { screenshotOptions });

  await showRemoteView(window);
}

// Chosen when the test is declared: its body takes them all, without a condition
function capturesAfter(details: SuiteTestDetails | undefined): AfterCapture[] {
  if (details?.tag === LIGHT_TAG) {
    return [captureLightView];
  }
  return [];
}

export { capturesAfter };
export type { ScreenshotOptions };
