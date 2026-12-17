import type { ComponentAttributeConfig, ComponentIds } from "./types";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import {
  reapplySameSeries,
  useRemoteAttributeTimeStepStyle,
} from "@ogw_internal/stores/data_style/remote/time_step";
import type { AttributeName } from "@geode/opengeodeweb-viewer/schema_types";
import type { AttributeTimeStep } from "@ogw_front/types/attribute";
import type { useRemoteComponentAttributeApply } from "./apply";
import type { useRemoteComponentAttributeGetters } from "./getters";

type SetTimeStep = (
  modelId: ModelId,
  componentIds: ComponentIds,
  timeStep: AttributeTimeStep,
) => Promise<boolean>;

// The time step of an attribute is shared: the other components showing the same series follow it
export function useRemoteComponentAttributeTimeStep(
  { viewerId, schema, element, coloring, typeComponentIds }: ComponentAttributeConfig,
  getters: ReturnType<typeof useRemoteComponentAttributeGetters>,
  applyAttribute: ReturnType<typeof useRemoteComponentAttributeApply>,
): SetTimeStep {
  const { setAttributeTimeStep } = useRemoteAttributeTimeStepStyle(viewerId);

  // Components shown alike are applied together
  function seriesKey(
    modelId: ModelId,
    name: AttributeName,
    id: ModelComponentId,
  ): string | undefined {
    if (coloring(modelId, id).active !== element || getters.name(modelId, id) !== name) {
      return undefined;
    }
    return [
      getters.item(modelId, id),
      getters.range(modelId, id),
      getters.colorMap(modelId, id),
      JSON.stringify(getters.noDataColor(modelId, id)),
    ].join("|");
  }

  return async (modelId, componentIds, timeStep) => {
    const name = getters.name(modelId, componentIds[0]);
    if (name === undefined) {
      return false;
    }
    await setAttributeTimeStep(modelId, schema.$id, name, timeStep);
    const allIds = await typeComponentIds(modelId);
    let reapplied = false;
    const [applied] = await Promise.all([
      applyAttribute(modelId, componentIds),
      reapplySameSeries(
        allIds,
        componentIds,
        (id) => seriesKey(modelId, name, id),
        async (ids) => {
          reapplied = (await applyAttribute(modelId, ids)) || reapplied;
        },
      ),
    ]);
    return applied || reapplied;
  };
}
