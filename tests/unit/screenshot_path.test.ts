// Node imports

// Third party imports
import { describe, expect, test } from "vitest";

// Local imports
import { screenshotPath } from "@ogw_tests/browser/helpers/screenshot_path";

const TEST_DIR = "/app/tests/browser/tests";
const EXPECTED = ["mesh", "points.test.ts", "002-load-the-points.png"];
// The declaration order kept by the test of ../browser/helpers/app_test.ts (see ./screenshot_order.ts)
const SCREENSHOT_INDEX_ANNOTATION = "screenshotIndex";

function suiteTestInfo(file: string): Parameters<typeof screenshotPath>[0] {
  return {
    annotations: [{ type: SCREENSHOT_INDEX_ANNOTATION, description: "2" }],
    file,
    project: { testDir: TEST_DIR },
    title: "the points",
    titlePath: ["", "Points", "load", "the points"],
  };
}

describe("screenshot path of a test", () => {
  test("built suite file", () => {
    const testInfo = suiteTestInfo("/ws/front/.build/tests/browser/suites/mesh/points.js");

    expect(screenshotPath(testInfo)).toStrictEqual(EXPECTED);
  });

  test("suite source file", () => {
    const testInfo = suiteTestInfo("/ws/front/tests/browser/suites/mesh/points.ts");

    expect(screenshotPath(testInfo)).toStrictEqual(EXPECTED);
  });

  test("suite source file with Windows separators", () => {
    const testInfo = suiteTestInfo(String.raw`C:\ws\front\tests\browser\suites\mesh\points.ts`);

    expect(screenshotPath(testInfo)).toStrictEqual(EXPECTED);
  });
});
