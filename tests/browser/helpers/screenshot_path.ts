// Where the apps built on this layer store the screenshot taken at the end of each test (see ./app_test.ts):
// Screenshots/<test file path>/<index>-<test name>.png, relative to the pathTemplate of their Playwright config (the
// Index is the declaration order of the test, see ./screenshot_order.ts)

// Node imports
import path from "node:path";

// Third party imports
import type { TestInfo } from "@playwright/test";

// Local imports
import { type IndexedTestInfo, screenshotFileName, screenshotIndex } from "./screenshot_order";

const SUITE_TEST_FILE_EXTENSION = ".test.ts";
// Suite files of this layer (sources or built), where the tests of its suites are located
const SUITE_FILE_REGEX = /tests[/\\]browser[/\\]suites[/\\](?<suite>.+)\.[jt]s$/u;

// The fields of the Playwright TestInfo the path depends on
type ScreenshotTestInfo = IndexedTestInfo &
  Pick<TestInfo, "file" | "titlePath"> & {
    project: Pick<TestInfo["project"], "testDir">;
  };

// Same as Playwright's {testName}: every ASCII character except letters, digits and "-" becomes "-"
function sanitizeForFilePath(name: string): string {
  return name.replaceAll(/[^\dA-Za-z\u0080-￿-]+/gu, "-");
}

// The shared suites (one describe each, see ../suites/index.ts) keep the folders of their test files here,
// Tests/browser/tests/<suite>.test.ts; the other tests keep their path in the test folder of the app
function screenshotPath(testInfo: ScreenshotTestInfo): string[] {
  const titles = testInfo.titlePath.slice(1);
  const index = screenshotIndex(testInfo);
  const suite = SUITE_FILE_REGEX.exec(testInfo.file)?.groups?.suite;
  if (suite !== undefined) {
    return [
      ...`${suite.replaceAll("\\", "/")}${SUITE_TEST_FILE_EXTENSION}`.split("/"),
      `${screenshotFileName(index, sanitizeForFilePath(titles.slice(1).join(" ")))}.png`,
    ];
  }
  return [
    ...path.relative(testInfo.project.testDir, testInfo.file).split(path.sep),
    `${screenshotFileName(index, sanitizeForFilePath(titles.join(" ")))}.png`,
  ];
}

// The light view twin of the screenshot of a test: <index>-<test name>-light.png
function lightScreenshotPath(testInfo: TestInfo): string[] {
  const remotePath = screenshotPath(testInfo);
  const fileName = remotePath.at(-1) ?? "";
  return [...remotePath.slice(0, -1), fileName.replace(/\.png$/u, "-light.png")];
}

export { lightScreenshotPath, screenshotPath };
