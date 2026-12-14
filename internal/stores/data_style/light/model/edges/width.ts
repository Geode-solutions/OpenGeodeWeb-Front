import type { EdgeWidth } from "@geode/opengeodeweb-viewer/schema_types";
import type { ModelId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The light actor has one line width, for the edges of its polygons and its lines alike
export function useLightModelEdgesWidth(viewerId: ViewerId): {
  setModelEdgesLightWidth: (modelId: ModelId, width: EdgeWidth) => void;
  modelEdgesLightWidth: (modelId: ModelId) => EdgeWidth | undefined;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  function setModelEdgesLightWidth(modelId: ModelId, width: EdgeWidth): void {
    hybridViewerStore.setLineWidth(modelId, width);
  }

  function modelEdgesLightWidth(modelId: ModelId): EdgeWidth | undefined {
    return hybridViewerStore.lineWidth(modelId);
  }

  return { setModelEdgesLightWidth, modelEdgesLightWidth };
}
