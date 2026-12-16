import type {
  CameraPositionId,
  DataStyleKey,
  ModelComponentStyleKey,
  ModelComponentTypeStyleKey,
  TreeviewConfigId,
  ViewerKeyed,
  ViewerStyleKey,
} from "./types";
import { type CameraPositionRecord, cameraPositionsTable } from "./tables/camera_positions";
import { type DataItem, dataTable } from "./tables/data";
import {
  type DataLightViewableRecord,
  dataLightViewablesTable,
} from "./tables/data_light_viewables";
import type {
  ModelComponentStyle,
  ModelComponentTypeStyle,
  ObjectStyle,
  ViewerStyle,
} from "@ogw_internal/stores/data_style/remote/types";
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

function dataLightViewablesDb(): Table<DataLightViewableRecord, DataId> {
  return liveTable(dataLightViewablesTable.name);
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
  dataLightViewablesDb,
  dataStyleDb,
  sceneStyleDb,
  treeviewConfigDb,
  writeTransaction,
};
export {
  modelComponentLightViewablesDb,
  modelComponentsDb,
  modelComponentsRelationDb,
  modelPhysicalPropertiesDb,
} from "./model_accessors";
