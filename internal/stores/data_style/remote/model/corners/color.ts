import type { CornerId, ModelId } from "@ogw_front/types/identifiers";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { ColoringType } from "@ogw_front/types/attribute";
import type { GeodeId } from "@geode/opengeodeweb-microservice/schema_types";
import type { NonEmptyArray } from "@ogw_front/utils/arrays";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";
import { useRemoteModelCornersCommonStyle } from "./common";
import { useRemoteModelCornersVertexAttribute } from "./vertex";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const schema = viewer_schemas.opengeodeweb_viewer.model.corners.color;

interface ModelCornersColorApi {
  setModelCornersRemoteColor: (
    modelId: ModelId,
    cornerIds: CornerId[],
    color: ColorRGBA | undefined,
    activeColoring?: ColoringType,
    collectionId?: GeodeId,
  ) => Promise<unknown>;
  modelCornerRemoteColoring: (modelId: ModelId, corner_id?: CornerId) => StyleValues;
  modelCornerRemoteColor: (modelId: ModelId, corner_id?: CornerId) => ColorRGBA | undefined;
  modelCornerRemoteActiveColoring: (modelId: ModelId, corner_id?: CornerId) => unknown;
  setModelCornersRemoteActiveColoring: (
    modelId: ModelId,
    cornerIds: NonEmptyArray<CornerId>,
    activeColoring: ColoringType,
    collectionId?: GeodeId,
  ) => Promise<unknown>;
}

export function useRemoteModelCornersColor(viewerId: ViewerId): ModelCornersColorApi {
  const dataStore = useDataStore();
  const modelCommonStyle = useRemoteModelCommonStyle(viewerId);
  const modelCornersCommonStyle = useRemoteModelCornersCommonStyle(viewerId);
  const modelCornersVertexAttribute = useRemoteModelCornersVertexAttribute(viewerId);

  function modelCornerRemoteColoring(modelId: ModelId, corner_id?: CornerId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring is a StyleValues sub-object stored under a StyleValues index signature.
    return modelCornersCommonStyle.modelCornerRemoteStyle(modelId, corner_id)
      .coloring as StyleValues;
  }

  function modelCornerRemoteColor(modelId: ModelId, corner_id?: CornerId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return modelCornerRemoteColoring(modelId, corner_id).constant as ColorRGBA | undefined;
  }

  async function setModelCornersRemoteColor(
    modelId: ModelId,
    cornerIds: CornerId[],
    color: ColorRGBA | undefined,
    activeColoring = "constant",
    collectionId?: GeodeId,
  ): Promise<unknown> {
    const result = await modelCommonStyle.setModelTypeRemoteColor(
      modelId,
      cornerIds,
      color,
      schema,
      activeColoring,
      collectionId,
    );
    return result;
  }

  function modelCornerRemoteActiveColoring(modelId: ModelId, corner_id?: CornerId): unknown {
    return modelCornerRemoteColoring(modelId, corner_id).active;
  }

  async function setModelCornersRemoteActiveColoring(
    modelId: ModelId,
    cornerIds: NonEmptyArray<CornerId>,
    activeColoring: ColoringType,
    collectionId?: GeodeId,
  ): Promise<unknown> {
    const totalCornerIds = await dataStore.getCornersGeodeIds(modelId);
    if (cornerIds.length === totalCornerIds.length) {
      await modelCornersCommonStyle.mutateModelCornersRemoteTypeColoring(modelId, {
        active: activeColoring,
      });
    }
    await modelCommonStyle.mutateComponentStyles(modelId, cornerIds, {
      coloring: { active: activeColoring },
    });
    if (activeColoring === "constant" || activeColoring === "random") {
      const color = modelCornerRemoteColor(modelId, cornerIds[0]);
      return setModelCornersRemoteColor(modelId, cornerIds, color, activeColoring, collectionId);
    }

    if (activeColoring === "vertex") {
      const name = modelCornersVertexAttribute.modelCornersRemoteVertexAttributeName(
        modelId,
        cornerIds[0],
      );
      const item = modelCornersVertexAttribute.modelCornersRemoteVertexAttributeItem(
        modelId,
        cornerIds[0],
      );
      const [minimum, maximum] = modelCornersVertexAttribute.modelCornersRemoteVertexAttributeRange(
        modelId,
        cornerIds[0],
      );
      const colorMap = modelCornersVertexAttribute.modelCornersRemoteVertexAttributeColorMap(
        modelId,
        cornerIds[0],
      );
      const no_data_color =
        modelCornersVertexAttribute.modelCornersRemoteVertexAttributeNoDataColor(
          modelId,
          cornerIds[0],
        );
      const attribute = { name, item, minimum, maximum, colorMap, no_data_color };
      if (isAttributeValid(attribute)) {
        return modelCornersVertexAttribute.setModelCornersRemoteVertexAttribute(
          modelId,
          cornerIds,
          attribute,
        );
      }
    }
    return undefined;
  }

  return {
    setModelCornersRemoteColor,
    modelCornerRemoteColoring,
    modelCornerRemoteColor,
    modelCornerRemoteActiveColoring,
    setModelCornersRemoteActiveColoring,
  };
}
