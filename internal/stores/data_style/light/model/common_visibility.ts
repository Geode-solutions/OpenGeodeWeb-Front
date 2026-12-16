import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The light parts of the components follow their visibility
export function useLightModelTypeVisibility(viewerId: ViewerId): {
  setModelComponentsLightVisibility: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    visibility: Visibility,
  ) => void;
  modelComponentLightVisibility: (
    modelId: ModelId,
    componentId: ModelComponentId,
  ) => Visibility | undefined;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  function setModelComponentsLightVisibility(
    modelId: ModelId,
    componentIds: ModelComponentId[],
    visibility: Visibility,
  ): void {
    hybridViewerStore.setComponentsVisibility(modelId, componentIds, visibility);
  }

  function modelComponentLightVisibility(
    modelId: ModelId,
    componentId: ModelComponentId,
  ): Visibility | undefined {
    return hybridViewerStore.componentVisibility(modelId, componentId);
  }

  return { setModelComponentsLightVisibility, modelComponentLightVisibility };
}
