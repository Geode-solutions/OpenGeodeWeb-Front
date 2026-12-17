// The light view has no alpha in its colors and draws attributes in their no-data color
import type { ColorRGB, ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { until } from "@vueuse/core";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

function lightRgb(color: ColorRGBA): ColorRGB;
function lightRgb(color: ColorRGBA | undefined): ColorRGB | undefined;
function lightRgb(color: ColorRGBA | undefined): ColorRGB | undefined {
  if (!color) {
    return undefined;
  }
  const { red, green, blue } = color;
  return { red, green, blue };
}

const NO_DATA_RGB = lightRgb(DEFAULT_NO_DATA_COLOR);

// A data in the light view with its simplified light viewable: the import refines it without waiting, so the
// Scene entry is the bounding box until that refine is over
async function addLightItem(dataId: DataId): Promise<void> {
  const hybridViewerStore = useHybridViewerStore("viewer_1");
  await hybridViewerStore.addItem(dataId);
  await until(() => hybridViewerStore.pendingRefines).toBe(0);
}

export { NO_DATA_RGB, addLightItem, lightRgb };
