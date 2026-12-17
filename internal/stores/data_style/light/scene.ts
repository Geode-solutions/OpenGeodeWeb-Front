import type { ColorRGB, ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { rgbOf } from "@ogw_front/utils/rgb";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The light view shows the scene background color too
export function useLightScene(viewerId: ViewerId): {
  setSceneLightBackgroundColor: (color: ColorRGBA) => Promise<void>;
  sceneLightBackgroundColor: () => ColorRGB | undefined;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  async function setSceneLightBackgroundColor(color: ColorRGBA): Promise<void> {
    await hybridViewerStore.setBackgroundColor(rgbOf(color));
  }

  function sceneLightBackgroundColor(): ColorRGB | undefined {
    return hybridViewerStore.backgroundColor();
  }

  return { setSceneLightBackgroundColor, sceneLightBackgroundColor };
}
