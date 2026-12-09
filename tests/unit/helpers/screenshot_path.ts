// Local imports
import type { screenshotPath } from "@ogw_tests/browser/helpers/screenshot_path";

const TEST_DIR = "/app/tests/browser/tests";
// The declaration order kept by the test of tests/browser/helpers/app_test.ts (see screenshot_order.ts there)
const SCREENSHOT_INDEX_ANNOTATION = "screenshotIndex";

// The Playwright test info of the third screenshot of a suite test declared in the given file
function suiteTestInfo(file: string): Parameters<typeof screenshotPath>[0] {
  return {
    annotations: [{ type: SCREENSHOT_INDEX_ANNOTATION, description: "2" }],
    file,
    project: { testDir: TEST_DIR },
    title: "the points",
    titlePath: ["", "Points", "load", "the points"],
  };
}

export { suiteTestInfo };
