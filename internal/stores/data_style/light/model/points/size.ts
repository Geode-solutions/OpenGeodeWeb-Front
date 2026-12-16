import type { ModelId } from "@ogw_front/types/identifiers";
import type { PointSize } from "@geode/opengeodeweb-viewer/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The viewer draws the corners of a model with its points size
export function useLightModelPointsSize(viewerId: ViewerId): {
  setModelPointsLightSize: (modelId: ModelId, size: PointSize) => void;
  modelPointsLightSize: (modelId: ModelId) => PointSize | undefined;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  function setModelPointsLightSize(modelId: ModelId, size: PointSize): void {
    hybridViewerStore.setPointSize(modelId, size);
  }

  function modelPointsLightSize(modelId: ModelId): PointSize | undefined {
    return hybridViewerStore.pointSize(modelId);
  }

  return { setModelPointsLightSize, modelPointsLightSize };
}
