import type { ModelId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The viewer draws the points of every component of a model: the light view draws the points of its light actor
export function useLightModelPointsVisibility(): {
  setLightModelPointsVisibility: (modelId: ModelId, visibility: Visibility) => void;
  lightModelPointsVisibility: (modelId: ModelId) => Visibility | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightModelPointsVisibility(modelId: ModelId, visibility: Visibility): void {
    hybridViewerStore.setPointsVisibility(modelId, visibility);
  }

  function lightModelPointsVisibility(modelId: ModelId): Visibility | undefined {
    return hybridViewerStore.pointsVisibility(modelId);
  }

  return { setLightModelPointsVisibility, lightModelPointsVisibility };
}
