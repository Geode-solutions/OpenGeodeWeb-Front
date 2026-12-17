import type { CornerId, ModelId } from "@ogw_front/types/identifiers";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { NonEmptyArray } from "@ogw_front/utils/arrays";
import type { ValidAttributeInput } from "@ogw_internal/stores/data_style/remote/attribute_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteModelCornersColor } from "./color";
import { useRemoteModelCornersCommonStyle } from "./common";
import { useRemoteModelCornersVertexAttribute } from "./vertex";
import { useRemoteModelCornersVisibility } from "./visibility";

interface ColorGroup {
  color: ColorRGBA | undefined;
  cornerIds: CornerId[];
}

interface AttributeGroup extends ValidAttributeInput {
  cornerIds: NonEmptyArray<CornerId>;
}

async function setModelCornersRemoteDefaultStyle(_id: ModelId): Promise<void> {
  // Placeholder
}

type ModelCornersStyleApi = ReturnType<typeof useRemoteModelCornersCommonStyle> &
  ReturnType<typeof useRemoteModelCornersVisibility> &
  ReturnType<typeof useRemoteModelCornersColor> &
  ReturnType<typeof useRemoteModelCornersVertexAttribute> & {
    applyModelCornersRemoteStyle: (modelId: ModelId) => Promise<void>;
    setModelCornersRemoteDefaultStyle: (modelId: ModelId) => Promise<void>;
  };

export function useRemoteModelCornersStyle(viewerId: ViewerId): ModelCornersStyleApi {
  const dataStore = useDataStore();
  const modelCommonStyle = useRemoteModelCornersCommonStyle(viewerId);
  const modelVisibilityStyle = useRemoteModelCornersVisibility(viewerId);
  const modelColorStyle = useRemoteModelCornersColor(viewerId);
  const modelCornersVertexAttribute = useRemoteModelCornersVertexAttribute(viewerId);

  async function applyModelCornersRemoteVisibilityStyle(
    modelId: ModelId,
    cornerIds: CornerId[],
  ): Promise<unknown[]> {
    const visibilityGroups: Record<string, CornerId[]> = {};
    for (const cornerId of cornerIds) {
      const style = modelCommonStyle.modelCornerRemoteStyle(modelId, cornerId);
      const visibility = String(style.visibility);
      visibilityGroups[visibility] ??= [];
      visibilityGroups[visibility].push(cornerId);
    }
    const results = await Promise.all(
      Object.entries(visibilityGroups).map(async ([visibility, ids]) => {
        const result = await modelVisibilityStyle.setModelCornersRemoteVisibility(
          modelId,
          ids,
          visibility === "true",
        );
        return result;
      }),
    );
    return results;
  }

  function groupCornersByActiveColoring(
    modelId: ModelId,
    cornerIds: CornerId[],
  ): Record<string, CornerId[]> {
    const activeColoringGroups: Record<string, CornerId[]> = {};
    for (const cornerId of cornerIds) {
      const activeColoring = String(
        modelColorStyle.modelCornerRemoteActiveColoring(modelId, cornerId),
      );
      activeColoringGroups[activeColoring] ??= [];
      activeColoringGroups[activeColoring].push(cornerId);
    }
    return activeColoringGroups;
  }

  function applyConstantColoring(modelId: ModelId, typeCornerIds: CornerId[]): Promise<unknown>[] {
    const colorGroups: Record<string, ColorGroup> = {};
    for (const cornerId of typeCornerIds) {
      const color = modelColorStyle.modelCornerRemoteColor(modelId, cornerId);
      const color_key = JSON.stringify(color);
      colorGroups[color_key] ??= { color, cornerIds: [] };
      colorGroups[color_key].cornerIds.push(cornerId);
    }
    return Object.values(colorGroups).map(async ({ color, cornerIds }) => {
      const result = await modelColorStyle.setModelCornersRemoteColor(
        modelId,
        cornerIds,
        color,
        "constant",
      );
      return result;
    });
  }

  function groupCornersByVertexAttribute(
    modelId: ModelId,
    cornerIds: CornerId[],
  ): Record<string, AttributeGroup> {
    const vertexGroups: Record<string, AttributeGroup> = {};
    for (const cornerId of cornerIds) {
      const name = modelCornersVertexAttribute.modelCornersRemoteVertexAttributeName(
        modelId,
        cornerId,
      );
      const item = modelCornersVertexAttribute.modelCornersRemoteVertexAttributeItem(
        modelId,
        cornerId,
      );
      const [minimum, maximum] = modelCornersVertexAttribute.modelCornersRemoteVertexAttributeRange(
        modelId,
        cornerId,
      );
      const colorMap = modelCornersVertexAttribute.modelCornersRemoteVertexAttributeColorMap(
        modelId,
        cornerId,
      );
      const no_data_color =
        modelCornersVertexAttribute.modelCornersRemoteVertexAttributeNoDataColor(modelId, cornerId);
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
        vertexGroups[key] = { ...attribute, cornerIds: [cornerId] };
      } else {
        group.cornerIds.push(cornerId);
      }
    }
    return vertexGroups;
  }

  function applyVertexColoring(modelId: ModelId, typeCornerIds: CornerId[]): Promise<unknown>[] {
    const vertexGroups = groupCornersByVertexAttribute(modelId, typeCornerIds);
    return Object.values(vertexGroups).map(
      async ({ name, item, minimum, maximum, colorMap, no_data_color, cornerIds }) => {
        const result = await modelCornersVertexAttribute.setModelCornersRemoteVertexAttribute(
          modelId,
          cornerIds,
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

  async function applyModelCornersRemoteColoringStyle(
    modelId: ModelId,
    cornerIds: CornerId[],
  ): Promise<unknown[]> {
    const activeColoringGroups = groupCornersByActiveColoring(modelId, cornerIds);

    const coloringPromises: Promise<unknown>[] = [];

    for (const [type, typeCornerIds] of Object.entries(activeColoringGroups)) {
      if (type === "constant") {
        coloringPromises.push(...applyConstantColoring(modelId, typeCornerIds));
      } else if (type === "random") {
        coloringPromises.push(
          modelColorStyle.setModelCornersRemoteColor(modelId, typeCornerIds, undefined, "random"),
        );
      } else if (type === "vertex") {
        coloringPromises.push(...applyVertexColoring(modelId, typeCornerIds));
      }
    }

    const results = await Promise.all(coloringPromises);
    return results;
  }

  async function applyModelCornersRemoteStyle(modelId: ModelId): Promise<void> {
    const cornerIds = await dataStore.getCornersGeodeIds(modelId);
    if (cornerIds.length === 0) {
      return;
    }

    await Promise.all([
      applyModelCornersRemoteVisibilityStyle(modelId, cornerIds),
      applyModelCornersRemoteColoringStyle(modelId, cornerIds),
    ]);
  }

  return {
    applyModelCornersRemoteStyle,
    setModelCornersRemoteDefaultStyle,
    ...modelCommonStyle,
    ...modelVisibilityStyle,
    ...modelColorStyle,
    ...modelCornersVertexAttribute,
  };
}
