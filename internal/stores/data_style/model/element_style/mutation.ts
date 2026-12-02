import type { ElementStyleConfig, ElementStyleMutation } from "./types";
import { useDataStore } from "@ogw_front/stores/data";
import { useModelCommonStyle } from "@ogw_internal/stores/data_style/model/common";

// The type style is updated too when every component of the type is targeted
export function useElementStyleMutation({
  viewerId,
  type,
  element,
}: ElementStyleConfig): ElementStyleMutation {
  const dataStore = useDataStore();
  const modelCommonStyle = useModelCommonStyle(viewerId);

  return async (modelId, componentIds, values) => {
    const tasks = [
      modelCommonStyle.mutateComponentStyles(modelId, componentIds, { [element]: values }),
    ];
    const totalIds = await dataStore.getMeshComponentGeodeIds(modelId, type);
    if (componentIds.length === totalIds.length) {
      tasks.push(
        modelCommonStyle.mutateModelComponentTypeStyle(modelId, type, { [element]: values }),
      );
    }
    await Promise.all(tasks);
  };
}
