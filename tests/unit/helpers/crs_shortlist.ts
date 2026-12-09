// Third party imports
import type { CRS } from "@geode/opengeodeweb-back/schema_types";

// An EPSG crs named after its code
function epsg(code: string): CRS {
  return { authority: "EPSG", code, name: `CRS ${code}` };
}

export { epsg };
