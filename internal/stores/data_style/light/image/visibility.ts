import type { ImageId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The light actor of an image follows its visibility
export function useImageVisibilityLight(): {
  showImageVisibility: (imageId: ImageId, visibility: Visibility) => void;
} {
  const hybridViewerStore = useHybridViewerStore();

  function showImageVisibility(imageId: ImageId, visibility: Visibility): void {
    hybridViewerStore.setVisibility(imageId, visibility);
  }

  return { showImageVisibility };
}
