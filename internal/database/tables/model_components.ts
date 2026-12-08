import type { DataIdentified, GeodeIdentified } from "@ogw_front/types/identifiers";
import type {
  ModelComponentBlockId,
  ModelComponentName,
  ModelComponentType,
} from "@ogw_front/types/model";
import type { TableDefinition } from "./table_definition";

interface ModelComponentRecord extends DataIdentified, GeodeIdentified {
  type: ModelComponentType;
  block_id: ModelComponentBlockId;
  name: ModelComponentName;
  is_active: boolean;
}

const modelComponentsTable: TableDefinition = {
  name: "model_components",
  schema: "[data_id+geode_id], data_id, [data_id+type], block_id, name, is_active",
};

export { modelComponentsTable };
export type { ModelComponentRecord };
