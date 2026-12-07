// Node imports
import fs from "node:fs";
import path from "node:path";

// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { suites } from "@ogw_tests/browser/suites/index";

// The suites only use Playwright when they register their tests
vi.mock(import("@playwright/test"), () => ({}));

const TS_EXTENSION = ".ts";
const suitesFolder = path.resolve(import.meta.dirname, "..", "browser", "suites");

function suiteFiles(): string[] {
  return fs
    .readdirSync(suitesFolder, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(TS_EXTENSION) && path.basename(file) !== `index${TS_EXTENSION}`)
    .map((file) => file.slice(0, -TS_EXTENSION.length).split(path.sep).join("/"))
    .toSorted();
}

describe("browser suites index", () => {
  test("lists every suite file", () => {
    expect(Object.keys(suites).toSorted()).toStrictEqual(suiteFiles());
  });
});
