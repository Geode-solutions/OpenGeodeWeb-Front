// Node imports

// Third party imports
import { describe, expect, test } from "vitest";

// Local imports
import { screenshotPath } from "@ogw_tests/browser/helpers/screenshot_path";
import { suiteTestInfo } from "@ogw_tests/unit/helpers/browser_suites";

const EXPECTED = ["mesh", "points.test.ts", "002-load-the-points.png"];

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
