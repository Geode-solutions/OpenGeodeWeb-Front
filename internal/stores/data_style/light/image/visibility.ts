import type { ImageId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The light actor of an image follows its visibility
export function useLightImageVisibility(viewerId: ViewerId): {
  setImageLightVisibility: (imageId: ImageId, visibility: Visibility) => void;
  imageLightVisibility: (imageId: ImageId) => Visibility | undefined;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  function setImageLightVisibility(imageId: ImageId, visibility: Visibility): void {
    hybridViewerStore.setVisibility(imageId, visibility);
  }

  function imageLightVisibility(imageId: ImageId): Visibility | undefined {
    return hybridViewerStore.visibility(imageId);
  }

  return { setImageLightVisibility, imageLightVisibility };
}
