// oxlint-disable eslint/max-lines
import type { AttributeColorMap, AttributeRange, ColoringType } from "@ogw_front/types/attribute";
import type {
  AttributeName,
  AttributeRangeMaximum,
  AttributeRangeMinimum,
  ColorRGBA,
} from "@geode/opengeodeweb-viewer/schema_types";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { ComponentStyleFunctions } from "./visibility_dispatch";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { StyleValues } from "@ogw_internal/stores/data_style/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { dispatchToComponentTypes } from "./visibility";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleState } from "@ogw_internal/stores/data_style/state";
import { useModelCommonStyle } from "@ogw_internal/stores/data_style/model/common";

// The four per-component-type style composables (Surface/Line/Block/Corner) each expose a different, large set of methods (color, visibility, per-attribute-kind getters/setters...). This module only cares about looking a handful of them up dynamically by name (built into ATTRIBUTE_FUNCTIONS below), so a precise structural type for componentStyleFunctions isn't worth modelling here; `any` keeps the dynamic dispatch table honest about that.
interface AttributeAccessors {
  getName: (modelId: ModelId, componentId: ModelComponentId) => AttributeName | undefined;
  setName: (modelId: ModelId, componentIds: ModelComponentId[], name: AttributeName) => unknown;
  getRange: (modelId: ModelId, componentId: ModelComponentId) => AttributeRange;
  setRange: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ) => unknown;
  getColorMap: (modelId: ModelId, componentId: ModelComponentId) => AttributeColorMap | undefined;
  setColorMap: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    colorMap: AttributeColorMap,
  ) => unknown;
}

// The signatures below describe just the per-attribute-kind methods this module reads off each dynamically-typed composable (see the `any` in ComponentStyleFunctions above). `attributeFn` narrows one such method to its known signature so every downstream read/call is a real, checked type instead of `any`.
type AttributeNameFn = (
  modelId: ModelId,
  componentId: ModelComponentId,
) => AttributeName | undefined;
type SetAttributeNameFn = (
  modelId: ModelId,
  componentIds: ModelComponentId[],
  name: AttributeName,
) => unknown;
type AttributeRangeFn = (modelId: ModelId, componentId: ModelComponentId) => AttributeRange;
type SetAttributeRangeFn = (
  modelId: ModelId,
  componentIds: ModelComponentId[],
  minimum: AttributeRangeMinimum,
  maximum: AttributeRangeMaximum,
) => unknown;
type AttributeColorMapFn = (
  modelId: ModelId,
  componentId: ModelComponentId,
) => AttributeColorMap | undefined;
type SetAttributeColorMapFn = (
  modelId: ModelId,
  componentIds: ModelComponentId[],
  colorMap: AttributeColorMap,
) => unknown;
type DynamicStyleFunctions = Record<string, unknown>;

// oxlint-disable-next-line no-unnecessary-type-parameters -- Signature narrows a dynamically-looked-up method to its known call signature; see comment above.
function attributeFn<Signature>(method: unknown): Signature {
  // oxlint-disable-next-line no-unsafe-type-assertion -- narrowing a dynamically-looked-up method to its known call signature; see comment above.
  return method as Signature;
}

// Re-applies the attribute name, range and color map of `firstId` to every id in `componentIds`
async function applyAttributeAccessors(
  modelId: ModelId,
  componentIds: ModelComponentId[],
  firstId: ModelComponentId,
  accessors: AttributeAccessors,
): Promise<void> {
  const { getName, setName, getRange, setRange, getColorMap, setColorMap } = accessors;
  const name = getName(modelId, firstId);
  if (name === undefined || name === "") {
    return;
  }
  await setName(modelId, componentIds, name);
  const [minimum, maximum] = getRange(modelId, firstId);
  if (minimum !== undefined && maximum !== undefined) {
    await setRange(modelId, componentIds, minimum, maximum);
  }
  const colorMap = getColorMap(modelId, firstId);
  if (colorMap !== undefined && colorMap !== "") {
    await setColorMap(modelId, componentIds, colorMap);
  }
}

