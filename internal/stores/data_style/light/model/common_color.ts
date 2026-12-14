import type { ColorRGB, ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { ModelColorSchema } from "@ogw_internal/stores/data_style/remote/model/common_schemas";
import type { ResponseOf } from "@ogw_shared/utils/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The light parts of the components take the colors the viewer applied, all at once (one render)
export function useLightModelTypeColor(viewerId: ViewerId): {
  setModelComponentsLightColor: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    color: ColorRGBA,
  ) => void;
  setModelComponentsLightColors: (
    modelId: ModelId,
    colors: ResponseOf<ModelColorSchema>["colors"],
  ) => void;
  modelComponentLightColor: (
    modelId: ModelId,
    componentId: ModelComponentId,
  ) => ColorRGB | undefined;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  // One constant color for every component
  function setModelComponentsLightColor(
    modelId: ModelId,
    componentIds: ModelComponentId[],
    color: ColorRGBA,
  ): void {
    hybridViewerStore.setComponentsColors(
      modelId,
      Object.fromEntries(componentIds.map((componentId) => [componentId, color])),
    );
  }

  // One color per component, e.g. random colors
  function setModelComponentsLightColors(
    modelId: ModelId,
    colors: ResponseOf<ModelColorSchema>["colors"],
  ): void {
    hybridViewerStore.setComponentsColors(
      modelId,
      Object.fromEntries(
        colors.map((componentColor) => [componentColor.geode_id, componentColor.color]),
      ),
    );
  }

  function modelComponentLightColor(
    modelId: ModelId,
    componentId: ModelComponentId,
  ): ColorRGB | undefined {
    return hybridViewerStore.componentColor(modelId, componentId);
  }

  return { setModelComponentsLightColor, setModelComponentsLightColors, modelComponentLightColor };
}
