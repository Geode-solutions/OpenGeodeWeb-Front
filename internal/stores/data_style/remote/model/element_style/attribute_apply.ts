import type { ElementStyleConfig, ElementStyleRequest } from "./types";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { useRemoteAttributeTimeStepStyle } from "@ogw_internal/stores/data_style/remote/time_step";
import type { useRemoteElementStyleGetters } from "./getters";

type ElementAttributeApply = (
  modelId: ModelId,
  componentIds: ModelComponentId[],
) => Promise<unknown>;

// Sends the vertex attribute coloring of components, as their first one has it, to the viewer
export function useRemoteElementAttributeApply(
  { viewerId, schemas }: ElementStyleConfig,
  getters: ReturnType<typeof useRemoteElementStyleGetters>,
  requestElement: ElementStyleRequest,
): ElementAttributeApply {
  const { seriesArrayName } = useRemoteAttributeTimeStepStyle(viewerId);

  return async (modelId, componentIds) => {
    const [referenceId] = componentIds;
    const name = getters.vertexAttributeName(modelId, referenceId);
    const { minimum, maximum, colorMap, no_data_color } = getters.storedConfig(
      modelId,
      referenceId,
    );
    if (
      name === undefined ||
      minimum === undefined ||
      maximum === undefined ||
      colorMap === undefined
    ) {
      return undefined;
    }
    const schema = schemas.vertexAttribute;
    const result = await requestElement(modelId, componentIds, schema, {
      name: seriesArrayName(modelId, schema.$id, name),
      item: getters.vertexAttributeItem(modelId, referenceId),
      points: [...getRGBPointsFromPreset(colorMap)],
      minimum,
      maximum,
      no_data_color,
      style: { coloring: { active: "vertex" } },
    });
    return result;
  };
}
