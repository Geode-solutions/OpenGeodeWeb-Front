import type { ModelId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The model visibility shows or hides every light part of the model
export function useLightModelVisibility(): {
  setLightModelVisibility: (modelId: ModelId, visibility: Visibility) => void;
  lightModelVisibility: (modelId: ModelId) => Visibility | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightModelVisibility(modelId: ModelId, visibility: Visibility): void {
    hybridViewerStore.setVisibility(modelId, visibility);
  }

  function lightModelVisibility(modelId: ModelId): Visibility | undefined {
    return hybridViewerStore.visibility(modelId);
  }

  return { setLightModelVisibility, lightModelVisibility };
}
