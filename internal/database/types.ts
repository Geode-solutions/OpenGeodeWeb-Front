import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { PhysicalProperty } from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

// A table of the database, by the store name Dexie knows it by
type TableName = string;

// The Dexie schema of a table: its primary key then its indexes, such as "++id, name"
type SchemaDefinition = string;

// The tables of a database version, each with its Dexie schema
type TableSchemas = Record<TableName, SchemaDefinition>;

// A version of the database schema, as Dexie numbers it
type DatabaseVersion = number;

// A saved camera position, by the id the database gives it
type CameraPositionId = number;

// The name the user gives a saved camera position
type CameraPositionName = string;

// The record of the object tree configuration of a viewer, keyed by the viewer
type TreeviewConfigId = ViewerId;

// The style tables are keyed by viewer: the same data can be styled differently in two viewers
type ViewerKeyed<Row> = Row & { viewer_id: ViewerId };

// The key of a model component row: its model and its component
type ModelComponentKey = [ModelId, ModelComponentId];

// The key of a scene style row: its viewer
type ViewerStyleKey = ViewerId;

// The key of a data style row: its viewer and its data
type DataStyleKey = [ViewerId, DataId];

// The key of a model component style row: its viewer, its model and its component
type ModelComponentStyleKey = [ViewerId, ModelId, ModelComponentId];

// The key of a model component type style row: its viewer, its model and its component type
type ModelComponentTypeStyleKey = [ViewerId, ModelId, ModelComponentType];

// The key of a model physical property row: its model and the name of the property
type ModelPhysicalPropertyKey = [ModelId, PhysicalProperty["name"]];

// The schema of the database as it is open: its version and the tables of that version
interface CurrentSchema {
  currentVersion: DatabaseVersion;
  currentStores: TableSchemas;
}

export type {
  CameraPositionId,
  CameraPositionName,
  CurrentSchema,
  DataStyleKey,
  DatabaseVersion,
  ModelComponentKey,
  ModelComponentStyleKey,
  ModelComponentTypeStyleKey,
  ModelPhysicalPropertyKey,
  ViewerKeyed,
  ViewerStyleKey,
  SchemaDefinition,
  TableName,
  TableSchemas,
  TreeviewConfigId,
};
