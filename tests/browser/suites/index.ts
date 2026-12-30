// Every shared suite, by its path in tests/browser/suites without .ts (e.g. "mesh/edged_curve"): the apps built on this
// Layer run them all from one test file, each suite in its own describe. Listed by hand (Node, which runs the suites
// From the sources in the workspace, has no import.meta.glob): tests/unit/browser_suites.test.ts checks that each suite
// File is listed

// Local imports
// oxlint-disable import/max-dependencies -- lists every suite.
import { beforeAllTimeout } from "#browser_helpers/constants";
import { registerTests as crs } from "./crs";
import { registerTests as crsFitting } from "./crs_fitting";
import { registerTests as crsHarmonize } from "./crs_harmonize";
import { registerTests as crsShortlist } from "./crs_shortlist";
import { registerTests as crsWell } from "./crs_well";
import { registerTests as gridScale } from "./grid_scale";
import { suites as imageSuites } from "./image/index";
import { registerTests as lightViewSwitch } from "./light_view_switch";
import { suites as meshSuites } from "./mesh/index";
import { suites as modelSuites } from "./model/index";
import { registerTests as multiViewers } from "./multi_viewers";
import { suites as objectTreeSuites } from "./object_tree/index";
import { registerTests as scene } from "./scene";
import { registerTests as timeSeries } from "./time_series";
import { suites as viewerToolsSuites } from "./viewer_tools/index";

import type { test as AppTest } from "#browser_helpers/app_test";
import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

const suites: Record<string, (runtime: SuiteRuntime) => void> = {
  crs,
  crs_fitting: crsFitting,
  crs_harmonize: crsHarmonize,
  crs_shortlist: crsShortlist,
  crs_well: crsWell,
  grid_scale: gridScale,
  ...imageSuites,
  light_view_switch: lightViewSwitch,
  ...meshSuites,
  ...modelSuites,
  multi_viewers: multiViewers,
  ...objectTreeSuites,
  scene,
  time_series: timeSeries,
  ...viewerToolsSuites,
};

// Runs every suite from the test file of an app (its test extends ../helpers/app_test.ts): each suite is a describe
// Named by its path, which opens the app, runs its tests and closes the app
function runSuites(test: typeof AppTest, loadTestDatas: SuiteRuntime["loadTestDatas"]): void {
  // oxlint-disable-next-line vitest/prefer-each -- Playwright's test has no each for describes
  for (const [name, registerTests] of Object.entries(suites)) {
    test.describe(name, () => {
      test.beforeAll(async ({ app }) => {
        // A launch starts over when another app takes its port: twice the time of a normal one
        test.setTimeout(beforeAllTimeout);
        await app.open();
      });
      test.afterAll(async ({ app }) => {
        await app.close();
      });
      registerTests({ test, loadTestDatas });
    });
  }
}

export { runSuites, suites };
