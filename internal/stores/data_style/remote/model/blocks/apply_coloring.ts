import type { AttributeGroup, ColorGroup } from "./coloring_groups";
import type { BlockGeodeId, ModelId } from "@ogw_front/types/identifiers";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import type { useRemoteModelBlocksColor } from "./color";
import type { useRemoteModelBlocksPolyhedronAttribute } from "./polyhedron";
import type { useRemoteModelBlocksVertexAttribute } from "./vertex";

type ColorStyle = ReturnType<typeof useRemoteModelBlocksColor>;
type VertexAttributeStyle = ReturnType<typeof useRemoteModelBlocksVertexAttribute>;
type PolyhedronAttributeStyle = ReturnType<typeof useRemoteModelBlocksPolyhedronAttribute>;

function applyModelBlocksRemoteConstantColoring(
  modelId: ModelId,
  typeBlocksGeodeIds: BlockGeodeId[],
  modelColorStyle: ColorStyle,
): Promise<unknown>[] {
  const colorGroups: Record<string, ColorGroup> = {};
  for (const blockGeodeId of typeBlocksGeodeIds) {
    const color = modelColorStyle.modelBlockRemoteColor(modelId, blockGeodeId);
    const color_key = JSON.stringify(color);
    colorGroups[color_key] ??= { color, blockGeodeIds: [] };
    colorGroups[color_key].blockGeodeIds.push(blockGeodeId);
  }
  return Object.values(colorGroups).map(async ({ color, blockGeodeIds }) => {
    const result = await modelColorStyle.setModelBlocksRemoteColor(
      modelId,
      blockGeodeIds,
      color,
      "constant",
    );
    return result;
  });
}

function groupModelBlocksVertexAttributes(
  modelId: ModelId,
  typeBlocksGeodeIds: BlockGeodeId[],
  modelBlocksVertexAttribute: VertexAttributeStyle,
): Record<string, AttributeGroup> {
  const vertexGroups: Record<string, AttributeGroup> = {};
  for (const blockGeodeId of typeBlocksGeodeIds) {
    const name = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeName(
      modelId,
      blockGeodeId,
    );
    const item = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeItem(
      modelId,
      blockGeodeId,
    );
    const [minimum, maximum] = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeRange(
      modelId,
      blockGeodeId,
    );
    const colorMap = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeColorMap(
      modelId,
      blockGeodeId,
    );
    const no_data_color = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeNoDataColor(
      modelId,
      blockGeodeId,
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
      vertexGroups[key] = { ...attribute, blockGeodeIds: [blockGeodeId] };
    } else {
      group.blockGeodeIds.push(blockGeodeId);
    }
  }
  return vertexGroups;
}

function applyModelBlocksRemoteVertexColoring(
  modelId: ModelId,
  typeBlocksGeodeIds: BlockGeodeId[],
  modelBlocksVertexAttribute: VertexAttributeStyle,
): Promise<unknown>[] {
  const vertexGroups = groupModelBlocksVertexAttributes(
    modelId,
    typeBlocksGeodeIds,
    modelBlocksVertexAttribute,
  );
  return Object.values(vertexGroups).map(
    async ({ name, item, minimum, maximum, colorMap, no_data_color, blockGeodeIds }) => {
      const result = await modelBlocksVertexAttribute.setModelBlocksRemoteVertexAttribute(
        modelId,
        blockGeodeIds,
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

function groupModelBlocksPolyhedronAttributes(
  modelId: ModelId,
  typeBlocksGeodeIds: BlockGeodeId[],
  modelBlocksPolyhedronAttribute: PolyhedronAttributeStyle,
): Record<string, AttributeGroup> {
  const polyhedronGroups: Record<string, AttributeGroup> = {};
  for (const blockGeodeId of typeBlocksGeodeIds) {
    const name = modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeName(
      modelId,
      blockGeodeId,
    );
    const item = modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeItem(
      modelId,
      blockGeodeId,
    );
    const [minimum, maximum] =
      modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeRange(
        modelId,
        blockGeodeId,
      );
    const colorMap = modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeColorMap(
      modelId,
      blockGeodeId,
    );
    const no_data_color =
      modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeNoDataColor(
        modelId,
        blockGeodeId,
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
    const group = polyhedronGroups[key];
    if (group === undefined) {
      polyhedronGroups[key] = { ...attribute, blockGeodeIds: [blockGeodeId] };
    } else {
      group.blockGeodeIds.push(blockGeodeId);
    }
  }
  return polyhedronGroups;
}

function applyModelBlocksRemotePolyhedronColoring(
  modelId: ModelId,
  typeBlocksGeodeIds: BlockGeodeId[],
  modelBlocksPolyhedronAttribute: PolyhedronAttributeStyle,
): Promise<unknown>[] {
  const polyhedronGroups = groupModelBlocksPolyhedronAttributes(
    modelId,
    typeBlocksGeodeIds,
    modelBlocksPolyhedronAttribute,
  );
  return Object.values(polyhedronGroups).map(
    async ({ name, item, minimum, maximum, colorMap, no_data_color, blockGeodeIds }) => {
      const result = await modelBlocksPolyhedronAttribute.setModelBlocksRemotePolyhedronAttribute(
        modelId,
        blockGeodeIds,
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
  applyModelBlocksRemoteConstantColoring,
  applyModelBlocksRemoteVertexColoring,
  applyModelBlocksRemotePolyhedronColoring,
};
