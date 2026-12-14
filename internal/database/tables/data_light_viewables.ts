import type { DataIdentified } from "@ogw_front/types/identifiers";
import type { LightViewable } from "@ogw_front/types/data";
import type { TableDefinition } from "./table_definition";

// The light viewable of a data, apart from its row: every reader of the data table (the object tree, the
// Visibility) would otherwise copy the binary on each change, and wait for its writes
interface DataLightViewableRecord extends DataIdentified {
  binary_light_viewable: LightViewable;
}

const dataLightViewablesTable: TableDefinition = {
  name: "data_light_viewables",
  schema: "data_id",
};

export { dataLightViewablesTable };
export type { DataLightViewableRecord };
