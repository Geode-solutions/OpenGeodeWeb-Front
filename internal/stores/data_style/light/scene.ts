import type { ColorRGB, ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import { toViewerColor } from "@ogw_front/composables/viewer_reset";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The light view shows the scene background color too
export function useLightScene(): {
  setSceneLightBackgroundColor: (color: ColorRGBA) => Promise<void>;
  sceneLightBackgroundColor: () => ColorRGB | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  async function setSceneLightBackgroundColor(color: ColorRGBA): Promise<void> {
    await hybridViewerStore.setBackgroundColor(toViewerColor(color));
  }

  function sceneLightBackgroundColor(): ColorRGB | undefined {
    return hybridViewerStore.backgroundColor();
  }

  return { setSceneLightBackgroundColor, sceneLightBackgroundColor };
}
