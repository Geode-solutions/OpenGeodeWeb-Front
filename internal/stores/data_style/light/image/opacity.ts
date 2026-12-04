import type { ImageId } from "@ogw_front/types/identifiers";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The light actor of an image follows its opacity
export function useLightImageOpacity(): {
  setLightImageOpacity: (imageId: ImageId, opacity: Opacity) => void;
  lightImageOpacity: (imageId: ImageId) => Opacity | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightImageOpacity(imageId: ImageId, opacity: Opacity): void {
    hybridViewerStore.setOpacity(imageId, opacity);
  }

  function lightImageOpacity(imageId: ImageId): Opacity | undefined {
    return hybridViewerStore.opacity(imageId);
  }

  return { setLightImageOpacity, lightImageOpacity };
}
