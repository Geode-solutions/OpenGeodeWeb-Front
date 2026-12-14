import type {
  AttributeColorMap,
  AttributeRange,
  AttributeTimeStep,
} from "@ogw_front/types/attribute";
import type {
  AttributeItem,
  AttributeName,
  AttributeRangeMaximum,
  AttributeRangeMinimum,
  ColorRGBA,
} from "@geode/opengeodeweb-viewer/schema_types";
import type {
  AttributeStoredConfig,
  ValidAttributeInput,
} from "@ogw_internal/stores/data_style/remote/attribute_types";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { NonEmptyArray } from "@ogw_front/utils/arrays";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

type ModelSchemas = (typeof viewer_schemas)["opengeodeweb_viewer"]["model"];
type ComponentAttributeSchema =
  | ModelSchemas["corners"]["attribute"]["vertex"]["attribute"]
  | ModelSchemas["lines"]["attribute"]["vertex" | "edge"]["attribute"]
  | ModelSchemas["surfaces"]["attribute"]["vertex" | "polygon"]["attribute"]
  | ModelSchemas["blocks"]["attribute"]["vertex" | "polyhedron"]["attribute"];

// The element of the components an attribute colors
type AttributeElement = "vertex" | "edge" | "polygon" | "polyhedron";

type ComponentIds = NonEmptyArray<ModelComponentId>;

// How the components of one type store their coloring
interface ComponentAttributeConfig {
  viewerId: ViewerId;
  schema: ComponentAttributeSchema;
  element: AttributeElement;
  coloring: (modelId: ModelId, componentId?: ModelComponentId) => StyleValues;
  mutateColoring: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    values: StyleValues,
  ) => Promise<void>;
  mutateTypeColoring: (modelId: ModelId, values: StyleValues) => Promise<void>;
  typeComponentIds: (modelId: ModelId) => Promise<ModelComponentId[]>;
}

// The attribute coloring of a component, or of the components of the type
type AttributeGetter<Value> = (modelId: ModelId, componentId?: ModelComponentId) => Value;

// True when the attribute was sent to the viewer, so the caller knows a render is needed
type AttributeSetter<Value> = (
  modelId: ModelId,
  componentIds: ComponentIds,
  value: Value,
) => Promise<boolean>;

type StoredConfigGetter = (
  modelId: ModelId,
  componentId: ModelComponentId | undefined,
  name: AttributeName | undefined,
  item: AttributeItem,
) => AttributeStoredConfig;

interface ComponentAttribute {
  name: AttributeGetter<AttributeName | undefined>;
  item: AttributeGetter<AttributeItem>;
  range: AttributeGetter<AttributeRange>;
  colorMap: AttributeGetter<AttributeColorMap | undefined>;
  noDataColor: AttributeGetter<ColorRGBA>;
  timeStep: AttributeGetter<AttributeTimeStep | undefined>;
  storedConfig: StoredConfigGetter;
  setAttribute: (
    modelId: ModelId,
    componentIds: ComponentIds,
    input: ValidAttributeInput,
  ) => Promise<unknown>;
  setName: AttributeSetter<AttributeName>;
  setItem: AttributeSetter<AttributeItem>;
  setTimeStep: AttributeSetter<AttributeTimeStep>;
  setRange: (
    modelId: ModelId,
    componentIds: ComponentIds,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ) => Promise<boolean>;
  setColorMap: AttributeSetter<AttributeColorMap>;
  setNoDataColor: AttributeSetter<ColorRGBA>;
}

export type {
  AttributeGetter,
  AttributeSetter,
  ComponentAttribute,
  ComponentAttributeConfig,
  ComponentIds,
  StoredConfigGetter,
};
