import type { ImageId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The light actor of an image follows its visibility
export function useLightImageVisibility(): {
  setLightImageVisibility: (imageId: ImageId, visibility: Visibility) => void;
  lightImageVisibility: (imageId: ImageId) => Visibility | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightImageVisibility(imageId: ImageId, visibility: Visibility): void {
    hybridViewerStore.setVisibility(imageId, visibility);
  }

  function lightImageVisibility(imageId: ImageId): Visibility | undefined {
    return hybridViewerStore.visibility(imageId);
  }

  return { setLightImageVisibility, lightImageVisibility };
}
