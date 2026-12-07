import type { ModelId } from "@ogw_front/types/identifiers";
import type { PointSize } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The viewer draws the corners of a model with its points size
export function useLightModelPointsSize(): {
  setModelPointsLightSize: (modelId: ModelId, size: PointSize) => void;
  modelPointsLightSize: (modelId: ModelId) => PointSize | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setModelPointsLightSize(modelId: ModelId, size: PointSize): void {
    hybridViewerStore.setPointSize(modelId, size);
  }

  function modelPointsLightSize(modelId: ModelId): PointSize | undefined {
    return hybridViewerStore.pointSize(modelId);
  }

  return { setModelPointsLightSize, modelPointsLightSize };
}
