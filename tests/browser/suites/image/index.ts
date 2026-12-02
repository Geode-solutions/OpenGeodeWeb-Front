// The image suites, by their path in tests/browser/suites without .ts (see ../index.ts)

// Local imports
import { registerTests as rasterImage } from "./raster_image";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

const suites: Record<string, (runtime: SuiteRuntime) => void> = {
  "image/raster_image": rasterImage,
};

export { suites };
