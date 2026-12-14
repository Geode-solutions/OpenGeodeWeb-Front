import type { ImageId } from "@ogw_front/types/identifiers";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The light actor of an image follows its opacity
export function useLightImageOpacity(viewerId: ViewerId): {
  setImageLightOpacity: (imageId: ImageId, opacity: Opacity) => void;
  imageLightOpacity: (imageId: ImageId) => Opacity | undefined;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  function setImageLightOpacity(imageId: ImageId, opacity: Opacity): void {
    hybridViewerStore.setOpacity(imageId, opacity);
  }

  function imageLightOpacity(imageId: ImageId): Opacity | undefined {
    return hybridViewerStore.opacity(imageId);
  }

  return { setImageLightOpacity, imageLightOpacity };
}
