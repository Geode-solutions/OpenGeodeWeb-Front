import type { ColorRGBA, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { AttributeState } from "@ogw_internal/stores/data_style/remote/attribute_types";
import type { ColoringType } from "@ogw_front/types/attribute";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

type ModelSchemas = (typeof viewer_schemas)["opengeodeweb_viewer"]["model"];
type EdgesSchemas = ModelSchemas["surfaces" | "blocks"]["edges"];
type PointsSchemas = ModelSchemas["lines" | "surfaces" | "blocks"]["points"];
type ElementSchemas = EdgesSchemas | PointsSchemas;
type ElementRequestSchema =
  | ElementSchemas["visibility"]
  | ElementSchemas["color"]
  | EdgesSchemas["width"]
  | PointsSchemas["size"]
  | ElementSchemas["attribute"]["vertex"]["attribute"];

// The elements of a component that get their own style
type ElementKey = "points" | "edges";
// Points have a size, edges a width
type SizeKey = "size" | "width";
// A point size or an edge width
type ElementSize = number;

interface ElementStyle {
  visibility?: Visibility;
  size?: ElementSize;
  width?: ElementSize;
  coloring?: {
    active?: ColoringType;
    constant?: ColorRGBA;
    vertex?: AttributeState;
  };
}

interface ElementStyleConfig {
  viewerId: ViewerId;
  type: ModelComponentType;
  element: ElementKey;
  sizeKey: SizeKey;
  defaults: {
    visibility: Visibility;
    size: ElementSize;
    color: ColorRGBA;
  };
  schemas: {
    visibility: ElementRequestSchema;
    size: ElementRequestSchema;
    color: ElementRequestSchema;
    vertexAttribute: ElementRequestSchema;
  };
}

// Stores the element style of components
type ElementStyleMutation = (
  modelId: ModelId,
  componentIds: ModelComponentId[],
  values: ElementStyle,
) => Promise<void>;

// Sends the element style of components to the viewer, then stores it
type ElementStyleRequest = (
  modelId: ModelId,
  componentIds: ModelComponentId[],
  schema: ElementRequestSchema,
  values: StyleValues & { style: ElementStyle },
) => Promise<unknown>;

// The style of an element of a model, or of one of its components
type ElementStyleGetter<Value> = (modelId: ModelId, componentId?: ModelComponentId) => Value;

export type {
  ElementKey,
  ElementRequestSchema,
  ElementSize,
  ElementStyle,
  ElementStyleConfig,
  ElementStyleGetter,
  ElementStyleMutation,
  ElementStyleRequest,
  SizeKey,
};
