// Third party imports
import { type Page, expect } from "@playwright/test";

// The first check of the fitting crs reads the PROJ database: several seconds, up to 25 on a Windows runner
const CRS_LIST_TIMEOUT_MS = 60_000;

// The selector table, once its crs list is loaded
async function waitForCrsList(window: Page): Promise<void> {
  const progress = window.getByTestId("crsTable").locator(".v-data-table-progress");
  await expect(progress).toHaveCount(0, { timeout: CRS_LIST_TIMEOUT_MS });
}

export { waitForCrsList };
