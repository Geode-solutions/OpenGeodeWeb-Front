import type { ModelId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The viewer draws the points of every component of a model: the light view draws the points of its light actor
export function useLightModelPointsVisibility(viewerId: ViewerId): {
  setModelPointsLightVisibility: (modelId: ModelId, visibility: Visibility) => void;
  modelPointsLightVisibility: (modelId: ModelId) => Visibility | undefined;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  function setModelPointsLightVisibility(modelId: ModelId, visibility: Visibility): void {
    hybridViewerStore.setPointsVisibility(modelId, visibility);
  }

  function modelPointsLightVisibility(modelId: ModelId): Visibility | undefined {
    return hybridViewerStore.pointsVisibility(modelId);
  }

  return { setModelPointsLightVisibility, modelPointsLightVisibility };
}
