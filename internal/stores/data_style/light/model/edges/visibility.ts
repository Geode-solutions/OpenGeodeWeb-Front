import type { ModelId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The viewer draws the edges of a model's surfaces and blocks: the light actor draws the edges of its polygons
export function useLightModelEdgesVisibility(): {
  setLightModelEdgesVisibility: (modelId: ModelId, visibility: Visibility) => void;
  lightModelEdgesVisibility: (modelId: ModelId) => Visibility | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightModelEdgesVisibility(modelId: ModelId, visibility: Visibility): void {
    hybridViewerStore.setEdgesVisibility(modelId, visibility);
  }

  function lightModelEdgesVisibility(modelId: ModelId): Visibility | undefined {
    return hybridViewerStore.edgesVisibility(modelId);
  }

  return { setLightModelEdgesVisibility, lightModelEdgesVisibility };
}
