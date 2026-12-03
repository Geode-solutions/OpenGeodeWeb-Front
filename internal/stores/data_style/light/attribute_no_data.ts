import type { AttributeState } from "@ogw_internal/stores/data_style/remote/attribute_types";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";

// The colorings drawn with their constant color; any other active coloring is an attribute
const CONSTANT_COLORINGS = new Set([undefined, "constant", "random"]);

// The no-data color stored for the active attribute of a coloring, its item's, else the default one
function activeNoDataColor(coloring: StyleValues, active: string): ColorRGBA {
  // oxlint-disable-next-line no-unsafe-type-assertion -- an attribute coloring stores an AttributeState under its element.
  const state = coloring[active] as AttributeState | undefined;
  if (state?.name === undefined) {
    return DEFAULT_NO_DATA_COLOR;
  }
  const configs = state.storedConfigs?.[state.name];
  const item = state.item ?? configs?.lastItem ?? 0;
  return configs?.[String(item)]?.no_data_color ?? DEFAULT_NO_DATA_COLOR;
}

// The light view has no attribute: an element (or component) style colored by an attribute shows its no-data
// Color, others their constant one
function lightColorOf(style: StyleValues | undefined): ColorRGBA | undefined {
  // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
  const coloring = style?.coloring as StyleValues | undefined;
  if (coloring === undefined) {
    return undefined;
  }
  // oxlint-disable-next-line no-unsafe-type-assertion -- the active coloring is a name or undefined.
  const active = coloring.active as string | undefined;
  if (CONSTANT_COLORINGS.has(active) || active === undefined) {
    // oxlint-disable-next-line no-unsafe-type-assertion -- a constant coloring is a ColorRGBA.
    return coloring.constant as ColorRGBA | undefined;
  }
  return activeNoDataColor(coloring, active);
}

export { lightColorOf };
