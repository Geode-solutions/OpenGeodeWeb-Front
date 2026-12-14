import type { LineId, ModelId } from "@ogw_front/types/identifiers";
import {
  applyModelLinesRemoteConstantColoring,
  applyModelLinesRemoteEdgeColoring,
  applyModelLinesRemoteVertexColoring,
} from "./apply_coloring";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteModelLinesColor } from "./color";
import { useRemoteModelLinesCommonStyle } from "./common";
import { useRemoteModelLinesEdgeAttribute } from "./edge";
import { useRemoteModelLinesPointsStyle } from "./points";
import { useRemoteModelLinesVertexAttribute } from "./vertex";
import { useRemoteModelLinesVisibility } from "./visibility";

async function setModelLinesRemoteDefaultStyle(_id: ModelId): Promise<void> {
  // Placeholder
}

// oxlint-disable-next-line max-lines-per-function
export function useRemoteModelLinesStyle(viewerId: ViewerId): ReturnType<
  typeof useRemoteModelLinesCommonStyle
> &
  ReturnType<typeof useRemoteModelLinesVisibility> &
  ReturnType<typeof useRemoteModelLinesColor> &
  ReturnType<typeof useRemoteModelLinesPointsStyle> &
  ReturnType<typeof useRemoteModelLinesVertexAttribute> &
  ReturnType<typeof useRemoteModelLinesEdgeAttribute> & {
    applyModelLinesRemoteStyle: (modelId: ModelId) => Promise<void>;
    setModelLinesRemoteDefaultStyle: (modelId: ModelId) => Promise<void>;
  } {
  const dataStore = useDataStore();
  const modelCommonStyle = useRemoteModelLinesCommonStyle(viewerId);
  const modelVisibilityStyle = useRemoteModelLinesVisibility(viewerId);
  const modelColorStyle = useRemoteModelLinesColor(viewerId);
  const modelLinesVertexAttribute = useRemoteModelLinesVertexAttribute(viewerId);
  const modelLinesEdgeAttribute = useRemoteModelLinesEdgeAttribute(viewerId);
  const modelLinesPointsStyle = useRemoteModelLinesPointsStyle(viewerId);

  async function applyModelLinesRemoteVisibilityStyle(
    modelId: ModelId,
    lines_ids: LineId[],
  ): Promise<void> {
    const visibilityGroups: Record<string, LineId[]> = {};
    for (const line_id of lines_ids) {
      const style = modelCommonStyle.modelLineRemoteStyle(modelId, line_id);
      const visibility = String(style.visibility);
      visibilityGroups[visibility] ??= [];
      visibilityGroups[visibility].push(line_id);
    }
    await Promise.all(
      Object.entries(visibilityGroups).map(async ([visibility, ids]) => {
        const result = await modelVisibilityStyle.setModelLinesRemoteVisibility(
          modelId,
          ids,
          visibility === "true",
        );
        return result;
      }),
    );
  }

  async function applyModelLinesRemoteColoringStyle(
    modelId: ModelId,
    lines_ids: LineId[],
  ): Promise<unknown[]> {
    const activeColoringGroups: Record<string, LineId[]> = {};
    for (const line_id of lines_ids) {
      const activeColoring = String(
        modelColorStyle.modelLineRemoteActiveColoring(modelId, line_id),
      );
      activeColoringGroups[activeColoring] ??= [];
      activeColoringGroups[activeColoring].push(line_id);
    }

    const coloringPromises: Promise<unknown>[] = [];

    for (const [type, type_lines_ids] of Object.entries(activeColoringGroups)) {
      if (type === "constant") {
        coloringPromises.push(
          ...applyModelLinesRemoteConstantColoring(modelId, type_lines_ids, modelColorStyle),
        );
      } else if (type === "random") {
        coloringPromises.push(
          modelColorStyle.setModelLinesRemoteColor(modelId, type_lines_ids, undefined, "random"),
        );
      } else if (type === "vertex") {
        coloringPromises.push(
          ...applyModelLinesRemoteVertexColoring(
            modelId,
            type_lines_ids,
            modelLinesVertexAttribute,
          ),
        );
      } else if (type === "edge") {
        coloringPromises.push(
          ...applyModelLinesRemoteEdgeColoring(modelId, type_lines_ids, modelLinesEdgeAttribute),
        );
      }
    }
    const results = await Promise.all(coloringPromises);
    return results;
  }

  async function applyModelLinesRemoteStyle(modelId: ModelId): Promise<void> {
    const lines_ids = await dataStore.getLinesGeodeIds(modelId);
    if (lines_ids.length === 0) {
      return;
    }
    await Promise.all([
      applyModelLinesRemoteVisibilityStyle(modelId, lines_ids),
      applyModelLinesRemoteColoringStyle(modelId, lines_ids),
    ]);
  }

  return {
    applyModelLinesRemoteStyle,
    setModelLinesRemoteDefaultStyle,
    ...modelCommonStyle,
    ...modelVisibilityStyle,
    ...modelColorStyle,
    ...modelLinesVertexAttribute,
    ...modelLinesEdgeAttribute,
    ...modelLinesPointsStyle,
  };
}
