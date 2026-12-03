import type { ModelId } from "@ogw_front/types/identifiers";
import type { PointSize } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The viewer draws the corners of a model with its points size
export function useModelPointsSizeLight(): {
  showModelPointsSize: (modelId: ModelId, size: PointSize) => void;
} {
  const hybridViewerStore = useHybridViewerStore();

  function showModelPointsSize(modelId: ModelId, size: PointSize): void {
    hybridViewerStore.setPointSize(modelId, size);
  }

  return { showModelPointsSize };
}
