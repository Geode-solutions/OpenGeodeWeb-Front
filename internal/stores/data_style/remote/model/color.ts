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
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { dispatchToComponentTypes } from "./visibility";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";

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
function useRemoteModelColorStyle(
  viewerId: ViewerId,
  componentStyleFunctions: ComponentStyleFunctions,
): {
  getModelRemoteColor: (modelId: ModelId) => ColorRGBA | undefined;
  getModelRemoteActiveColoring: (modelId: ModelId) => unknown;
  getModelComponentRemoteColor: (modelId: ModelId, componentId: ModelComponentId) => unknown;
  getModelComponentRemoteEffectiveColor: (
    modelId: ModelId,
    componentId: ModelComponentId,
    type: ModelComponentType,
  ) => unknown;
  getModelComponentRemoteActiveColoring: (
    modelId: ModelId,
    componentId: ModelComponentId,
  ) => unknown;
  modelComponentTypeRemoteColor: (modelId: ModelId, type: ModelComponentType) => unknown;
  getModelComponentTypeRemoteActiveColoring: (
    modelId: ModelId,
    type: ModelComponentType,
  ) => unknown;
  setModelComponentTypeRemoteColor: (
    modelId: ModelId,
    type: ModelComponentType,
    color: ColorRGBA,
  ) => Promise<void>;
  setModelComponentTypeRemoteActiveColoring: (
    modelId: ModelId,
    type: ModelComponentType,
    activeColoring: ColoringType,
  ) => Promise<void>;
  setModelComponentRemoteActiveColoring: (
    modelId: ModelId,
    componentId: ModelComponentId,
    activeColoring: ColoringType,
  ) => Promise<void>;
  setModelComponentsRemoteColor: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    color: ColorRGBA | undefined,
    activeColoring?: ColoringType,
  ) => Promise<unknown[]>;
} {
  const dataStore = useDataStore();
  const dataStyleState = useRemoteDataStyleState(viewerId);
  const modelCommonStyle = useRemoteModelCommonStyle(viewerId);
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
        getName: attributeFn<AttributeNameFn>(Surface.modelSurfacesRemoteVertexAttributeName),
        setName: attributeFn<SetAttributeNameFn>(Surface.setModelSurfacesRemoteVertexAttributeName),
        getRange: attributeFn<AttributeRangeFn>(Surface.modelSurfacesRemoteVertexAttributeRange),
        setRange: attributeFn<SetAttributeRangeFn>(
          Surface.setModelSurfacesRemoteVertexAttributeRange,
        ),
        getColorMap: attributeFn<AttributeColorMapFn>(
          Surface.modelSurfacesRemoteVertexAttributeColorMap,
        ),
        setColorMap: attributeFn<SetAttributeColorMapFn>(
          Surface.setModelSurfacesRemoteVertexAttributeColorMap,
        ),
      },
      polygon: {
        getName: attributeFn<AttributeNameFn>(Surface.modelSurfacesRemotePolygonAttributeName),
        setName: attributeFn<SetAttributeNameFn>(
          Surface.setModelSurfacesRemotePolygonAttributeName,
        ),
        getRange: attributeFn<AttributeRangeFn>(Surface.modelSurfacesRemotePolygonAttributeRange),
        setRange: attributeFn<SetAttributeRangeFn>(
          Surface.setModelSurfacesRemotePolygonAttributeRange,
        ),
        getColorMap: attributeFn<AttributeColorMapFn>(
          Surface.modelSurfacesRemotePolygonAttributeColorMap,
        ),
        setColorMap: attributeFn<SetAttributeColorMapFn>(
          Surface.setModelSurfacesRemotePolygonAttributeColorMap,
        ),
      },
    },
    Line: {
      vertex: {
        getName: attributeFn<AttributeNameFn>(Line.modelLinesRemoteVertexAttributeName),
        setName: attributeFn<SetAttributeNameFn>(Line.setModelLinesRemoteVertexAttributeName),
        getRange: attributeFn<AttributeRangeFn>(Line.modelLinesRemoteVertexAttributeRange),
        setRange: attributeFn<SetAttributeRangeFn>(Line.setModelLinesRemoteVertexAttributeRange),
        getColorMap: attributeFn<AttributeColorMapFn>(Line.modelLinesRemoteVertexAttributeColorMap),
        setColorMap: attributeFn<SetAttributeColorMapFn>(
          Line.setModelLinesRemoteVertexAttributeColorMap,
        ),
      },
      edge: {
        getName: attributeFn<AttributeNameFn>(Line.modelLinesRemoteEdgeAttributeName),
        setName: attributeFn<SetAttributeNameFn>(Line.setModelLinesRemoteEdgeAttributeName),
        getRange: attributeFn<AttributeRangeFn>(Line.modelLinesRemoteEdgeAttributeRange),
        setRange: attributeFn<SetAttributeRangeFn>(Line.setModelLinesRemoteEdgeAttributeRange),
        getColorMap: attributeFn<AttributeColorMapFn>(Line.modelLinesRemoteEdgeAttributeColorMap),
        setColorMap: attributeFn<SetAttributeColorMapFn>(
          Line.setModelLinesRemoteEdgeAttributeColorMap,
        ),
      },
    },
    Block: {
      vertex: {
        getName: attributeFn<AttributeNameFn>(Block.modelBlocksRemoteVertexAttributeName),
        setName: attributeFn<SetAttributeNameFn>(Block.setModelBlocksRemoteVertexAttributeName),
        getRange: attributeFn<AttributeRangeFn>(Block.modelBlocksRemoteVertexAttributeRange),
        setRange: attributeFn<SetAttributeRangeFn>(Block.setModelBlocksRemoteVertexAttributeRange),
        getColorMap: attributeFn<AttributeColorMapFn>(
          Block.modelBlocksRemoteVertexAttributeColorMap,
        ),
        setColorMap: attributeFn<SetAttributeColorMapFn>(
          Block.setModelBlocksRemoteVertexAttributeColorMap,
        ),
      },
      polyhedron: {
        getName: attributeFn<AttributeNameFn>(Block.modelBlocksRemotePolyhedronAttributeName),
        setName: attributeFn<SetAttributeNameFn>(Block.setModelBlocksRemotePolyhedronAttributeName),
        getRange: attributeFn<AttributeRangeFn>(Block.modelBlocksRemotePolyhedronAttributeRange),
        setRange: attributeFn<SetAttributeRangeFn>(
          Block.setModelBlocksRemotePolyhedronAttributeRange,
        ),
        getColorMap: attributeFn<AttributeColorMapFn>(
          Block.modelBlocksRemotePolyhedronAttributeColorMap,
        ),
        setColorMap: attributeFn<SetAttributeColorMapFn>(
          Block.setModelBlocksRemotePolyhedronAttributeColorMap,
        ),
      },
    },
    Corner: {
      vertex: {
        getName: attributeFn<AttributeNameFn>(Corner.modelCornersRemoteVertexAttributeName),
        setName: attributeFn<SetAttributeNameFn>(Corner.setModelCornersRemoteVertexAttributeName),
        getRange: attributeFn<AttributeRangeFn>(Corner.modelCornersRemoteVertexAttributeRange),
        setRange: attributeFn<SetAttributeRangeFn>(
          Corner.setModelCornersRemoteVertexAttributeRange,
        ),
        getColorMap: attributeFn<AttributeColorMapFn>(
          Corner.modelCornersRemoteVertexAttributeColorMap,
        ),
        setColorMap: attributeFn<SetAttributeColorMapFn>(
          Corner.setModelCornersRemoteVertexAttributeColorMap,
        ),
      },
    },
  };
  function getModelComponentRemoteColor(modelId: ModelId, componentId: ModelComponentId): unknown {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    const coloring = dataStyleState.getComponentStyle(modelId, componentId).coloring as StyleValues;
    return coloring.constant;
  }
  function modelComponentTypeRemoteColor(modelId: ModelId, type: ModelComponentType): unknown {
    const groupStyle = dataStyleState.getModelComponentTypeRemoteStyle(modelId, type);
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    const groupColoring = groupStyle.coloring as StyleValues;
    // oxlint-disable-next-line no-unsafe-type-assertion -- style values are stored as loosely-typed StyleValues records; see StyleValues definition.
    const typeStyle = dataStyleState.getStyle(modelId)[`${type.toLowerCase()}s`] as StyleValues;
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    const typeColoring = typeStyle.coloring as StyleValues;
    return groupColoring.constant ?? typeColoring.constant;
  }
  function getModelComponentRemoteEffectiveColor(
    modelId: ModelId,
    componentId: ModelComponentId,
    type: ModelComponentType,
  ): unknown {
    const individualColor = getModelComponentRemoteColor(modelId, componentId);
    if (individualColor !== undefined) {
      return individualColor;
    }
    return modelComponentTypeRemoteColor(modelId, type);
  }
  function getModelComponentRemoteActiveColoring(
    modelId: ModelId,
    componentId: ModelComponentId,
  ): unknown {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    const coloring = dataStyleState.getComponentStyle(modelId, componentId).coloring as StyleValues;
    return coloring.active;
  }
  function getModelComponentTypeRemoteActiveColoring(
    modelId: ModelId,
    type: ModelComponentType,
  ): unknown {
    const groupStyle = dataStyleState.getModelComponentTypeRemoteStyle(modelId, type);
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    const groupColoring = groupStyle.coloring as StyleValues;
    // oxlint-disable-next-line no-unsafe-type-assertion -- style values are stored as loosely-typed StyleValues records; see StyleValues definition.
    const typeStyle = dataStyleState.getStyle(modelId)[`${type.toLowerCase()}s`] as StyleValues;
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    const typeColoring = typeStyle.coloring as StyleValues;
    return groupColoring.active ?? typeColoring.active;
  }
  async function setModelComponentsRemoteColor(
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
  async function setModelComponentTypeRemoteColor(
    modelId: ModelId,
    type: ModelComponentType,
    color: ColorRGBA,
  ): Promise<void> {
    await modelCommonStyle.mutateModelComponentTypeRemoteStyle(modelId, type, {
      coloring: {
        constant: color,
        active: "constant",
      },
    });
    const idsForType = await dataStore.getMeshComponentGeodeIds(modelId, type);
    if (idsForType.length === 0) {
      return;
    }
    await setModelComponentsRemoteColor(modelId, idsForType, color);
  }
  async function setModelComponentTypeRemoteActiveColoring(
    modelId: ModelId,
    type: ModelComponentType,
    activeColoring: ColoringType,
  ): Promise<void> {
    await modelCommonStyle.mutateModelComponentTypeRemoteStyle(modelId, type, {
      coloring: {
        active: activeColoring,
      },
    });
    const idsForType = await dataStore.getMeshComponentGeodeIds(modelId, type);
    if (idsForType.length === 0) {
      return;
    }
    if (activeColoring === "random" || activeColoring === "constant") {
      await setModelComponentsRemoteColor(modelId, idsForType, undefined, activeColoring);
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
  async function setModelComponentRemoteActiveColoring(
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
      await setModelComponentsRemoteColor(modelId, [componentId], undefined, activeColoring);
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
  function getModelRemoteColor(modelId: ModelId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return (dataStyleState.getStyle(modelId).coloring as StyleValues).constant as
      | ColorRGBA
      | undefined;
  }
  function getModelRemoteActiveColoring(modelId: ModelId): unknown {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return (dataStyleState.getStyle(modelId).coloring as StyleValues).active;
  }
  return {
    getModelRemoteColor,
    getModelRemoteActiveColoring,
    getModelComponentRemoteColor,
    getModelComponentRemoteEffectiveColor,
    getModelComponentRemoteActiveColoring,
    modelComponentTypeRemoteColor,
    getModelComponentTypeRemoteActiveColoring,
    setModelComponentTypeRemoteColor,
    setModelComponentTypeRemoteActiveColoring,
    setModelComponentRemoteActiveColoring,
    setModelComponentsRemoteColor,
  };
}
export { useRemoteModelColorStyle };
