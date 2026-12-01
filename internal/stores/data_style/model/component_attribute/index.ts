import type { ComponentAttribute, ComponentAttributeConfig } from "./types";
import { useComponentAttributeApply } from "./apply";
import { useComponentAttributeGetters } from "./getters";
import { useComponentAttributeMutations } from "./mutations";
import { useComponentAttributeSend } from "./send";
import { useComponentAttributeSetters } from "./setters";
import { useComponentAttributeTimeStep } from "./time_step";

// The coloring of the components of one type by an attribute of one of their elements
function useComponentAttribute(config: ComponentAttributeConfig): ComponentAttribute {
  const getters = useComponentAttributeGetters(config);
  const mutations = useComponentAttributeMutations(config);
  const setAttribute = useComponentAttributeSend(config, mutations);
  const applyAttribute = useComponentAttributeApply(getters, setAttribute);
  return {
    name: getters.name,
    item: getters.item,
    range: getters.range,
    colorMap: getters.colorMap,
    noDataColor: getters.noDataColor,
    timeStep: getters.timeStep,
    storedConfig: getters.storedConfig,
    setAttribute,
    setTimeStep: useComponentAttributeTimeStep(config, getters, applyAttribute),
    ...useComponentAttributeSetters({ getters, mutations, applyAttribute }),
  };
}

export { useComponentAttribute };
export type { ComponentAttribute, ComponentAttributeConfig } from "./types";
