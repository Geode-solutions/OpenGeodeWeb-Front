import type { ModelId, SurfaceId } from "@ogw_front/types/identifiers";
import {
  applyModelSurfacesRemoteConstantColoring,
  applyModelSurfacesRemotePolygonColoring,
  applyModelSurfacesRemoteVertexColoring,
} from "./apply_coloring";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteModelSurfacesColor } from "./color";
import { useRemoteModelSurfacesCommonStyle } from "./common";
import { useRemoteModelSurfacesEdgesStyle } from "./edges";
import { useRemoteModelSurfacesPointsStyle } from "./points";
import { useRemoteModelSurfacesPolygonAttribute } from "./polygon";
import { useRemoteModelSurfacesVertexAttribute } from "./vertex";
import { useRemoteModelSurfacesVisibility } from "./visibility";

async function setModelSurfacesRemoteDefaultStyle(_id: ModelId): Promise<void> {
  // Placeholder
}

type UseModelSurfacesStyleReturn = ReturnType<typeof useRemoteModelSurfacesCommonStyle> &
  ReturnType<typeof useRemoteModelSurfacesVisibility> &
  ReturnType<typeof useRemoteModelSurfacesColor> &
  ReturnType<typeof useRemoteModelSurfacesPointsStyle> &
  ReturnType<typeof useRemoteModelSurfacesEdgesStyle> &
  ReturnType<typeof useRemoteModelSurfacesVertexAttribute> &
  ReturnType<typeof useRemoteModelSurfacesPolygonAttribute> & {
    applyModelSurfacesRemoteStyle: (modelId: ModelId) => Promise<void>;
    setModelSurfacesRemoteDefaultStyle: (modelId: ModelId) => Promise<void>;
  };

// oxlint-disable-next-line max-lines-per-function
export function useRemoteModelSurfacesStyle(viewerId: ViewerId): UseModelSurfacesStyleReturn {
  const dataStore = useDataStore();
  const modelCommonStyle = useRemoteModelSurfacesCommonStyle(viewerId);
  const modelVisibilityStyle = useRemoteModelSurfacesVisibility(viewerId);
  const modelColorStyle = useRemoteModelSurfacesColor(viewerId);
  const modelSurfacesVertexAttribute = useRemoteModelSurfacesVertexAttribute(viewerId);
  const modelSurfacesPolygonAttribute = useRemoteModelSurfacesPolygonAttribute(viewerId);
  const modelSurfacesPointsStyle = useRemoteModelSurfacesPointsStyle(viewerId);
  const modelSurfacesEdgesStyle = useRemoteModelSurfacesEdgesStyle(viewerId);

  async function applyModelSurfacesRemoteVisibilityStyle(
    modelId: ModelId,
    surfaces_ids: SurfaceId[],
  ): Promise<void> {
    const visibilityGroups: Record<string, SurfaceId[]> = {};
    for (const surfaces_id of surfaces_ids) {
      const style = modelCommonStyle.modelSurfaceRemoteStyle(modelId, surfaces_id);
      const visibility = String(style.visibility);
      visibilityGroups[visibility] ??= [];
      visibilityGroups[visibility].push(surfaces_id);
    }
    await Promise.all(
      Object.entries(visibilityGroups).map(async ([visibility, ids]) => {
        const result = await modelVisibilityStyle.setModelSurfacesRemoteVisibility(
          modelId,
          ids,
          visibility === "true",
        );
        return result;
      }),
    );
  }

  async function applyModelSurfacesRemoteColoringStyle(
    modelId: ModelId,
    surfaces_ids: SurfaceId[],
  ): Promise<unknown[]> {
    const activeColoringGroups: Record<string, SurfaceId[]> = {};
    for (const surfaces_id of surfaces_ids) {
      const activeColoring = String(
        modelColorStyle.modelSurfaceRemoteActiveColoring(modelId, surfaces_id),
      );
      activeColoringGroups[activeColoring] ??= [];
      activeColoringGroups[activeColoring].push(surfaces_id);
    }

    const coloringPromises: Promise<unknown>[] = [];

    for (const [type, type_surfaces_ids] of Object.entries(activeColoringGroups)) {
      if (type === "constant") {
        coloringPromises.push(
          ...applyModelSurfacesRemoteConstantColoring(modelId, type_surfaces_ids, modelColorStyle),
        );
      } else if (type === "random") {
        coloringPromises.push(
          modelColorStyle.setModelSurfacesRemoteColor(
            modelId,
            type_surfaces_ids,
            undefined,
            "random",
          ),
        );
      } else if (type === "vertex") {
        coloringPromises.push(
          ...applyModelSurfacesRemoteVertexColoring(
            modelId,
            type_surfaces_ids,
            modelSurfacesVertexAttribute,
          ),
        );
      } else if (type === "polygon") {
        coloringPromises.push(
          ...applyModelSurfacesRemotePolygonColoring(
            modelId,
            type_surfaces_ids,
            modelSurfacesPolygonAttribute,
          ),
        );
      }
    }
    const results = await Promise.all(coloringPromises);
    return results;
  }

  async function applyModelSurfacesRemoteStyle(modelId: ModelId): Promise<void> {
    const surfaces_ids = await dataStore.getSurfacesGeodeIds(modelId);
    if (surfaces_ids.length === 0) {
      return;
    }
    await Promise.all([
      applyModelSurfacesRemoteVisibilityStyle(modelId, surfaces_ids),
      applyModelSurfacesRemoteColoringStyle(modelId, surfaces_ids),
    ]);
  }

  return {
    applyModelSurfacesRemoteStyle,
    setModelSurfacesRemoteDefaultStyle,
    ...modelCommonStyle,
    ...modelVisibilityStyle,
    ...modelColorStyle,
    ...modelSurfacesVertexAttribute,
    ...modelSurfacesPolygonAttribute,
    ...modelSurfacesPointsStyle,
    ...modelSurfacesEdgesStyle,
  };
}
