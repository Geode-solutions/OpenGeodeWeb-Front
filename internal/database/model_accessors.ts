import type { ModelComponentKey, ModelPhysicalPropertyKey } from "./types";
import {
  type ModelComponentLightViewableRecord,
  modelComponentLightViewablesTable,
} from "./tables/model_component_light_viewables";
import { type ModelComponentRecord, modelComponentsTable } from "./tables/model_components";
import {
  type ModelComponentRelationRecord,
  modelComponentsRelationTable,
} from "./tables/model_components_relation";
import {
  type ModelPhysicalPropertyRecord,
  modelPhysicalPropertiesTable,
} from "./tables/model_physical_properties";
import type { Table } from "dexie";
import { liveTable } from "./database";

// One accessor per table of the model details: its row and key types are written once, here
function modelComponentsDb(): Table<ModelComponentRecord, ModelComponentKey> {
  return liveTable(modelComponentsTable.name);
}

function modelComponentLightViewablesDb(): Table<
  ModelComponentLightViewableRecord,
  ModelComponentKey
> {
  return liveTable(modelComponentLightViewablesTable.name);
}

function modelComponentsRelationDb(): Table<ModelComponentRelationRecord, string> {
  return liveTable(modelComponentsRelationTable.name);
}

// Keyed by [data_id, name]
function modelPhysicalPropertiesDb(): Table<ModelPhysicalPropertyRecord, ModelPhysicalPropertyKey> {
  return liveTable(modelPhysicalPropertiesTable.name);
}

export {
  modelComponentLightViewablesDb,
  modelComponentsDb,
  modelComponentsRelationDb,
  modelPhysicalPropertiesDb,
};
