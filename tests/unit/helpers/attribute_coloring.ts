import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";

const ATTRIBUTE_NAME = "pressure";

// A coloring by an attribute of the given element, with a stored no-data color unless none is given
function attributeColoring(element: string, noDataColor?: ColorRGBA): StyleValues {
  const state: StyleValues = { name: ATTRIBUTE_NAME, item: 0, storedConfigs: {} };
  if (noDataColor !== undefined) {
    state.storedConfigs = {
      [ATTRIBUTE_NAME]: { lastItem: 0, "0": { no_data_color: noDataColor } },
    };
  }
  return { active: element, [element]: state };
}

export { attributeColoring };
