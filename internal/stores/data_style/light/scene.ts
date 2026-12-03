import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import { toViewerColor } from "@ogw_front/composables/viewer_reset";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The light view shows the scene background color too
export function useSceneLight(): {
  showSceneBackgroundColor: (color: ColorRGBA) => Promise<void>;
} {
  const hybridViewerStore = useHybridViewerStore();

  async function showSceneBackgroundColor(color: ColorRGBA): Promise<void> {
    await hybridViewerStore.setBackgroundColor(toViewerColor(color));
  }

  return { showSceneBackgroundColor };
}
