import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The light parts of the components follow their visibility
export function useLightModelTypeVisibility(): {
  setLightModelComponentsVisibility: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    visibility: Visibility,
  ) => void;
  lightModelComponentVisibility: (
    modelId: ModelId,
    componentId: ModelComponentId,
  ) => Visibility | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightModelComponentsVisibility(
    modelId: ModelId,
    componentIds: ModelComponentId[],
    visibility: Visibility,
  ): void {
    hybridViewerStore.setComponentsVisibility(modelId, componentIds, visibility);
  }

  function lightModelComponentVisibility(
    modelId: ModelId,
    componentId: ModelComponentId,
  ): Visibility | undefined {
    return hybridViewerStore.componentVisibility(modelId, componentId);
  }

  return { setLightModelComponentsVisibility, lightModelComponentVisibility };
}
