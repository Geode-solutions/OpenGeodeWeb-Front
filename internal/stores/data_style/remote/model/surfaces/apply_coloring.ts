import type { AttributeGroup, ColorGroup } from "./coloring_groups";
import type { ModelId, SurfaceId } from "@ogw_front/types/identifiers";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import type { useRemoteModelSurfacesColor } from "./color";
import type { useRemoteModelSurfacesPolygonAttribute } from "./polygon";
import type { useRemoteModelSurfacesVertexAttribute } from "./vertex";

type ColorStyle = ReturnType<typeof useRemoteModelSurfacesColor>;
type VertexAttributeStyle = ReturnType<typeof useRemoteModelSurfacesVertexAttribute>;
type PolygonAttributeStyle = ReturnType<typeof useRemoteModelSurfacesPolygonAttribute>;

function applyModelSurfacesRemoteConstantColoring(
  modelId: ModelId,
  typeSurfacesIds: SurfaceId[],
  modelColorStyle: ColorStyle,
): Promise<unknown>[] {
  const colorGroups: Record<string, ColorGroup> = {};
  for (const surfaceId of typeSurfacesIds) {
    const color = modelColorStyle.modelSurfaceRemoteColor(modelId, surfaceId);
    const color_key = JSON.stringify(color);
    colorGroups[color_key] ??= { color, surfaceIds: [] };
    colorGroups[color_key].surfaceIds.push(surfaceId);
  }
  return Object.values(colorGroups).map(async ({ color, surfaceIds }) => {
    const result = await modelColorStyle.setModelSurfacesRemoteColor(
      modelId,
      surfaceIds,
      color,
      "constant",
    );
    return result;
  });
}

function groupModelSurfacesVertexAttributes(
  modelId: ModelId,
  typeSurfacesIds: SurfaceId[],
  modelSurfacesVertexAttribute: VertexAttributeStyle,
): Record<string, AttributeGroup> {
  const vertexGroups: Record<string, AttributeGroup> = {};
  for (const surfaceId of typeSurfacesIds) {
    const name = modelSurfacesVertexAttribute.modelSurfacesRemoteVertexAttributeName(
      modelId,
      surfaceId,
    );
    const item = modelSurfacesVertexAttribute.modelSurfacesRemoteVertexAttributeItem(
      modelId,
      surfaceId,
    );
    const [minimum, maximum] = modelSurfacesVertexAttribute.modelSurfacesRemoteVertexAttributeRange(
      modelId,
      surfaceId,
    );
    const colorMap = modelSurfacesVertexAttribute.modelSurfacesRemoteVertexAttributeColorMap(
      modelId,
      surfaceId,
    );
    const no_data_color =
      modelSurfacesVertexAttribute.modelSurfacesRemoteVertexAttributeNoDataColor(
        modelId,
        surfaceId,
      );
    const attribute = {
      name,
      item,
      minimum,
      maximum,
      colorMap,
      no_data_color,
    };
    if (!isAttributeValid(attribute)) {
      continue;
    }
    const key = [name, item, colorMap, minimum, maximum, JSON.stringify(no_data_color)].join("_");
    const group = vertexGroups[key];
    if (group === undefined) {
      vertexGroups[key] = { ...attribute, surfaceIds: [surfaceId] };
    } else {
      group.surfaceIds.push(surfaceId);
    }
  }
  return vertexGroups;
}

function applyModelSurfacesRemoteVertexColoring(
  modelId: ModelId,
  typeSurfacesIds: SurfaceId[],
  modelSurfacesVertexAttribute: VertexAttributeStyle,
): Promise<unknown>[] {
  const vertexGroups = groupModelSurfacesVertexAttributes(
    modelId,
    typeSurfacesIds,
    modelSurfacesVertexAttribute,
  );
  return Object.values(vertexGroups).map(
    async ({ name, item, minimum, maximum, colorMap, no_data_color, surfaceIds }) => {
      const result = await modelSurfacesVertexAttribute.setModelSurfacesRemoteVertexAttribute(
        modelId,
        surfaceIds,
        {
          name,
          item,
          minimum,
          maximum,
          colorMap,
          no_data_color,
        },
      );
      return result;
    },
  );
}

function groupModelSurfacesPolygonAttributes(
  modelId: ModelId,
  typeSurfacesIds: SurfaceId[],
  modelSurfacesPolygonAttribute: PolygonAttributeStyle,
): Record<string, AttributeGroup> {
  const polygonGroups: Record<string, AttributeGroup> = {};
  for (const surfaceId of typeSurfacesIds) {
    const name = modelSurfacesPolygonAttribute.modelSurfacesRemotePolygonAttributeName(
      modelId,
      surfaceId,
    );
    const item = modelSurfacesPolygonAttribute.modelSurfacesRemotePolygonAttributeItem(
      modelId,
      surfaceId,
    );
    const [minimum, maximum] =
      modelSurfacesPolygonAttribute.modelSurfacesRemotePolygonAttributeRange(modelId, surfaceId);
    const colorMap = modelSurfacesPolygonAttribute.modelSurfacesRemotePolygonAttributeColorMap(
      modelId,
      surfaceId,
    );
    const no_data_color =
      modelSurfacesPolygonAttribute.modelSurfacesRemotePolygonAttributeNoDataColor(
        modelId,
        surfaceId,
      );
    const attribute = {
      name,
      item,
      minimum,
      maximum,
      colorMap,
      no_data_color,
    };
    if (!isAttributeValid(attribute)) {
      continue;
    }
    const key = [name, item, colorMap, minimum, maximum, JSON.stringify(no_data_color)].join("_");
    const group = polygonGroups[key];
    if (group === undefined) {
      polygonGroups[key] = { ...attribute, surfaceIds: [surfaceId] };
    } else {
      group.surfaceIds.push(surfaceId);
    }
  }
  return polygonGroups;
}

function applyModelSurfacesRemotePolygonColoring(
  modelId: ModelId,
  typeSurfacesIds: SurfaceId[],
  modelSurfacesPolygonAttribute: PolygonAttributeStyle,
): Promise<unknown>[] {
  const polygonGroups = groupModelSurfacesPolygonAttributes(
    modelId,
    typeSurfacesIds,
    modelSurfacesPolygonAttribute,
  );
  return Object.values(polygonGroups).map(
    async ({ name, item, minimum, maximum, colorMap, no_data_color, surfaceIds }) => {
      const result = await modelSurfacesPolygonAttribute.setModelSurfacesRemotePolygonAttribute(
        modelId,
        surfaceIds,
        {
          name,
          item,
          minimum,
          maximum,
          colorMap,
          no_data_color,
        },
      );
      return result;
    },
  );
}

export {
  applyModelSurfacesRemoteConstantColoring,
  applyModelSurfacesRemoteVertexColoring,
  applyModelSurfacesRemotePolygonColoring,
};