// oxlint-disable-next-line max-lines-per-function
function useModelColorStyle(
  viewerId: ViewerId,
  componentStyleFunctions: ComponentStyleFunctions,
): {
  getModelColor: (modelId: ModelId) => ColorRGBA | undefined;
  getModelActiveColoring: (modelId: ModelId) => unknown;
  getModelComponentColor: (modelId: ModelId, componentId: ModelComponentId) => unknown;
  getModelComponentEffectiveColor: (
    modelId: ModelId,
    componentId: ModelComponentId,
    type: ModelComponentType,
  ) => unknown;
  getModelComponentActiveColoring: (modelId: ModelId, componentId: ModelComponentId) => unknown;
  modelComponentTypeColor: (modelId: ModelId, type: ModelComponentType) => unknown;
  getModelComponentTypeActiveColoring: (modelId: ModelId, type: ModelComponentType) => unknown;
  setModelComponentTypeColor: (
    modelId: ModelId,
    type: ModelComponentType,
    color: ColorRGBA,
  ) => Promise<void>;
  setModelComponentTypeActiveColoring: (
    modelId: ModelId,
    type: ModelComponentType,
    activeColoring: ColoringType,
  ) => Promise<void>;
  setModelComponentActiveColoring: (
    modelId: ModelId,
    componentId: ModelComponentId,
    activeColoring: ColoringType,
  ) => Promise<void>;
  setModelComponentsColor: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    color: ColorRGBA | undefined,
    activeColoring?: ColoringType,
  ) => Promise<unknown[]>;
} {
  const dataStore = useDataStore();
  const dataStyleState = useDataStyleState(viewerId);
  const modelCommonStyle = useModelCommonStyle(viewerId);
  // oxlint-disable-next-line no-unsafe-type-assertion -- componentStyleFunctions is a dynamic dispatch table typed any by design; see ComponentStyleFunctions comment above.
  const Surface = componentStyleFunctions.Surface as DynamicStyleFunctions;
  // oxlint-disable-next-line no-unsafe-type-assertion -- componentStyleFunctions is a dynamic dispatch table typed any by design; see ComponentStyleFunctions comment above.
  const Line = componentStyleFunctions.Line as DynamicStyleFunctions;
  // oxlint-disable-next-line no-unsafe-type-assertion -- componentStyleFunctions is a dynamic dispatch table typed any by design; see ComponentStyleFunctions comment above.
  const Block = componentStyleFunctions.Block as DynamicStyleFunctions;
  // oxlint-disable-next-line no-unsafe-type-assertion -- componentStyleFunctions is a dynamic dispatch table typed any by design; see ComponentStyleFunctions comment above.
  const Corner = componentStyleFunctions.Corner as DynamicStyleFunctions;
  const ATTRIBUTE_FUNCTIONS: Record<
    ModelComponentType,
    Record<ColoringType, AttributeAccessors>
  > = {
    Surface: {
      vertex: {
        getName: attributeFn<AttributeNameFn>(Surface.modelSurfacesVertexAttributeName),
        setName: attributeFn<SetAttributeNameFn>(Surface.setModelSurfacesVertexAttributeName),
        getRange: attributeFn<AttributeRangeFn>(Surface.modelSurfacesVertexAttributeRange),
        setRange: attributeFn<SetAttributeRangeFn>(Surface.setModelSurfacesVertexAttributeRange),
        getColorMap: attributeFn<AttributeColorMapFn>(Surface.modelSurfacesVertexAttributeColorMap),
        setColorMap: attributeFn<SetAttributeColorMapFn>(
          Surface.setModelSurfacesVertexAttributeColorMap,
        ),
      },
      polygon: {
        getName: attributeFn<AttributeNameFn>(Surface.modelSurfacesPolygonAttributeName),
        setName: attributeFn<SetAttributeNameFn>(Surface.setModelSurfacesPolygonAttributeName),
        getRange: attributeFn<AttributeRangeFn>(Surface.modelSurfacesPolygonAttributeRange),
        setRange: attributeFn<SetAttributeRangeFn>(Surface.setModelSurfacesPolygonAttributeRange),
        getColorMap: attributeFn<AttributeColorMapFn>(
          Surface.modelSurfacesPolygonAttributeColorMap,
        ),
        setColorMap: attributeFn<SetAttributeColorMapFn>(
          Surface.setModelSurfacesPolygonAttributeColorMap,
        ),
      },
    },
    Line: {
      vertex: {
        getName: attributeFn<AttributeNameFn>(Line.modelLinesVertexAttributeName),
        setName: attributeFn<SetAttributeNameFn>(Line.setModelLinesVertexAttributeName),
        getRange: attributeFn<AttributeRangeFn>(Line.modelLinesVertexAttributeRange),
        setRange: attributeFn<SetAttributeRangeFn>(Line.setModelLinesVertexAttributeRange),
        getColorMap: attributeFn<AttributeColorMapFn>(Line.modelLinesVertexAttributeColorMap),
        setColorMap: attributeFn<SetAttributeColorMapFn>(Line.setModelLinesVertexAttributeColorMap),
      },
      edge: {
        getName: attributeFn<AttributeNameFn>(Line.modelLinesEdgeAttributeName),
        setName: attributeFn<SetAttributeNameFn>(Line.setModelLinesEdgeAttributeName),
        getRange: attributeFn<AttributeRangeFn>(Line.modelLinesEdgeAttributeRange),
        setRange: attributeFn<SetAttributeRangeFn>(Line.setModelLinesEdgeAttributeRange),
        getColorMap: attributeFn<AttributeColorMapFn>(Line.modelLinesEdgeAttributeColorMap),
        setColorMap: attributeFn<SetAttributeColorMapFn>(Line.setModelLinesEdgeAttributeColorMap),
      },
    },
    Block: {
      vertex: {
        getName: attributeFn<AttributeNameFn>(Block.modelBlocksVertexAttributeName),
        setName: attributeFn<SetAttributeNameFn>(Block.setModelBlocksVertexAttributeName),
        getRange: attributeFn<AttributeRangeFn>(Block.modelBlocksVertexAttributeRange),
        setRange: attributeFn<SetAttributeRangeFn>(Block.setModelBlocksVertexAttributeRange),
        getColorMap: attributeFn<AttributeColorMapFn>(Block.modelBlocksVertexAttributeColorMap),
        setColorMap: attributeFn<SetAttributeColorMapFn>(
          Block.setModelBlocksVertexAttributeColorMap,
        ),
      },
      polyhedron: {
        getName: attributeFn<AttributeNameFn>(Block.modelBlocksPolyhedronAttributeName),
        setName: attributeFn<SetAttributeNameFn>(Block.setModelBlocksPolyhedronAttributeName),
        getRange: attributeFn<AttributeRangeFn>(Block.modelBlocksPolyhedronAttributeRange),
        setRange: attributeFn<SetAttributeRangeFn>(Block.setModelBlocksPolyhedronAttributeRange),
        getColorMap: attributeFn<AttributeColorMapFn>(Block.modelBlocksPolyhedronAttributeColorMap),
        setColorMap: attributeFn<SetAttributeColorMapFn>(
          Block.setModelBlocksPolyhedronAttributeColorMap,
        ),
      },
    },
    Corner: {
      vertex: {
        getName: attributeFn<AttributeNameFn>(Corner.modelCornersVertexAttributeName),
        setName: attributeFn<SetAttributeNameFn>(Corner.setModelCornersVertexAttributeName),
        getRange: attributeFn<AttributeRangeFn>(Corner.modelCornersVertexAttributeRange),
        setRange: attributeFn<SetAttributeRangeFn>(Corner.setModelCornersVertexAttributeRange),
        getColorMap: attributeFn<AttributeColorMapFn>(Corner.modelCornersVertexAttributeColorMap),
        setColorMap: attributeFn<SetAttributeColorMapFn>(
          Corner.setModelCornersVertexAttributeColorMap,
        ),
      },
    },
  };
  function getModelComponentColor(modelId: ModelId, componentId: ModelComponentId): unknown {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    const coloring = dataStyleState.getComponentStyle(modelId, componentId).coloring as StyleValues;
    return coloring.constant;
  }
  function modelComponentTypeColor(modelId: ModelId, type: ModelComponentType): unknown {
    const groupStyle = dataStyleState.getModelComponentTypeStyle(modelId, type);
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    const groupColoring = groupStyle.coloring as StyleValues;
    // oxlint-disable-next-line no-unsafe-type-assertion -- style values are stored as loosely-typed StyleValues records; see StyleValues definition.
    const typeStyle = dataStyleState.getStyle(modelId)[`${type.toLowerCase()}s`] as StyleValues;
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    const typeColoring = typeStyle.coloring as StyleValues;
    return groupColoring.constant ?? typeColoring.constant;
  }
  function getModelComponentEffectiveColor(
    modelId: ModelId,
    componentId: ModelComponentId,
    type: ModelComponentType,
  ): unknown {
    const individualColor = getModelComponentColor(modelId, componentId);
    if (individualColor !== undefined) {
      return individualColor;
    }
    return modelComponentTypeColor(modelId, type);
  }
  function getModelComponentActiveColoring(
    modelId: ModelId,
    componentId: ModelComponentId,
  ): unknown {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    const coloring = dataStyleState.getComponentStyle(modelId, componentId).coloring as StyleValues;
    return coloring.active;
  }
  function getModelComponentTypeActiveColoring(
    modelId: ModelId,
    type: ModelComponentType,
  ): unknown {
    const groupStyle = dataStyleState.getModelComponentTypeStyle(modelId, type);
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    const groupColoring = groupStyle.coloring as StyleValues;
    // oxlint-disable-next-line no-unsafe-type-assertion -- style values are stored as loosely-typed StyleValues records; see StyleValues definition.
    const typeStyle = dataStyleState.getStyle(modelId)[`${type.toLowerCase()}s`] as StyleValues;
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    const typeColoring = typeStyle.coloring as StyleValues;
    return groupColoring.active ?? typeColoring.active;
  }
  async function setModelComponentsColor(
    modelId: ModelId,
    componentIds: ModelComponentId[],
    color: ColorRGBA | undefined,
    activeColoring = "constant",
  ): Promise<unknown[]> {
    await modelCommonStyle.mutateComponentStyles(modelId, componentIds, {
      coloring: {
        constant: color,
        active: activeColoring,
      },
    });
    return dispatchToComponentTypes(
      modelId,
      componentIds,
      "Color",
      {
        componentStyleFunctions,
      },
      color,
      activeColoring,
    );
  }
  async function setModelComponentTypeColor(
    modelId: ModelId,
    type: ModelComponentType,
    color: ColorRGBA,
  ): Promise<void> {
    await modelCommonStyle.mutateModelComponentTypeStyle(modelId, type, {
      coloring: {
        constant: color,
        active: "constant",
      },
    });
    const idsForType = await dataStore.getMeshComponentGeodeIds(modelId, type);
    if (idsForType.length === 0) {
      return;
    }
    await setModelComponentsColor(modelId, idsForType, color);
  }
  async function setModelComponentTypeActiveColoring(
    modelId: ModelId,
    type: ModelComponentType,
    activeColoring: ColoringType,
  ): Promise<void> {
    await modelCommonStyle.mutateModelComponentTypeStyle(modelId, type, {
      coloring: {
        active: activeColoring,
      },
    });
    const idsForType = await dataStore.getMeshComponentGeodeIds(modelId, type);
    if (idsForType.length === 0) {
      return;
    }
    if (activeColoring === "random" || activeColoring === "constant") {
      await setModelComponentsColor(modelId, idsForType, undefined, activeColoring);
      return;
    }
    await modelCommonStyle.mutateComponentStyles(modelId, idsForType, {
      coloring: {
        active: activeColoring,
      },
    });
    const attributeFunctions = ATTRIBUTE_FUNCTIONS[type]?.[activeColoring];
    if (attributeFunctions === undefined) {
      return;
    }
    const [firstId] = idsForType;
    if (firstId === undefined) {
      return;
    }
    await applyAttributeAccessors(modelId, idsForType, firstId, attributeFunctions);
  }
  async function setModelComponentActiveColoring(
    modelId: ModelId,
    componentId: ModelComponentId,
    activeColoring: ColoringType,
  ): Promise<void> {
    await modelCommonStyle.mutateComponentStyle(modelId, componentId, {
      coloring: {
        active: activeColoring,
      },
    });
    if (activeColoring === "random" || activeColoring === "constant") {
      await setModelComponentsColor(modelId, [componentId], undefined, activeColoring);
      return;
    }
    const type = await dataStore.meshComponentType(modelId, componentId);
    if (type === undefined) {
      return;
    }
    const attributeFunctions = ATTRIBUTE_FUNCTIONS[type]?.[activeColoring];
    if (attributeFunctions === undefined) {
      return;
    }
    await applyAttributeAccessors(modelId, [componentId], componentId, attributeFunctions);
  }
  function getModelColor(modelId: ModelId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return (dataStyleState.getStyle(modelId).coloring as StyleValues).constant as
      | ColorRGBA
      | undefined;
  }
  function getModelActiveColoring(modelId: ModelId): unknown {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return (dataStyleState.getStyle(modelId).coloring as StyleValues).active;
  }
  return {
    getModelColor,
    getModelActiveColoring,
    getModelComponentColor,
    getModelComponentEffectiveColor,
    getModelComponentActiveColoring,
    modelComponentTypeColor,
    getModelComponentTypeActiveColoring,
    setModelComponentTypeColor,
    setModelComponentTypeActiveColoring,
    setModelComponentActiveColoring,
    setModelComponentsColor,
  };
}
export { useModelColorStyle };
