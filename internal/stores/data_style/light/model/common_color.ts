import type { ColorRGB, ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { ModelColorSchema } from "@ogw_internal/stores/data_style/remote/model/common_schemas";
import type { ResponseOf } from "@ogw_shared/utils/types.js";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The light parts of the components take the colors the viewer applied, all at once (one render)
export function useLightModelTypeColor(): {
  setLightModelComponentsColor: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    color: ColorRGBA,
  ) => void;
  setLightModelComponentsColors: (
    modelId: ModelId,
    colors: ResponseOf<ModelColorSchema>["colors"],
  ) => void;
  lightModelComponentColor: (
    modelId: ModelId,
    componentId: ModelComponentId,
  ) => ColorRGB | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  // One constant color for every component
  function setLightModelComponentsColor(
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
  function setLightModelComponentsColors(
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

  function lightModelComponentColor(
    modelId: ModelId,
    componentId: ModelComponentId,
  ): ColorRGB | undefined {
    return hybridViewerStore.componentColor(modelId, componentId);
  }

  return { setLightModelComponentsColor, setLightModelComponentsColors, lightModelComponentColor };
}
