import type {
  CameraPositionId,
  DataStyleKey,
  ModelComponentStyleKey,
  ModelComponentTypeStyleKey,
  ModelPhysicalPropertyKey,
  TreeviewConfigId,
  ViewerKeyed,
  ViewerStyleKey,
} from "./types";
import { type CameraPositionRecord, cameraPositionsTable } from "./tables/camera_positions";
import { type DataItem, dataTable } from "./tables/data";
import { type ModelComponentRecord, modelComponentsTable } from "./tables/model_components";
import {
  type ModelComponentRelationRecord,
  modelComponentsRelationTable,
} from "./tables/model_components_relation";
import type {
  ModelComponentStyle,
  ModelComponentTypeStyle,
  ObjectStyle,
  ViewerStyle,
} from "@ogw_internal/stores/data_style/types";
import {
  type ModelPhysicalPropertyRecord,
  modelPhysicalPropertiesTable,
} from "./tables/model_physical_properties";
import { type TreeviewConfigRecord, treeviewConfigTable } from "./tables/treeview_config";
import { currentInstance, liveTable } from "./database";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { Table } from "dexie";
import { dataStyleTable } from "./tables/data_style";
import { modelComponentDataStyleTable } from "./tables/model_component_datastyle";
import { modelComponentTypeDataStyleTable } from "./tables/model_component_type_datastyle";
import { sceneStyleTable } from "./tables/scene_style";

// One accessor per table: its row and key types are written once, here
function dataDb(): Table<DataItem, DataId> {
  return liveTable(dataTable.name);
}

function modelComponentsDb(): Table<ModelComponentRecord, string> {
  return liveTable(modelComponentsTable.name);
}

function modelComponentsRelationDb(): Table<ModelComponentRelationRecord, string> {
  return liveTable(modelComponentsRelationTable.name);
}

// Keyed by [data_id, name]
function modelPhysicalPropertiesDb(): Table<ModelPhysicalPropertyRecord, ModelPhysicalPropertyKey> {
  return liveTable(modelPhysicalPropertiesTable.name);
}

function dataStyleDb(): Table<ViewerKeyed<ObjectStyle>, DataStyleKey> {
  return liveTable(dataStyleTable.name);
}

// Keyed by [viewer_id, id_model, id_component]
function componentDataStyleDb(): Table<ViewerKeyed<ModelComponentStyle>, ModelComponentStyleKey> {
  return liveTable(modelComponentDataStyleTable.name);
}

// Keyed by [viewer_id, id_model, type]
function componentTypeDataStyleDb(): Table<
  ViewerKeyed<ModelComponentTypeStyle>,
  ModelComponentTypeStyleKey
> {
  return liveTable(modelComponentTypeDataStyleTable.name);
}

function sceneStyleDb(): Table<ViewerKeyed<ViewerStyle>, ViewerStyleKey> {
  return liveTable(sceneStyleTable.name);
}

// Keyed by an auto-incremented number
function cameraPositionsDb(): Table<CameraPositionRecord, CameraPositionId> {
  return liveTable(cameraPositionsTable.name);
}

function treeviewConfigDb(): Table<TreeviewConfigRecord, TreeviewConfigId> {
  return liveTable(treeviewConfigTable.name);
}

// Runs `scope` in one read-write transaction over `tables`: its writes all apply, or none do.
// Only database calls may be awaited inside `scope`, or Dexie commits the transaction early.
async function writeTransaction<Result>(
  tables: readonly Table[],
  scope: () => Promise<Result>,
): Promise<Result> {
  const result = await currentInstance().transaction("rw", [...tables], scope);
  return result;
}

export {
  cameraPositionsDb,
  componentDataStyleDb,
  componentTypeDataStyleDb,
  dataDb,
  dataStyleDb,
  modelComponentsDb,
  modelComponentsRelationDb,
  modelPhysicalPropertiesDb,
  sceneStyleDb,
  treeviewConfigDb,
  writeTransaction,
};
