// The viewer_tools suites, by their path in tests/browser/suites without .ts (see ../index.ts)

// Local imports
import { registerTests as camera } from "./camera";
import { registerTests as clipping } from "./clipping";
import { registerTests as filters } from "./filters";
import { registerTests as picking } from "./picking";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

const suites: Record<string, (runtime: SuiteRuntime) => void> = {
  "viewer_tools/camera": camera,
  "viewer_tools/clipping": clipping,
  "viewer_tools/filters": filters,
  "viewer_tools/picking": picking,
};

export { suites };
