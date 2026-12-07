import type { AttributeGroup, ColorGroup } from "./coloring_groups";
import type { LineId, ModelId } from "@ogw_front/types/identifiers";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import type { useRemoteModelLinesColor } from "./color";
import type { useRemoteModelLinesEdgeAttribute } from "./edge";
import type { useRemoteModelLinesVertexAttribute } from "./vertex";

type ColorStyle = ReturnType<typeof useRemoteModelLinesColor>;
type VertexAttributeStyle = ReturnType<typeof useRemoteModelLinesVertexAttribute>;
type EdgeAttributeStyle = ReturnType<typeof useRemoteModelLinesEdgeAttribute>;

function applyModelLinesRemoteConstantColoring(
  modelId: ModelId,
  typeLinesIds: LineId[],
  modelColorStyle: ColorStyle,
): Promise<unknown>[] {
  const colorGroups: Record<string, ColorGroup> = {};
  for (const lineId of typeLinesIds) {
    const color = modelColorStyle.modelLineRemoteColor(modelId, lineId);
    const color_key = JSON.stringify(color);
    colorGroups[color_key] ??= { color, lineIds: [] };
    colorGroups[color_key].lineIds.push(lineId);
  }
  return Object.values(colorGroups).map(async ({ color, lineIds }) => {
    const result = await modelColorStyle.setModelLinesRemoteColor(
      modelId,
      lineIds,
      color,
      "constant",
    );
    return result;
  });
}

function groupModelLinesVertexAttributes(
  modelId: ModelId,
  typeLinesIds: LineId[],
  modelLinesVertexAttribute: VertexAttributeStyle,
): Record<string, AttributeGroup> {
  const vertexGroups: Record<string, AttributeGroup> = {};
  for (const lineId of typeLinesIds) {
    const name = modelLinesVertexAttribute.modelLinesRemoteVertexAttributeName(modelId, lineId);
    const item = modelLinesVertexAttribute.modelLinesRemoteVertexAttributeItem(modelId, lineId);
    const [minimum, maximum] = modelLinesVertexAttribute.modelLinesRemoteVertexAttributeRange(
      modelId,
      lineId,
    );
    const colorMap = modelLinesVertexAttribute.modelLinesRemoteVertexAttributeColorMap(
      modelId,
      lineId,
    );
    const no_data_color = modelLinesVertexAttribute.modelLinesRemoteVertexAttributeNoDataColor(
      modelId,
      lineId,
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
      vertexGroups[key] = { ...attribute, lineIds: [lineId] };
    } else {
      group.lineIds.push(lineId);
    }
  }
  return vertexGroups;
}

function applyModelLinesRemoteVertexColoring(
  modelId: ModelId,
  typeLinesIds: LineId[],
  modelLinesVertexAttribute: VertexAttributeStyle,
): Promise<unknown>[] {
  const vertexGroups = groupModelLinesVertexAttributes(
    modelId,
    typeLinesIds,
    modelLinesVertexAttribute,
  );
  return Object.values(vertexGroups).map(
    async ({ name, item, minimum, maximum, colorMap, no_data_color, lineIds }) => {
      const result = await modelLinesVertexAttribute.setModelLinesRemoteVertexAttribute(
        modelId,
        lineIds,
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

function groupModelLinesEdgeAttributes(
  modelId: ModelId,
  typeLinesIds: LineId[],
  modelLinesEdgeAttribute: EdgeAttributeStyle,
): Record<string, AttributeGroup> {
  const edgeGroups: Record<string, AttributeGroup> = {};
  for (const lineId of typeLinesIds) {
    const name = modelLinesEdgeAttribute.modelLinesRemoteEdgeAttributeName(modelId, lineId);
    const item = modelLinesEdgeAttribute.modelLinesRemoteEdgeAttributeItem(modelId, lineId);
    const [minimum, maximum] = modelLinesEdgeAttribute.modelLinesRemoteEdgeAttributeRange(
      modelId,
      lineId,
    );
    const colorMap = modelLinesEdgeAttribute.modelLinesRemoteEdgeAttributeColorMap(modelId, lineId);
    const no_data_color = modelLinesEdgeAttribute.modelLinesRemoteEdgeAttributeNoDataColor(
      modelId,
      lineId,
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
    const group = edgeGroups[key];
    if (group === undefined) {
      edgeGroups[key] = { ...attribute, lineIds: [lineId] };
    } else {
      group.lineIds.push(lineId);
    }
  }
  return edgeGroups;
}

function applyModelLinesRemoteEdgeColoring(
  modelId: ModelId,
  typeLinesIds: LineId[],
  modelLinesEdgeAttribute: EdgeAttributeStyle,
): Promise<unknown>[] {
  const edgeGroups = groupModelLinesEdgeAttributes(modelId, typeLinesIds, modelLinesEdgeAttribute);
  return Object.values(edgeGroups).map(
    async ({ name, item, minimum, maximum, colorMap, no_data_color, lineIds }) => {
      const result = await modelLinesEdgeAttribute.setModelLinesRemoteEdgeAttribute(
        modelId,
        lineIds,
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
  applyModelLinesRemoteConstantColoring,
  applyModelLinesRemoteVertexColoring,
  applyModelLinesRemoteEdgeColoring,
};
