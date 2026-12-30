// Third party imports
import { type Page, expect } from "@playwright/test";

// Local imports
import { waitForActionSettled } from "./wait_for_action_settled";

// The first check of the fitting crs reads the PROJ database: several seconds, up to 80 on a busy
// Windows runner. A test that opens the first crs dialog of the app calls test.slow()
const CRS_LIST_TIMEOUT_MS = 150_000;

// The selector table, once its crs list is loaded
async function waitForCrsList(window: Page): Promise<void> {
  const progress = window.getByTestId("crsTable").locator(".v-data-table-progress");
  await expect(progress).toHaveCount(0, { timeout: CRS_LIST_TIMEOUT_MS });
}

// The first crs list outlasts the busy indicator's ceiling on a slow runner: the dialog is only ready once it is loaded
async function waitForCrsDialog(window: Page): Promise<void> {
  await waitForActionSettled(window);
  await waitForCrsList(window);
}

export { waitForCrsDialog, waitForCrsList };
