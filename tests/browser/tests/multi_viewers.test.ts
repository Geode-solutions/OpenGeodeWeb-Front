// Local imports
import { loadTestDatas } from "@ogw_tests/browser/shim/load";
import { registerTests } from "@ogw_tests/browser/suites/multi_viewers";
import { showLayoutSwitcher } from "@ogw_tests/browser/utils/app";
import { test } from "@ogw_tests/browser/shim/fixtures";

showLayoutSwitcher();
registerTests({ test, loadTestDatas });
