// Node imports
import fs from "node:fs";
import path from "node:path";

// Local imports
import type { screenshotPath } from "@ogw_tests/browser/helpers/screenshot_path";

const TS_EXTENSION = ".ts";
const suitesFolder = path.resolve(import.meta.dirname, "..", "..", "browser", "suites");
const TEST_DIR = "/app/tests/browser/tests";
// The declaration order kept by the test of ../../browser/helpers/app_test.ts (see ../../browser/helpers/screenshot_order.ts)
const SCREENSHOT_INDEX_ANNOTATION = "screenshotIndex";

function suiteFiles(): string[] {
  return fs
    .readdirSync(suitesFolder, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(TS_EXTENSION) && path.basename(file) !== `index${TS_EXTENSION}`)
    .map((file) => file.slice(0, -TS_EXTENSION.length).split(path.sep).join("/"))
    .toSorted();
}

function suiteTestInfo(file: string): Parameters<typeof screenshotPath>[0] {
  return {
    annotations: [{ type: SCREENSHOT_INDEX_ANNOTATION, description: "2" }],
    file,
    project: { testDir: TEST_DIR },
    title: "the points",
    titlePath: ["", "Points", "load", "the points"],
  };
}

export { suiteFiles, suiteTestInfo };
