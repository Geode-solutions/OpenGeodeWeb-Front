import type { ComponentAttribute, ComponentAttributeConfig } from "./types";
import { useRemoteComponentAttributeApply } from "./apply";
import { useRemoteComponentAttributeGetters } from "./getters";
import { useRemoteComponentAttributeMutations } from "./mutations";
import { useRemoteComponentAttributeSend } from "./send";
import { useRemoteComponentAttributeSetters } from "./setters";
import { useRemoteComponentAttributeTimeStep } from "./time_step";

// The coloring of the components of one type by an attribute of one of their elements
function useRemoteComponentAttribute(config: ComponentAttributeConfig): ComponentAttribute {
  const getters = useRemoteComponentAttributeGetters(config);
  const mutations = useRemoteComponentAttributeMutations(config);
  const setAttribute = useRemoteComponentAttributeSend(config, mutations);
  const applyAttribute = useRemoteComponentAttributeApply(getters, setAttribute);
  return {
    name: getters.name,
    item: getters.item,
    range: getters.range,
    colorMap: getters.colorMap,
    noDataColor: getters.noDataColor,
    timeStep: getters.timeStep,
    storedConfig: getters.storedConfig,
    setAttribute,
    setTimeStep: useRemoteComponentAttributeTimeStep(config, getters, applyAttribute),
    ...useRemoteComponentAttributeSetters({ getters, mutations, applyAttribute }),
  };
}

export { useRemoteComponentAttribute };
export type { ComponentAttribute, ComponentAttributeConfig } from "./types";
