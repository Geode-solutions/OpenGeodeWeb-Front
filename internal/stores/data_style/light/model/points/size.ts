import type { ModelId } from "@ogw_front/types/identifiers";
import type { PointSize } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The viewer draws the corners of a model with its points size
export function useLightModelPointsSize(): {
  setLightModelPointsSize: (modelId: ModelId, size: PointSize) => void;
  lightModelPointsSize: (modelId: ModelId) => PointSize | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightModelPointsSize(modelId: ModelId, size: PointSize): void {
    hybridViewerStore.setPointSize(modelId, size);
  }

  function lightModelPointsSize(modelId: ModelId): PointSize | undefined {
    return hybridViewerStore.pointSize(modelId);
  }

  return { setLightModelPointsSize, lightModelPointsSize };
}
