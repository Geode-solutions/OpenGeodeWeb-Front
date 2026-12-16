import type { LineId, ModelId } from "@ogw_front/types/identifiers";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { ColoringType } from "@ogw_front/types/attribute";
import type { GeodeId } from "@geode/opengeodeweb-microservice/schema_types";
import type { NonEmptyArray } from "@ogw_front/utils/arrays";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";
import { useRemoteModelLinesCommonStyle } from "./common";
import { useRemoteModelLinesEdgeAttribute } from "./edge";
import { useRemoteModelLinesVertexAttribute } from "./vertex";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const schema = viewer_schemas.opengeodeweb_viewer.model.lines.color;

export function useRemoteModelLinesColor(viewerId: ViewerId): {
  setModelLinesRemoteColor: (
    modelId: ModelId,
    lineIds: LineId[],
    color: ColorRGBA | undefined,
    activeColoring?: ColoringType,
    collectionId?: GeodeId,
  ) => Promise<unknown>;
  modelLineRemoteColoring: (modelId: ModelId, line_id?: LineId) => StyleValues;
  modelLineRemoteColor: (modelId: ModelId, line_id?: LineId) => ColorRGBA | undefined;
  modelLineRemoteActiveColoring: (modelId: ModelId, line_id?: LineId) => unknown;
  setModelLinesRemoteActiveColoring: (
    modelId: ModelId,
    lineIds: NonEmptyArray<LineId>,
    activeColoring: ColoringType,
    collectionId?: GeodeId,
  ) => Promise<unknown>;
} {
  const dataStore = useDataStore();
  const modelCommonStyle = useRemoteModelCommonStyle(viewerId);
  const modelLinesCommonStyle = useRemoteModelLinesCommonStyle(viewerId);
  const modelLinesVertexAttribute = useRemoteModelLinesVertexAttribute(viewerId);
  const modelLinesEdgeAttribute = useRemoteModelLinesEdgeAttribute(viewerId);

  function modelLineRemoteColoring(modelId: ModelId, line_id?: LineId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return modelLinesCommonStyle.modelLineRemoteStyle(modelId, line_id).coloring as StyleValues;
  }

  function modelLineRemoteColor(modelId: ModelId, line_id?: LineId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return modelLineRemoteColoring(modelId, line_id).constant as ColorRGBA | undefined;
  }

  async function setModelLinesRemoteColor(
    modelId: ModelId,
    lineIds: LineId[],
    color: ColorRGBA | undefined,
    activeColoring = "constant",
    collectionId?: GeodeId,
  ): Promise<unknown> {
    const result = await modelCommonStyle.setModelTypeRemoteColor(
      modelId,
      lineIds,
      color,
      schema,
      activeColoring,
      collectionId,
    );
    return result;
  }

  function modelLineRemoteActiveColoring(modelId: ModelId, line_id?: LineId): unknown {
    return modelLineRemoteColoring(modelId, line_id).active;
  }

  async function applyVertexColoring(
    modelId: ModelId,
    lineIds: NonEmptyArray<LineId>,
  ): Promise<unknown> {
    const name = modelLinesVertexAttribute.modelLinesRemoteVertexAttributeName(modelId, lineIds[0]);
    const item = modelLinesVertexAttribute.modelLinesRemoteVertexAttributeItem(modelId, lineIds[0]);
    const [minimum, maximum] = modelLinesVertexAttribute.modelLinesRemoteVertexAttributeRange(
      modelId,
      lineIds[0],
    );
    const colorMap = modelLinesVertexAttribute.modelLinesRemoteVertexAttributeColorMap(
      modelId,
      lineIds[0],
    );
    const no_data_color = modelLinesVertexAttribute.modelLinesRemoteVertexAttributeNoDataColor(
      modelId,
      lineIds[0],
    );
    const attribute = { name, item, minimum, maximum, colorMap, no_data_color };
    if (isAttributeValid(attribute)) {
      const result = await modelLinesVertexAttribute.setModelLinesRemoteVertexAttribute(
        modelId,
        lineIds,
        attribute,
      );
      return result;
    }
    return undefined;
  }

  async function applyEdgeColoring(
    modelId: ModelId,
    lineIds: NonEmptyArray<LineId>,
  ): Promise<unknown> {
    const name = modelLinesEdgeAttribute.modelLinesRemoteEdgeAttributeName(modelId, lineIds[0]);
    const item = modelLinesEdgeAttribute.modelLinesRemoteEdgeAttributeItem(modelId, lineIds[0]);
    const [minimum, maximum] = modelLinesEdgeAttribute.modelLinesRemoteEdgeAttributeRange(
      modelId,
      lineIds[0],
    );
    const colorMap = modelLinesEdgeAttribute.modelLinesRemoteEdgeAttributeColorMap(
      modelId,
      lineIds[0],
    );
    const no_data_color = modelLinesEdgeAttribute.modelLinesRemoteEdgeAttributeNoDataColor(
      modelId,
      lineIds[0],
    );
    const attribute = { name, item, minimum, maximum, colorMap, no_data_color };
    if (isAttributeValid(attribute)) {
      const result = await modelLinesEdgeAttribute.setModelLinesRemoteEdgeAttribute(
        modelId,
        lineIds,
        attribute,
      );
      return result;
    }
    return undefined;
  }

  async function setModelLinesRemoteActiveColoring(
    modelId: ModelId,
    lineIds: NonEmptyArray<LineId>,
    activeColoring: ColoringType,
    collectionId?: GeodeId,
  ): Promise<unknown> {
    const totalLineIds = await dataStore.getLinesGeodeIds(modelId);
    if (lineIds.length === totalLineIds.length) {
      await modelLinesCommonStyle.mutateModelLinesRemoteTypeColoring(modelId, {
        active: activeColoring,
      });
    }
    await modelCommonStyle.mutateComponentStyles(modelId, lineIds, {
      coloring: { active: activeColoring },
    });
    if (activeColoring === "constant" || activeColoring === "random") {
      const color = modelLineRemoteColor(modelId, lineIds[0]);
      return setModelLinesRemoteColor(modelId, lineIds, color, activeColoring, collectionId);
    }

    if (activeColoring === "vertex") {
      return applyVertexColoring(modelId, lineIds);
    } else if (activeColoring === "edge") {
      return applyEdgeColoring(modelId, lineIds);
    }
    return undefined;
  }

  return {
    setModelLinesRemoteColor,
    modelLineRemoteColoring,
    modelLineRemoteColor,
    modelLineRemoteActiveColoring,
    setModelLinesRemoteActiveColoring,
  };
}
