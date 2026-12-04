import type { TableDefinition } from "./table_definition";

const modelComponentDataStyleTable: TableDefinition = {
  name: "model_component_datastyle",
  schema: "[viewer_id+id_model+id_component], [viewer_id+id_model]",
};

export { modelComponentDataStyleTable };
