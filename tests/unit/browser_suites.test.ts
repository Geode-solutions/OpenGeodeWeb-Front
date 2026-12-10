// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { suiteFiles } from "@ogw_tests/unit/helpers/browser_suites";
import { suites } from "@ogw_tests/browser/suites/index";

// The suites only use Playwright when they register their tests
vi.mock(import("@playwright/test"), () => ({}));

describe("browser suites index", () => {
  test("lists every suite file", () => {
    expect(Object.keys(suites).toSorted()).toStrictEqual(suiteFiles());
  });
});
