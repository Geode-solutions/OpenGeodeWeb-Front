import type { ComponentAttribute, ComponentAttributeConfig } from "./types";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { useDataStore } from "@ogw_front/stores/data";
import { useLightRestyle } from "@ogw_internal/stores/data_style/light/restyle";
import { useRemoteAttributeTimeStepStyle } from "@ogw_internal/stores/data_style/remote/time_step";
import type { useRemoteComponentAttributeMutations } from "./mutations";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Stores the attribute coloring of components, and sends it to the viewer
export function useRemoteComponentAttributeSend(
  { viewerId, schema }: ComponentAttributeConfig,
  { mutateStyle, mutateStoredConfig }: ReturnType<typeof useRemoteComponentAttributeMutations>,
): ComponentAttribute["setAttribute"] {
  const { seriesArrayName } = useRemoteAttributeTimeStepStyle(viewerId);
  const dataStore = useDataStore();
  const viewerStore = useViewerStore();
  const { restyleLightItem } = useLightRestyle(viewerId);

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
    // The light view shows the no-data color of the attribute
    restyleLightItem(modelId);
    return result;
  };
}
