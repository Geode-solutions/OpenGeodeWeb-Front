import type { TableDefinition } from "./table_definition";

const modelComponentTypeDataStyleTable: TableDefinition = {
  name: "model_component_type_datastyle",
  schema: "[viewer_id+id_model+type], [viewer_id+id_model]",
};

export { modelComponentTypeDataStyleTable };
