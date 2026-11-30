import type { TableDefinition } from "./table_definition";

const modelComponentDataStyleTable: TableDefinition = {
  name: "model_component_datastyle",
  schema: "[scene_id+id_model+id_component], [scene_id+id_model]",
};

export { modelComponentDataStyleTable };
