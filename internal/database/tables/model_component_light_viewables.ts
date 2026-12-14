import type { DataIdentified, GeodeIdentified } from "@ogw_front/types/identifiers";
import type { LightViewable } from "@ogw_front/types/data";
import type { TableDefinition } from "./table_definition";

// The simplified light viewable of a mesh component, once the back computed it. Apart from the components:
// Their rows are read on every visibility change, and must neither wait for these writes nor carry them
interface ModelComponentLightViewableRecord extends DataIdentified, GeodeIdentified {
  binary_light_viewable: LightViewable;
}

const modelComponentLightViewablesTable: TableDefinition = {
  name: "model_component_light_viewables",
  schema: "[data_id+geode_id], data_id",
};

export { modelComponentLightViewablesTable };
export type { ModelComponentLightViewableRecord };
