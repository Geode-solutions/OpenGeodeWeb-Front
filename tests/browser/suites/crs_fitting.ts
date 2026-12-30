// Third party imports
import { expect } from "@playwright/test";

// Local imports
import { confirmAssign, expectTreeCrs, openCrsFromTree, showAllCrs } from "#browser_helpers/crs";
import { moveMouseOutOfTheWay } from "#browser_helpers/app_interaction";
import { pointSetGeodeObjectType } from "#browser_helpers/constants";
import { waitForActionSettled } from "#browser_helpers/wait_for_action_settled";
import { waitForCrsList } from "#browser_helpers/crs_list";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
// The corners of a model in New Zealand, in NZTM2000 metres, without crs
const NZTM_FILE = "test_nztm_no_crs.og_pts3d";
const NZTM_NAME = "test_nztm_no_crs";
const NZTM = "New Zealand Transverse Mercator 2000";
const WGS_84 = "WGS 84 (CRS84)";

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  test("load a point set without crs", async ({ window }) => {
    await loadTestDatas(window, [NZTM_FILE]);
  });

  test("only the crs fitting the coordinates are offered", async ({ window }) => {
    test.slow();
    await openCrsFromTree(window, pointSetGeodeObjectType, NZTM_NAME);
    await waitForCrsList(window);
    await expect(window.getByTestId("crsShowAll")).toBeVisible();
    // Smaller areas of use come first: the crs is not on the first page
    await window.getByTestId("crsSearchInput").locator("input").fill(NZTM);
    await waitForActionSettled(window);
    await expect(window.locator("tbody tr").filter({ hasText: NZTM }).first()).toBeVisible();
  });

  test("no geographic crs is offered", async ({ window }) => {
    await window.getByTestId("crsSearchInput").locator("input").fill(WGS_84);
    await waitForActionSettled(window);
    await expect(window.locator("tbody tr").filter({ hasText: WGS_84 })).toHaveCount(0);
  });

  test("show all the crs", async ({ window }) => {
    await showAllCrs(window);
    await waitForActionSettled(window);
    await expect(window.locator("tbody tr").filter({ hasText: WGS_84 }).first()).toBeVisible();
  });

  test("assign a fitting crs", async ({ window }) => {
    await window.getByTestId("crsShowAll").locator("input").uncheck();
    await window.getByTestId("crsSearchInput").locator("input").fill(NZTM);
    await window.locator("tbody tr").filter({ hasText: NZTM }).first().click();
    await confirmAssign(window);
    await expectTreeCrs(window, pointSetGeodeObjectType, NZTM_NAME, "EPSG:2193");
    await moveMouseOutOfTheWay(window);
  });
}

export { registerTests };
