import type { CornerId, ModelId } from "@ogw_front/types/identifiers";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { ColoringType } from "@ogw_front/types/attribute";
import type { GeodeId } from "@geode/opengeodeweb-microservice/schema_types";
import type { NonEmptyArray } from "@ogw_front/utils/arrays";
import type { StyleValues } from "@ogw_internal/stores/data_style/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isAttributeValid } from "@ogw_internal/stores/data_style/attribute_valid";
import { useDataStore } from "@ogw_front/stores/data";
import { useModelCommonStyle } from "@ogw_internal/stores/data_style/model/common";
import { useModelCornersCommonStyle } from "./common";
import { useModelCornersVertexAttribute } from "./vertex";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const schema = viewer_schemas.opengeodeweb_viewer.model.corners.color;

interface ModelCornersColorApi {
  setModelCornersColor: (
    modelId: ModelId,
    cornerIds: CornerId[],
    color: ColorRGBA | undefined,
    activeColoring?: ColoringType,
    collectionId?: GeodeId,
  ) => Promise<unknown>;
  modelCornerColoring: (modelId: ModelId, corner_id?: CornerId) => StyleValues;
  modelCornerColor: (modelId: ModelId, corner_id?: CornerId) => ColorRGBA | undefined;
  modelCornerActiveColoring: (modelId: ModelId, corner_id?: CornerId) => unknown;
  setModelCornersActiveColoring: (
    modelId: ModelId,
    cornerIds: NonEmptyArray<CornerId>,
    activeColoring: ColoringType,
    collectionId?: GeodeId,
  ) => Promise<unknown>;
}

export function useModelCornersColor(viewerId: ViewerId): ModelCornersColorApi {
  const dataStore = useDataStore();
  const modelCommonStyle = useModelCommonStyle(viewerId);
  const modelCornersCommonStyle = useModelCornersCommonStyle(viewerId);
  const modelCornersVertexAttribute = useModelCornersVertexAttribute(viewerId);

  function modelCornerColoring(modelId: ModelId, corner_id?: CornerId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring is a StyleValues sub-object stored under a StyleValues index signature.
    return modelCornersCommonStyle.modelCornerStyle(modelId, corner_id).coloring as StyleValues;
  }

  function modelCornerColor(modelId: ModelId, corner_id?: CornerId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return modelCornerColoring(modelId, corner_id).constant as ColorRGBA | undefined;
  }

  async function setModelCornersColor(
    modelId: ModelId,
    cornerIds: CornerId[],
    color: ColorRGBA | undefined,
    activeColoring = "constant",
    collectionId?: GeodeId,
  ): Promise<unknown> {
    const result = await modelCommonStyle.setModelTypeColor(
      modelId,
      cornerIds,
      color,
      schema,
      activeColoring,
      collectionId,
    );
    return result;
  }

  function modelCornerActiveColoring(modelId: ModelId, corner_id?: CornerId): unknown {
    return modelCornerColoring(modelId, corner_id).active;
  }

  async function setModelCornersActiveColoring(
    modelId: ModelId,
    cornerIds: NonEmptyArray<CornerId>,
    activeColoring: ColoringType,
    collectionId?: GeodeId,
  ): Promise<unknown> {
    const totalCornerIds = await dataStore.getCornersGeodeIds(modelId);
    if (cornerIds.length === totalCornerIds.length) {
      await modelCornersCommonStyle.mutateModelCornersTypeColoring(modelId, {
        active: activeColoring,
      });
    }
    await modelCommonStyle.mutateComponentStyles(modelId, cornerIds, {
      coloring: { active: activeColoring },
    });
    if (activeColoring === "constant" || activeColoring === "random") {
      const color = modelCornerColor(modelId, cornerIds[0]);
      return setModelCornersColor(modelId, cornerIds, color, activeColoring, collectionId);
    }

    if (activeColoring === "vertex") {
      const name = modelCornersVertexAttribute.modelCornersVertexAttributeName(
        modelId,
        cornerIds[0],
      );
      const item = modelCornersVertexAttribute.modelCornersVertexAttributeItem(
        modelId,
        cornerIds[0],
      );
      const [minimum, maximum] = modelCornersVertexAttribute.modelCornersVertexAttributeRange(
        modelId,
        cornerIds[0],
      );
      const colorMap = modelCornersVertexAttribute.modelCornersVertexAttributeColorMap(
        modelId,
        cornerIds[0],
      );
      const no_data_color = modelCornersVertexAttribute.modelCornersVertexAttributeNoDataColor(
        modelId,
        cornerIds[0],
      );
      const attribute = { name, item, minimum, maximum, colorMap, no_data_color };
      if (isAttributeValid(attribute)) {
        return modelCornersVertexAttribute.setModelCornersVertexAttribute(
          modelId,
          cornerIds,
          attribute,
        );
      }
    }
    return undefined;
  }

  return {
    setModelCornersColor,
    modelCornerColoring,
    modelCornerColor,
    modelCornerActiveColoring,
    setModelCornersActiveColoring,
  };
}
