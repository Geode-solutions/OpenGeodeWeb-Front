import type { ModelId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The model visibility shows or hides every light part of the model
export function useLightModelVisibility(viewerId: ViewerId): {
  setModelLightVisibility: (modelId: ModelId, visibility: Visibility) => void;
  modelLightVisibility: (modelId: ModelId) => Visibility | undefined;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  function setModelLightVisibility(modelId: ModelId, visibility: Visibility): void {
    hybridViewerStore.setVisibility(modelId, visibility);
  }

  function modelLightVisibility(modelId: ModelId): Visibility | undefined {
    return hybridViewerStore.visibility(modelId);
  }

  return { setModelLightVisibility, modelLightVisibility };
}
