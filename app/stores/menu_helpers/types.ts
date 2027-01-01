import type {
  GeodeObjectType,
  ViewerObjectType,
} from "@geode/opengeodeweb-microservice/data_types";
import type { Component } from "vue";

type MenuItems = Component[];

// The mesh type of a model component: the menus of a component or component type are chosen by it
type ModelComponentMenuType = "Corner" | "Line" | "Surface" | "Block";

// What the menus of an entry are chosen by: its viewer_object_type and geode_object_type, or keys when it is not a data
type MenuViewerObjectType =
  | ViewerObjectType
  | "scene"
  | "basemap"
  | "topography"
  | "model_component"
  | "model_component_type";
type MenuObjectType =
  | GeodeObjectType
  | ModelComponentMenuType
  | "scene"
  | "Basemap"
  | "Map"
  | "Topography";

// The menu items of each object type of a viewer object type
type MenusByObjectType = Partial<Record<MenuObjectType, MenuItems>>;

export type {
  MenuItems,
  MenuObjectType,
  MenusByObjectType,
  MenuViewerObjectType,
  ModelComponentMenuType,
};
