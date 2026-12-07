import type { AttributeGroup, ColorGroup } from "./coloring_groups";
import type { BlockGeodeId, ModelId } from "@ogw_front/types/identifiers";
import { isAttributeValid } from "@ogw_internal/stores/data_style/attribute_valid";
import type { useModelBlocksColor } from "./color";
import type { useModelBlocksPolyhedronAttribute } from "./polyhedron";
import type { useModelBlocksVertexAttribute } from "./vertex";

type ColorStyle = ReturnType<typeof useModelBlocksColor>;
type VertexAttributeStyle = ReturnType<typeof useModelBlocksVertexAttribute>;
type PolyhedronAttributeStyle = ReturnType<typeof useModelBlocksPolyhedronAttribute>;

function applyModelBlocksConstantColoring(
  modelId: ModelId,
  typeBlocksGeodeIds: BlockGeodeId[],
  modelColorStyle: ColorStyle,
): Promise<unknown>[] {
  const colorGroups: Record<string, ColorGroup> = {};
  for (const blockGeodeId of typeBlocksGeodeIds) {
    const color = modelColorStyle.modelBlockColor(modelId, blockGeodeId);
    const color_key = JSON.stringify(color);
    colorGroups[color_key] ??= { color, blockGeodeIds: [] };
    colorGroups[color_key].blockGeodeIds.push(blockGeodeId);
  }
  return Object.values(colorGroups).map(async ({ color, blockGeodeIds }) => {
    const result = await modelColorStyle.setModelBlocksColor(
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
    const name = modelBlocksVertexAttribute.modelBlocksVertexAttributeName(modelId, blockGeodeId);
    const item = modelBlocksVertexAttribute.modelBlocksVertexAttributeItem(modelId, blockGeodeId);
    const [minimum, maximum] = modelBlocksVertexAttribute.modelBlocksVertexAttributeRange(
      modelId,
      blockGeodeId,
    );
    const colorMap = modelBlocksVertexAttribute.modelBlocksVertexAttributeColorMap(
      modelId,
      blockGeodeId,
    );
    const no_data_color = modelBlocksVertexAttribute.modelBlocksVertexAttributeNoDataColor(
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

function applyModelBlocksVertexColoring(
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
      const result = await modelBlocksVertexAttribute.setModelBlocksVertexAttribute(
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
    const name = modelBlocksPolyhedronAttribute.modelBlocksPolyhedronAttributeName(
      modelId,
      blockGeodeId,
    );
    const item = modelBlocksPolyhedronAttribute.modelBlocksPolyhedronAttributeItem(
      modelId,
      blockGeodeId,
    );
    const [minimum, maximum] = modelBlocksPolyhedronAttribute.modelBlocksPolyhedronAttributeRange(
      modelId,
      blockGeodeId,
    );
    const colorMap = modelBlocksPolyhedronAttribute.modelBlocksPolyhedronAttributeColorMap(
      modelId,
      blockGeodeId,
    );
    const no_data_color = modelBlocksPolyhedronAttribute.modelBlocksPolyhedronAttributeNoDataColor(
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

function applyModelBlocksPolyhedronColoring(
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
      const result = await modelBlocksPolyhedronAttribute.setModelBlocksPolyhedronAttribute(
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
  applyModelBlocksConstantColoring,
  applyModelBlocksVertexColoring,
  applyModelBlocksPolyhedronColoring,
};
