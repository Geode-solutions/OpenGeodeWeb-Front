import type { ModelId, SurfaceId } from "@ogw_front/types/identifiers";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { ColoringType } from "@ogw_front/types/attribute";
import type { GeodeId } from "@geode/opengeodeweb-microservice/schema_types";
import type { NonEmptyArray } from "@ogw_front/utils/arrays";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";
import { useRemoteModelSurfacesCommonStyle } from "./common";
import { useRemoteModelSurfacesPolygonAttribute } from "./polygon";
import { useRemoteModelSurfacesVertexAttribute } from "./vertex";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const schema = viewer_schemas.opengeodeweb_viewer.model.surfaces.color;

export function useRemoteModelSurfacesColor(viewerId: ViewerId): {
  setModelSurfacesRemoteColor: (
    modelId: ModelId,
    surfaceIds: SurfaceId[],
    color: ColorRGBA | undefined,
    activeColoring?: ColoringType,
    collectionId?: GeodeId,
  ) => Promise<unknown>;
  modelSurfaceRemoteColoring: (modelId: ModelId, surface_id?: SurfaceId) => StyleValues;
  modelSurfaceRemoteColor: (modelId: ModelId, surface_id?: SurfaceId) => ColorRGBA | undefined;
  modelSurfaceRemoteActiveColoring: (modelId: ModelId, surface_id?: SurfaceId) => unknown;
  setModelSurfacesRemoteActiveColoring: (
    modelId: ModelId,
    surfaceIds: NonEmptyArray<SurfaceId>,
    activeColoring: ColoringType,
    collectionId?: GeodeId,
  ) => Promise<unknown>;
} {
  const dataStore = useDataStore();
  const modelCommonStyle = useRemoteModelCommonStyle(viewerId);
  const modelSurfacesCommonStyle = useRemoteModelSurfacesCommonStyle(viewerId);
  const modelSurfacesVertexAttribute = useRemoteModelSurfacesVertexAttribute(viewerId);
  const modelSurfacesPolygonAttribute = useRemoteModelSurfacesPolygonAttribute(viewerId);

  function modelSurfaceRemoteColoring(modelId: ModelId, surface_id?: SurfaceId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return modelSurfacesCommonStyle.modelSurfaceRemoteStyle(modelId, surface_id)
      .coloring as StyleValues;
  }

  function modelSurfaceRemoteColor(
    modelId: ModelId,
    surface_id?: SurfaceId,
  ): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return modelSurfaceRemoteColoring(modelId, surface_id).constant as ColorRGBA | undefined;
  }

  async function setModelSurfacesRemoteColor(
    modelId: ModelId,
    surfaceIds: SurfaceId[],
    color: ColorRGBA | undefined,
    activeColoring = "constant",
    collectionId?: GeodeId,
  ): Promise<unknown> {
    const result = await modelCommonStyle.setModelTypeRemoteColor(
      modelId,
      surfaceIds,
      color,
      schema,
      activeColoring,
      collectionId,
    );
    return result;
  }

  function modelSurfaceRemoteActiveColoring(modelId: ModelId, surface_id?: SurfaceId): unknown {
    return modelSurfaceRemoteColoring(modelId, surface_id).active;
  }

  async function applyVertexColoring(
    modelId: ModelId,
    surfaceIds: NonEmptyArray<SurfaceId>,
  ): Promise<unknown> {
    const name = modelSurfacesVertexAttribute.modelSurfacesRemoteVertexAttributeName(
      modelId,
      surfaceIds[0],
    );
    const item = modelSurfacesVertexAttribute.modelSurfacesRemoteVertexAttributeItem(
      modelId,
      surfaceIds[0],
    );
    const [minimum, maximum] = modelSurfacesVertexAttribute.modelSurfacesRemoteVertexAttributeRange(
      modelId,
      surfaceIds[0],
    );
    const colorMap = modelSurfacesVertexAttribute.modelSurfacesRemoteVertexAttributeColorMap(
      modelId,
      surfaceIds[0],
    );
    const no_data_color =
      modelSurfacesVertexAttribute.modelSurfacesRemoteVertexAttributeNoDataColor(
        modelId,
        surfaceIds[0],
      );
    const attribute = { name, item, minimum, maximum, colorMap, no_data_color };
    if (isAttributeValid(attribute)) {
      const result = await modelSurfacesVertexAttribute.setModelSurfacesRemoteVertexAttribute(
        modelId,
        surfaceIds,
        attribute,
      );
      return result;
    }
    return undefined;
  }

  async function applyPolygonColoring(
    modelId: ModelId,
    surfaceIds: NonEmptyArray<SurfaceId>,
  ): Promise<unknown> {
    const name = modelSurfacesPolygonAttribute.modelSurfacesRemotePolygonAttributeName(
      modelId,
      surfaceIds[0],
    );
    const item = modelSurfacesPolygonAttribute.modelSurfacesRemotePolygonAttributeItem(
      modelId,
      surfaceIds[0],
    );
    const [minimum, maximum] =
      modelSurfacesPolygonAttribute.modelSurfacesRemotePolygonAttributeRange(
        modelId,
        surfaceIds[0],
      );
    const colorMap = modelSurfacesPolygonAttribute.modelSurfacesRemotePolygonAttributeColorMap(
      modelId,
      surfaceIds[0],
    );
    const no_data_color =
      modelSurfacesPolygonAttribute.modelSurfacesRemotePolygonAttributeNoDataColor(
        modelId,
        surfaceIds[0],
      );
    const attribute = { name, item, minimum, maximum, colorMap, no_data_color };
    if (isAttributeValid(attribute)) {
      const result = await modelSurfacesPolygonAttribute.setModelSurfacesRemotePolygonAttribute(
        modelId,
        surfaceIds,
        attribute,
      );
      return result;
    }
    return undefined;
  }

  async function setModelSurfacesRemoteActiveColoring(
    modelId: ModelId,
    surfaceIds: NonEmptyArray<SurfaceId>,
    activeColoring: ColoringType,
    collectionId?: GeodeId,
  ): Promise<unknown> {
    const totalSurfaceIds = await dataStore.getSurfacesGeodeIds(modelId);
    if (surfaceIds.length === totalSurfaceIds.length) {
      await modelSurfacesCommonStyle.mutateModelSurfacesRemoteTypeColoring(modelId, {
        active: activeColoring,
      });
    }
    await modelCommonStyle.mutateComponentStyles(modelId, surfaceIds, {
      coloring: { active: activeColoring },
    });
    if (activeColoring === "constant" || activeColoring === "random") {
      const color = modelSurfaceRemoteColor(modelId, surfaceIds[0]);
      return setModelSurfacesRemoteColor(modelId, surfaceIds, color, activeColoring, collectionId);
    }

    if (activeColoring === "vertex") {
      return applyVertexColoring(modelId, surfaceIds);
    } else if (activeColoring === "polygon") {
      return applyPolygonColoring(modelId, surfaceIds);
    }
    return undefined;
  }

  return {
    setModelSurfacesRemoteColor,
    modelSurfaceRemoteColoring,
    modelSurfaceRemoteColor,
    modelSurfaceRemoteActiveColoring,
    setModelSurfacesRemoteActiveColoring,
  };
}
