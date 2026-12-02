import type { ElementStyleConfig } from "./types";
import { useElementAttributeApply } from "./attribute_apply";
import { useElementAttributeMutations } from "./attribute_mutations";
import { useElementAttributeSetters } from "./attribute_setters";
import { useElementStyleApply } from "./apply";
import { useElementStyleGetters } from "./getters";
import { useElementStyleMutation } from "./mutation";
import { useElementStyleRequest } from "./requests";
import { useElementStyleSetters } from "./setters";

type ElementStyleGetters = ReturnType<typeof useElementStyleGetters>;

type ModelComponentElementStyle = Omit<ElementStyleGetters, "style" | "lastItem" | "storedConfig"> &
  ReturnType<typeof useElementStyleSetters> &
  ReturnType<typeof useElementAttributeSetters> &
  ReturnType<typeof useElementStyleApply>;

// The style of the points or the edges of the components of one type
function useModelComponentElementStyle(config: ElementStyleConfig): ModelComponentElementStyle {
  const getters = useElementStyleGetters(config);
  const mutateElement = useElementStyleMutation(config);
  const requestElement = useElementStyleRequest(config.viewerId, mutateElement);
  const setters = useElementStyleSetters(config, requestElement);
  const attributeSetters = useElementAttributeSetters({
    getters,
    mutateElement,
    setters,
    applyVertexAttribute: useElementAttributeApply(config, getters, requestElement),
    mutations: useElementAttributeMutations(getters, mutateElement),
  });
  return {
    visibility: getters.visibility,
    size: getters.size,
    color: getters.color,
    activeColoring: getters.activeColoring,
    vertexAttributeName: getters.vertexAttributeName,
    vertexAttributeItem: getters.vertexAttributeItem,
    vertexAttributeRange: getters.vertexAttributeRange,
    vertexAttributeColorMap: getters.vertexAttributeColorMap,
    vertexAttributeNoDataColor: getters.vertexAttributeNoDataColor,
    ...setters,
    ...attributeSetters,
    ...useElementStyleApply(config, { getters, mutateElement, setters, attributeSetters }),
  };
}

export { useModelComponentElementStyle };
export type { ModelComponentElementStyle };
