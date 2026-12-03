import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The light parts of the components follow their visibility
export function useModelTypeVisibilityLight(): {
  showModelComponentsVisibility: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    visibility: Visibility,
  ) => void;
} {
  const hybridViewerStore = useHybridViewerStore();

  function showModelComponentsVisibility(
    modelId: ModelId,
    componentIds: ModelComponentId[],
    visibility: Visibility,
  ): void {
    hybridViewerStore.setComponentsVisibility(modelId, componentIds, visibility);
  }

  return { showModelComponentsVisibility };
}
