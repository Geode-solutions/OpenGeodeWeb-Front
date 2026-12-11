import type { AttributeGroup, ColorGroup } from "./coloring_groups";
import type { BlockId, ModelId } from "@ogw_front/types/identifiers";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import type { useRemoteModelBlocksColor } from "./color";
import type { useRemoteModelBlocksPolyhedronAttribute } from "./polyhedron";
import type { useRemoteModelBlocksVertexAttribute } from "./vertex";

type ColorStyle = ReturnType<typeof useRemoteModelBlocksColor>;
type VertexAttributeStyle = ReturnType<typeof useRemoteModelBlocksVertexAttribute>;
type PolyhedronAttributeStyle = ReturnType<typeof useRemoteModelBlocksPolyhedronAttribute>;

function applyModelBlocksRemoteConstantColoring(
  modelId: ModelId,
  typeBlocksIds: BlockId[],
  modelColorStyle: ColorStyle,
): Promise<unknown>[] {
  const colorGroups: Record<string, ColorGroup> = {};
  for (const blockId of typeBlocksIds) {
    const color = modelColorStyle.modelBlockRemoteColor(modelId, blockId);
    const color_key = JSON.stringify(color);
    colorGroups[color_key] ??= { color, blockIds: [] };
    colorGroups[color_key].blockIds.push(blockId);
  }
  return Object.values(colorGroups).map(async ({ color, blockIds }) => {
    const result = await modelColorStyle.setModelBlocksRemoteColor(
      modelId,
      blockIds,
      color,
      "constant",
    );
    return result;
  });
}

function groupModelBlocksVertexAttributes(
  modelId: ModelId,
  typeBlocksIds: BlockId[],
  modelBlocksVertexAttribute: VertexAttributeStyle,
): Record<string, AttributeGroup> {
  const vertexGroups: Record<string, AttributeGroup> = {};
  for (const blockId of typeBlocksIds) {
    const name = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeName(modelId, blockId);
    const item = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeItem(modelId, blockId);
    const [minimum, maximum] = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeRange(
      modelId,
      blockId,
    );
    const colorMap = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeColorMap(
      modelId,
      blockId,
    );
    const no_data_color = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeNoDataColor(
      modelId,
      blockId,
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
      vertexGroups[key] = { ...attribute, blockIds: [blockId] };
    } else {
      group.blockIds.push(blockId);
    }
  }
  return vertexGroups;
}

function applyModelBlocksRemoteVertexColoring(
  modelId: ModelId,
  typeBlocksIds: BlockId[],
  modelBlocksVertexAttribute: VertexAttributeStyle,
): Promise<unknown>[] {
  const vertexGroups = groupModelBlocksVertexAttributes(
    modelId,
    typeBlocksIds,
    modelBlocksVertexAttribute,
  );
  return Object.values(vertexGroups).map(
    async ({ name, item, minimum, maximum, colorMap, no_data_color, blockIds }) => {
      const result = await modelBlocksVertexAttribute.setModelBlocksRemoteVertexAttribute(
        modelId,
        blockIds,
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
  typeBlocksIds: BlockId[],
  modelBlocksPolyhedronAttribute: PolyhedronAttributeStyle,
): Record<string, AttributeGroup> {
  const polyhedronGroups: Record<string, AttributeGroup> = {};
  for (const blockId of typeBlocksIds) {
    const name = modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeName(
      modelId,
      blockId,
    );
    const item = modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeItem(
      modelId,
      blockId,
    );
    const [minimum, maximum] =
      modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeRange(modelId, blockId);
    const colorMap = modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeColorMap(
      modelId,
      blockId,
    );
    const no_data_color =
      modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeNoDataColor(
        modelId,
        blockId,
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
      polyhedronGroups[key] = { ...attribute, blockIds: [blockId] };
    } else {
      group.blockIds.push(blockId);
    }
  }
  return polyhedronGroups;
}

function applyModelBlocksRemotePolyhedronColoring(
  modelId: ModelId,
  typeBlocksIds: BlockId[],
  modelBlocksPolyhedronAttribute: PolyhedronAttributeStyle,
): Promise<unknown>[] {
  const polyhedronGroups = groupModelBlocksPolyhedronAttributes(
    modelId,
    typeBlocksIds,
    modelBlocksPolyhedronAttribute,
  );
  return Object.values(polyhedronGroups).map(
    async ({ name, item, minimum, maximum, colorMap, no_data_color, blockIds }) => {
      const result = await modelBlocksPolyhedronAttribute.setModelBlocksRemotePolyhedronAttribute(
        modelId,
        blockIds,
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
