import type { ComponentAttribute, ComponentAttributeConfig } from "./types";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { useAttributeTimeStepStyle } from "@ogw_internal/stores/data_style/time_step";
import type { useComponentAttributeMutations } from "./mutations";
import { useDataStore } from "@ogw_front/stores/data";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Stores the attribute coloring of components, and sends it to the viewer
export function useComponentAttributeSend(
  { viewerId, schema }: ComponentAttributeConfig,
  { mutateStyle, mutateStoredConfig }: ReturnType<typeof useComponentAttributeMutations>,
): ComponentAttribute["setAttribute"] {
  const { seriesArrayName } = useAttributeTimeStepStyle(viewerId);
  const dataStore = useDataStore();
  const viewerStore = useViewerStore();

  return async (modelId, componentIds, input) => {
    const { name, item, minimum, maximum, colorMap } = input;
    const { no_data_color = DEFAULT_NO_DATA_COLOR } = input;
    await mutateStyle(modelId, componentIds, { name, item });
    await mutateStoredConfig(
      modelId,
      componentIds,
      { name, item },
      { minimum, maximum, colorMap, no_data_color },
    );
    const block_ids = await dataStore.getMeshComponentsBlockIds(modelId, componentIds);
    const result = await viewerStore.request({
      schema,
      params: {
        viewer_id: viewerId,
        id: modelId,
        block_ids,
        name: seriesArrayName(modelId, schema.$id, name),
        item,
        points: [...getRGBPointsFromPreset(colorMap)],
        minimum,
        maximum,
        no_data_color,
      },
    });
    return result;
  };
}
