// Third party imports
import { expect } from "@playwright/test";

// Local imports
import { closeCrsDialog, convertAloneTo } from "#browser_helpers/crs_flows";
import { expectCrsMismatch, expectCurrentCrs, openCrsFromTree } from "#browser_helpers/crs";
import { UTM_31N } from "#browser_helpers/crs_test_data";
import { resetCamera } from "#browser_helpers/camera_interaction";
import { wellGeodeObjectType } from "#browser_helpers/constants";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
// A deviated well around Paris, in Lambert-93 metres
const WELL_FILE = "test.og_well";
const WELL_NAME = "well_a";

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  // The trajectory is drawn from the 3D CRS of the well, not from its native 1D points.
  // The project takes the CRS of its first georeferenced data
  test("load a well", async ({ window }) => {
    await loadTestDatas(window, [WELL_FILE]);
    await resetCamera(window);
    await expectCrsMismatch(window, wellGeodeObjectType, WELL_NAME, false);
    await expect(window.getByTestId("projectCrs")).toContainText("EPSG:2154");
  });

  test("the crs dialog lists the crs of the well", async ({ window }) => {
    test.slow();
    await openCrsFromTree(window, wellGeodeObjectType, WELL_NAME);
    await expectCurrentCrs(window, "EPSG:2154");
    await expect(window.getByTestId("crsActive-3-position_3D")).toHaveText("Displayed");
    await expect(window.getByTestId("crsDisplay-1-points")).toHaveText("Display");
    await expect(window.getByTestId("crsModeConvert")).toBeVisible();
  });

  test("close the crs dialog", async ({ window }) => {
    await closeCrsDialog(window);
  });

  // Alone in its project, the well takes the project to its new CRS
  test("convert the well", async ({ window }) => {
    await convertAloneTo(window, wellGeodeObjectType, WELL_NAME, UTM_31N);
    await expectCrsMismatch(window, wellGeodeObjectType, WELL_NAME, false);
    await expect(window.getByTestId("projectCrs")).toContainText("EPSG:32631");
  });
}

export { registerTests };
